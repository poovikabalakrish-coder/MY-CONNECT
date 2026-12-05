import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Building2,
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
import { Person, Status, Combo, downloadCsv, Loading } from "./common";
import { callTrends } from "./demo";
import { apiConfigured } from "@/services/api";
const chartColors = ["var(--primary)", "var(--chart-incoming)", "var(--success)", "var(--warning)"];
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
  const useSummary = !apiConfigured && organization && branch === "all";
  const totalLeads = useSummary ? 5414 : scopedLeads.length;
  const totalCalls = useSummary
    ? period === "week"
      ? 7682
      : period === "month"
        ? 28456
        : 1256
    : scopedCalls.length;
  const stats = employee
    ? [
        { label: "Assigned leads", value: scopedLeads.length, icon: ListFilter, color: "" },
        {
          label: "Calls made",
          value: scopedCalls.filter((c) => c.type === "Outgoing").length,
          icon: Phone,
          color: "green",
        },
        {
          label: "Conversions",
          value: scopedLeads.filter((l) => l.status === "Converted").length,
          icon: Target,
          color: "violet",
        },
        {
          label: "Pending follow-ups",
          value: scopedLeads.filter((l) => l.status === "Follow-up").length,
          icon: CalendarDays,
          color: "amber",
        },
      ]
    : [
        {
          label: organization ? "Total branches" : "Team members",
          value: organization ? (branch === "all" ? branches.length : 1) : scopedEmployees.length,
          icon: organization ? Building2 : Users,
          color: "",
        },
        {
          label: organization ? "Total employees" : "Total calls",
          value: organization ? (useSummary ? 208 : scopedEmployees.length) : totalCalls,
          icon: organization ? Users : Phone,
          color: "green",
        },
        { label: "Total leads", value: totalLeads, icon: ListFilter, color: "violet" },
        {
          label: organization ? "Total calls" : "Conversions",
          value: organization
            ? totalCalls
            : scopedLeads.filter((l) => l.status === "Converted").length,
          icon: organization ? Phone : Target,
          color: "amber",
        },
      ];
  const donut = useSummary
    ? [
        { name: "New leads", value: 2346 },
        { name: "In progress", value: 1584 },
        { name: "Converted", value: 986 },
        { name: "Follow-up", value: 498 },
      ]
    : [
        { name: "New leads", value: scopedLeads.filter((l) => l.status === "New").length },
        {
          name: "In progress",
          value: scopedLeads.filter((l) => ["Interested", "Not interested"].includes(l.status))
            .length,
        },
        { name: "Converted", value: scopedLeads.filter((l) => l.status === "Converted").length },
        { name: "Follow-up", value: scopedLeads.filter((l) => l.status === "Follow-up").length },
      ];
  const trendData = callTrends.map((r, i) => ({
    ...r,
    outgoing: useSummary
      ? Number(r.outgoing) * (period === "month" ? 4 : period === "today" ? 0.16 : 1)
      : scopedCalls.filter((c) => c.type === "Outgoing").length * (i + 2),
    incoming: useSummary
      ? Number(r.incoming) * (period === "month" ? 4 : period === "today" ? 0.16 : 1)
      : scopedCalls.filter((c) => c.type === "Incoming").length * (i + 1),
  }));
  const exportReport = () =>
    downloadCsv(
      "my-connect-report.csv",
      scopedCalls.map((c) => ({ ...c })),
    );
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>
            {analytics
              ? "Reports & analytics"
              : organization
                ? "Organization overview"
                : employee
                  ? `Welcome back, ${user.name.split(" ")[0]}`
                  : user.role === "branch-admin"
                    ? `${user.branch} overview`
                    : "Team overview"}
          </h1>
          <p>
            {analytics
              ? "A closer look at every conversation and conversion."
              : organization
                ? "Here's what's happening across your organization today."
                : employee
                  ? "Your conversations, customers, and next opportunities."
                  : "Your people, leads, and performance at a glance."}
          </p>
        </div>
        <div className="heading-actions">
          <Combo
            value={period}
            onChange={setPeriod}
            options={[
              { value: "today", label: "Today · Dec 5, 2026" },
              { value: "week", label: "Nov 29 – Dec 5, 2026" },
              { value: "month", label: "December 2026" },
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
            {stats.map((s, i) => (
              <div className="metric-card" key={s.label}>
                <div className="metric-top">
                  <p>{s.label}</p>
                  <div className={`metric-icon ${s.color}`}>
                    <s.icon size={18} />
                  </div>
                </div>
                <div className="metric-value">{s.value.toLocaleString()}</div>
                <div className="metric-trend">
                  <strong>
                    <ArrowUpRight size={12} />
                    {["12.5", "8.2", "16.4", "10.8"][i]}%
                  </strong>
                  <span>vs. previous {period === "month" ? "month" : "week"}</span>
                </div>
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
                    <i className="legend-dot" />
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
                  <BarChart
                    data={trendData}
                    barSize={27}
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
                    <Bar dataKey="outgoing" name="Outgoing" stackId="a" fill="var(--primary)" />
                    <Bar
                      dataKey="incoming"
                      name="Incoming"
                      stackId="a"
                      fill="var(--chart-incoming)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="chart-footer">
                <div>
                  <small>Answered calls</small>
                  <strong>
                    {useSummary
                      ? "6,428"
                      : scopedCalls.filter((c) => c.status === "Answered").length}
                  </strong>
                  <span>83.7%</span>
                </div>
                <div>
                  <small>Missed calls</small>
                  <strong>
                    {useSummary ? "1,254" : scopedCalls.filter((c) => c.status === "Missed").length}
                  </strong>
                </div>
                <div>
                  <small>Avg. call duration</small>
                  <strong>
                    {useSummary
                      ? "4m 32s"
                      : `${Math.round(scopedCalls.reduce((sum, c) => sum + c.duration, 0) / Math.max(1, scopedCalls.length) / 60)}m`}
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
                      startAngle={90}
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
                          <Person name={l.name} subtitle={l.company} index={i} />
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
                  <p>{employee ? "Keep the conversation going" : "Leading the way this week"}</p>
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
                          <span className="avatar">{l.name[0]}</span>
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
                  : scopedEmployees.slice(0, 4).map((e, i) => (
                      <div className="ranking-row" key={e.id}>
                        <span className="ranking-number">{i + 1}</span>
                        <Person name={e.name} subtitle={e.branch} index={i} />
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
              {!employee && (
                <div className="mx-5 mb-4 mt-2 flex items-center gap-2 rounded-md bg-success-soft p-3 text-[10px] text-success">
                  <TrendingUp size={14} />
                  Team conversion rate is up 8.2% this week
                </div>
              )}
            </section>
          </div>
          <div className="dashboard-grid">
            {organization ? (
              <section className="panel branch-performance">
                <div className="panel-header">
                  <div>
                    <h2>Branch performance</h2>
                    <p>Results across your organization</p>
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
                                <Building2 size={17} />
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
                                  <div style={{ width: `${b.conversion * 2.5}%` }} />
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
                    <BarChart data={callTrends}>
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
                        barSize={27}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Recent activity</h2>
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
                        {i * 14 + 3} minutes ago · {c.branch}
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
                    <small>This week · Customer relations</small>
                  </div>
                </div>
              </div>
            </section>
          </div>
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
                  <BarChart data={callTrends}>
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Bar
                      dataKey="conversions"
                      fill="var(--success)"
                      barSize={30}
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
          Last updated just now · {apiConfigured ? "Live workspace" : "Demo data"}
        </span>
      </footer>
    </main>
  );
}
