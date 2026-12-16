import { useState } from "react";
import { Orbit, ArrowRight, ShieldCheck } from "lucide-react";
import { useWorkspace } from "../../core/Workspace";
export function SignIn({ offline }) {
  const { first, commit, error, saving } = useWorkspace();
  const [register, set] = useState(first);
  const title = register ? "Create account" : "Sign in";
  return (
    <main className="entry">
      <div className="brand">
        <Orbit size={32} />
        Orbit
      </div>
      <article>
        <h1>
          {first
            ? "Set up your workspace"
            : register
              ? "Join the workspace"
              : "Welcome back"}
        </h1>
        <p>
          {first
            ? "Your first account will be the workspace administrator."
            : register
              ? "New accounts start with Viewer access. An admin can change your role."
              : "Sign in to see your courses and updates."}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            commit({
              type: register ? "register" : "login",
              ...Object.fromEntries(new FormData(e.currentTarget)),
            });
          }}
        >
          {register && (
            <label>
              Full name
              <input autoComplete="name" name="name" maxLength={60} required />
            </label>
          )}
          <label>
            Email
            <input
              autoComplete="username"
              type="email"
              name="email"
              required
              maxLength={150}
            />
          </label>
          <label>
            Password
            <input
              autoComplete={register ? "new-password" : "current-password"}
              type="password"
              name="password"
              required
              minLength={8}
              maxLength={128}
              placeholder="At least 8 characters"
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={saving}>
            {saving ? "Please wait…" : title}
            <ArrowRight size={17} />
          </button>
        </form>
        {!first && (
          <button
            className="link"
            disabled={saving}
            onClick={() => set(!register)}
          >
            {register ? "Already registered? Sign in" : "Create an account"}
          </button>
        )}
      </article>
      <small>
        <ShieldCheck size={16} />
        {offline
          ? "Browser-only demo. Use sample credentials only."
          : "Local classroom server. Use a unique demo password."}
      </small>
    </main>
  );
}
