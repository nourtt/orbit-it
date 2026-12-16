import { useState } from "react";
import { LogOut } from "lucide-react";
import { useWorkspace } from "../../core/Workspace";
import { roles } from "../../core/accounts";
export function Account() {
  const { user, team, saving, commit } = useWorkspace();
  const [saved, set] = useState("");
  async function send(command) {
    set("");
    if (await commit(command)) set(command.type);
  }
  return (
    <>
      <div className="row accountLine">
        <span>
          {user.name} · {user.role}
        </span>
        <button
          className="danger"
          disabled={saving}
          onClick={() => commit({ type: "logout" })}
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
      <section className="panels">
        <article>
          <h2>Profile</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send({
                type: "profile",
                ...Object.fromEntries(new FormData(e.currentTarget)),
              });
            }}
            onChange={() => set("")}
          >
            <label>
              Display name
              <input
                required
                name="name"
                maxLength={60}
                defaultValue={user.name}
              />
            </label>
            <label>
              Sign-in email
              <input
                required
                type="email"
                name="email"
                maxLength={150}
                defaultValue={user.email}
              />
            </label>
            <div className="row">
              <button className="primary" disabled={saving}>
                Save profile
              </button>
              {saved === "profile" && (
                <small role="status">Profile saved</small>
              )}
            </div>
          </form>
        </article>
        <article>
          <h2>Settings</h2>
          <form
            onChange={() => set("")}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              send({
                type: "preferences",
                alerts: f.has("alerts"),
                compact: f.has("compact"),
                home: f.get("home"),
              });
            }}
          >
            <label>
              Start page
              <select name="home" defaultValue={user.home}>
                <option>Overview</option>
                <option>Enrollments</option>
                <option>Activity</option>
              </select>
            </label>
            <label className="check">
              <input
                name="alerts"
                type="checkbox"
                defaultChecked={user.alerts}
              />
              Receive enrollment notifications
            </label>
            <label className="check">
              <input
                name="compact"
                type="checkbox"
                defaultChecked={user.compact}
              />
              Compact enrollment rows
            </label>
            <div className="row">
              <button className="primary" disabled={saving}>
                Save settings
              </button>
              {saved === "preferences" && (
                <small role="status">Settings saved</small>
              )}
            </div>
          </form>
        </article>
      </section>
      {user.role === "Admin" && (
        <article>
          <div className="row">
            <h2>Team access</h2>
            {saved === "role" && <small role="status">Role updated</small>}
          </div>
          <p>
            Admins manage access, delete enrollments and clear activity. Members
            can create and edit enrollments. Viewers can browse enrollments and
            activity.
          </p>
          {team.map((m) => (
            <div className="row person" key={m.id}>
              <div>
                {m.name}
                <small>{m.email}</small>
              </div>
              {m.id === user.id ? (
                <span>Admin · You</span>
              ) : (
                <select
                  className="control"
                  aria-label={"Role for " + m.email}
                  value={m.role}
                  disabled={saving}
                  onChange={(e) =>
                    send({ type: "role", target: m.id, role: e.target.value })
                  }
                >
                  {roles.map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </article>
      )}
    </>
  );
}
