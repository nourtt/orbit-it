import { useState } from "react";
import { History } from "lucide-react";
import { useWorkspace } from "../../core/Workspace";
export function Activity() {
  const { events, saving, commit, user } = useWorkspace();
  const [kind, set] = useState("");
  return (
    <article>
      <div className="row tools">
        <h2>Recent changes</h2>
        <select
          className="control"
          aria-label="Event type"
          value={kind}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All events</option>
          {["Created", "Moved", "Edited", "Deleted", "Import"].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        {user.role === "Admin" && (
          <button
            disabled={saving || !events.length}
            className="danger"
            onClick={() => {
              if (
                confirm("Clear all activity? Enrollments will stay unchanged.")
              )
                commit({ type: "clear" });
            }}
          >
            Clear history
          </button>
        )}
      </div>
      <EventList events={events.filter((e) => !kind || kind === e.kind)} />
    </article>
  );
}
export function EventList({ events }) {
  return events.length ? (
    events.map((e, i) => (
      <div className="event" key={i}>
        <History size={17} />
        <span>{e.text}</span>
        <small>{new Date(e.time).toLocaleString()}</small>
      </div>
    ))
  ) : (
    <p className="empty">No events to show.</p>
  );
}
