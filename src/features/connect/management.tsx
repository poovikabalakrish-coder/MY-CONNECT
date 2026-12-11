import { useState, useRef, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Plus,
  Download,
  Upload,
  Pencil,
  Phone,
  UserRoundPlus,
  Eye,
  MapPin,
  Users,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useConnect } from "./store";
import {
  DataTable,
  Combo,
  Person,
  Avatar,
  Status,
  downloadCsv,
  Loading,
  type Column,
} from "./common";
import { pageTitles, type Lead, type Branch, type Employee, type Team } from "./model";
import { getBranchImage, getEmployeeAvatar, getCallerAvatar } from "./media";
type Entity = "branches" | "employees" | "teams" | "leads";
type Field = { key: string; label: string; type?: string; required?: boolean; options?: string[] };
export function Management({
  entity,
  crm = false,
  search = "",
}: {
  entity: Entity;
  crm?: boolean;
  search?: string;
}) {
  const store = useConnect();
  const {
    user,
    branches,
    employees,
    teams,
    leads,
    save,
    assign,
    importLeads,
    loading,
    error,
    refresh,
  } = store;
  const [form, setForm] = useState<Record<string, unknown> | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<Lead | null>(null);
  const [branchDetail, setBranchDetail] = useState<Branch | null>(null);
  const [assignment, setAssignment] = useState<Lead | null>(null);
  const [assignee, setAssignee] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  if (!user) return null;
  const manager = ["super-admin", "branch-admin"].includes(user.role);
  const canEdit = manager || entity === "leads";
  const newRecord = () => {
    setEditing(false);
    setForm(
      entity === "leads"
        ? {
            name: "",
            company: "",
            phone: "",
            email: "",
            source: "Website",
            employee: user.role === "employee" ? user.name : "Unassigned",
            employeeId: user.role === "employee" ? user.id : "",
            branch: user.branch,
            team: user.team,
            status: "New",
            followUp: "",
            notes: "",
          }
        : entity === "branches"
          ? {
              name: "",
              city: "",
              manager: "",
              employees: 0,
              leads: 0,
              conversion: 0,
              status: "Active",
            }
          : entity === "employees"
            ? {
                name: "",
                email: "",
                phone: "",
                branch: user.branch,
                team: user.team,
                role: "Employee",
                calls: 0,
                conversions: 0,
                status: "Active",
              }
            : { name: "", leader: "", branch: user.branch, members: 0, status: "Active" },
    );
  };
  const edit = (row: Lead | Branch | Employee | Team) => {
    setEditing(true);
    setForm({ ...row });
  };
  const fields: Field[] =
    entity === "branches"
      ? [
          { key: "name", label: "Branch name", required: true },
          { key: "city", label: "State / city", required: true },
          { key: "manager", label: "Branch administrator", required: true },
          { key: "status", label: "Status", options: ["Active", "Inactive"] },
        ]
      : entity === "employees"
        ? [
            { key: "name", label: "Full name", required: true },
            { key: "email", label: "Email address", type: "email", required: true },
            { key: "phone", label: "Phone number", type: "tel", required: true },
            {
              key: "branch",
              label: "Branch",
              options: branches.length ? branches.map((b) => b.name) : [user.branch],
            },
            {
              key: "team",
              label: "Team",
              options: teams.length ? [...new Set(teams.map((t) => t.name))] : [user.team],
            },
            { key: "role", label: "Role", options: ["Employee", "Team Leader", "Branch Admin"] },
            { key: "status", label: "Status", options: ["Active", "Inactive"] },
          ]
        : entity === "teams"
          ? [
              { key: "name", label: "Team name", required: true },
              {
                key: "leader",
                label: "Team leader",
                options: employees.length ? employees.map((e) => e.name) : [user.name],
              },
              {
                key: "branch",
                label: "Branch",
                options: branches.length ? branches.map((b) => b.name) : [user.branch],
              },
              { key: "members", label: "Team size", type: "number" },
              { key: "status", label: "Status", options: ["Active", "Inactive"] },
            ]
          : [
              { key: "name", label: "Customer name", required: true },
              { key: "company", label: "Company" },
              { key: "phone", label: "Phone number", type: "tel", required: true },
              { key: "email", label: "Email address", type: "email" },
              {
                key: "source",
                label: "Lead source",
                options: ["Website", "Referral", "Facebook Ads", "CSV Import", "Manual"],
              },
              {
                key: "branch",
                label: "Branch",
                options: branches.length ? branches.map((b) => b.name) : [user.branch],
              },
              {
                key: "status",
                label: "Status",
                options: ["New", "Interested", "Follow-up", "Converted", "Not interested"],
              },
              { key: "followUp", label: "Follow-up date", type: "datetime-local" },
            ];
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      await save(entity, form, editing);
      toast.success(
        `${entity === "leads" ? "Lead" : entity.slice(0, -1).replace(/^./, (c) => c.toUpperCase())} ${editing ? "updated" : "added"} successfully`,
      );
      setForm(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to save. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const XLSX = await import("xlsx");
      const book = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const name = book.SheetNames[0];
      if (!name || !book.Sheets[name]) throw new Error("The spreadsheet is empty.");
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(book.Sheets[name]);
      const normalized = rows.map((r) =>
        Object.fromEntries(
          Object.entries(r).map(([key, value]) => [
            key.toLowerCase().trim().replaceAll(" ", "_"),
            value,
          ]),
        ),
      );
      const count = await importLeads(normalized);
      if (!count) throw new Error("Include name and phone columns in your spreadsheet.");
      toast.success(`${count} leads imported successfully`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed. Please check the file.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  const leadColumns: Column<Lead>[] = [
    {
      key: "name",
      label: "Customer",
      render: (l, i) => (
        <Person
          name={l.name}
          subtitle={l.company || l.id}
          index={i}
          avatar={getCallerAvatar(l)}
        />
      ),
      sort: (l) => l.name,
    },
    {
      key: "phone",
      label: "Phone & email",
      render: (l) => (
        <div>
          <div>{l.phone}</div>
          <small className="text-muted-foreground text-[9px]">{l.email}</small>
        </div>
      ),
    },
    { key: "source", label: "Source", render: (l) => l.source, sort: (l) => l.source },
    {
      key: "employee",
      label: "Assigned to",
      render: (l) => (
        <div>
          {l.employee}
          <div className="text-muted-foreground text-[9px] mt-1">{l.branch}</div>
        </div>
      ),
      sort: (l) => l.employee,
    },
    { key: "status", label: "Status", render: (l) => <Status status={l.status} /> },
    {
      key: "followUp",
      label: "Follow-up",
      render: (l) =>
        l.followUp
          ? new Date(l.followUp).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
          : "—",
      sort: (l) => l.followUp,
    },
    {
      key: "actions",
      label: "Actions",
      render: (l) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground"
            aria-label={`View ${l.name}`}
            title="View customer"
            onClick={() => setDetail(l)}
          >
            <Eye />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-primary"
            asChild
            title="Call customer"
          >
            <Link to="/$page" params={{ page: "calls" }} search={{ q: l.name }}>
              <Phone />
            </Link>
          </Button>
          {canEdit && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground"
              aria-label={`Edit ${l.name}`}
              title="Edit lead"
              onClick={() => edit(l)}
            >
              <Pencil />
            </Button>
          )}
          {user.role !== "employee" && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground"
              aria-label={`Assign ${l.name}`}
              title="Assign lead"
              onClick={() => {
                setAssignment(l);
                setAssignee(l.employeeId || "unassigned");
              }}
            >
              <UserRoundPlus />
            </Button>
          )}
        </div>
      ),
    },
  ];
  const branchColumns: Column<Branch>[] = [
    {
      key: "name",
      label: "Branch",
      render: (b) => (
        <div className="branch-name">
          <span className="branch-thumb">
            <img src={getBranchImage(b)} alt={`${b.name} office`} />
          </span>
          <div>
            <strong>{b.name}</strong>
            <small>{b.city}</small>
          </div>
        </div>
      ),
      sort: (b) => b.name,
    },
    { key: "manager", label: "Administrator", render: (b) => b.manager },
    { key: "employees", label: "Employees", render: (b) => b.employees, sort: (b) => b.employees },
    { key: "leads", label: "Leads", render: (b) => b.leads.toLocaleString(), sort: (b) => b.leads },
    {
      key: "conversion",
      label: "Conversion rate",
      render: (b) => <span className="text-success">{b.conversion}%</span>,
      sort: (b) => b.conversion,
    },
    { key: "status", label: "Status", render: (b) => <Status status={b.status} /> },
    {
      key: "actions",
      label: "Actions",
      render: (b) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground"
            aria-label={`View ${b.name}`}
            title="View branch"
            onClick={() => setBranchDetail(b)}
          >
            <Eye />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground"
            aria-label={`Edit ${b.name}`}
            title="Edit branch"
            onClick={() => edit(b)}
          >
            <Pencil />
          </Button>
        </div>
      ),
    },
  ];
  const employeeColumns: Column<Employee>[] = [
    {
      key: "name",
      label: "Employee",
      render: (e, i) => (
        <Person
          name={e.name}
          subtitle={e.email}
          index={i}
          avatar={getEmployeeAvatar(e)}
        />
      ),
      sort: (e) => e.name,
    },
    { key: "branch", label: "Branch", render: (e) => e.branch },
    { key: "team", label: "Team", render: (e) => e.team },
    { key: "role", label: "Role", render: (e) => e.role },
    { key: "calls", label: "Calls", render: (e) => e.calls, sort: (e) => e.calls },
    {
      key: "conversions",
      label: "Conversions",
      render: (e) => <span className="text-success">{e.conversions}</span>,
      sort: (e) => e.conversions,
    },
    { key: "status", label: "Status", render: (e) => <Status status={e.status} /> },
    ...(manager
      ? [
          {
            key: "actions",
            label: "Actions",
            render: (e: Employee) => (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit ${e.name}`}
                title="Edit employee"
                onClick={() => edit(e)}
              >
                <Pencil />
              </Button>
            ),
          },
        ]
      : []),
  ];
  const teamColumns: Column<Team>[] = [
    {
      key: "name",
      label: "Team",
      render: (t) => <Person name={t.name} subtitle={t.id} />,
      sort: (t) => t.name,
    },
    { key: "leader", label: "Team leader", render: (t) => t.leader },
    { key: "branch", label: "Branch", render: (t) => t.branch },
    { key: "members", label: "Members", render: (t) => t.members, sort: (t) => t.members },
    { key: "status", label: "Status", render: (t) => <Status status={t.status} /> },
    {
      key: "actions",
      label: "Actions",
      render: (t) => (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Edit ${t.name}`}
          title="Edit team"
          onClick={() => edit(t)}
        >
          <Pencil />
        </Button>
      ),
    },
  ];
  const rows =
    entity === "branches"
      ? branches
      : entity === "employees"
        ? employees
        : entity === "teams"
          ? teams
          : leads;
  const branchEmployees = branchDetail
    ? employees.filter((e) => e.branch === branchDetail.name)
    : [];
  const branchTeams = branchDetail
    ? teams.filter((t) => t.branch === branchDetail.name)
    : [];
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>{crm ? "Customer CRM" : pageTitles[entity]}</h1>
          <p>
            {entity === "branches"
              ? "Keep every branch connected and moving forward."
              : entity === "employees"
                ? "Your people, teams, and performance in one place."
                : entity === "teams"
                  ? "Build stronger teams across your organization."
                  : crm
                    ? "A complete picture of every customer relationship."
                    : "Organize, assign, and move your leads forward."}
          </p>
        </div>
        <div className="heading-actions">
          <Button
            variant="outline"
            onClick={() =>
              downloadCsv(
                `my-connect-${entity}.csv`,
                rows.map((r) => ({ ...r })),
              )
            }
            className="text-xs"
          >
            <Download />
            Export
          </Button>
          {canEdit && (
            <Button onClick={newRecord} className="text-xs">
              <Plus />
              Add {entity === "leads" ? "lead" : entity.slice(0, -1)}
            </Button>
          )}
        </div>
      </div>
      {error && (
        <div role="alert" className="mb-4 text-destructive">
          {error}
          <Button variant="link" onClick={refresh}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      )}
      {loading ? (
        <Loading />
      ) : entity === "branches" ? (
        <>
          {branches.length > 0 && (
            <section className="branch-cards-grid mb-6" aria-label="Branch locations">
              {branches.map((b) => (
                <article className="panel branch-card" key={b.id}>
                  <button
                    type="button"
                    className="branch-card-media"
                    aria-label={`Inspect ${b.name} branch`}
                    onClick={() => setBranchDetail(b)}
                  >
                    <img src={getBranchImage(b)} alt={`${b.name} corporate office building`} />
                    <div className="branch-card-badge">
                      <Status status={b.status} />
                    </div>
                  </button>
                  <div className="branch-card-body">
                    <div className="branch-card-head">
                      <div>
                        <h3>{b.name}</h3>
                        <p>
                          <MapPin size={12} />
                          {b.city}
                        </p>
                      </div>
                      <span className="branch-rate">{b.conversion}% conv.</span>
                    </div>
                    <div className="branch-card-stats">
                      <div>
                        <small>Administrator</small>
                        <strong>{b.manager}</strong>
                      </div>
                      <div>
                        <small>Employees</small>
                        <strong>{b.employees}</strong>
                      </div>
                      <div>
                        <small>Leads</small>
                        <strong>{b.leads.toLocaleString()}</strong>
                      </div>
                    </div>
                    <div className="branch-card-footer">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs"
                        onClick={() => setBranchDetail(b)}
                      >
                        <Eye size={13} />
                        Branch details
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-muted-foreground"
                        onClick={() => edit(b)}
                      >
                        <Pencil size={13} />
                        Edit
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )}
          <DataTable
            rows={branches}
            columns={branchColumns}
            searchText={(b) => `${b.name} ${b.manager} ${b.city}`}
            filterKey={(b) => b.status}
            filterOptions={["Active", "Inactive"]}
          />
        </>
      ) : entity === "employees" ? (
        <DataTable
          rows={employees}
          columns={employeeColumns}
          searchText={(e) => `${e.name} ${e.email} ${e.branch} ${e.team}`}
          filterKey={(e) => e.status}
          filterOptions={["Active", "Inactive"]}
        />
      ) : entity === "teams" ? (
        <DataTable
          rows={teams}
          columns={teamColumns}
          searchText={(t) => `${t.name} ${t.leader} ${t.branch}`}
          filterKey={(t) => t.status}
          filterOptions={["Active", "Inactive"]}
        />
      ) : (
        <DataTable
          key={search}
          rows={leads}
          columns={leadColumns}
          searchText={(l) => `${l.name} ${l.phone} ${l.email} ${l.employee}`}
          filterKey={(l) => l.status}
          filterOptions={["New", "Interested", "Follow-up", "Converted", "Not interested"]}
          initialSearch={search}
          actions={
            manager ? (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  aria-label="Import leads file"
                  onChange={(e) => upload(e.target.files?.[0])}
                />
                <Button
                  variant="outline"
                  className="text-[11px]"
                  disabled={busy}
                  onClick={() => fileRef.current?.click()}
                >
                  {busy ? <LoaderCircle className="spin" /> : <Upload />}Import leads
                </Button>
              </>
            ) : undefined
          }
        />
      )}
      <Dialog
        open={form !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setForm(null);
        }}
      >
        <DialogContent>
          <DialogTitle>
            {editing ? "Edit" : "Add"} {entity === "leads" ? "lead" : entity.slice(0, -1)}
          </DialogTitle>
          <DialogDescription>
            {editing ? "Update the details below." : "Add a new record to your workspace."}
          </DialogDescription>
          <form onSubmit={submit}>
            <div className="form-grid">
              {fields
                .filter((f) => f.key !== "branch" || user.role === "super-admin")
                .map((f) => (
                  <div className="form-field" key={f.key}>
                    <label htmlFor={`field-${f.key}`}>
                      {f.label}
                      {f.required ? " *" : ""}
                    </label>
                    {f.options ? (
                      <Combo
                        label={f.label}
                        value={String(form?.[f.key] || f.options[0] || "")}
                        onChange={(v) => setForm((old) => ({ ...old, [f.key]: v }))}
                        options={f.options}
                      />
                    ) : (
                      <Input
                        id={`field-${f.key}`}
                        type={f.type || "text"}
                        required={f.required}
                        min={f.type === "number" ? 0 : undefined}
                        value={String(form?.[f.key] ?? "")}
                        onChange={(e) =>
                          setForm((old) => ({
                            ...old,
                            [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value,
                          }))
                        }
                      />
                    )}
                  </div>
                ))}
              {entity === "leads" && (
                <div className="form-field full">
                  <label htmlFor="field-notes">Notes</label>
                  <textarea
                    id="field-notes"
                    value={String(form?.["notes"] ?? "")}
                    onChange={(e) => setForm((old) => ({ ...old, notes: e.target.value }))}
                  />
                </div>
              )}
            </div>
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" disabled={busy} onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button disabled={busy} type="submit">
                {busy && <LoaderCircle className="spin" />}Save{" "}
                {entity === "leads" ? "lead" : entity.slice(0, -1)}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={branchDetail !== null}
        onOpenChange={(open) => {
          if (!open) setBranchDetail(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {branchDetail && (
            <>
              <div className="branch-detail-hero">
                <img
                  src={getBranchImage(branchDetail)}
                  alt={`${branchDetail.name} office building`}
                />
              </div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <DialogTitle>{branchDetail.name} Branch</DialogTitle>
                  <DialogDescription className="mt-1 flex items-center gap-1">
                    <MapPin size={12} />
                    {branchDetail.city} · {branchDetail.id}
                  </DialogDescription>
                </div>
                <Status status={branchDetail.status} />
              </div>
              <div className="detail-grid">
                <div>
                  <small>Branch administrator</small>
                  <strong>{branchDetail.manager}</strong>
                </div>
                <div>
                  <small>Active employees</small>
                  <strong>{branchDetail.employees}</strong>
                </div>
                <div>
                  <small>Assigned leads</small>
                  <strong>{branchDetail.leads.toLocaleString()}</strong>
                </div>
                <div>
                  <small>Conversion rate</small>
                  <div className="flex items-center gap-2">
                    <strong className="text-success">{branchDetail.conversion}%</strong>
                    <div className="progress-track">
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(0, branchDetail.conversion))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
              {(branchTeams.length > 0 || branchEmployees.length > 0) && (
                <div className="mt-2 rounded-md border bg-background p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Users size={13} className="text-primary" />
                    Workspace roster ({branchTeams.length} teams · {branchEmployees.length} listed)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {branchEmployees.map((emp, idx) => (
                      <div
                        key={emp.id}
                        className="flex items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-xs"
                      >
                        <Avatar
                          name={emp.name}
                          src={getEmployeeAvatar(emp)}
                          index={idx}
                          size="sm"
                        />
                        <span>{emp.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setBranchDetail(null)}>
                  Close
                </Button>
                <Button
                  onClick={() => {
                    const target = branchDetail;
                    setBranchDetail(null);
                    edit(target);
                  }}
                >
                  <Pencil />
                  Edit branch
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{detail?.name}</DialogTitle>
          <DialogDescription>{detail?.company || "Customer details"}</DialogDescription>
          {detail && (
            <>
              <Status status={detail.status} />
              <div className="detail-grid">
                {[
                  ["Phone", detail.phone],
                  ["Email", detail.email],
                  ["Lead source", detail.source],
                  ["Assigned to", detail.employee],
                  ["Branch", detail.branch],
                  [
                    "Follow-up",
                    detail.followUp ? new Date(detail.followUp).toLocaleString() : "Not scheduled",
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <small>{label}</small>
                    <strong>{value || "—"}</strong>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-md bg-muted p-3 text-xs">
                {detail.notes || "No notes yet."}
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    edit(detail);
                    setDetail(null);
                  }}
                >
                  <Pencil />
                  Edit customer
                </Button>
                <Button asChild onClick={() => setDetail(null)}>
                  <Link to="/$page" params={{ page: "calls" }} search={{ q: detail.name }}>
                    <Phone />
                    Call customer
                  </Link>
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={assignment !== null}
        onOpenChange={(open) => {
          if (!open) setAssignment(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Assign lead</DialogTitle>
          <DialogDescription>
            Choose an employee in {assignment?.branch} for {assignment?.name}.
          </DialogDescription>
          <Combo
            value={assignee || "unassigned"}
            onChange={setAssignee}
            label="Assign to employee"
            options={[
              { value: "unassigned", label: "Select employee" },
              ...employees
                .filter((e) => e.branch === assignment?.branch)
                .map((e) => ({ value: e.id, label: e.name })),
            ]}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignment(null)}>
              Cancel
            </Button>
            <Button
              disabled={assignee === "unassigned" || busy}
              onClick={async () => {
                if (!assignment) return;
                setBusy(true);
                try {
                  await assign(assignment.id, assignee);
                  setAssignment(null);
                  toast.success("Lead assigned successfully");
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Assignment failed");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Assign lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
