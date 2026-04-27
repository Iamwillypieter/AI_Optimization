export const fmtInt = (n) => (n ?? 0).toLocaleString("en-US");
export const fmtMoney = (n) =>
  `$${Number(n ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
export const fmtPct = (n) => `${Number(n ?? 0).toFixed(2)}%`;
export const fmtRoas = (n) => `${Number(n ?? 0).toFixed(2)}x`;
export const fmtNum2 = (n) => Number(n ?? 0).toFixed(2);

export const platformLabel = (p) => {
  const m = { facebook: "Facebook", google: "Google", tiktok: "TikTok" };
  return m[p?.toLowerCase?.()] || p;
};

export const platformColor = (p) => {
  const m = {
    facebook: "#3377FF",
    google: "#00C566",
    tiktok: "#8855FF",
  };
  return m[p?.toLowerCase?.()] || "#FF9900";
};
