// Number & date formatting helpers
export function formatNumber(n) {
  if (n === null || n === undefined || isNaN(n)) return "—";
  const num = Number(n);
  if (Math.abs(num) >= 1_000_000) return (num / 1_000_000).toFixed(2).replace(/\.?0+$/, "") + "M";
  if (Math.abs(num) >= 1_000) return (num / 1_000).toFixed(1).replace(/\.?0+$/, "") + "K";
  return num.toLocaleString("en-IN");
}

export function formatCurrency(n, currency = "INR") {
  if (n === null || n === undefined || isNaN(n)) return "—";
  const num = Number(n);
  const symbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : "";
  if (Math.abs(num) >= 10_000_000) return `${symbol}${(num / 10_000_000).toFixed(2)} Cr`;
  if (Math.abs(num) >= 100_000) return `${symbol}${(num / 100_000).toFixed(2)} L`;
  return `${symbol}${num.toLocaleString("en-IN")}`;
}

export function formatDate(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return d;
  }
}

export function formatShortDate(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  } catch {
    return d;
  }
}

export function formatRelativeTime(d) {
  if (!d) return "";
  const diff = Date.now() - new Date(d).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
