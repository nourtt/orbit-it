import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  Orbit,
  LayoutDashboard,
  ListChecks,
  Activity as Pulse,
  Plus,
  Bell,
} from "lucide-react";
import { WorkspaceProvider, useWorkspace } from "./core/Workspace";
import { workspaceApi, localTransport, remoteTransport } from "./core/api";
import { Dashboard } from "./features/dashboard/Dashboard";
import { Enrollments } from "./features/enrollments/Enrollments";
import { Editor } from "./features/enrollments/Editor";
import { Activity } from "./features/activity/Activity";
import { SignIn } from "./features/account/SignIn";
import { Account } from "./features/account/Account";
import { Inbox } from "./features/notifications/Inbox";
import { cohorts } from "./core/model";
import { can } from "./core/accounts";
import "./style.css";
const pages = {
  Overview: LayoutDashboard,
  Enrollments: ListChecks,
  Activity: Pulse,
};
function App() {
  const { user } = useWorkspace();
  return user ? (
    <Shell key={user.id} user={user} />
  ) : (
    <SignIn offline={offline} />
  );
}
function Shell({ user }) {
  const [cohort, setCohort] = useState("");
  const count = user.inbox.filter((n) => !n.read).length;
  const enrollmentsPage = (p) => ["Enrollments", "Overview"].includes(p);

  const [page, go] = useState(user.home);
  const [enrollment, edit] = useState(null);
  const { saving, error } = useWorkspace();
  return (
    <div className={user.compact ? "compact" : ""}>
      <header>
        <nav>
          <div className="brand">
            <Orbit size={29} />
            Orbit
          </div>
          {Object.entries(pages).map(([name, Icon]) => (
            <button
              key={name}
              aria-pressed={page === name}
              onClick={() => go(name)}
            >
              <Icon size={17} />
              {name}
            </button>
          ))}
          <button
            className="bell"
            aria-label={"Notifications, " + count + " unread"}
            aria-pressed={page === "Notifications"}
            onClick={() => go("Notifications")}
          >
            <Bell size={19} />
            {count > 0 && <span>{count}</span>}
          </button>
          <button
            title="Profile and settings"
            className="accountBtn"
            aria-label="Profile and settings"
            aria-pressed={page === "Account"}
            onClick={() => go("Account")}
          >
            <span className="avatar">
              {user.name
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0])
                .join("")
                .toUpperCase()}
            </span>
            <span>
              {user.name}
              <small>{user.role}</small>
            </span>
          </button>
        </nav>
      </header>
      <main>
        <div className="row heading">
          <h1>{page === "Overview" ? "IT course completion" : page}</h1>
          {enrollmentsPage(page) && (
            <select
              className="control"
              aria-label="Cohort"
              value={cohort}
              onChange={(e) => setCohort(e.target.value)}
            >
              <option value="">All cohorts</option>
              {cohorts.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
          {saving && <small role="status">Saving…</small>}
          {enrollmentsPage(page) && can(user.role, "save") && (
            <button
              disabled={saving}
              className="primary"
              onClick={() => edit({ cohort })}
            >
              <Plus size={18} />
              New enrollment
            </button>
          )}
        </div>
        {error && !enrollment && <p role="alert">{error}</p>}
        {page === "Overview" && <Dashboard cohort={cohort} />}
        {page === "Account" && <Account />}
        {page === "Notifications" && <Inbox />}
        {page === "Activity" && <Activity />}{" "}
        {enrollmentsPage(page) && (
          <Enrollments
            cohort={cohort}
            key={page}
            overview={page === "Overview"}
            edit={edit}
          />
        )}
        {enrollment && can(user.role, "save") && (
          <Editor enrollment={enrollment} close={() => edit(null)} />
        )}
      </main>
    </div>
  );
}
const offline = location.protocol === "file:";
const send = offline
  ? (command) => localTransport(localStorage, sessionStorage)(command)
  : remoteTransport;
const api = workspaceApi(
  send,
  new URLSearchParams(location.search).has("fail"),
);
createRoot(document.getElementById("root")).render(
  <WorkspaceProvider api={api}>
    <App />
  </WorkspaceProvider>,
);
