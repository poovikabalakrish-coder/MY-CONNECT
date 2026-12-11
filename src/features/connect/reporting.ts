import type { Call } from "./model";

// Presentation summaries use existing records only, anchored to their latest date.
export function summarizeCalls(calls: Call[], period: string) {
  const dates = calls.map((call) => new Date(call.date).getTime()).filter(Number.isFinite);
  const end = new Date(dates.length ? Math.max(...dates) : 0);
  end.setHours(23, 59, 59, 999);
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  if (period === "month") start.setDate(1);
  else if (period !== "today") start.setDate(start.getDate() - 6);
  const selected = calls.filter((call) => {
    const time = new Date(call.date).getTime();
    return time >= start.getTime() && time <= end.getTime();
  });
  const answered = selected.filter((call) => call.status === "Answered").length;
  const averageDuration = Math.round(selected.reduce((sum, call) => sum + call.duration, 0) / Math.max(1, selected.length));
  const trends = [];
  for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    const next = new Date(date);
    next.setDate(next.getDate() + 1);
    const records = selected.filter((call) => {
      const time = new Date(call.date).getTime();
      return time >= date.getTime() && time < next.getTime();
    });
    trends.push({
      day: date.toLocaleDateString("en-US", period === "month" ? { day: "numeric", month: "short" } : { weekday: "short" }),
      outgoing: records.filter((call) => call.type === "Outgoing").length,
      incoming: records.filter((call) => call.type === "Incoming").length,
      conversions: records.filter((call) => call.outcome === "Converted").length,
    });
  }
  return { total: selected.length, answered, missed: selected.filter((call) => call.status === "Missed").length, averageDuration, answeredRate: selected.length ? Math.round(answered / selected.length * 100) : 0, trends };
}