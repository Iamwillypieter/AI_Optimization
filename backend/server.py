from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import csv
import logging
import uuid
import bcrypt
import jwt
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from emergentintegrations.llm.chat import LlmChat, UserMessage


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']
JWT_EXP_HOURS = 24 * 7

app = FastAPI(title="AdScope - AI Campaign Analyzer")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()


# ---------- Models ----------
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserPublic(BaseModel):
    id: str
    email: EmailStr
    name: str
    created_at: datetime


class AuthResponse(BaseModel):
    token: str
    user: UserPublic


class CampaignCreate(BaseModel):
    name: str
    platform: str  # facebook | google | tiktok
    impressions: int = Field(ge=0)
    clicks: int = Field(ge=0)
    conversions: int = Field(ge=0)
    spend: float = Field(ge=0)
    revenue: float = Field(default=0, ge=0)
    start_date: str  # YYYY-MM-DD
    end_date: str


class Campaign(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    name: str
    platform: str
    impressions: int
    clicks: int
    conversions: int
    spend: float
    revenue: float
    start_date: str
    end_date: str
    ctr: float
    cpc: float
    cpa: float
    roas: float
    created_at: datetime


class AnalysisCreate(BaseModel):
    campaign_ids: List[str]
    title: Optional[str] = None


class Analysis(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    title: str
    campaign_ids: List[str]
    campaigns_snapshot: List[dict]
    summary: str
    underperformers: List[dict]
    suggestions: List[dict]
    action_items: List[dict]
    raw_text: str
    aggregate_metrics: dict
    created_at: datetime


# ---------- Helpers ----------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    return bcrypt.checkpw(pw.encode(), hashed.encode())


def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXP_HOURS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(creds: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = creds.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if isinstance(user.get("created_at"), str):
        user["created_at"] = datetime.fromisoformat(user["created_at"])
    return user


def compute_metrics(impressions: int, clicks: int, conversions: int, spend: float, revenue: float) -> dict:
    ctr = (clicks / impressions * 100) if impressions > 0 else 0.0
    cpc = (spend / clicks) if clicks > 0 else 0.0
    cpa = (spend / conversions) if conversions > 0 else 0.0
    roas = (revenue / spend) if spend > 0 else 0.0
    return {
        "ctr": round(ctr, 4),
        "cpc": round(cpc, 4),
        "cpa": round(cpa, 4),
        "roas": round(roas, 4),
    }


def serialize_campaign(c: dict) -> dict:
    if isinstance(c.get("created_at"), str):
        c["created_at"] = datetime.fromisoformat(c["created_at"])
    return c


# ---------- Auth Routes ----------
@api_router.post("/auth/register", response_model=AuthResponse)
async def register(payload: UserCreate):
    existing = await db.users.find_one({"email": payload.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    doc = {
        "id": user_id,
        "email": payload.email.lower(),
        "name": payload.name,
        "password_hash": hash_password(payload.password),
        "created_at": now.isoformat(),
    }
    await db.users.insert_one(doc)
    token = create_token(user_id)
    return AuthResponse(
        token=token,
        user=UserPublic(id=user_id, email=payload.email.lower(), name=payload.name, created_at=now),
    )


@api_router.post("/auth/login", response_model=AuthResponse)
async def login(payload: UserLogin):
    user = await db.users.find_one({"email": payload.email.lower()}, {"_id": 0})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(user["id"])
    created_at = user["created_at"]
    if isinstance(created_at, str):
        created_at = datetime.fromisoformat(created_at)
    return AuthResponse(
        token=token,
        user=UserPublic(id=user["id"], email=user["email"], name=user["name"], created_at=created_at),
    )


@api_router.get("/auth/me", response_model=UserPublic)
async def me(user: dict = Depends(get_current_user)):
    return UserPublic(**user)


# ---------- Campaign Routes ----------
@api_router.post("/campaigns", response_model=Campaign)
async def create_campaign(payload: CampaignCreate, user: dict = Depends(get_current_user)):
    metrics = compute_metrics(payload.impressions, payload.clicks, payload.conversions, payload.spend, payload.revenue)
    now = datetime.now(timezone.utc)
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "name": payload.name,
        "platform": payload.platform.lower(),
        "impressions": payload.impressions,
        "clicks": payload.clicks,
        "conversions": payload.conversions,
        "spend": payload.spend,
        "revenue": payload.revenue,
        "start_date": payload.start_date,
        "end_date": payload.end_date,
        **metrics,
        "created_at": now.isoformat(),
    }
    await db.campaigns.insert_one(dict(doc))
    return Campaign(**{**doc, "created_at": now})


@api_router.get("/campaigns", response_model=List[Campaign])
async def list_campaigns(user: dict = Depends(get_current_user)):
    rows = await db.campaigns.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [Campaign(**serialize_campaign(r)) for r in rows]


@api_router.get("/campaigns/{campaign_id}", response_model=Campaign)
async def get_campaign(campaign_id: str, user: dict = Depends(get_current_user)):
    row = await db.campaigns.find_one({"id": campaign_id, "user_id": user["id"]}, {"_id": 0})
    if not row:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return Campaign(**serialize_campaign(row))


@api_router.delete("/campaigns/{campaign_id}")
async def delete_campaign(campaign_id: str, user: dict = Depends(get_current_user)):
    res = await db.campaigns.delete_one({"id": campaign_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return {"ok": True}


@api_router.post("/campaigns/bulk")
async def bulk_upload_campaigns(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported")
    raw = await file.read()
    text = raw.decode("utf-8-sig", errors="ignore")
    reader = csv.DictReader(io.StringIO(text))
    required = {"name", "platform", "impressions", "clicks", "conversions", "spend", "start_date", "end_date"}
    missing = required - set([h.strip() for h in (reader.fieldnames or [])])
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing CSV columns: {', '.join(sorted(missing))}")
    inserted = 0
    errors: List[str] = []
    now = datetime.now(timezone.utc)
    for idx, row in enumerate(reader, start=2):
        try:
            impressions = int(float(row.get("impressions", 0) or 0))
            clicks = int(float(row.get("clicks", 0) or 0))
            conversions = int(float(row.get("conversions", 0) or 0))
            spend = float(row.get("spend", 0) or 0)
            revenue = float(row.get("revenue", 0) or 0)
            metrics = compute_metrics(impressions, clicks, conversions, spend, revenue)
            doc = {
                "id": str(uuid.uuid4()),
                "user_id": user["id"],
                "name": (row.get("name") or "").strip() or f"Campaign {idx}",
                "platform": ((row.get("platform") or "google").strip().lower()),
                "impressions": impressions,
                "clicks": clicks,
                "conversions": conversions,
                "spend": spend,
                "revenue": revenue,
                "start_date": (row.get("start_date") or "").strip(),
                "end_date": (row.get("end_date") or "").strip(),
                **metrics,
                "created_at": now.isoformat(),
            }
            await db.campaigns.insert_one(doc)
            inserted += 1
        except Exception as e:
            errors.append(f"Row {idx}: {e}")
    return {"inserted": inserted, "errors": errors}


# ---------- Analyses ----------
def _format_campaign_for_prompt(c: dict) -> str:
    return (
        f"- {c['name']} [{c['platform']}] | Dates: {c['start_date']} → {c['end_date']} | "
        f"Impressions: {c['impressions']:,} | Clicks: {c['clicks']:,} | "
        f"Conversions: {c['conversions']:,} | Spend: ${c['spend']:.2f} | "
        f"Revenue: ${c['revenue']:.2f} | CTR: {c['ctr']:.2f}% | "
        f"CPC: ${c['cpc']:.2f} | CPA: ${c['cpa']:.2f} | ROAS: {c['roas']:.2f}x"
    )


def _aggregate(campaigns: List[dict]) -> dict:
    total_imp = sum(c["impressions"] for c in campaigns)
    total_clicks = sum(c["clicks"] for c in campaigns)
    total_conv = sum(c["conversions"] for c in campaigns)
    total_spend = sum(c["spend"] for c in campaigns)
    total_revenue = sum(c["revenue"] for c in campaigns)
    return {
        "total_impressions": total_imp,
        "total_clicks": total_clicks,
        "total_conversions": total_conv,
        "total_spend": round(total_spend, 2),
        "total_revenue": round(total_revenue, 2),
        **compute_metrics(total_imp, total_clicks, total_conv, total_spend, total_revenue),
    }


SYSTEM_PROMPT = """You are AdScope AI, a senior performance-marketing strategist. You analyze paid-advertising campaign data across Facebook, Google, and TikTok.

OUTPUT REQUIREMENTS — return ONLY valid JSON (no markdown fences, no commentary). Match this exact schema:
{
  "summary": "<2-4 sentence executive summary referring to specific metrics>",
  "underperformers": [
    {"campaign": "<name>", "issue": "<what is wrong>", "metric": "<which metric is failing, e.g. ROAS 0.4x>"}
  ],
  "suggestions": [
    {"category": "<budget|audience|creative|bidding|landing-page>", "title": "<short>", "detail": "<concrete recommendation>"}
  ],
  "action_items": [
    {"priority": "<P0|P1|P2>", "action": "<concrete next step>", "expected_impact": "<short>"}
  ]
}

Be specific. Reference campaign names. Cite numbers. Avoid generic advice."""


@api_router.post("/analyses", response_model=Analysis)
async def create_analysis(payload: AnalysisCreate, user: dict = Depends(get_current_user)):
    if not payload.campaign_ids:
        raise HTTPException(status_code=400, detail="Select at least one campaign")
    rows = await db.campaigns.find(
        {"id": {"$in": payload.campaign_ids}, "user_id": user["id"]}, {"_id": 0}
    ).to_list(1000)
    if not rows:
        raise HTTPException(status_code=404, detail="No matching campaigns")

    aggregate = _aggregate(rows)
    campaign_block = "\n".join(_format_campaign_for_prompt(c) for c in rows)
    user_msg = (
        f"Analyze the following ad campaigns and return JSON per the schema.\n\n"
        f"AGGREGATE: Impressions={aggregate['total_impressions']:,}, Clicks={aggregate['total_clicks']:,}, "
        f"Conversions={aggregate['total_conversions']:,}, Spend=${aggregate['total_spend']:.2f}, "
        f"Revenue=${aggregate['total_revenue']:.2f}, CTR={aggregate['ctr']:.2f}%, CPC=${aggregate['cpc']:.2f}, "
        f"CPA=${aggregate['cpa']:.2f}, ROAS={aggregate['roas']:.2f}x\n\n"
        f"CAMPAIGNS:\n{campaign_block}\n\n"
        f"Return JSON only."
    )

    session_id = f"analysis-{uuid.uuid4()}"
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=SYSTEM_PROMPT,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    try:
        response_text = await chat.send_message(UserMessage(text=user_msg))
    except Exception as e:
        logger.exception("LLM call failed")
        raise HTTPException(status_code=502, detail=f"AI analysis failed: {e}")

    parsed = _safe_parse_json(response_text)
    now = datetime.now(timezone.utc)
    analysis_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "title": payload.title or f"Analysis – {now.strftime('%b %d, %Y %H:%M')}",
        "campaign_ids": payload.campaign_ids,
        "campaigns_snapshot": rows,
        "summary": parsed.get("summary", ""),
        "underperformers": parsed.get("underperformers", []),
        "suggestions": parsed.get("suggestions", []),
        "action_items": parsed.get("action_items", []),
        "raw_text": response_text,
        "aggregate_metrics": aggregate,
        "created_at": now.isoformat(),
    }
    await db.analyses.insert_one(dict(analysis_doc))
    return Analysis(**{**analysis_doc, "created_at": now})


def _safe_parse_json(text: str) -> dict:
    import json, re
    if not text:
        return {}
    # Strip code fences
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.IGNORECASE | re.MULTILINE)
    try:
        return json.loads(cleaned)
    except Exception:
        # Try to extract first JSON object
        m = re.search(r"\{[\s\S]*\}", cleaned)
        if m:
            try:
                return json.loads(m.group(0))
            except Exception:
                pass
    return {"summary": text[:600], "underperformers": [], "suggestions": [], "action_items": []}


@api_router.get("/analyses", response_model=List[Analysis])
async def list_analyses(user: dict = Depends(get_current_user)):
    rows = await db.analyses.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    out = []
    for r in rows:
        if isinstance(r.get("created_at"), str):
            r["created_at"] = datetime.fromisoformat(r["created_at"])
        out.append(Analysis(**r))
    return out


@api_router.get("/analyses/{analysis_id}", response_model=Analysis)
async def get_analysis(analysis_id: str, user: dict = Depends(get_current_user)):
    r = await db.analyses.find_one({"id": analysis_id, "user_id": user["id"]}, {"_id": 0})
    if not r:
        raise HTTPException(status_code=404, detail="Analysis not found")
    if isinstance(r.get("created_at"), str):
        r["created_at"] = datetime.fromisoformat(r["created_at"])
    return Analysis(**r)


@api_router.delete("/analyses/{analysis_id}")
async def delete_analysis(analysis_id: str, user: dict = Depends(get_current_user)):
    res = await db.analyses.delete_one({"id": analysis_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return {"ok": True}


# ---------- Dashboard summary ----------
@api_router.get("/dashboard/summary")
async def dashboard_summary(user: dict = Depends(get_current_user)):
    rows = await db.campaigns.find({"user_id": user["id"]}, {"_id": 0}).to_list(1000)
    if not rows:
        return {
            "aggregate": {
                "total_impressions": 0, "total_clicks": 0, "total_conversions": 0,
                "total_spend": 0, "total_revenue": 0,
                "ctr": 0, "cpc": 0, "cpa": 0, "roas": 0,
            },
            "by_platform": [],
            "campaign_count": 0,
        }
    aggregate = _aggregate(rows)
    by_platform_map = {}
    for c in rows:
        p = c["platform"]
        agg = by_platform_map.setdefault(p, {"platform": p, "impressions": 0, "clicks": 0, "conversions": 0, "spend": 0, "revenue": 0})
        agg["impressions"] += c["impressions"]
        agg["clicks"] += c["clicks"]
        agg["conversions"] += c["conversions"]
        agg["spend"] += c["spend"]
        agg["revenue"] += c["revenue"]
    by_platform = []
    for p in by_platform_map.values():
        m = compute_metrics(p["impressions"], p["clicks"], p["conversions"], p["spend"], p["revenue"])
        by_platform.append({**p, **m})
    return {"aggregate": aggregate, "by_platform": by_platform, "campaign_count": len(rows)}


@api_router.get("/")
async def root():
    return {"app": "AdScope AI", "status": "ok"}


# Mount router & middleware
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
