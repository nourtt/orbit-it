import { useWorkspace } from "../../core/Workspace";
import { statuses } from "../../core/model";
import { metrics, courseRates } from "./metrics";
export function Dashboard({ cohort }) {
  const { enrollments } = useWorkspace();
  const rows = enrollments.filter((e) => !cohort || e.cohort === cohort);
  return (
    <>
      <Charts {...metrics(rows)} />
      <CourseComparison rates={courseRates(rows)} />
    </>
  );
}
export function Charts({ week, counts, percent }) {
  const peak = 4 * Math.ceil(Math.max(1, ...week.map((d) => d.count)) / 4);
  const sum = counts.reduce((a, b) => a + b, 0);
  const a = (counts[2] / (sum || 1)) * 100,
    b = a + (counts[1] / (sum || 1)) * 100;
  const pts = week.map(({ count }, i) => [
    30 + i * 86,
    121 - (count * 110) / peak,
  ]);
  const path = pts
    .map(([x, y], i) =>
      i
        ? "C " +
          (x - 43) +
          " " +
          pts[i - 1][1] +
          " " +
          (x - 43) +
          " " +
          y +
          " " +
          x +
          " " +
          y
        : "M " + x + " " + y,
    )
    .join(" ");
  return (
    <section className="charts">
      <article>
        <div className="row">
          <h2>Course completions</h2>
          <small>Last 7 days</small>
        </div>
        <svg
          className="graph"
          viewBox="0 0 570 157"
          role="img"
          aria-label={week
            .map((d) => d.date + " " + d.count + " completed")
            .join(", ")}
        >
          <defs>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stopColor="#7463f5" stopOpacity=".28" />
              <stop offset="1" stopColor="#7463f5" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <path
                d={"M30 " + (121 - i * 27.5) + "h516"}
                stroke="#e7e8ef"
                strokeDasharray="4 4"
              />
              <text x="2" y={125 - i * 27.5}>
                {(i * peak) / 4}
              </text>
            </g>
          ))}
          <path d={path + " L546 121H30Z"} fill="url(#fill)" />
          <path d={path} fill="none" stroke="#6954ed" strokeWidth="3" />
          {pts.map(([x, y], i) => (
            <g key={x}>
              <circle
                cx={x}
                cy={y}
                r="4.5"
                fill="white"
                stroke="#6954ed"
                strokeWidth="2.5"
              >
                <title>{week[i].date + " · " + week[i].count}</title>
              </circle>
              <text textAnchor="middle" x={x} y="149">
                {new Date(week[i].date + "T12:00").toLocaleDateString("en", {
                  weekday: "short",
                })}
              </text>
            </g>
          ))}
        </svg>
      </article>
      <article>
        <div className="row">
          <h2>Enrollment status</h2>
          <small>{sum} enrollments</small>
        </div>
        <div className="breakdown">
          <div
            className="ring"
            style={{
              background:
                "conic-gradient(#2bb499 " +
                a +
                "%,#7561ee " +
                a +
                "% " +
                b +
                "%,#e1e4ee " +
                b +
                "%)",
            }}
          >
            <div>
              {sum ? percent + "%" : "—"}
              <small>Complete</small>
            </div>
          </div>
          <div className="legend">
            {[2, 1, 0].map((i) => (
              <p key={i}>
                <i className={"dot s" + i} />
                {statuses[i]}
                <span>{counts[i]}</span>
              </p>
            ))}
          </div>
        </div>
      </article>
    </section>
  );
}
export function CourseComparison({ rates }) {
  const lowest = rates.filter(
    (r) => r.rate !== null && r.rate === rates[0].rate,
  );
  const available = rates.filter((r) => r.rate !== null);
  const compare = available.length > 1 && lowest.length < available.length;
  return (
    <article className="comparison">
      <div className="row">
        <h2>Completion by course</h2>
        <small>Completed / enrolled</small>
      </div>
      {rates.map(({ course, total, completed, rate }) => {
        const value = Math.round(100 * rate);
        return (
          <div className="rate" key={course}>
            <span>{course}</span>
            <div className="track">
              <div style={{ width: value + "%" }} />
            </div>
            <span>
              {completed} / {total}
            </span>
            <span>{total ? value + "%" : "—"}</span>
          </div>
        );
      })}
      <div className="insight">
        {compare
          ? "Lowest completion rate in this selection: " +
            lowest.map((r) => r.course).join(", ") +
            ". Check deadlines and prerequisites before drawing conclusions."
          : available.length > 1
            ? "Completion rates are equal across the courses with data."
            : "Enroll students in at least two courses to compare rates."}
      </div>
    </article>
  );
}
