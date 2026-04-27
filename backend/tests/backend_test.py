"""
AdScope - AI Campaign Analyzer backend tests.
Covers: auth, campaigns CRUD, CSV bulk upload, dashboard summary, AI analyses.
"""
import io
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://adrecommend.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


# ---------------- fixtures ----------------
@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _unique_email():
    return f"TEST_user_{uuid.uuid4().hex[:10]}@example.com"


@pytest.fixture(scope="session")
def user_a(session):
    email = _unique_email()
    r = session.post(f"{API}/auth/register", json={"email": email, "password": "secret123", "name": "User A"})
    assert r.status_code == 200, r.text
    data = r.json()
    return {"email": email, "password": "secret123", "token": data["token"], "id": data["user"]["id"]}


@pytest.fixture(scope="session")
def user_b(session):
    email = _unique_email()
    r = session.post(f"{API}/auth/register", json={"email": email, "password": "secret123", "name": "User B"})
    assert r.status_code == 200, r.text
    data = r.json()
    return {"email": email, "password": "secret123", "token": data["token"], "id": data["user"]["id"]}


def auth_headers(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ---------------- auth ----------------
class TestAuth:
    def test_root(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200
        assert r.json().get("status") == "ok"

    def test_register_returns_token_and_user(self, session):
        email = _unique_email()
        r = session.post(f"{API}/auth/register", json={"email": email, "password": "secret123", "name": "Reg User"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert "token" in d and isinstance(d["token"], str) and len(d["token"]) > 10
        assert d["user"]["email"] == email.lower()
        assert d["user"]["name"] == "Reg User"
        assert "id" in d["user"]

    def test_register_duplicate_email_400(self, session, user_a):
        r = session.post(f"{API}/auth/register", json={"email": user_a["email"], "password": "secret123", "name": "Dup"})
        assert r.status_code == 400

    def test_login_bad_creds_401(self, session, user_a):
        r = session.post(f"{API}/auth/login", json={"email": user_a["email"], "password": "WRONG"})
        assert r.status_code == 401

    def test_login_good_creds_200(self, session, user_a):
        r = session.post(f"{API}/auth/login", json={"email": user_a["email"], "password": user_a["password"]})
        assert r.status_code == 200
        assert "token" in r.json()
        assert r.json()["user"]["email"] == user_a["email"].lower()

    def test_me_with_token(self, session, user_a):
        r = session.get(f"{API}/auth/me", headers=auth_headers(user_a["token"]))
        assert r.status_code == 200
        assert r.json()["id"] == user_a["id"]

    def test_me_without_token_401(self, session):
        r = session.get(f"{API}/auth/me")
        # FastAPI HTTPBearer returns 403 when missing; accept either as auth-blocked
        assert r.status_code in (401, 403)

    def test_me_with_invalid_token_401(self, session):
        r = session.get(f"{API}/auth/me", headers={"Authorization": "Bearer not.a.real.jwt"})
        assert r.status_code == 401


# ---------------- campaigns ----------------
@pytest.fixture(scope="session")
def created_campaign(session, user_a):
    payload = {
        "name": "TEST_FB_Spring",
        "platform": "facebook",
        "impressions": 10000,
        "clicks": 500,
        "conversions": 50,
        "spend": 1000.0,
        "revenue": 5000.0,
        "start_date": "2025-01-01",
        "end_date": "2025-01-31",
    }
    r = session.post(f"{API}/campaigns", json=payload, headers=auth_headers(user_a["token"]))
    assert r.status_code == 200, r.text
    return r.json()


class TestCampaigns:
    def test_create_computes_metrics(self, created_campaign):
        c = created_campaign
        # CTR = 500/10000*100 = 5.0
        assert round(c["ctr"], 2) == 5.0
        # CPC = 1000/500 = 2.0
        assert round(c["cpc"], 2) == 2.0
        # CPA = 1000/50 = 20.0
        assert round(c["cpa"], 2) == 20.0
        # ROAS = 5000/1000 = 5.0
        assert round(c["roas"], 2) == 5.0
        assert c["platform"] == "facebook"
        assert c["name"] == "TEST_FB_Spring"

    def test_list_only_returns_user_a(self, session, user_a, user_b, created_campaign):
        # user_b should not see user_a's campaigns
        rb = session.get(f"{API}/campaigns", headers=auth_headers(user_b["token"]))
        assert rb.status_code == 200
        ids_b = [x["id"] for x in rb.json()]
        assert created_campaign["id"] not in ids_b

        ra = session.get(f"{API}/campaigns", headers=auth_headers(user_a["token"]))
        assert ra.status_code == 200
        ids_a = [x["id"] for x in ra.json()]
        assert created_campaign["id"] in ids_a

    def test_get_other_user_campaign_404(self, session, user_b, created_campaign):
        r = session.get(f"{API}/campaigns/{created_campaign['id']}", headers=auth_headers(user_b["token"]))
        assert r.status_code == 404

    def test_get_own_campaign_200(self, session, user_a, created_campaign):
        r = session.get(f"{API}/campaigns/{created_campaign['id']}", headers=auth_headers(user_a["token"]))
        assert r.status_code == 200
        assert r.json()["id"] == created_campaign["id"]

    def test_delete_nonexistent_404(self, session, user_a):
        r = session.delete(f"{API}/campaigns/does-not-exist-{uuid.uuid4()}", headers=auth_headers(user_a["token"]))
        assert r.status_code == 404

    def test_create_then_delete(self, session, user_a):
        payload = {
            "name": "TEST_to_delete", "platform": "google",
            "impressions": 100, "clicks": 10, "conversions": 1,
            "spend": 50.0, "revenue": 100.0,
            "start_date": "2025-02-01", "end_date": "2025-02-28",
        }
        c = session.post(f"{API}/campaigns", json=payload, headers=auth_headers(user_a["token"])).json()
        d = session.delete(f"{API}/campaigns/{c['id']}", headers=auth_headers(user_a["token"]))
        assert d.status_code == 200 and d.json().get("ok") is True
        # verify gone
        g = session.get(f"{API}/campaigns/{c['id']}", headers=auth_headers(user_a["token"]))
        assert g.status_code == 404


# ---------------- bulk csv ----------------
class TestBulkCsv:
    CSV_GOOD = (
        "name,platform,impressions,clicks,conversions,spend,revenue,start_date,end_date\n"
        "TEST_Bulk_FB,facebook,20000,1000,80,1500,7500,2025-01-01,2025-01-31\n"
        "TEST_Bulk_GG,google,15000,750,60,1200,4800,2025-01-01,2025-01-31\n"
        "TEST_Bulk_TT,tiktok,10000,200,10,400,800,2025-01-01,2025-01-31\n"
    )

    def _post_csv(self, session, token, content, filename="campaigns.csv", content_type="text/csv"):
        files = {"file": (filename, io.BytesIO(content.encode("utf-8")), content_type)}
        # Use a fresh requests call to avoid session's default Content-Type:application/json
        return requests.post(
            f"{API}/campaigns/bulk",
            files=files,
            headers={"Authorization": f"Bearer {token}"},
        )

    def test_bulk_upload_success(self, session, user_a):
        r = self._post_csv(session, user_a["token"], self.CSV_GOOD)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["inserted"] == 3
        assert d["errors"] == []

        # verify metrics computed via GET
        rows = session.get(f"{API}/campaigns", headers=auth_headers(user_a["token"])).json()
        bulk = [r for r in rows if r["name"].startswith("TEST_Bulk_")]
        assert len(bulk) >= 3
        fb = next(r for r in bulk if r["name"] == "TEST_Bulk_FB")
        # CTR=1000/20000*100=5.0; ROAS=7500/1500=5.0
        assert round(fb["ctr"], 2) == 5.0
        assert round(fb["roas"], 2) == 5.0
        assert round(fb["cpc"], 2) == 1.5

    def test_reject_non_csv_400(self, session, user_a):
        files = {"file": ("foo.txt", io.BytesIO(b"hello"), "text/plain")}
        r = requests.post(f"{API}/campaigns/bulk", files=files, headers={"Authorization": f"Bearer {user_a['token']}"})
        assert r.status_code == 400

    def test_reject_missing_columns_400(self, session, user_a):
        bad = "name,platform,impressions\nTEST_x,google,100\n"
        r = self._post_csv(session, user_a["token"], bad, filename="bad.csv")
        assert r.status_code == 400
        assert "Missing CSV columns" in r.json().get("detail", "")


# ---------------- dashboard ----------------
class TestDashboard:
    def test_summary_for_user_with_campaigns(self, session, user_a, created_campaign):
        r = session.get(f"{API}/dashboard/summary", headers=auth_headers(user_a["token"]))
        assert r.status_code == 200
        d = r.json()
        assert "aggregate" in d and "by_platform" in d and "campaign_count" in d
        assert d["campaign_count"] >= 1
        assert d["aggregate"]["total_spend"] > 0
        platforms = [p["platform"] for p in d["by_platform"]]
        assert "facebook" in platforms

    def test_summary_empty_for_new_user(self, session):
        # fresh user
        email = _unique_email()
        reg = session.post(f"{API}/auth/register", json={"email": email, "password": "secret123", "name": "Empty"}).json()
        r = session.get(f"{API}/dashboard/summary", headers=auth_headers(reg["token"]))
        assert r.status_code == 200
        d = r.json()
        assert d["campaign_count"] == 0
        assert d["by_platform"] == []
        assert d["aggregate"]["total_spend"] == 0


# ---------------- analyses ----------------
class TestAnalyses:
    def test_analyses_unauth_401(self, session):
        r = session.get(f"{API}/analyses")
        assert r.status_code in (401, 403)

    def test_analysis_empty_ids_400(self, session, user_a):
        r = session.post(f"{API}/analyses", json={"campaign_ids": []}, headers=auth_headers(user_a["token"]))
        assert r.status_code == 400

    def test_analysis_no_matching_404(self, session, user_a):
        r = session.post(
            f"{API}/analyses",
            json={"campaign_ids": [f"nope-{uuid.uuid4()}"]},
            headers=auth_headers(user_a["token"]),
        )
        assert r.status_code == 404

    def test_analysis_other_users_campaign_404(self, session, user_b, created_campaign):
        # User B passes user A's campaign id -> should be 404 (no matching for B)
        r = session.post(
            f"{API}/analyses",
            json={"campaign_ids": [created_campaign["id"]]},
            headers=auth_headers(user_b["token"]),
        )
        assert r.status_code == 404

    def test_analysis_create_list_get_delete(self, session, user_a, created_campaign):
        payload = {"campaign_ids": [created_campaign["id"]], "title": "TEST_Analysis"}
        r = session.post(
            f"{API}/analyses",
            json=payload,
            headers=auth_headers(user_a["token"]),
            timeout=120,
        )
        assert r.status_code == 200, r.text
        a = r.json()
        assert a["title"] == "TEST_Analysis"
        assert a["aggregate_metrics"]["total_spend"] == 1000.0
        assert isinstance(a["summary"], str)
        assert isinstance(a["underperformers"], list)
        assert isinstance(a["suggestions"], list)
        assert isinstance(a["action_items"], list)
        analysis_id = a["id"]

        # list
        rl = session.get(f"{API}/analyses", headers=auth_headers(user_a["token"]))
        assert rl.status_code == 200
        assert any(x["id"] == analysis_id for x in rl.json())

        # detail
        rg = session.get(f"{API}/analyses/{analysis_id}", headers=auth_headers(user_a["token"]))
        assert rg.status_code == 200
        assert rg.json()["id"] == analysis_id

        # delete
        rd = session.delete(f"{API}/analyses/{analysis_id}", headers=auth_headers(user_a["token"]))
        assert rd.status_code == 200

        # verify gone
        rg2 = session.get(f"{API}/analyses/{analysis_id}", headers=auth_headers(user_a["token"]))
        assert rg2.status_code == 404
