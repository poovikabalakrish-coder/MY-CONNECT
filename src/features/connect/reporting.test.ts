import { describe, expect, it } from "vitest";
import { summarizeCalls } from "./reporting";
import type { Call } from "./model";

const base: Call = { id: "1", name: "Customer", phone: "+919999999999", branch: "Chennai", team: "Sales", employeeId: "E1", employee: "Alex", type: "Outgoing", status: "Answered", duration: 60, date: "2026-12-05T10:00:00", outcome: "Converted", notes: "" };
const calls = [base, { ...base, id: "2", type: "Incoming", duration: 120, outcome: "Interested" }, { ...base, id: "3", status: "Missed", duration: 0, outcome: "" }];
describe("record-based dashboard summaries", () => {
  it("counts actual calls, connected calls and average duration", () => {
    const summary = summarizeCalls(calls, "week");
    expect(summary.total).toBe(3);
    expect(summary.answered).toBe(2);
    expect(summary.missed).toBe(1);
    expect(summary.averageDuration).toBe(60);
    expect(summary.answeredRate).toBe(67);
  });
  it("charts only recorded activity without invented daily values", () => {
    const summary = summarizeCalls(calls, "week");
    expect(summary.trends.reduce((sum, day) => sum + day.outgoing, 0)).toBe(2);
    expect(summary.trends.reduce((sum, day) => sum + day.incoming, 0)).toBe(1);
    expect(summary.trends.reduce((sum, day) => sum + day.conversions, 0)).toBe(1);
  });
  it("keeps empty data empty", () => {
    const summary = summarizeCalls([], "today");
    expect(summary.total).toBe(0);
    expect(summary.averageDuration).toBe(0);
    expect(summary.trends.every((day) => day.outgoing === 0 && day.incoming === 0)).toBe(true);
  });
  it("applies the selected report period to existing dates", () => {
    const records = [...calls, { ...base, id: "4", date: "2026-12-01T10:00:00" }];
    expect(summarizeCalls(records, "today").total).toBe(3);
    expect(summarizeCalls(records, "month").total).toBe(4);
  });
});