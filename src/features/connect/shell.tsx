import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Building2,
  Users,
  ContactRound,
  ListFilter,
  Phone,
  CalendarDays,
  BarChart3,
  ShieldCheck,
  Settings2,
  Headset,
  ChevronRight,
  ChevronDown,
  Search,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  AudioLines,
  Menu,
  X,
  Globe2,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Combo, Avatar } from "./common";
import { useConnect } from "./store";
import { roleLabels, pageTitles, canAccess, type Page, type Role } from "./model";
import { getEmployeeAvatar } from "./media";
import { LoginPage } from "./login";
import { apiConfigured } from "@/services/api";
import { toast } from "sonner";
const navItems: { page: Page; label: string; icon: typeof Users; group: string }[] = [
  { page: "branches", label: "Branches", icon: Building2, group: "Workspace" },
  { page: "employees", label: "Employees", icon: Users, group: "Workspace" },
  { page: "teams", label: "Teams", icon: ContactRound, group: "Workspace" },
  { page: "leads", label: "Lead management", icon: ListFilter, group: "Customer relations" },
  { page: "crm", label: "Customer CRM", icon: ContactRound, group: "Customer relations" },
  { page: "calls", label: "Calling activity", icon: Phone, group: "Customer relations" },
  { page: "follow-ups", label: "Follow-ups", icon: CalendarDays, group: "Customer relations" },
  { page: "analytics", label: "Reports & analytics", icon: BarChart3, group: "Organization" },
  { page: "recordings", label: "Call recordings", icon: AudioLines, group: "Organization" },
  { page: "permissions", label: "Roles & permissions", icon: ShieldCheck, group: "Organization" },
  { page: "telephony", label: "Telephony settings", icon: Settings2, group: "Organization" },
];
export function Workspace({ children, page }: { children: ReactNode; page?: Page }) {
  const { user, changeRole, logout, leads, error } = useConnect();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [search, setSearch] = useState("");
  const [read, setRead] = useState(false);
  if (!user) return <LoginPage />;
  const toggle = () => {
    if (window.innerWidth <= 760) setMobile(!mobile);
    else setCollapsed(!collapsed);
  };
  const signOut = async () => {
    try {
      await logout();
      await navigate({ to: "/login" });
    } catch {
      toast.error("Unable to sign out. Please try again.");
    }
  };
  return (
    <div className={`app-shell ${collapsed ? "is-collapsed" : ""}`}>
      {mobile && <div className="fixed inset-0 z-30 bg-overlay" onClick={() => setMobile(false)} />}
      <aside
        className={`app-sidebar ${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}
      >
        <div className="brand">
          <div className="brand-mark">
            <Headset size={21} />
          </div>
          {(!collapsed || mobile) && (
            <div>
              <div className="brand-name">
                MY <span>CONNECT</span>
              </div>
              <div className="brand-caption">Enterprise ERP & CRM</div>
            </div>
          )}
        </div>
        {(!collapsed || mobile) && (
          <div className="workspace-label">
            <div className="workspace-icon">
              <Building2 size={16} />
            </div>
            <div>
              <strong>
                {user.role === "super-admin"
                  ? "Organization workspace"
                  : `${user.branch} workspace`}
              </strong>
              <small>{user.role === "super-admin" ? "All branches" : user.team + " team"}</small>
            </div>

          </div>
        )}
        <div className="flex-1 overflow-y-auto pb-4">
          <p className="nav-group-title">{collapsed && !mobile ? "" : "Workspace"}</p>
          <nav className="sidebar-nav">
            <Link
              to="/"
              className={!page ? "active" : ""}
              title="Overview"
              onClick={() => setMobile(false)}
            >
              <LayoutDashboard />
              {(!collapsed || mobile) && <span>Overview</span>}
            </Link>
            {navItems
              .filter((n) => n.group === "Workspace" && canAccess(user.role, n.page))
              .map((n) => (
                <Link
                  key={n.page}
                  to="/$page"
                  params={{ page: n.page }}
                  className={page === n.page ? "active" : ""}
                  title={n.label}
                  onClick={() => setMobile(false)}
                >
                  <n.icon />
                  {(!collapsed || mobile) && <span>{n.label}</span>}
                </Link>
              ))}
          </nav>
          {["Customer relations", "Organization"].map((group) => (
            <div className="mt-6" key={group}>
              {navItems.some((n) => n.group === group && canAccess(user.role, n.page)) && (
                <>
                  <p className="nav-group-title">{collapsed && !mobile ? "" : group}</p>
                  <nav className="sidebar-nav">
                    {navItems
                      .filter((n) => n.group === group && canAccess(user.role, n.page))
                      .map((n) => (
                        <Link
                          key={n.page}
                          to="/$page"
                          params={{ page: n.page }}
                          className={page === n.page ? "active" : ""}
                          title={n.label}
                          onClick={() => setMobile(false)}
                        >
                          <n.icon />
                          {(!collapsed || mobile) && (
                            <>
                              <span>{n.label}</span>
                              {n.page === "follow-ups" && (
                                <span className="nav-count">
                                  {leads.filter((l) => l.status === "Follow-up").length}
                                </span>
                              )}
                            </>
                          )}
                        </Link>
                      ))}
                  </nav>
                </>
              )}
            </div>
          ))}
        </div>
        <div className="sidebar-footer">
          {(!collapsed || mobile) && (
            <div className="system-status">
              <div>
                <span className="status-dot" />
                {error ? "Workspace needs attention" : apiConfigured ? "Organization workspace" : "Sample workspace"}
              </div>
              <div className="mt-2 flex items-center gap-1 opacity-70">
                <Globe2 size={10} />
                {apiConfigured ? "API configured" : "Demo workspace"}
              </div>
            </div>
          )}
          <div className="sidebar-profile">
            <Avatar name={user.name} src={getEmployeeAvatar(user)} />
            {(!collapsed || mobile) && (
              <div className="flex-1">
                <strong>{user.name}</strong>
                <small>{roleLabels[user.role]}</small>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-sidebar-foreground"
              aria-label="Sign out"
              title="Sign out"
              onClick={signOut}
            >
              <LogOut size={15} />
            </Button>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-header">
          <div className="header-left">
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground"
              aria-label="Toggle sidebar"
              title="Toggle sidebar"
              onClick={toggle}
            >
              {mobile ? <X /> : collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
            <div className="header-breadcrumb">
              <span>Workspace</span>
              <ChevronRight size={12} />
              <strong>{page ? pageTitles[page] : "Overview"}</strong>
            </div>
          </div>
          <div className="header-right">
            <form
              className="header-search"
              onSubmit={async (e) => {
                e.preventDefault();
                await navigate({ to: "/$page", params: { page: "leads" }, search: { q: search } });
              }}
            >
              <Search />
              <input
                aria-label="Search workspace"
                placeholder="Search leads…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </form>
            <Button
              variant="ghost"
              size="icon"
              className="relative size-8 text-muted-foreground"
              aria-label="Notifications"
              title="Notifications"
              onClick={() => setNotifications(true)}
            >
              <Bell size={17} />
              {!read && (
                <span className="absolute right-2 top-1.5 size-1.5 rounded-full bg-primary" />
              )}
            </Button>
            <div className="header-divider" />
            <div className="role-select">
              <ShieldCheck size={14} />
              {apiConfigured ? (
                <span>{roleLabels[user.role]}</span>
              ) : (
                <Combo
                  value={user.role}
                  label="Current role"
                  onChange={async (v) => {
                    changeRole(v as Role);
                    await navigate({ to: "/" });
                  }}
                  options={Object.entries(roleLabels).map(([value, label]) => ({ value, label }))}
                  className="h-8 w-32 border-0 px-1 text-[11px] shadow-none"
                />
              )}
            </div>
            <Avatar name={user.name} src={getEmployeeAvatar(user)} />
            <div className="profile-name"><strong>{user.name}</strong><small>{roleLabels[user.role]}</small></div>
          </div>
        </header>
        {page && !canAccess(user.role, page) ? (
          <div className="content">
            <div className="empty-state">
              <ShieldCheck />
              <h3>Access restricted</h3>
              <p>This page is not available for your role.</p>
              <Button asChild>
                <Link to="/">Back to overview</Link>
              </Button>
            </div>
          </div>
        ) : (
          children
        )}
      </div>
      <Dialog open={notifications} onOpenChange={setNotifications}>
        <DialogContent>
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>Your latest workspace updates.</DialogDescription>
          <div className="notifications-list">
            <div className="notification-item">
              <strong>Follow-ups need your attention</strong>
              <p>
                {leads.filter((l) => l.status === "Follow-up").length} customers are waiting for a
                follow-up.
              </p>
              <Button variant="link" size="sm" asChild onClick={() => setNotifications(false)}>
                <Link to="/$page" params={{ page: "follow-ups" }}>
                  View follow-ups <ChevronRight />
                </Link>
              </Button>
            </div>
            <div className="notification-item">
              <strong>Call activity</strong>
              <p>Review your recorded calls and outcomes.</p>
              <Button variant="link" size="sm" asChild onClick={() => setNotifications(false)}>
                <Link
                  to="/$page"
                  params={{ page: user.role === "employee" ? "calls" : "analytics" }}
                >
                  View report <ChevronRight />
                </Link>
              </Button>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setRead(true);
              setNotifications(false);
              toast.success("All notifications marked as read");
            }}
          >
            <CheckCircle2 />
            Mark all as read
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
