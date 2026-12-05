export type Role = "super-admin" | "branch-admin" | "team-leader" | "employee";
export const roleLabels: Record<Role, string> = {
  "super-admin": "Super Admin",
  "branch-admin": "Branch Admin",
  "team-leader": "Team Leader",
  employee: "Employee",
};
export const pages = [
  "branches",
  "employees",
  "teams",
  "leads",
  "crm",
  "calls",
  "follow-ups",
  "analytics",
  "permissions",
  "telephony",
  "recordings",
] as const;
export type Page = (typeof pages)[number];
export const pageTitles: Record<Page, string> = {
  branches: "Branch management",
  employees: "Employees",
  teams: "Teams",
  leads: "Lead management",
  crm: "Customer CRM",
  calls: "Calling activity",
  "follow-ups": "Follow-ups",
  analytics: "Reports & analytics",
  permissions: "Roles & permissions",
  telephony: "Telephony configuration",
  recordings: "Call recordings",
};
export const permissions: Record<Role, readonly Page[]> = {
  "super-admin": pages,
  "branch-admin": [
    "employees",
    "teams",
    "leads",
    "crm",
    "calls",
    "follow-ups",
    "analytics",
    "recordings",
  ],
  "team-leader": ["employees", "leads", "crm", "calls", "follow-ups", "analytics"],
  employee: ["leads", "crm", "calls", "follow-ups"],
};
export const canAccess = (role: Role, page: Page) => permissions[role].includes(page);
export interface User {
  name: string;
  role: Role;
  branch: string;
  team: string;
  id: string;
}
export interface Lead {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  source: string;
  employee: string;
  employeeId: string;
  branch: string;
  team: string;
  status: string;
  followUp: string;
  notes: string;
}
export interface Branch {
  id: string;
  name: string;
  city: string;
  manager: string;
  employees: number;
  leads: number;
  conversion: number;
  status: string;
}
export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  branch: string;
  team: string;
  role: string;
  calls: number;
  conversions: number;
  status: string;
}
export interface Team {
  id: string;
  name: string;
  leader: string;
  branch: string;
  members: number;
  status: string;
}
export interface Call {
  id: string;
  name: string;
  phone: string;
  branch: string;
  team: string;
  employeeId: string;
  employee: string;
  type: string;
  status: string;
  duration: number;
  date: string;
  outcome: string;
  notes: string;
  recordingUrl?: string;
}
export const centralNumbers = [
  {
    id: "VN-001",
    number: "+91 80471 82001",
    label: "Primary line",
    usage: "Incoming & outgoing",
    status: "Active",
  },
  {
    id: "VN-002",
    number: "+91 80471 82002",
    label: "Secondary line",
    usage: "Incoming & outgoing",
    status: "Active",
  },
] as const;
export function scoped<
  T extends { branch: string; team?: string; employeeId?: string; id?: string },
>(rows: T[], user: User): T[] {
  if (user.role === "super-admin") return rows;
  return rows.filter(
    (row) =>
      row.branch === user.branch &&
      (user.role !== "team-leader" || row.team === user.team) &&
      (user.role !== "employee" || row.employeeId === user.id || row.id === user.id),
  );
}
export function dispositionStatus(outcome: string): string {
  return (
    (
      {
        Interested: "Interested",
        "Not Interested": "Not interested",
        "Follow-up Required": "Follow-up",
        Converted: "Converted",
      } as Record<string, string>
    )[outcome] ?? "New"
  );
}
export const initials = (name: string) =>
  name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
export const formatDuration = (seconds: number) =>
  `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
