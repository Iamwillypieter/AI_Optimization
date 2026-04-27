import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { toast } from "sonner";
import { ArrowLeft, FloppyDisk } from "@phosphor-icons/react";

const platforms = [
  { v: "facebook", label: "Facebook" },
  { v: "google", label: "Google" },
  { v: "tiktok", label: "TikTok" },
];

const Field = ({ label, children, hint }) => (
  <div>
    <label className="text-xs text-[#8B8B93] block mb-2">{label}</label>
    {children}
    {hint && <p className="text-[11px] text-[#4A4A52] mt-1">{hint}</p>}
  </div>
);

const inputCls =
  "w-full bg-[#050505] border border-[#1F1F22] focus:border-[#3377FF] focus:ring-1 focus:ring-[#3377FF] outline-none rounded-md px-3 h-10 text-sm font-mono";

const NewCampaign = () => {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    platform: "facebook",
    impressions: "",
    clicks: "",
    conversions: "",
    spend: "",
    revenue: "",
    start_date: "",
    end_date: "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/campaigns", {
        name: form.name,
        platform: form.platform,
        impressions: Number(form.impressions || 0),
        clicks: Number(form.clicks || 0),
        conversions: Number(form.conversions || 0),
        spend: Number(form.spend || 0),
        revenue: Number(form.revenue || 0),
        start_date: form.start_date,
        end_date: form.end_date,
      });
      toast.success("Campaign added");
      nav("/campaigns");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Failed to add campaign");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto" data-testid="new-campaign-page">
      <button
        onClick={() => nav(-1)}
        className="text-[#8B8B93] hover:text-white text-sm flex items-center gap-1 mb-6"
        data-testid="back-btn"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <h1 className="font-display text-4xl font-bold tracking-tight">New campaign</h1>
      <p className="text-sm text-[#8B8B93] mt-1">Manually input metrics for a single campaign.</p>

      <form
        onSubmit={submit}
        className="mt-8 border border-[#1F1F22] bg-[#0F0F11] rounded-md p-6 space-y-5"
        data-testid="campaign-form"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field label="Campaign name">
            <input
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              data-testid="input-name"
              className={inputCls.replace("font-mono", "")}
              placeholder="Spring Promo - US"
            />
          </Field>
          <Field label="Platform">
            <select
              value={form.platform}
              onChange={(e) => set("platform", e.target.value)}
              data-testid="input-platform"
              className={inputCls.replace("font-mono", "")}
            >
              {platforms.map((p) => (
                <option key={p.v} value={p.v}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Impressions">
            <input
              required
              type="number"
              min="0"
              value={form.impressions}
              onChange={(e) => set("impressions", e.target.value)}
              data-testid="input-impressions"
              className={inputCls}
              placeholder="100000"
            />
          </Field>
          <Field label="Clicks">
            <input
              required
              type="number"
              min="0"
              value={form.clicks}
              onChange={(e) => set("clicks", e.target.value)}
              data-testid="input-clicks"
              className={inputCls}
              placeholder="2500"
            />
          </Field>
          <Field label="Conversions">
            <input
              required
              type="number"
              min="0"
              value={form.conversions}
              onChange={(e) => set("conversions", e.target.value)}
              data-testid="input-conversions"
              className={inputCls}
              placeholder="120"
            />
          </Field>
          <Field label="Spend (USD)">
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.spend}
              onChange={(e) => set("spend", e.target.value)}
              data-testid="input-spend"
              className={inputCls}
              placeholder="1500.00"
            />
          </Field>
          <Field label="Revenue (USD)" hint="Used to compute ROAS. Leave 0 if unknown.">
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.revenue}
              onChange={(e) => set("revenue", e.target.value)}
              data-testid="input-revenue"
              className={inputCls}
              placeholder="4200.00"
            />
          </Field>
          <Field label="Start date">
            <input
              required
              type="date"
              value={form.start_date}
              onChange={(e) => set("start_date", e.target.value)}
              data-testid="input-start"
              className={inputCls}
            />
          </Field>
          <Field label="End date">
            <input
              required
              type="date"
              value={form.end_date}
              onChange={(e) => set("end_date", e.target.value)}
              data-testid="input-end"
              className={inputCls}
            />
          </Field>
        </div>

        <div className="pt-4 border-t border-[#1F1F22] flex justify-end gap-2">
          <button
            type="button"
            onClick={() => nav("/campaigns")}
            className="border border-[#1F1F22] hover:border-[#3377FF] px-4 h-10 rounded-md text-sm transition-colors"
            data-testid="cancel-btn"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            data-testid="save-campaign-btn"
            className="bg-white text-black hover:bg-[#E0E0E0] px-4 h-10 rounded-md text-sm font-medium flex items-center gap-2 disabled:opacity-60"
          >
            <FloppyDisk size={16} weight="fill" /> {busy ? "Saving..." : "Save campaign"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewCampaign;
