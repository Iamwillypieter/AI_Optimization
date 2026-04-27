import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { toast } from "sonner";
import {
  ArrowLeft,
  SparkleIcon,
  WarningOctagon,
  Lightbulb,
  ListChecks,
  DownloadSimple,
} from "@phosphor-icons/react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import jsPDF from "jspdf";
import { fmtInt, fmtMoney, fmtPct, fmtNum2, platformLabel, platformColor } from "../lib/format";

const tooltipStyle = {
  background: "#0F0F11",
  border: "1px solid #1F1F22",
  borderRadius: 6,
  fontSize: 12,
  color: "#fff",
};

const priorityStyles = {
  P0: { bg: "rgba(255,59,48,0.12)", border: "#FF3B30", text: "#FF6961" },
  P1: { bg: "rgba(255,204,0,0.10)", border: "#FFCC00", text: "#FFD84D" },
  P2: { bg: "rgba(0,197,102,0.10)", border: "#00C566", text: "#33D182" },
};

const Section = ({ icon: Icon, title, accent, children, testid }) => (
  <section
    className="border border-[#1F1F22] bg-[#0F0F11] rounded-md p-6"
    data-testid={testid}
  >
    <div className="flex items-center gap-2 mb-4">
      <Icon size={18} weight="duotone" style={{ color: accent }} />
      <h3 className="font-display font-bold text-lg">{title}</h3>
    </div>
    {children}
  </section>
);

