import { X } from "lucide-react";
import { Modal } from "../../shared/Modal";
import { day, courses, statuses, cohorts } from "../../core/model";
import { useWorkspace } from "../../core/Workspace";
export function Editor({ enrollment, close }) {
  const { commit, saving, error, user } = useWorkspace();
  const title = enrollment.id ? "Edit enrollment" : "New enrollment";
  async function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (
      await commit({
        type: "save",
        enrollment: { ...fields, id: enrollment.id || crypto.randomUUID() },
      })
    )
      close();
  }
  return (
    <Modal title={title} close={() => !saving && close()}>
      <form onSubmit={submit}>
        <div className="row">
          <h2>{title}</h2>
          <button
            type="button"
            aria-label="Close"
            disabled={saving}
            onClick={close}
          >
            <X size={18} />
          </button>
        </div>
        <label>
          Student ID
          <input
            name="studentId"
            placeholder="ST-107"
            required
            pattern=".*\S.*"
            maxLength="32"
            defaultValue={enrollment.studentId}
          />
        </label>
        {Object.entries({
          course: courses,
          status: statuses,
          cohort: cohorts,
        }).map(([key, values]) => (
          <label key={key}>
            {key[0].toUpperCase() + key.slice(1)}
            <select name={key} defaultValue={enrollment[key] || values[0]}>
              {values.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Course deadline
          <input
            type="date"
            name="due"
            required
            defaultValue={enrollment.due || day()}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          {enrollment.id && user.role === "Admin" && (
            <button
              type="button"
              className="danger"
              disabled={saving}
              onClick={async () => {
                if (
                  confirm("Delete this enrollment?") &&
                  (await commit({ type: "delete", enrollment }))
                )
                  close();
              }}
            >
              Delete
            </button>
          )}
          <button className="primary" disabled={saving}>
            {saving ? "Saving…" : "Save enrollment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
