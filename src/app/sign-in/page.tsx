"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { BusFront, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const result = await authClient.signIn.email({
      email: email.trim(),
      password,
      callbackURL: "/dashboard"
    });

    setLoading(false);
    if (result.error) {
      setError("Sign-in failed. Check your details or contact your system administrator.");
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-icon"><BusFront size={24} /></div>
          <div><strong>SACCO<span>ERP</span></strong><small>TRANSPORT MANAGEMENT</small></div>
        </div>

        <div className="auth-heading">
          <span>WELCOME BACK</span>
          <h1>Sign in to your workspace</h1>
          <p>Access your SACCO operations securely.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="email">Email address</label>
          <div className="auth-input">
            <Mail size={17} />
            <input id="email" type="email" autoComplete="username" required
              placeholder="name@organisation.com" value={email}
              onChange={(event) => setEmail(event.target.value)} />
          </div>

          <label htmlFor="password">Password</label>
          <div className="auth-input">
            <LockKeyhole size={17} />
            <input id="password" type={showPassword ? "text" : "password"}
              autoComplete="current-password" required minLength={8}
              placeholder="Enter your password" value={password}
              onChange={(event) => setPassword(event.target.value)} />
            <button type="button" className="password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign in securely"}
          </button>
        </form>

        <p className="auth-note">Access is managed by your SACCO administrator. Public registration is disabled.</p>
        <footer className="auth-footer">SACCO ERP · BAGOVI TECHNOLOGIES</footer>
      </section>
    </main>
  );
}
