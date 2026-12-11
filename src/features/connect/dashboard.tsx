import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {

  Users,
  ListFilter,
  Phone,
  ArrowUpRight,
  Download,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  TrendingUp,
  PhoneIncoming,
  PhoneOutgoing,
  Clock3,
  Target,
  Plus,
  CheckCheck,
  RefreshCw,
  Activity,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Button } from "@/components/ui/button";
import { useConnect } from "./store";
import { Person, Status, Combo, Avatar, AnimatedMetric, downloadCsv, Loading } from "./common";
import { getBranchImage, getEmployeeAvatar, getCallerAvatar } from "./media";
import { summarizeCalls } from "./reporting";
import { formatDuration } from "./model";
import officePhoto from "@/assets/connect-office.jpg.asset.json";
import { apiConfigured } from "@/services/api";
const chartColors = ["var(--success)", "var(--primary)", "var(--chart-incoming)", "var(--warning)"];
export function Dashboard({ analytics = false }: { analytics?: boolean }) {
  const { user, branches, employees, leads, calls, loading, error, refresh } = useConnect();
  const [period, setPeriod] = useState("week");
  const [branch, setBranch] = useState("all");
  if (!user) return null;
  const organization = user.role === "super-admin";
  const employee = user.role === "employee";
  const scopedLeads = branch === "all" ? leads : leads.filter((l) => l.branch === branch);
  const scopedCalls = branch === "all" ? calls : calls.filter((c) => c.branch === branch);
  const scopedEmployees =
    branch === "all" ? employees : employees.filter((e) => e.branch === branch);
  const report = summarizeCalls(scopedCalls, period);
  const totalLeads = scopedLeads.length;
  const totalCalls = report.total;
  const stats = employee
    ? [
        { label: "Assigned leads", value: scopedLeads.length.toLocaleString(), icon: ListFilter, color: "" },
        { label: "Calls made", value: scopedCalls.filter((c) => c.type === "Outgoing").length.toLocaleString(), icon: Phone, color: "green" },
        { label: "Conversions", value: scopedLeads.filter((l) => l.status === "Converted").length.toLocaleString(), icon: Target, color: "amber" },
        { label: "Pending follow-ups", value: scopedLeads.filter((l) => l.status === "Follow-up").length.toLocaleString(), icon: CalendarDays, color: "" },
      ]
    : [
        { label: "Total calls", value: totalCalls.toLocaleString(), icon: Phone, color: "green" },
        { label: "Connected calls", value: report.answered.toLocaleString(), icon: PhoneIncoming, color: "amber" },
        { label: "Successful conversions", value: scopedLeads.filter((l) => l.status === "Converted").length.toLocaleString(), icon: Target, color: "" },
        { label: "Avg. call duration", value: formatDuration(report.averageDuration), icon: Clock3, color: "green" },
      ];
  const donut = [
    { name: "New leads", value: scopedLeads.filter((l) => l.status === "New").length },
    { name: "In progress", value: scopedLeads.filter((l) => ["Interested", "Not interested"].includes(l.status)).length },
    { name: "Converted", value: scopedLeads.filter((l) => l.status === "Converted").length },
    { name: "Follow-up", value: scopedLeads.filter((l) => l.status === "Follow-up").length },
  ];
  const trendData = report.trends;
  const upcoming = scopedLeads.filter((l) => l.status === "Follow-up" || l.followUp).sort((a, b) => a.followUp.localeCompare(b.followUp)).slice(0, 3);
  const exportReport = () =>
    downloadCsv(
      "my-connect-report.csv",
      scopedCalls.map((c) => ({ ...c })),
    );
  return (
    <main className="content dashboard-content">
      <section className="dashboard-welcome">
        <img src={officePhoto.url} alt="Modern glass office architecture" onError={(e) => { e.currentTarget.src = "/images/branches/pune.jpg"; }} />
      <div className="page-heading">
        <div>
          <span className="welcome-label">{analytics ? "Business performance" : organization ? "Organization workspace" : `${user.branch} workspace`}</span>
          <h1>{analytics ? "Reports & analytics" : `Welcome back, ${user.name.split(" ")[0]}.`}</h1>
          <p>{analytics ? "Call activity and customer outcomes across your workspace." : "Here’s what’s happening with your business today."}</p>
        </div>
        <div className="heading-actions">
          <Combo
            value={period}
            onChange={setPeriod}
            options={[
              { value: "today", label: "Today" },
              { value: "week", label: "This week" },
              { value: "month", label: "This month" },
            ]}
            label="Report period"
            className="date-control w-48"
          />
          <Button variant="outline" className="text-[11px]" onClick={exportReport}>
            <Download size={14} />
            Export report
          </Button>
        </div>
      </div>
      </section>
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between rounded-md border border-destructive bg-card p-4 text-destructive"
        >
          <span>{error}</span>
          <Button variant="outline" onClick={refresh}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      )}
      {loading ? (
        <Loading />
      ) : (
        <>
          <div className="metrics-grid">
            {stats.map((s) => (
              <div className="metric-card" key={s.label}>
                <div className="metric-top">
                  <p>{s.label}</p>
                  <div className={`metric-icon ${s.color}`}>
                    <s.icon size={18} />
                  </div>
                </div>
                <div className="metric-value"><AnimatedMetric value={s.value} /></div>
                <div className="metric-trend">{employee || s.label === "Successful conversions" ? "From your workspace records" : "Selected reporting period"}</div>
              </div>
            ))}
          </div>
          <div className="dashboard-grid">
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Call activity</h2>
                  <p>Incoming and outgoing calls over time</p>
                </div>
                <Combo
                  label="Chart period"
                  value={period}
                  onChange={setPeriod}
                  options={[
                    { value: "today", label: "Today" },
                    { value: "week", label: "This week" },
                    { value: "month", label: "This month" },
                  ]}
                  className="h-7 w-28 text-[10px]"
                />
              </div>
              <div className="chart-summary">
                <div>
                  <strong>{totalCalls.toLocaleString()}</strong>
                  <small>total calls</small>
                </div>
                <div className="chart-legend">
                  <span>
                    <i className="legend-dot outgoing" />
                    Outgoing
                  </span>
                  <span>
                    <i className="legend-dot incoming" />
                    Incoming
                  </span>
                </div>
              </div>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendData}
                    margin={{ top: 10, right: 10, left: -5, bottom: 0 }}
                  >
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                      dy={7}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
                      width={42}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--muted)" }}
                      contentStyle={{
                        background: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: 6,
                        fontSize: 11,
                      }}
                    />
                    <Area type="monotone" dataKey="outgoing" name="Outgoing" stroke="var(--success)" fill="var(--success-soft)" strokeWidth={2} fillOpacity={0.6} animationDuration={650} animationEasing="ease-out" />
                    <Area type="monotone" dataKey="incoming" name="Incoming" stroke="var(--primary)" fill="var(--warning-soft)" strokeWidth={2} fillOpacity={0.4} animationDuration={650} animationEasing="ease-out" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="chart-footer">
                <div>
                  <small>Answered calls</small>
                  <strong>
                    {report.answered}
                  </strong>
                  <span>{report.answeredRate}%</span>
                </div>
                <div>
                  <small>Missed calls</small>
                  <strong>
                    {report.missed}
                  </strong>
                </div>
                <div>
                  <small>Avg. call duration</small>
                  <strong>
                    {formatDuration(report.averageDuration)}
                  </strong>
                </div>
              </div>
            </section>
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Lead overview</h2>
                  <p>Your pipeline at a glance</p>
                </div>
                <Link to="/$page" params={{ page: "leads" }}>
                  View all <ChevronRight size={12} />
                </Link>
              </div>
              <div className="donut-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donut}
                      dataKey="value"
                      innerRadius={66}
                      outerRadius={86}
                      paddingAngle={3}
                      strokeWidth={0}
                      startAngle={90} animationDuration={650} animationEasing="ease-out"
                      endAngle={-270}
                    >
                      {donut.map((_, i) => (
                        <Cell key={i} fill={chartColors[i]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: 6,
                        fontSize: 11,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center">
                  <strong>{totalLeads.toLocaleString()}</strong>
                  <span>Total leads</span>
                </div>
              </div>
              <div className="conversion-legend">
                {donut.map((d, i) => (
                  <div key={d.name}>
                    <i className="legend-dot" style={{ background: chartColors[i] }} />
                    <span>{d.name}</span>
                    <strong>{d.value.toLocaleString()}</strong>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <div className="dashboard-grid">
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Recent leads</h2>
                  <p>The latest additions to your pipeline</p>
                </div>
                <Link to="/$page" params={{ page: "leads" }}>
                  View all leads <ChevronRight size={12} />
                </Link>
              </div>
              <div className="data-table-wrap mt-5">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Assigned to</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scopedLeads.slice(0, 5).map((l, i) => (
                      <tr key={l.id}>
                        <td>
                          <Person name={l.name} subtitle={l.company} index={i} avatar={getCallerAvatar(l)} />
                        </td>
                        <td>
                          {l.employee.split(" ")[0]} {l.employee.split(" ")[1]?.[0]}.
                        </td>
                        <td>
                          <Status status={l.status} />
                        </td>
                        <td>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-6 text-muted-foreground"
                            asChild
                            title={`Open ${l.name}`}
                          >
                            <Link to="/$page" params={{ page: "crm" }} search={{ q: l.name }}>
                              <ArrowUpRight size={14} />
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>{employee ? "Your next follow-ups" : "Top performers"}</h2>
                  <p>{employee ? "Scheduled customer follow-ups" : `${scopedEmployees.length} employees in your workspace`}</p>
                </div>
                {!employee && (
                  <Link to="/$page" params={{ page: "employees" }}>
                    View all <ChevronRight size={12} />
                  </Link>
                )}
              </div>
              <div className="ranking-list">
                {employee
                  ? scopedLeads
                      .filter((l) => l.status === "Follow-up")
                      .slice(0, 4)
                      .map((l) => (
                        <div className="ranking-row" key={l.id}>
                          <Avatar name={l.name} src={getCallerAvatar(l)} />
                          <div className="ranking-person">
                            <strong>{l.name}</strong>
                            <small>
                              {new Date(l.followUp).toLocaleString("en-IN", {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </small>
                          </div>
                          <Button variant="ghost" size="icon" asChild title="Call lead">
                            <Link to="/$page" params={{ page: "calls" }} search={{ q: l.name }}>
                              <Phone size={15} />
                            </Link>
                          </Button>
                        </div>
                      ))
                  : [...scopedEmployees].sort((a, b) => b.conversions - a.conversions).slice(0, 4).map((e, i) => (
                      <div className="ranking-row" key={e.id}>
                        <span className="ranking-number">{i + 1}</span>
                        <Person name={e.name} subtitle={e.branch} index={i} avatar={getEmployeeAvatar(e)} />
                        <div className="ranking-stats ml-auto">
                          <strong>
                            {e.conversions}{" "}
                            <span className="text-success text-[9px]">conversions</span>
                          </strong>
                          <small>{e.calls} calls made</small>
                        </div>
                      </div>
                    ))}
              </div>
            </section>
          </div>
          <div className="dashboard-grid">
            {organization ? (
              <section className="panel branch-performance">
                <div className="panel-header">
                  <div>
                    <h2>Branch performance</h2>
                    <p>{branches.length} branches · Results across your organization</p>
                  </div>
                  <Combo
                    value={branch}
                    onChange={setBranch}
                    label="Filter branch"
                    options={[
                      { value: "all", label: "All branches" },
                      ...branches.map((b) => b.name),
                    ]}
                    className="h-7 w-28 text-[10px]"
                  />
                </div>
                <div className="data-table-wrap mt-5">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Branch</th>
                        <th>Employees</th>
                        <th>Leads</th>
                        <th>Conversion</th>
                      </tr>
                    </thead>
                    <tbody>
                      {branches
                        .filter((b) => branch === "all" || b.name === branch)
                        .slice(0, 4)
                        .map((b) => (
                          <tr key={b.id}>
                            <td>
                              <div className="branch-name">
                                <span className="branch-thumb"><img src={getBranchImage(b)} alt={`${b.name} office`} /></span>
                                <div>
                                  <strong>{b.name}</strong>
                                  <small>{b.city}</small>
                                </div>
                              </div>
                            </td>
                            <td>{b.employees}</td>
                            <td>{b.leads.toLocaleString()}</td>
                            <td>
                              <div className="flex items-center gap-2">
                                <span>{b.conversion}%</span>
                                <div className="progress-track">
                                  <div style={{ width: `${Math.min(100, Math.max(0, b.conversion))}%` }} />
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : (
              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Conversion statistics</h2>
                    <p>Turning conversations into customers</p>
                  </div>
                  <Target size={17} className="text-primary" />
                </div>
                <div className="chart-wrap mt-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trendData}>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis
                        dataKey="day"
                        tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip />
                      <Bar
                        dataKey="conversions"
                        fill="var(--success)"
                        radius={[4, 4, 0, 0]}
                        barSize={27} animationDuration={650} animationEasing="ease-out"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
            <section className="panel live-activity">
              <div className="panel-header">
                <div>
                  <h2>Calling workspace</h2>
                  <p>What's new in your workspace</p>
                </div>
                <Activity size={15} className="text-muted-foreground" />
              </div>
              <div className="activity-list">
                {scopedCalls.slice(0, 3).map((c, i) => (
                  <div className="activity-row" key={c.id}>
                    <span className={`activity-symbol ${i === 1 ? "green" : ""}`}>
                      {c.type === "Incoming" ? (
                        <PhoneIncoming size={13} />
                      ) : (
                        <PhoneOutgoing size={13} />
                      )}
                    </span>
                    <div>
                      <p>
                        <strong>{c.employee}</strong>{" "}
                        {c.status === "Missed" ? "missed a call from" : "completed a call with"}{" "}
                        <strong>{c.name}</strong>
                      </p>
                      <small>
                        {new Date(c.date).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} · {c.branch}
                      </small>
                    </div>
                  </div>
                ))}
                <div className="activity-row">
                  <span className="activity-symbol green">
                    <CheckCheck size={13} />
                  </span>
                  <div>
                    <p>
                      <strong>
                        {scopedLeads.filter((l) => l.status === "Converted").length} leads
                      </strong>{" "}
                      successfully converted
                    </p>
                    <small>Customer relations</small>
                  </div>
                </div>
              </div>
            </section>
          </div>
          <section className="panel overview-followups">
            <div className="panel-header">
              <div><h2>Upcoming follow-ups</h2><p>Scheduled customer conversations</p></div>
              <Link to="/$page" params={{ page: "follow-ups" }}>View all <ChevronRight size={12} /></Link>
            </div>
            <div className="ranking-list">
              {upcoming.map((lead) => <div className="ranking-row" key={lead.id}>
                <span className="followup-dot"><CalendarDays size={17} /></span>
                <div className="ranking-person"><strong>{lead.name}</strong><small>{lead.followUp ? new Date(lead.followUp).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "Not scheduled"}</small></div>
                <Button variant="ghost" size="icon" asChild title={`Call ${lead.name}`}><Link to="/$page" params={{ page: "calls" }} search={{ q: lead.name }}><Phone size={15} /></Link></Button>
              </div>)}
              {!upcoming.length && <p className="text-sm text-muted-foreground">No follow-ups scheduled.</p>}
            </div>
          </section>
          {analytics && (
            <section className="panel mb-6">
              <div className="panel-header">
                <div>
                  <h2>Lead conversions</h2>
                  <p>Daily conversion trends</p>
                </div>
                <Status status="Active" />
              </div>
              <div className="chart-wrap mt-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData}>
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Bar
                      dataKey="conversions"
                      fill="var(--success)"
                      barSize={30} animationDuration={650} animationEasing="ease-out"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      )}
      <footer className="page-footer">
        <span>© 2026 MY CONNECT. All rights reserved.</span>
        <span>
          <span className="status-dot" />
          {apiConfigured ? "Organization records" : "Sample workspace · Simulated calling"}
        </span>
      </footer>
    </main>
  );
}