const AnalysisDetail = () => {
  const { id } = useParams();
  const nav = useNavigate();
  const [a, setA] = useState(null);
  const [loading, setLoading] = useState(true);
  const reportRef = useRef(null);

  useEffect(() => {
    api
      .get(`/analyses/${id}`)
      .then((r) => setA(r.data))
      .catch(() => {
        toast.error("Analysis not found");
        nav("/analyses");
      })
      .finally(() => setLoading(false));
  }, [id, nav]);

  const exportPDF = () => {
    if (!a) return;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const margin = 40;
    let y = margin;
    const W = doc.internal.pageSize.getWidth();
    const wrap = (text, maxW) => doc.splitTextToSize(String(text || ""), maxW);

    doc.setFillColor(5, 5, 5);
    doc.rect(0, 0, W, 80, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("AdScope · AI Campaign Analysis", margin, 38);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(180, 180, 180);
    doc.text(a.title, margin, 58);
    doc.text(new Date(a.created_at).toLocaleString(), margin, 72);

    y = 110;
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Summary", margin, y);
    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const sumLines = wrap(a.summary, W - margin * 2);
    doc.text(sumLines, margin, y);
    y += sumLines.length * 12 + 16;

    const ag = a.aggregate_metrics || {};
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Aggregate Metrics", margin, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const stats = [
      `Impressions: ${fmtInt(ag.total_impressions)}`,
      `Clicks: ${fmtInt(ag.total_clicks)}`,
      `Conversions: ${fmtInt(ag.total_conversions)}`,
      `Spend: ${fmtMoney(ag.total_spend)}`,
      `Revenue: ${fmtMoney(ag.total_revenue)}`,
      `CTR: ${fmtPct(ag.ctr)} · CPC: ${fmtMoney(ag.cpc)} · CPA: ${fmtMoney(ag.cpa)} · ROAS: ${fmtNum2(ag.roas)}x`,
    ];
    stats.forEach((s) => {
      doc.text(s, margin, y);
      y += 14;
    });

    const newPageIfNeeded = (h) => {
      if (y + h > doc.internal.pageSize.getHeight() - margin) {
        doc.addPage();
        y = margin;
      }
    };

    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Underperformers", margin, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    (a.underperformers || []).forEach((u) => {
      newPageIfNeeded(40);
      const line = wrap(`• ${u.campaign}: ${u.issue} (${u.metric})`, W - margin * 2);
      doc.text(line, margin, y);
      y += line.length * 12 + 4;
    });

    y += 10;
    newPageIfNeeded(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Optimization Suggestions", margin, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    (a.suggestions || []).forEach((s) => {
      newPageIfNeeded(40);
      const head = wrap(`• [${s.category}] ${s.title}`, W - margin * 2);
      doc.text(head, margin, y);
      y += head.length * 12;
      const body = wrap(`   ${s.detail}`, W - margin * 2);
      doc.text(body, margin, y);
      y += body.length * 12 + 4;
    });

    y += 10;
    newPageIfNeeded(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Prioritized Action Items", margin, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    (a.action_items || []).forEach((it) => {
      newPageIfNeeded(40);
      const head = wrap(`[${it.priority}] ${it.action}`, W - margin * 2);
      doc.text(head, margin, y);
      y += head.length * 12;
      if (it.expected_impact) {
        const body = wrap(`Impact: ${it.expected_impact}`, W - margin * 2);
        doc.text(body, margin, y);
        y += body.length * 12 + 4;
      }
    });

    doc.save(`adscope_${a.title.replace(/\s+/g, "_")}.pdf`);
    toast.success("PDF downloaded");
  };

  if (loading) return <div className="pulse-line" data-testid="analysis-loading" />;
  if (!a) return null;

  const ag = a.aggregate_metrics || {};
  const chartData = (a.campaigns_snapshot || []).map((c) => ({
    name: c.name.length > 14 ? c.name.slice(0, 14) + "…" : c.name,
    full: c.name,
    platform: c.platform,
    spend: c.spend,
    revenue: c.revenue,
    roas: c.roas,
    cpa: c.cpa,
    ctr: c.ctr,
  }));

  return (
    <div className="space-y-6" ref={reportRef} data-testid="analysis-detail-page">
      <button
        onClick={() => nav(-1)}
        className="text-[#8B8B93] hover:text-white text-sm flex items-center gap-1"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">{a.title}</h1>
          <div className="text-xs text-[#8B8B93] font-mono mt-2">
            {new Date(a.created_at).toLocaleString()} · {a.campaigns_snapshot?.length} campaigns ·
            Claude Sonnet 4.5
          </div>
        </div>
        <button
          onClick={exportPDF}
          data-testid="export-pdf-btn"
          className="bg-white text-black hover:bg-[#E0E0E0] px-4 h-9 rounded-md text-sm font-medium flex items-center gap-2 transition-colors"
        >
          <DownloadSimple size={16} weight="bold" /> Export PDF
        </button>
      </header>

      <div className="beam-border rounded-md">
        <div className="bg-[#0F0F11] rounded-md p-6">
          <div className="flex items-center gap-2 mb-3">
            <SparkleIcon size={18} weight="fill" className="text-[#8855FF]" />
            <span className="text-xs font-mono uppercase tracking-widest text-[#8B8B93]">
              AI Summary
            </span>
          </div>
          <p className="text-base text-white leading-relaxed whitespace-pre-wrap" data-testid="ai-summary">
            {a.summary}
          </p>
        </div>
      </div>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "CTR", value: fmtPct(ag.ctr) },
          { label: "CPC", value: fmtMoney(ag.cpc) },
          { label: "CPA", value: fmtMoney(ag.cpa) },
          { label: "ROAS", value: `${fmtNum2(ag.roas)}x` },
        ].map((k) => (
          <div key={k.label} className="border border-[#1F1F22] bg-[#0F0F11] rounded-md p-5">
            <div className="text-xs uppercase tracking-wider text-[#8B8B93]">{k.label}</div>
            <div className="font-mono text-2xl text-white mt-2">{k.value}</div>
          </div>
        ))}
      </section>

      {chartData.length >= 2 && (
        <section className="border border-[#1F1F22] bg-[#0F0F11] rounded-md p-6">
          <h3 className="font-display font-bold mb-4">Campaign Comparison</h3>
          <div className="h-[320px] min-h-[320px] min-w-[200px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={280}>
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="#1F1F22" vertical={false} />
                <XAxis dataKey="name" stroke="#8B8B93" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#8B8B93" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: "rgba(51,119,255,0.06)" }}
                  labelFormatter={(_, p) => p?.[0]?.payload?.full}
                />
                <Bar dataKey="spend" fill="#3377FF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="revenue" fill="#8855FF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <Section icon={WarningOctagon} title="Underperformers" accent="#FF3B30" testid="section-underperformers">
        {(a.underperformers || []).length === 0 ? (
          <p className="text-sm text-[#8B8B93]">No underperformers identified.</p>
        ) : (
          <ul className="space-y-3">
            {a.underperformers.map((u, i) => (
              <li key={i} className="border border-[#1F1F22] rounded-md p-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="font-medium">{u.campaign}</div>
                  <span className="text-xs font-mono text-[#FF6961]">{u.metric}</span>
                </div>
                <p className="text-sm text-[#B0B0B8] mt-1">{u.issue}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={Lightbulb} title="Optimization Suggestions" accent="#FFCC00" testid="section-suggestions">
        {(a.suggestions || []).length === 0 ? (
          <p className="text-sm text-[#8B8B93]">No suggestions generated.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {a.suggestions.map((s, i) => (
              <div key={i} className="border border-[#1F1F22] rounded-md p-4">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-sm border border-[#1F1F22] text-[#8B8B93]">
                    {s.category}
                  </span>
                </div>
                <div className="mt-2 font-medium">{s.title}</div>
                <p className="text-sm text-[#B0B0B8] mt-1">{s.detail}</p>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section icon={ListChecks} title="Prioritized Action Items" accent="#3377FF" testid="section-actions">
        {(a.action_items || []).length === 0 ? (
          <p className="text-sm text-[#8B8B93]">No action items generated.</p>
        ) : (
          <ul className="space-y-3">
            {a.action_items.map((it, i) => {
              const s = priorityStyles[it.priority] || priorityStyles.P2;
              return (
                <li
                  key={i}
                  className="border rounded-md p-4 flex gap-3"
                  style={{ borderColor: "#1F1F22", background: s.bg }}
                >
                  <span
                    className="font-mono text-xs px-2 h-6 inline-flex items-center rounded-sm border shrink-0"
                    style={{ borderColor: s.border, color: s.text }}
                  >
                    {it.priority}
                  </span>
                  <div className="min-w-0">
                    <div className="font-medium">{it.action}</div>
                    {it.expected_impact && (
                      <p className="text-sm text-[#B0B0B8] mt-1">
                        <span className="text-[#8B8B93]">Expected impact: </span>
                        {it.expected_impact}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <section className="border border-[#1F1F22] bg-[#0F0F11] rounded-md overflow-hidden">
        <div className="p-6">
          <h3 className="font-display font-bold">Campaigns in this analysis</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-[#8B8B93]">
              <tr className="border-t border-[#1F1F22]">
                <th className="text-left font-medium px-6 py-3">Campaign</th>
                <th className="text-left font-medium px-6 py-3">Platform</th>
                <th className="text-right font-medium px-6 py-3">CTR</th>
                <th className="text-right font-medium px-6 py-3">CPC</th>
                <th className="text-right font-medium px-6 py-3">CPA</th>
                <th className="text-right font-medium px-6 py-3">ROAS</th>
                <th className="text-right font-medium px-6 py-3">Spend</th>
              </tr>
            </thead>
            <tbody>
              {(a.campaigns_snapshot || []).map((c) => (
                <tr key={c.id} className="border-t border-[#1F1F22]">
                  <td className="px-6 py-3">{c.name}</td>
                  <td className="px-6 py-3">
                    <span className="inline-flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: platformColor(c.platform) }} />
                      {platformLabel(c.platform)}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right font-mono">{fmtPct(c.ctr)}</td>
                  <td className="px-6 py-3 text-right font-mono">{fmtMoney(c.cpc)}</td>
                  <td className="px-6 py-3 text-right font-mono">{fmtMoney(c.cpa)}</td>
                  <td className="px-6 py-3 text-right font-mono">{fmtNum2(c.roas)}x</td>
                  <td className="px-6 py-3 text-right font-mono">{fmtMoney(c.spend)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex justify-end">
        <Link
          to="/analyses/new"
          className="text-sm text-[#3377FF] hover:text-[#5588FF] inline-flex items-center gap-1"
        >
          Run another analysis →
        </Link>
      </div>
    </div>
  );
};

export default AnalysisDetail;
