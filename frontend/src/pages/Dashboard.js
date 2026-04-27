import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { fmtInt, fmtMoney, fmtPct, fmtNum2, platformLabel, platformColor } from "../lib/format";
import KpiCard from "../components/KpiCard";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { ArrowRight, PlusCircle, SparkleIcon, UploadSimple } from "@phosphor-icons/react";
import { toast } from "sonner";

const tooltipStyle = {
  background: "#0F0F11",
  border: "1px solid #1F1F22",
  borderRadius: 6,
  fontSize: 12,
  color: "#fff",
};

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/dashboard/summary")
      .then((r) => setData(r.data))
      .catch(() => toast.error("Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="space-y-4" data-testid="dashboard-loading">
        <div className="pulse-line" />
        <p className="text-[#8B8B93] text-sm font-mono">Loading metrics…</p>
      </div>
    );

  const empty = !data || data.campaign_count === 0;
  const agg = data?.aggregate || {};
  const platforms = data?.by_platform || [];

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-[#8B8B93] mt-1">
            Aggregate performance across all your campaigns.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/campaigns/new"
            data-testid="add-campaign-btn"
            className="flex items-center gap-2 border border-[#1F1F22] hover:border-[#3377FF] px-3 h-9 rounded-md text-sm transition-colors"
          >
            <PlusCircle size={16} /> New campaign
          </Link>
          <Link
            to="/campaigns/upload"
            data-testid="upload-csv-btn"
            className="flex items-center gap-2 border border-[#1F1F22] hover:border-[#3377FF] px-3 h-9 rounded-md text-sm transition-colors"
          >
            <UploadSimple size={16} /> Upload CSV
          </Link>
          <Link
            to="/analyses/new"
            data-testid="run-analysis-btn"
            className="flex items-center gap-2 bg-[#3377FF] hover:bg-[#5588FF] text-white px-3 h-9 rounded-md text-sm transition-colors"
          >
            <SparkleIcon size={16} weight="fill" /> Run AI Analysis
          </Link>
        </div>
      </header>

      {empty ? (
        <div className="border border-dashed border-[#1F1F22] rounded-md p-16 text-center" data-testid="empty-state">
          <SparkleIcon size={36} weight="duotone" className="mx-auto text-[#3377FF]" />
          <h3 className="font-display text-2xl font-bold mt-4">Add your first campaign</h3>
          <p className="text-sm text-[#8B8B93] mt-2 max-w-md mx-auto">
            Add campaigns manually or upload a CSV. We'll calculate CTR, CPC, CPA, and ROAS — then
            our AI will write the optimization plan.
          </p>
          <div className="flex justify-center gap-2 mt-6">
            <Link
              to="/campaigns/new"
              className="bg-white text-black px-4 h-9 rounded-md text-sm font-medium flex items-center gap-2 hover:bg-[#E0E0E0] transition-colors"
            >
              Add manually <ArrowRight size={14} />
            </Link>
            <Link
              to="/campaigns/upload"
              className="border border-[#1F1F22] hover:border-[#3377FF] px-4 h-9 rounded-md text-sm flex items-center gap-2 transition-colors"
            >
              Upload CSV
            </Link>
          </div>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard label="CTR" testid="kpi-ctr" value={fmtNum2(agg.ctr)} suffix="%" />
            <KpiCard label="CPC" testid="kpi-cpc" value={fmtMoney(agg.cpc).replace("$", "")} suffix="" />
            <KpiCard label="CPA" testid="kpi-cpa" value={fmtMoney(agg.cpa).replace("$", "")} suffix="" />
            <KpiCard label="ROAS" testid="kpi-roas" value={fmtNum2(agg.roas)} suffix="x" accent />
          </section>

          <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard label="Impressions" testid="kpi-impressions" value={fmtInt(agg.total_impressions)} />
            <KpiCard label="Clicks" testid="kpi-clicks" value={fmtInt(agg.total_clicks)} />
            <KpiCard label="Conversions" testid="kpi-conversions" value={fmtInt(agg.total_conversions)} />
            <KpiCard label="Spend" testid="kpi-spend" value={fmtMoney(agg.total_spend)} />
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 border border-[#1F1F22] bg-[#0F0F11] rounded-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold">Spend vs Revenue by Platform</h3>
                <span className="text-xs text-[#8B8B93] font-mono">USD</span>
              </div>
              <div className="h-[280px] min-h-[280px] min-w-[200px]">
                <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={240}>
                  <BarChart data={platforms} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <XAxis
                      dataKey="platform"
                      stroke="#8B8B93"
                      fontSize={11}
                      tickFormatter={(v) => platformLabel(v)}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis stroke="#8B8B93" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(51,119,255,0.08)" }} />
                    <Legend wrapperStyle={{ fontSize: 11, color: "#8B8B93" }} />
                    <Bar dataKey="spend" fill="#3377FF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="revenue" fill="#8855FF" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="border border-[#1F1F22] bg-[#0F0F11] rounded-md p-6">
              <h3 className="font-display font-bold mb-4">Conversion Mix</h3>
              <div className="h-[280px] min-h-[280px] min-w-[200px]">
                <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={240}>
                  <PieChart>
                    <Pie
                      data={platforms}
                      dataKey="conversions"
                      nameKey="platform"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={2}
                    >
                      {platforms.map((p) => (
                        <Cell key={p.platform} fill={platformColor(p.platform)} stroke="#0F0F11" />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [v, platformLabel(n)]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-2">
                {platforms.map((p) => (
                  <div key={p.platform} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-sm" style={{ background: platformColor(p.platform) }} />
                      <span className="text-[#8B8B93]">{platformLabel(p.platform)}</span>
                    </div>
                    <span className="font-mono">{fmtInt(p.conversions)}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="border border-[#1F1F22] bg-[#0F0F11] rounded-md overflow-hidden">
            <div className="flex items-center justify-between p-6">
              <h3 className="font-display font-bold">Per-platform Breakdown</h3>
              <span className="text-xs text-[#8B8B93]">{platforms.length} platforms</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="platform-table">
                <thead className="text-[#8B8B93]">
                  <tr className="border-t border-[#1F1F22]">
                    <th className="text-left font-medium px-6 py-3">Platform</th>
                    <th className="text-right font-medium px-6 py-3">Impr.</th>
                    <th className="text-right font-medium px-6 py-3">Clicks</th>
                    <th className="text-right font-medium px-6 py-3">CTR</th>
                    <th className="text-right font-medium px-6 py-3">CPC</th>
                    <th className="text-right font-medium px-6 py-3">CPA</th>
                    <th className="text-right font-medium px-6 py-3">Spend</th>
                    <th className="text-right font-medium px-6 py-3">ROAS</th>
                  </tr>
                </thead>
                <tbody>
                  {platforms.map((p) => (
                    <tr key={p.platform} className="border-t border-[#1F1F22] hover:bg-[#0A0A0C]">
                      <td className="px-6 py-3">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: platformColor(p.platform) }} />
                          {platformLabel(p.platform)}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right font-mono">{fmtInt(p.impressions)}</td>
                      <td className="px-6 py-3 text-right font-mono">{fmtInt(p.clicks)}</td>
                      <td className="px-6 py-3 text-right font-mono">{fmtPct(p.ctr)}</td>
                      <td className="px-6 py-3 text-right font-mono">{fmtMoney(p.cpc)}</td>
                      <td className="px-6 py-3 text-right font-mono">{fmtMoney(p.cpa)}</td>
                      <td className="px-6 py-3 text-right font-mono">{fmtMoney(p.spend)}</td>
                      <td className="px-6 py-3 text-right font-mono">{fmtNum2(p.roas)}x</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default Dashboard;
