import { describe, expect, it } from "vitest";
import { canAccess, centralNumbers, scoped, dispositionStatus } from "./model";
import { demoUsers, demoLeads } from "./demo";
describe("MY CONNECT access and calling rules", () => {
  it("has exactly two central organization-wide virtual numbers", () => {
    expect(centralNumbers).toHaveLength(2);
    expect(new Set(centralNumbers.map((n) => n.number)).size).toBe(2);
  });
  it("does not give employees access to recordings", () => {
    expect(canAccess("employee", "recordings")).toBe(false);
    expect(canAccess("super-admin", "recordings")).toBe(true);
  });
  it("keeps branch data separated", () => {
    const visible = scoped(demoLeads, demoUsers["branch-admin"]);
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.every((l) => l.branch === "Bengaluru")).toBe(true);
    expect(visible.some((l) => l.branch === "Mumbai")).toBe(false);
  });
  it("shows employees only their assigned leads", () => {
    const visible = scoped(demoLeads, demoUsers.employee);
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.every((l) => l.employeeId === "E004")).toBe(true);
  });
  it("limits team leaders to their team", () => {
    expect(
      scoped(
        [
          { branch: "Bengaluru", team: "Growth" },
          { branch: "Bengaluru", team: "Sales" },
        ],
        demoUsers["team-leader"],
      ),
    ).toEqual([{ branch: "Bengaluru", team: "Growth" }]);
  });
  it("updates lead status after conversion", () => {
    expect(dispositionStatus("Converted")).toBe("Converted");
  });
  it("updates lead status when a follow-up is required", () => {
    expect(dispositionStatus("Follow-up Required")).toBe("Follow-up");
  });
});
