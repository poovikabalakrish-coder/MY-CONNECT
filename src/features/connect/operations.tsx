import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Phone,
  PhoneOff,
  PhoneIncoming,
  Delete,
  LoaderCircle,
  Clock3,
  CheckCircle2,
  Lock,
  Download,
  AudioLines,
  PhoneCall,
  Save,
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
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useConnect } from "./store";
import { apiConfigured, request } from "@/services/api";
import { DataTable, Person, Avatar, Status, Combo, Empty, downloadCsv } from "./common";
import {
  centralNumbers,
  formatDuration,
  permissions,
  pageTitles,
  roleLabels,
  type Call,
  type Role,
} from "./model";
import { getEmployeeAvatar, getCallerAvatar } from "./media";
const outcomes = ["Interested", "Not Interested", "Follow-up Required", "Converted"];
const waveformBars = [0.45, 0.85, 0.6, 1, 0.72, 0.92, 0.55, 0.8, 0.48];
export function Calls({ search = "" }: { search?: string }) {
  const { user, leads, calls, startCall, endCall, disposition } = useConnect();
  const initial = leads.find((l) => l.name === search) ?? leads[0];
  const [lead, setLead] = useState(search ? (initial?.id ?? "manual") : "manual");
  const [phone, setPhone] = useState(search && initial ? initial.phone : "");
  const [active, setActive] = useState<Call | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [status, setStatus] = useState("Idle");
  const [busy, setBusy] = useState(false);
  const [ended, setEnded] = useState<Call | null>(null);
  const [outcome, setOutcome] = useState("Interested");
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [incoming, setIncoming] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timers = [
      window.setTimeout(() => setStatus("Ringing…"), 700),
      window.setTimeout(() => setStatus("Connected"), 2200),
    ];
    const interval = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(interval);
    };
  }, [active]);
  useEffect(() => {
    const t = window.setTimeout(() => setIncoming(true), 3500);
    return () => clearTimeout(t);
  }, []);
  const selected = leads.find((l) => l.id === lead);
  const begin = async (type = "Outgoing", override?: string) => {
    const target = override ?? phone;
    if (!/^[+\d][\d\s-]{6,}$/.test(target)) {
      toast.error("Enter a valid phone number");
      return;
    }
    setBusy(true);
    try {
      const call = await startCall(
        override ? leads.find((l) => l.phone === override) : selected,
        target,
        type,
      );
      setActive(call);
      setSeconds(0);
      setStatus(type === "Incoming" ? "Connected" : "Dialing…");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to start call");
    } finally {
      setBusy(false);
    }
  };
  const finish = async () => {
    if (!active) return;
    setBusy(true);
    try {
      const result = await endCall(active, seconds);
      setEnded(result);
      setActive(null);
      setStatus("Idle");
    } catch {
      toast.error("Unable to end the call. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const saveDisposition = async () => {
    if (!ended) return;
    setBusy(true);
    try {
      await disposition(ended, outcome, notes, followUp);
      toast.success("Call details saved");
      setEnded(null);
      setNotes("");
      setFollowUp("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to save call details");
    } finally {
      setBusy(false);
    }
  };
  const incomingLead = leads[1];
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Calling activity</h1>
          <p>Every conversation is a step forward.</p>
        </div>
        <Button
          variant="outline"
          onClick={() =>
            downloadCsv(
              "my-connect-call-history.csv",
              calls.map((c) => ({ ...c })),
            )
          }
        >
          <Download />
          Export history
        </Button>
      </div>
      {incoming && !active && (
        <div className="incoming-banner">
          <div className="flex items-center gap-3">
            <Avatar
              name={incomingLead?.name ?? "Customer"}
              src={incomingLead ? getCallerAvatar(incomingLead) : undefined}
              size="lg"
              active
            />
            <span className="activity-symbol green pulse-soft">
              <PhoneIncoming size={15} />
            </span>
            <div>
              <strong>Incoming call · {incomingLead?.name ?? "Customer"}</strong>
              <small>
                {incomingLead?.phone} · via {centralNumbers[0].number}
              </small>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIncoming(false);
                toast("Incoming call declined");
              }}
            >
              Decline
            </Button>
            <Button
              onClick={() => {
                setIncoming(false);
                if (incomingLead) void begin("Incoming", incomingLead.phone);
              }}
            >
              <Phone />
              Answer
            </Button>
          </div>
        </div>
      )}
      <div className="call-layout mb-6">
        <section className={`panel dialer ${active ? "is-active" : ""}`}>
          {active ? (
            <>
              <div className="call-participants">
                {user && (
                  <div className="call-participant">
                    <Avatar
                      name={user.name}
                      src={getEmployeeAvatar(user)}
                      size="lg"
                      active={status === "Connected"}
                    />
                    <small>{user.name}</small>
                  </div>
                )}
                <div className={`call-waveform ${status === "Connected" ? "is-live" : ""}`} aria-hidden="true">
                  {waveformBars.map((scale, idx) => (
                    <span
                      key={idx}
                      style={{
                        animationDelay: `${idx * 90}ms`,
                        height: `${Math.round(scale * 26)}px`,
                      }}
                    />
                  ))}
                </div>
                <div className="call-participant">
                  <Avatar
                    name={active.name}
                    src={getCallerAvatar({ name: active.name })}
                    size="xl"
                    active
                  />
                  <small>{active.name}</small>
                </div>
              </div>
              <h2>{active.name}</h2>
              <p>{active.phone}</p>
              <Status status={status} />
              <div className="call-timer">{formatDuration(seconds)}</div>
              <p>Calling via organization line {centralNumbers[0].number}</p>
              <Button
                variant="destructive"
                className="mt-6 h-11 px-8"
                disabled={busy}
                onClick={finish}
              >
                {busy ? <LoaderCircle className="spin" /> : <PhoneOff />}End call
              </Button>
            </>
          ) : (
            <>
              {user && (
                <div className="dialer-agent-pill">
                  <Avatar name={user.name} src={getEmployeeAvatar(user)} size="sm" />
                  <span>
                    Agent: <strong>{user.name}</strong> · {user.branch}
                  </span>
                </div>
              )}
              {selected && lead !== "manual" ? (
                <div className="mx-auto mb-5 flex justify-center">
                  <Avatar
                    name={selected.name}
                    src={getCallerAvatar(selected)}
                    size="xl"
                  />
                </div>
              ) : (
                <div className="dialer-icon">
                  <PhoneCall size={30} />
                </div>
              )}
              <h2>Start a conversation</h2>
              <p>Choose an assigned lead or dial a number.</p>
              <div className="mx-auto mt-6 max-w-[410px] text-left">
                <Combo
                  value={lead}
                  label="Select lead"
                  onChange={(v) => {
                    setLead(v);
                    const l = leads.find((x) => x.id === v);
                    if (l) setPhone(l.phone);
                  }}
                  options={[
                    { value: "manual", label: "Manual dial" },
                    ...leads.map((l) => ({ value: l.id, label: `${l.name} · ${l.phone}` })),
                  ]}
                />
              </div>
              <div className="dialer-input">
                <Input
                  aria-label="Phone number"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setLead("manual");
                  }}
                  placeholder="+91 98450 00000"
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Delete digit"
                  title="Delete digit"
                  onClick={() => setPhone((p) => p.slice(0, -1))}
                >
                  <Delete />
                </Button>
              </div>
              <div className="keypad">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "+", "0", "#"].map((k) => (
                  <Button key={k} variant="outline" onClick={() => setPhone((p) => p + k)}>
                    {k}
                  </Button>
                ))}
              </div>
              <Button className="h-11 px-10" disabled={busy} onClick={() => begin()}>
                {busy ? <LoaderCircle className="spin" /> : <Phone />}Call
              </Button>
              <p className="mt-4 text-[11px]">Simulated call · No real call will be placed</p>
            </>
          )}
        </section>
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Today's queue</h2>
              <p>Customers ready for a conversation</p>
            </div>
          </div>
          <div className="ranking-list">
            {leads.slice(0, 6).map((l, idx) => (
              <div className="ranking-row" key={l.id}>
                <Person name={l.name} subtitle={l.phone} index={idx} avatar={getCallerAvatar(l)} />
                <Button
                  className="ml-auto"
                  variant="ghost"
                  size="icon"
                  title={`Call ${l.name}`}
                  aria-label={`Call ${l.name}`}
                  disabled={Boolean(active)}
                  onClick={() => {
                    setLead(l.id);
                    setPhone(l.phone);
                  }}
                >
                  <Phone />
                </Button>
              </div>
            ))}
            {!leads.length && (
              <Empty title="Your queue is clear" description="No assigned leads right now." />
            )}
          </div>
        </section>
      </div>
      <DataTable
        rows={calls}
        columns={[
          {
            key: "name",
            label: "Customer",
            render: (c, i) => (
              <Person name={c.name} subtitle={c.phone} index={i} avatar={getCallerAvatar(c)} />
            ),
            sort: (c) => c.name,
          },
          { key: "type", label: "Type", render: (c) => c.type },
          { key: "status", label: "Status", render: (c) => <Status status={c.status} /> },
          {
            key: "duration",
            label: "Duration",
            render: (c) => formatDuration(c.duration),
            sort: (c) => c.duration,
          },
          {
            key: "employee",
            label: "Employee",
            render: (c, i) => (
              <div className="flex items-center gap-2">
                <Avatar
                  name={c.employee}
                  src={getEmployeeAvatar({ id: c.employeeId, name: c.employee })}
                  index={i}
                  size="sm"
                />
                <span>{c.employee}</span>
              </div>
            ),
          },
          { key: "outcome", label: "Outcome", render: (c) => c.outcome || "—" },
          {
            key: "date",
            label: "Date",
            render: (c) =>
              new Date(c.date).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              }),
            sort: (c) => c.date,
          },
        ]}
        searchText={(c) => `${c.name} ${c.phone} ${c.employee}`}
        filterKey={(c) => c.status}
        filterOptions={["Answered", "Missed"]}
      />
      <Dialog open={ended !== null} onOpenChange={() => {}}>
        <DialogContent
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <DialogTitle>Call disposition</DialogTitle>
          <DialogDescription>
            {ended?.name} · {formatDuration(ended?.duration ?? 0)}
          </DialogDescription>
          <div className="grid grid-cols-2 gap-2">
            {outcomes.map((o) => (
              <Button
                key={o}
                variant={outcome === o ? "default" : "outline"}
                onClick={() => setOutcome(o)}
              >
                {o}
              </Button>
            ))}
          </div>
          {outcome === "Follow-up Required" && (
            <div className="form-field">
              <label htmlFor="follow-date">Follow-up date and time *</label>
              <Input
                id="follow-date"
                type="datetime-local"
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
              />
            </div>
          )}
          <div className="form-field">
            <label htmlFor="call-notes">Call notes</label>
            <textarea
              id="call-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add a short summary of the conversation"
            />
          </div>
          <DialogFooter>
            <Button disabled={busy} onClick={saveDisposition}>
              {busy ? <LoaderCircle className="spin" /> : <Save />}Save call details
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
export function FollowUps() {
  const { leads, save } = useConnect();
  const [filter, setFilter] = useState("all");
  const due = leads
    .filter((l) => l.status === "Follow-up" || l.followUp)
    .filter((l) => filter === "all" || l.status === filter)
    .sort((a, b) => a.followUp.localeCompare(b.followUp));
  const complete = async (id: string) => {
    const lead = leads.find((l) => l.id === id);
    if (!lead) return;
    try {
      await save("leads", { ...lead, status: "Interested", followUp: "" }, true);
      toast.success("Follow-up marked as completed");
    } catch {
      toast.error("Unable to update follow-up");
    }
  };
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Follow-ups</h1>
          <p>Your scheduled conversations, all in one place.</p>
        </div>
        <Combo
          value={filter}
          onChange={setFilter}
          label="Filter follow-ups"
          options={[{ value: "all", label: "All follow-ups" }, "Follow-up", "Interested", "New"]}
          className="w-44 bg-card"
        />
      </div>
      <section className="panel followup-list">
        {due.length ? (
          due.map((l, idx) => (
            <div className="followup-row" key={l.id}>
              <div className="followup-date">
                <strong>{l.followUp ? new Date(l.followUp).getDate() : "—"}</strong>
                <small>
                  {l.followUp
                    ? new Date(l.followUp).toLocaleString("en-IN", { month: "short" })
                    : "DATE"}
                </small>
              </div>
              <Avatar name={l.name} src={getCallerAvatar(l)} index={idx} />
              <div className="followup-person">
                <strong>{l.name}</strong>
                <p>{l.notes}</p>
                <small className="flex items-center gap-1 text-muted-foreground">
                  <Clock3 size={12} />
                  {l.followUp
                    ? new Date(l.followUp).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Not scheduled"}{" "}
                  · {l.employee}
                </small>
              </div>
              <Status status={l.status} />
              <Button variant="outline" onClick={() => complete(l.id)}>
                <CheckCircle2 />
                Complete
              </Button>
              <Button asChild>
                <Link to="/$page" params={{ page: "calls" }} search={{ q: l.name }}>
                  <Phone />
                  Call
                </Link>
              </Button>
            </div>
          ))
        ) : (
          <Empty title="No follow-ups scheduled" description="You're all caught up." />
        )}
      </section>
    </main>
  );
}
export function Telephony() {
  const [recording, setRecording] = useState(true);
  const [routing, setRouting] = useState("round-robin");
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Telephony configuration</h1>
          <p>Two organization lines, shared across every branch.</p>
        </div>
        <Button
          onClick={async () => {
            try {
              if (apiConfigured)
                await request("put", "/telephony", {
                  recording_enabled: recording,
                  routing,
                  virtual_numbers: centralNumbers.map((n) => n.number),
                });
              toast.success("Telephony settings saved");
            } catch {
              toast.error("Unable to save telephony settings");
            }
          }}
        >
          <Save />
          Save settings
        </Button>
      </div>
      <div className="number-grid">
        {centralNumbers.map((n) => (
          <section className="panel number-card" key={n.id}>
            <div className="flex items-center justify-between">
              <div className="metric-icon">
                <Phone size={18} />
              </div>
              <Status status={n.status} />
            </div>
            <p className="mt-5 text-xs text-muted-foreground">
              {n.label} · {n.id}
            </p>
            <h2>{n.number}</h2>
            <p className="text-xs text-muted-foreground">{n.usage} · Shared by all branches</p>
          </section>
        ))}
      </div>
      <section className="panel p-6">
        <h2 className="mb-2 font-bold">Organization-wide settings</h2>
        <p className="mb-4 text-xs text-muted-foreground">
          These settings apply across all branches.
        </p>
        <div className="settings-band">
          <div>
            <strong>Call routing</strong>
            <p>How incoming calls reach available employees</p>
          </div>
          <Combo
            value={routing}
            label="Call routing"
            onChange={setRouting}
            options={[
              { value: "round-robin", label: "Round robin" },
              { value: "branch-first", label: "Branch first" },
              { value: "longest-idle", label: "Longest idle" },
            ]}
            className="w-40"
          />
        </div>
        <div className="settings-band">
          <div>
            <strong>Call recording</strong>
            <p>Authorized administrators can access recordings</p>
          </div>
          <Switch checked={recording} onCheckedChange={setRecording} aria-label="Call recording" />
        </div>
        <div className="settings-band">
          <div>
            <strong>Branch telephony accounts</strong>
            <p>Branches share the organization lines only</p>
          </div>
          <Status status="Not available" />
        </div>
      </section>
    </main>
  );
}
export function Permissions() {
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Roles & permissions</h1>
          <p>The right access for every role.</p>
        </div>
      </div>
      <section className="panel">
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Feature</th>
                {Object.values(roleLabels).map((r) => (
                  <th key={r}>{r}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(pageTitles) as (keyof typeof pageTitles)[]).map((page) => (
                <tr key={page}>
                  <td>{pageTitles[page]}</td>
                  {(Object.keys(roleLabels) as Role[]).map((role) => (
                    <td key={role}>
                      {permissions[role].includes(page) ? (
                        <CheckCircle2 size={16} className="text-success" aria-label="Allowed" />
                      ) : (
                        <Lock size={14} className="text-muted-foreground" aria-label="Restricted" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
export function Recordings() {
  const { calls } = useConnect();
  const [recording, setRecording] = useState<Call | null>(null);
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Call recordings</h1>
          <p>Authorized recordings for quality and training.</p>
        </div>
        <Status status="Authorized access" />
      </div>
      <DataTable
        rows={calls.filter((c) => c.status === "Answered")}
        columns={[
          {
            key: "name",
            label: "Customer",
            render: (c, i) => (
              <Person name={c.name} subtitle={c.phone} index={i} avatar={getCallerAvatar(c)} />
            ),
          },
          {
            key: "employee",
            label: "Employee",
            render: (c, i) => (
              <div className="flex items-center gap-2">
                <Avatar
                  name={c.employee}
                  src={getEmployeeAvatar({ id: c.employeeId, name: c.employee })}
                  index={i}
                  size="sm"
                />
                <span>{c.employee}</span>
              </div>
            ),
          },
          { key: "branch", label: "Branch", render: (c) => c.branch },
          { key: "duration", label: "Duration", render: (c) => formatDuration(c.duration) },
          {
            key: "actions",
            label: "Recording",
            render: (c) => (
              <Button variant="outline" size="sm" onClick={() => setRecording(c)}>
                <AudioLines />
                {c.recordingUrl ? "Listen" : "Details"}
              </Button>
            ),
          },
        ]}
        searchText={(c) => `${c.name} ${c.employee}`}
      />
      <Dialog
        open={recording !== null}
        onOpenChange={(v) => {
          if (!v) setRecording(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{recording?.name} · Call recording</DialogTitle>
          <DialogDescription>
            {recording?.employee} · {formatDuration(recording?.duration ?? 0)}
          </DialogDescription>
          {recording?.recordingUrl ? (
            <audio controls src={recording.recordingUrl} className="w-full" />
          ) : (
            <Empty
              title="No recording available"
              description="Simulated calls do not produce audio recordings."
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRecording(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
