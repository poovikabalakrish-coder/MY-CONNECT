import { createContext, useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { apiConfigured, request, setApiToken } from "@/services/api";
import { demoUsers, demoBranches, demoEmployees, demoTeams, demoLeads, demoCalls } from "./demo";
import {
  canAccess,
  scoped,
  dispositionStatus,
  type User,
  type Role,
  type Branch,
  type Employee,
  type Team,
  type Lead,
  type Call,
} from "./model";
interface LoginResponse {
  token: string;
  user: User;
}
interface Store {
  user: User | null;
  changeRole: (role: Role) => void;
  login: (email: string, password: string, role: Role) => Promise<void>;
  logout: () => Promise<void>;
  branches: Branch[];
  employees: Employee[];
  teams: Team[];
  leads: Lead[];
  calls: Call[];
  save: (
    entity: "branches" | "employees" | "teams" | "leads",
    row: Record<string, unknown>,
    editing: boolean,
  ) => Promise<void>;
  assign: (id: string, employeeId: string) => Promise<void>;
  startCall: (lead: Lead | undefined, phone: string, type?: string) => Promise<Call>;
  endCall: (call: Call, duration: number) => Promise<Call>;
  disposition: (call: Call, outcome: string, notes: string, followUp: string) => Promise<void>;
  refresh: () => Promise<void>;
  loading: boolean;
  error: string;
  importLeads: (rows: Record<string, unknown>[]) => Promise<number>;
}
const StoreContext = createContext<Store | null>(null);
export function ConnectProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(apiConfigured ? null : demoUsers["super-admin"]);
  const [branches, setBranches] = useState<Branch[]>(apiConfigured ? [] : demoBranches);
  const [employees, setEmployees] = useState<Employee[]>(apiConfigured ? [] : demoEmployees);
  const [teams, setTeams] = useState<Team[]>(apiConfigured ? [] : demoTeams);
  const [leads, setLeads] = useState<Lead[]>(apiConfigured ? [] : demoLeads);
  const [calls, setCalls] = useState<Call[]>(apiConfigured ? [] : demoCalls);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const refreshFor = async (account: User) => {
    if (!apiConfigured) return;
    setLoading(true);
    setError("");
    try {
      const [l, c, e, t, b, followUps] = await Promise.all([
        request<Lead[]>("get", "/leads"),
        request<Call[]>("get", "/calls"),
        canAccess(account.role, "employees")
          ? request<Employee[]>("get", "/employees")
          : Promise.resolve([]),
        canAccess(account.role, "teams") ? request<Team[]>("get", "/teams") : Promise.resolve([]),
        account.role === "super-admin"
          ? request<Branch[]>("get", "/branches")
          : Promise.resolve([]),
        request<Lead[]>("get", "/follow-ups"),
        request("get", "/dashboard"),
      ]);
      setLeads(
        l.map((lead) => {
          const followUp = followUps.find((f) => f.id === lead.id);
          return followUp ? { ...lead, followUp: followUp.followUp } : lead;
        }),
      );
      setCalls(c);
      setEmployees(e);
      setTeams(t);
      setBranches(b);
    } catch {
      setError("Unable to load workspace data. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };
  const login = async (email: string, password: string, role: Role) => {
    if (!apiConfigured) {
      setUser(demoUsers[role]);
      return;
    }
    const result = await request<LoginResponse>("post", "/login", { email, password });
    setApiToken(result.token);
    const verified = await request<User>("get", "/me");
    setUser(verified);
    await refreshFor(verified);
  };
  const logout = async () => {
    if (apiConfigured) await request("post", "/logout");
    setApiToken(null);
    setUser(null);
  };
  const changeRole = (role: Role) => {
    if (!apiConfigured) setUser(demoUsers[role]);
  };
  const save: Store["save"] = async (entity, row, editing) => {
    if (!user || !canAccess(user.role, entity))
      throw new Error("You do not have permission to manage these records.");
    if ((user.role === "employee" || user.role === "team-leader") && entity !== "leads")
      throw new Error("Only administrators can edit this record.");
    const id = String(row["id"] || `${entity.slice(0, 2).toUpperCase()}-${Date.now()}`);
    const payload = { ...row, id, ...(user.role !== "super-admin" ? { branch: user.branch } : {}) };
    const saved = apiConfigured
      ? await request<Record<string, unknown>>(
          editing ? "put" : "post",
          `/${entity}${editing ? `/${id}` : ""}`,
          payload,
        )
      : payload;
    const upsert = <T extends { id: string }>(old: T[], item: T) =>
      editing ? old.map((r) => (r.id === id ? item : r)) : [item, ...old];
    if (entity === "leads") setLeads((old) => upsert(old, saved as unknown as Lead));
    if (entity === "employees") setEmployees((old) => upsert(old, saved as unknown as Employee));
    if (entity === "branches") setBranches((old) => upsert(old, saved as unknown as Branch));
    if (entity === "teams") setTeams((old) => upsert(old, saved as unknown as Team));
  };
  const assign = async (id: string, employeeId: string) => {
    if (!user || user.role === "employee") throw new Error("Assignment requires a manager.");
    const employee = scoped(employees, user).find((e) => e.id === employeeId);
    const lead = scoped(leads, user).find((l) => l.id === id);
    if (!employee || !lead || employee.branch !== lead.branch)
      throw new Error("Choose an employee from the same branch.");
    if (apiConfigured) await request("post", `/leads/${id}/assign`, { employee_id: employeeId });
    setLeads((old) =>
      old.map((l) =>
        l.id === id ? { ...l, employee: employee.name, employeeId, team: employee.team } : l,
      ),
    );
  };
  const startCall = async (
    lead: Lead | undefined,
    phone: string,
    type = "Outgoing",
  ): Promise<Call> => {
    if (!user) throw new Error("Sign in before starting a call.");
    if (lead && !scoped(leads, user).some((l) => l.id === lead.id))
      throw new Error("This lead is outside your workspace.");
    const call: Call = {
      id: `CL-${Date.now()}`,
      name: lead?.name ?? "Manual call",
      phone,
      branch: user.branch,
      team: user.team,
      employeeId: user.id,
      employee: user.name,
      type,
      status: "Answered",
      duration: 0,
      date: new Date().toISOString(),
      outcome: "",
      notes: "",
    };
    if (apiConfigured)
      return request<Call>("post", "/calls/start", {
        lead_id: lead?.id,
        phone,
        type,
        simulated: true,
      });
    return call;
  };
  const endCall = async (call: Call, duration: number): Promise<Call> => {
    const ended = { ...call, duration };
    if (apiConfigured)
      await request("post", `/calls/${call.id}/end`, { duration, simulated: true });
    return ended;
  };
  const disposition = async (call: Call, outcome: string, notes: string, followUp: string) => {
    if (outcome === "Follow-up Required" && !followUp)
      throw new Error("Select a follow-up date and time.");
    if (apiConfigured)
      await request("post", `/calls/${call.id}/disposition`, {
        outcome,
        notes,
        follow_up_date: followUp,
      });
    setCalls((old) => [{ ...call, outcome, notes }, ...old.filter((c) => c.id !== call.id)]);
    setLeads((old) =>
      old.map((l) =>
        l.phone === call.phone
          ? { ...l, status: dispositionStatus(outcome), notes, followUp: followUp || l.followUp }
          : l,
      ),
    );
  };
  const importLeads = async (rows: Record<string, unknown>[]) => {
    if (!user || !["super-admin", "branch-admin"].includes(user.role))
      throw new Error("Only administrators can import leads.");
    let count = 0;
    for (const row of rows) {
      if (!row["name"] || !row["phone"]) continue;
      await save(
        "leads",
        {
          company: "",
          email: "",
          source: "CSV Import",
          employee: "Unassigned",
          employeeId: "",
          branch: user.branch,
          team: user.team,
          status: "New",
          followUp: "",
          notes: "",
          ...row,
        },
        false,
      );
      count++;
    }
    return count;
  };
  const value: Store = {
    user,
    changeRole,
    login,
    logout,
    branches:
      user?.role === "super-admin" ? branches : branches.filter((b) => b.name === user?.branch),
    employees: user ? scoped(employees, user) : [],
    teams: user
      ? user.role === "super-admin"
        ? teams
        : teams.filter(
            (t) =>
              t.branch === user.branch && (user.role !== "team-leader" || t.name === user.team),
          )
      : [],
    leads: user ? scoped(leads, user) : [],
    calls: user ? scoped(calls, user) : [],
    save,
    assign,
    startCall,
    endCall,
    disposition,
    refresh: async () => {
      if (user) {
        await refreshFor(user);
        if (!apiConfigured) toast.success("Workspace is up to date");
      }
    },
    loading,
    error,
    importLeads,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
export function useConnect() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("ConnectProvider is required");
  return store;
}
