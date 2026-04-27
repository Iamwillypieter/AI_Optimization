import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { fmtInt, fmtMoney, fmtPct, fmtNum2, platformLabel, platformColor } from "../lib/format";
import { PlusCircle, Trash, UploadSimple, SparkleIcon, MagnifyingGlass } from "@phosphor-icons/react";
import { toast } from "sonner";

const platforms = ["all", "facebook", "google", "tiktok"];

const Campaigns = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.get("/campaigns");
      setCampaigns(r.data);
    } catch (e) {
      toast.error("Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const onDelete = async (id) => {
    if (!window.confirm("Delete this campaign?")) return;
    try {
      await api.delete(`/campaigns/${id}`);
      toast.success("Campaign deleted");
      setCampaigns((cs) => cs.filter((c) => c.id !== id));
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  const filtered = campaigns
    .filter((c) => filter === "all" || c.platform === filter)
    .filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6" data-testid="campaigns-page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-sm text-[#8B8B93] mt-1">
            {campaigns.length} total · manage your ad campaigns
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/campaigns/upload"
            className="flex items-center gap-2 border border-[#1F1F22] hover:border-[#3377FF] px-3 h-9 rounded-md text-sm transition-colors"
            data-testid="upload-csv-btn"
          >
            <UploadSimple size={16} /> Upload CSV
          </Link>
          <Link
            to="/campaigns/new"
            className="flex items-center gap-2 bg-white hover:bg-[#E0E0E0] text-black font-medium px-3 h-9 rounded-md text-sm transition-colors"
            data-testid="new-campaign-btn"
          >
            <PlusCircle size={16} weight="fill" /> New campaign
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 border border-[#1F1F22] rounded-md p-1 bg-[#0F0F11]">
          {platforms.map((p) => (
            <button
              key={p}
              onClick={() => setFilter(p)}
              data-testid={`filter-${p}`}
              className={`px-3 py-1 rounded text-xs capitalize transition-colors ${
                filter === p ? "bg-[#1A1A1D] text-white" : "text-[#8B8B93] hover:text-white"
              }`}
            >
              {p === "all" ? "All" : platformLabel(p)}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <MagnifyingGlass size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8B8B93]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by campaign name…"
            data-testid="search-input"
            className="w-full bg-[#0F0F11] border border-[#1F1F22] focus:border-[#3377FF] outline-none rounded-md pl-9 pr-3 h-9 text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="pulse-line" />
      ) : filtered.length === 0 ? (
        <div className="border border-dashed border-[#1F1F22] rounded-md p-16 text-center" data-testid="empty-campaigns">
          <p className="text-[#8B8B93] text-sm">No campaigns match your filters yet.</p>
          <Link
            to="/campaigns/new"
            className="inline-flex items-center gap-2 mt-4 bg-white text-black px-4 h-9 rounded-md text-sm font-medium hover:bg-[#E0E0E0]"
          >
            <PlusCircle size={16} /> Create one
          </Link>
        </div>
      ) : (
        <div className="border border-[#1F1F22] bg-[#0F0F11] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="campaigns-table">
              <thead className="text-[#8B8B93]">
                <tr>
                  <th className="text-left font-medium px-6 py-3">Campaign</th>
                  <th className="text-left font-medium px-6 py-3">Platform</th>
                  <th className="text-right font-medium px-6 py-3">Impr.</th>
                  <th className="text-right font-medium px-6 py-3">Clicks</th>
                  <th className="text-right font-medium px-6 py-3">CTR</th>
                  <th className="text-right font-medium px-6 py-3">CPC</th>
                  <th className="text-right font-medium px-6 py-3">CPA</th>
                  <th className="text-right font-medium px-6 py-3">ROAS</th>
                  <th className="text-right font-medium px-6 py-3">Spend</th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-[#1F1F22] hover:bg-[#0A0A0C] transition-colors"
                    data-testid={`campaign-row-${c.id}`}
                  >
                    <td className="px-6 py-3">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-[#8B8B93]">
                        {c.start_date} → {c.end_date}
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: platformColor(c.platform) }} />
                        {platformLabel(c.platform)}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right font-mono">{fmtInt(c.impressions)}</td>
                    <td className="px-6 py-3 text-right font-mono">{fmtInt(c.clicks)}</td>
                    <td className="px-6 py-3 text-right font-mono">{fmtPct(c.ctr)}</td>
                    <td className="px-6 py-3 text-right font-mono">{fmtMoney(c.cpc)}</td>
                    <td className="px-6 py-3 text-right font-mono">{fmtMoney(c.cpa)}</td>
                    <td className="px-6 py-3 text-right font-mono">{fmtNum2(c.roas)}x</td>
                    <td className="px-6 py-3 text-right font-mono">{fmtMoney(c.spend)}</td>
                    <td className="px-6 py-3 text-right">
                      <button
                        onClick={() => onDelete(c.id)}
                        data-testid={`delete-campaign-${c.id}`}
                        className="text-[#8B8B93] hover:text-[#FF3B30] transition-colors"
                      >
                        <Trash size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {campaigns.length > 0 && (
        <div className="border border-[#1F1F22] bg-[#0F0F11] rounded-md p-6 flex flex-wrap gap-4 items-center justify-between">
          <div>
            <h3 className="font-display font-bold flex items-center gap-2">
              <SparkleIcon size={18} weight="fill" className="text-[#8855FF]" /> Ready for an AI audit?
            </h3>
            <p className="text-sm text-[#8B8B93] mt-1">
              Pick the campaigns you care about and let Claude Sonnet 4.5 write the plan.
            </p>
          </div>
          <Link
            to="/analyses/new"
            data-testid="cta-analyze"
            className="bg-[#3377FF] hover:bg-[#5588FF] text-white px-4 h-9 rounded-md text-sm font-medium flex items-center gap-2"
          >
            <SparkleIcon size={16} weight="fill" /> Run analysis
          </Link>
        </div>
      )}
    </div>
  );
};

export default Campaigns;
