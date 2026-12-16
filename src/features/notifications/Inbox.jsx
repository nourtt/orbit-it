import { CheckCheck, Mail, MailOpen } from "lucide-react";
import { useState } from "react";
import { useWorkspace } from "../../core/Workspace";
export function Inbox() {
  const { user, commit, saving } = useWorkspace();
  const [only, set] = useState(false);
  const messages = user.inbox.filter((n) => !only || !n.read);
  return (
    <article>
      <div className="row tools">
        <label className="check">
          <input
            type="checkbox"
            checked={only}
            onChange={(e) => set(e.target.checked)}
          />
          Unread only
        </label>
        <button
          className="link"
          disabled={saving || !user.inbox.some((n) => !n.read)}
          onClick={() => commit({ type: "readAll" })}
        >
          <CheckCheck size={17} />
          Mark all as read
        </button>
      </div>
      {!user.alerts && (
        <p>
          Enrollment notifications are off. You can enable them in Settings.
        </p>
      )}
      {!messages.length && <p className="empty">You’re all caught up.</p>}
      {messages.map((n) => (
        <div className={"event " + (!n.read ? "fresh" : "")} key={n.id}>
          {n.read ? <MailOpen size={17} /> : <Mail size={17} />}
          <div>
            {n.text}
            <small>{new Date(n.time).toLocaleString()}</small>
          </div>
          {!n.read && (
            <button
              className="link"
              disabled={saving}
              onClick={() => commit({ type: "read", id: n.id })}
            >
              Mark read
            </button>
          )}
        </div>
      ))}
    </article>
  );
}
