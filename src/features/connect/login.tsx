import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Headset, ShieldCheck, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Combo } from "./common";
import { useConnect } from "./store";
import { roleLabels, type Role } from "./model";
import { apiConfigured } from "@/services/api";
export function LoginPage() {
  const { login } = useConnect();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("super-admin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password, role);
      toast.success("Welcome to MY CONNECT");
      await navigate({ to: "/" });
    } catch {
      setError("Sign-in failed. Check your email and password and try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="login-page">
      <section className="login-brand-panel">
        <div className="brand">
          <div className="brand-mark">
            <Headset size={22} />
          </div>
          <div>
            <div className="brand-name">
              MY <span>CONNECT</span>
            </div>
            <div className="brand-caption">Enterprise ERP & CRM</div>
          </div>
        </div>
        <div>
          <div className="mb-6 flex items-center gap-2 text-sm">
            <ShieldCheck size={20} />
            Your organization. Connected.
          </div>
          <h1>
            Every conversation.
            <br />A new opportunity.
          </h1>
          <p>One workspace for your people, your customers, and everything that connects them.</p>
          <div className="login-mini-stats">
            <div>
              <strong>6</strong>
              <small>Connected branches</small>
            </div>
            <div>
              <strong>208</strong>
              <small>Team members</small>
            </div>
            <div>
              <strong>2</strong>
              <small>Central phone lines</small>
            </div>
          </div>
        </div>
        <small className="text-sidebar-foreground">© 2026 MY CONNECT. All rights reserved.</small>
      </section>
      <section className="login-form-panel">
        <form className="login-form" onSubmit={submit}>
          <div className="mb-6 text-primary">
            <Headset size={32} />
          </div>
          <h2>Welcome back</h2>
          <p>
            {apiConfigured
              ? "Sign in to your organization workspace."
              : "Choose a role to enter the demo workspace."}
          </p>
          {!apiConfigured && (
            <div className="form-field">
              <label>Workspace role</label>
              <Combo
                value={role}
                onChange={(v) => setRole(v as Role)}
                options={Object.entries(roleLabels).map(([value, label]) => ({ value, label }))}
                label="Workspace role"
              />
            </div>
          )}
          <div className="form-field">
            <label htmlFor="login-email">Email address</label>
            <Input
              id="login-email"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required={apiConfigured}
              autoComplete="email"
            />
          </div>
          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <Input
              id="login-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={apiConfigured}
              autoComplete="current-password"
            />
          </div>
          {error && (
            <p role="alert" className="mb-4 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button className="h-11 w-full" type="submit" disabled={busy}>
            {busy ? <LoaderCircle className="spin" /> : <ArrowRight />}
            {apiConfigured ? "Sign in" : "Enter demo workspace"}
          </Button>
          <div className="demo-note">
            {apiConfigured
              ? "Your organization manages account access. Contact your administrator if you cannot sign in."
              : "Demo workspace · No credentials required. Changes are available for this session only."}
          </div>
        </form>
      </section>
    </main>
  );
}
