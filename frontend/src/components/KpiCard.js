const KpiCard = ({ label, value, suffix = "", testid, accent = false }) => {
  return (
    <div
      data-testid={testid}
      className={`border bg-[#0F0F11] rounded-md p-6 transition-all duration-200 hover:bg-[#1A1A1D] ${
        accent ? "border-[#3377FF]/40" : "border-[#1F1F22] hover:border-[#3377FF]/40"
      }`}
    >
      <div className="text-xs uppercase tracking-wider text-[#8B8B93]">{label}</div>
      <div className="mt-3 font-mono text-3xl font-medium text-white tabular-nums">
        {value}
        <span className="text-[#8B8B93] text-xl ml-0.5">{suffix}</span>
      </div>
    </div>
  );
};

export default KpiCard;
