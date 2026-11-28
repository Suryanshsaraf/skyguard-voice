import { Lock, LogIn, Mail } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { loginWithMfa } from "@/lib/authMfa";
import { safeReturnTo } from "@/lib/authReturnTo";
import { setStoredDemoRole } from "@/lib/localClientDb";

const isLocalDemo = !import.meta.env.VITE_BASE44_APP_BASE_URL;

const DEMO_ROLES = [
  { role: "admin", label: "Network Admin", email: "admin@skyguard.in" },
  { role: "officer", label: "District Officer", email: "officer@skyguard.in" },
  { role: "technician", label: "Field Technician", email: "tech@skyguard.in" },
  { role: "caretaker", label: "Station Caretaker", email: "caretaker@skyguard.in" },
];

// The /login page. ?returnTo= (or the platform's ?from_url=) is where the visitor
// goes after signing in — the login gate and the MCP consent page send people here with it.
export function LoginPage() {
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);

  function enterDemo(role) {
    setStoredDemoRole(role);
    window.location.href = returnTo;
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    if (isLocalDemo) {
      const matched = DEMO_ROLES.find((d) => d.email === email.trim().toLowerCase());
      enterDemo(matched ? matched.role : "admin");
      return;
    }
    try {
      const result = await loginWithMfa(email, password);
      if (result.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      // A hard redirect: the app re-initializes with the new session.
      window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "Invalid email or password");
      setBusy(false);
    }
  }

  // The second sign-in step (authenticator app or text message) replaces the whole page.
  if (mfaChallenge) return <MfaScreen><MfaFlow challenge={mfaChallenge} returnTo={returnTo} /></MfaScreen>;

  return (
    <AuthLayout icon={LogIn} title="Welcome back" subtitle="Log in to your account">
      {isLocalDemo && (
        <div className="mb-5 rounded-lg border border-border bg-muted/40 p-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Local Demo Mode (no Base44 account needed)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ROLES.map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => enterDemo(item.role)}
                className="rounded-md border border-border bg-background px-2.5 py-2 text-left text-xs font-medium text-foreground transition hover:border-primary/60 hover:bg-accent"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <GoogleButton returnTo={returnTo} onError={setError} />
      <OrDivider />
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <AuthLink to="/forgot-password" returnTo={returnTo} className="text-xs text-primary hover:underline">
              Forgot password?
            </AuthLink>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Logging in...">
          Log in
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Don't have an account?{" "}
        <AuthLink to="/register" returnTo={returnTo}>
          Create one
        </AuthLink>
      </p>
    </AuthLayout>
  );
}
