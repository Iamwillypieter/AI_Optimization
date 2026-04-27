import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { toast } from "sonner";
import { ArrowLeft, SparkleIcon, CheckSquare, Square } from "@phosphor-icons/react";
import { fmtMoney, fmtNum2, fmtPct, platformLabel, platformColor } from "../lib/format";

const NewAnalysis = () => {
  const nav = useNavigate();
  const [campaigns, setCampaigns] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get("/campaigns")
      .then((r) => {
        setCampaigns(r.data);
        // Start empty so "Select all" reads naturally; user picks scope explicitly.
        setSelected(new Set());
      })
      .catch(() => toast.error("Failed to load campaigns"))
      .finally(() => setLoading(false));
  }, []);

  const toggle = (id) => {
    const n = new Set(selected);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setSelected(n);
  };
  const allOn = campaigns.length > 0 && selected.size === campaigns.length;
  const toggleAll = () => {
    setSelected(allOn ? new Set() : new Set(campaigns.map((c) => c.id)));
  };

  const submit = async () => {
    if (selected.size === 0) {
      toast.error("Select at least one campaign");
      return;
    }
    setBusy(true);
    try {
      const r = await api.post("/analyses", {
        campaign_ids: Array.from(selected),
        title: title || null,
      });
      toast.success("AI analysis ready");
      nav(`/analyses/${r.data.id}`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Analysis failed");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="pulse-line" />;

  if (campaigns.length === 0) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20" data-testid="new-analysis-empty">
        <SparkleIcon size={36} weight="duotone" className="mx-auto text-[#3377FF]" />
        <h1 className="font-display text-3xl font-bold mt-4">No campaigns yet</h1>
        <p className="text-sm text-[#8B8B93] mt-2">
          Add at least one campaign before generating an AI analysis.
        </p>
        <button
          onClick={() => nav("/campaigns/new")}
          className="mt-6 bg-white text-black px-4 h-9 rounded-md text-sm font-medium hover:bg-[#E0E0E0]"
          data-testid="add-first-campaign-btn"
        >
          Add a campaign
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto" data-testid="new-analysis-page">
      <button
        onClick={() => nav(-1)}
        className="text-[#8B8B93] hover:text-white text-sm flex items-center gap-1 mb-6"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <h1 className="font-display text-4xl font-bold tracking-tight">Run AI Analysis</h1>
      <p className="text-sm text-[#8B8B93] mt-1">
        Powered by Claude Sonnet 4.5. Select the campaigns you want analyzed.
      </p>

      <div className="mt-6 space-y-4">
        <div>
          <label className="text-xs text-[#8B8B93] block mb-2">Analysis title (optional)</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Q1 Performance Audit"
            data-testid="analysis-title-input"
            className="w-full max-w-md bg-[#050505] border border-[#1F1F22] focus:border-[#3377FF] focus:ring-1 focus:ring-[#3377FF] outline-none rounded-md px-3 h-10 text-sm"
          />
        </div>

        <div className="border border-[#1F1F22] bg-[#0F0F11] rounded-md overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-[#1F1F22]">
            <button
              onClick={toggleAll}
              data-testid="toggle-all-btn"
              className="flex items-center gap-2 text-sm text-[#8B8B93] hover:text-white"
            >
              {allOn ? <CheckSquare size={18} weight="fill" className="text-[#3377FF]" /> : <Square size={18} />}
              {allOn ? "Deselect all" : "Select all"}
            </button>
            <span className="text-xs text-[#8B8B93]" data-testid="selected-count">
              {selected.size} of {campaigns.length} selected
            </span>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            {campaigns.map((c) => {
              const on = selected.has(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggle(c.id)}
                  data-testid={`select-campaign-${c.id}`}
                  className={`w-full text-left flex items-center gap-4 px-4 py-3 border-b border-[#1F1F22] last:border-b-0 transition-colors ${
                    on ? "bg-[#1A1A1D]" : "hover:bg-[#0A0A0C]"
                  }`}
                >
                  {on ? (
                    <CheckSquare size={18} weight="fill" className="text-[#3377FF] shrink-0" />
                  ) : (
                    <Square size={18} className="text-[#8B8B93] shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{c.name}</div>
                    <div className="text-xs text-[#8B8B93] flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: platformColor(c.platform) }} />
                        {platformLabel(c.platform)}
                      </span>
                      <span>·</span>
                      <span>
                        {c.start_date} → {c.end_date}
                      </span>
                    </div>
                  </div>
                  <div className="hidden md:grid grid-cols-4 gap-6 text-xs font-mono text-right">
                    <div>
                      <div className="text-[#8B8B93]">CTR</div>
                      <div>{fmtPct(c.ctr)}</div>
                    </div>
                    <div>
                      <div className="text-[#8B8B93]">CPA</div>
                      <div>{fmtMoney(c.cpa)}</div>
                    </div>
                    <div>
                      <div className="text-[#8B8B93]">ROAS</div>
                      <div>{fmtNum2(c.roas)}x</div>
                    </div>
                    <div>
                      <div className="text-[#8B8B93]">Spend</div>
                      <div>{fmtMoney(c.spend)}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={() => nav("/analyses")}
            className="border border-[#1F1F22] hover:border-[#3377FF] px-4 h-10 rounded-md text-sm transition-colors"
            data-testid="cancel-analysis-btn"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || selected.size === 0}
            data-testid="run-analysis-submit"
            className="bg-[#3377FF] hover:bg-[#5588FF] text-white px-4 h-10 rounded-md text-sm font-medium flex items-center gap-2 disabled:opacity-60 shadow-[0_0_24px_-8px_rgba(51,119,255,0.7)]"
          >
            <SparkleIcon size={16} weight="fill" />
            {busy ? "Generating analysis..." : "Generate AI Analysis"}
          </button>
        </div>
        {busy && (
          <div className="border border-[#1F1F22] bg-[#0F0F11] rounded-md p-4">
            <div className="text-xs font-mono text-[#8B8B93] mb-2">
              ▍ Claude Sonnet 4.5 is auditing your campaigns…
            </div>
            <div className="pulse-line" />
          </div>
        )}
      </div>
    </div>
  );
};

export default NewAnalysis;
