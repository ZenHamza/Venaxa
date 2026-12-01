const amount = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatAmount = (value: number) => amount.format(value);

/** Formats an ISO `YYYY-MM-DD` date as "19 Nov 2026" without timezone drift. */
export const formatDate = (iso: string) => shortDate.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

export const formatBytes = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export const todayIso = () => new Date().toISOString().slice(0, 10);
