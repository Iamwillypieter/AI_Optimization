import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { toast } from "sonner";
import { ArrowLeft, UploadSimple, FileCsv, CheckCircle } from "@phosphor-icons/react";

const exampleCsv = `name,platform,impressions,clicks,conversions,spend,revenue,start_date,end_date
Spring Sale - US,facebook,120000,3200,180,1800.00,5400.00,2025-03-01,2025-03-31
Brand Search,google,80000,4400,260,1200.00,7800.00,2025-03-01,2025-03-31
TikTok Awareness,tiktok,200000,1500,40,1100.00,800.00,2025-03-01,2025-03-31`;

const CSVUpload = () => {
  const nav = useNavigate();
  const fileRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const upload = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please upload a .csv file");
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await api.post("/campaigns/bulk", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(r.data);
      toast.success(`${r.data.inserted} campaigns imported`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const downloadExample = () => {
    const blob = new Blob([exampleCsv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "adscope_example.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto" data-testid="csv-upload-page">
      <button
        onClick={() => nav(-1)}
        className="text-[#8B8B93] hover:text-white text-sm flex items-center gap-1 mb-6"
        data-testid="back-btn"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <h1 className="font-display text-4xl font-bold tracking-tight">Bulk upload</h1>
      <p className="text-sm text-[#8B8B93] mt-1">
        Drop a CSV with multiple campaigns to import them in one go.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          upload(e.dataTransfer.files?.[0]);
        }}
        className={`mt-8 border-2 border-dashed rounded-md p-12 text-center transition-colors ${
          drag ? "border-[#3377FF] bg-[#0F0F11]" : "border-[#1F1F22] bg-[#0A0A0C]"
        }`}
        data-testid="drop-zone"
      >
        <UploadSimple size={36} weight="duotone" className="mx-auto text-[#3377FF]" />
        <h3 className="font-display text-xl font-bold mt-4">Drop your CSV here</h3>
        <p className="text-sm text-[#8B8B93] mt-1">or click below to browse</p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => upload(e.target.files?.[0])}
          data-testid="file-input"
        />
        <div className="mt-6 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            data-testid="browse-btn"
            className="bg-white text-black px-4 h-9 rounded-md text-sm font-medium hover:bg-[#E0E0E0] transition-colors flex items-center gap-2 disabled:opacity-60"
          >
            <FileCsv size={16} weight="fill" /> {busy ? "Uploading..." : "Choose CSV"}
          </button>
          <button
            type="button"
            onClick={downloadExample}
            data-testid="download-example-btn"
            className="border border-[#1F1F22] hover:border-[#3377FF] px-4 h-9 rounded-md text-sm transition-colors"
          >
            Download example
          </button>
        </div>
      </div>

      <div className="mt-6 border border-[#1F1F22] bg-[#0F0F11] rounded-md p-6">
        <h3 className="font-display font-bold mb-2">Required columns</h3>
        <p className="text-sm text-[#8B8B93] mb-3">
          Your CSV must contain these headers (in any order). <code className="text-[#3377FF] font-mono">revenue</code> is optional.
        </p>
        <pre className="text-xs font-mono bg-[#050505] border border-[#1F1F22] rounded-md p-4 overflow-x-auto text-[#B0B0B8]">
{`name, platform, impressions, clicks, conversions, spend,
revenue (optional), start_date (YYYY-MM-DD), end_date (YYYY-MM-DD)`}
        </pre>
      </div>

      {result && (
        <div
          className="mt-6 border border-[#1F1F22] bg-[#0F0F11] rounded-md p-6"
          data-testid="upload-result"
        >
          <div className="flex items-center gap-2 text-[#00C566]">
            <CheckCircle size={20} weight="fill" />
            <span className="font-display font-bold">Upload complete</span>
          </div>
          <p className="mt-2 text-sm">
            <span className="font-mono text-white">{result.inserted}</span>{" "}
            <span className="text-[#8B8B93]">campaigns imported.</span>
          </p>
          {result.errors?.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-[#FFCC00]">
                {result.errors.length} row(s) had issues:
              </p>
              <ul className="mt-1 text-xs text-[#8B8B93] font-mono space-y-1 max-h-40 overflow-y-auto">
                {result.errors.map((er, i) => (
                  <li key={i}>• {er}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4">
            <button
              onClick={() => nav("/campaigns")}
              className="bg-[#3377FF] hover:bg-[#5588FF] text-white px-4 h-9 rounded-md text-sm font-medium"
              data-testid="goto-campaigns-btn"
            >
              View campaigns →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CSVUpload;
