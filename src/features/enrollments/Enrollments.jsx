import { useState } from "react";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { courses, statuses, day } from "../../core/model";
import { useWorkspace } from "../../core/Workspace";
export function Enrollments({ edit, overview, cohort }) {
  const { enrollments, commit, saving, user } = useWorkspace();
  const [query, search] = useState("");
  const [filter, select] = useState("");
  const rows = enrollments.filter(
    (t) =>
      (!cohort || cohort === t.cohort) &&
      (!filter || filter === t.status) &&
      [t.studentId, t.course]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <article className="enrollments">
      <div className="row tools">
        <h2>
          {overview ? "Enrollments" : "Enrollment list"}{" "}
          <small>{rows.length}</small>
        </h2>
        <div className="control">
          <Search size={16} />
          <input
            type="search"
            aria-label="Search enrollments"
            placeholder="Student ID or course…"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <div className="control">
          <SlidersHorizontal size={15} />
          <select
            aria-label="Filter status"
            value={filter}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <EnrollmentTable
        {...{ rows, edit, saving }}
        readOnly={user.role === "Viewer"}
        move={(t, status) =>
          commit({ type: "save", enrollment: { ...t, status } })
        }
      />
    </article>
  );
}
export function EnrollmentTable({ rows, edit, move, saving, readOnly }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {["Student ID", "Course", "Cohort", "Deadline", "Status"].map(
              (t) => (
                <th key={t}>{t}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id}>
              <td>
                <button
                  className="name"
                  disabled={saving || readOnly}
                  onClick={() => edit(t)}
                >
                  {t.studentId}
                </button>
              </td>
              <td>
                <i className={"dot p" + courses.indexOf(t.course)} />
                {t.course}
              </td>
              <td>{t.cohort}</td>
              <td>
                {t.due === day()
                  ? "Today"
                  : t.due === day(1)
                    ? "Tomorrow"
                    : new Date(t.due + "T12:00").toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        ...(t.due.slice(0, 4) !== day().slice(0, 4)
                          ? { year: "numeric" }
                          : {}),
                      })}
              </td>
              <td>
                <div className={"pill status" + statuses.indexOf(t.status)}>
                  <select
                    disabled={saving || readOnly}
                    aria-label={"Status of " + t.studentId + " in " + t.course}
                    value={t.status}
                    onChange={(e) => move(t, e.target.value)}
                  >
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  {!readOnly && <ChevronDown size={13} />}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="empty">No matching enrollments. Try another filter.</p>
      )}
    </div>
  );
}
