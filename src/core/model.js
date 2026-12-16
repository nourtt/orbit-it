export const statuses = ["Not started", "In progress", "Completed"];
export const courses = ["Algorithms", "Database Systems", "Web Development"];
export const cohorts = ["CS-01", "CS-02"];
export function day(offset = 0, now = new Date()) {
  const d = new Date(now);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function seed() {
  // Synthetic records for six students taking the same three courses.
  const completionDays = [
    [null, null, -6],
    [null, -5, -5],
    [-3, null, -3],
    [null, -3, -2],
    [null, null, null],
    [-1, 0, 0],
  ];
  const enrollments = completionDays.flatMap((dates, student) =>
    dates.map((offset, index) => ({
      id: String(student * 3 + index),
      studentId: "ST-" + (101 + student),
      course: courses[index],
      cohort: cohorts[student < 3 ? 0 : 1],
      status:
        offset !== null
          ? "Completed"
          : student === 4
            ? "Not started"
            : "In progress",
      due: day(7),
      completed: offset === null ? null : day(offset),
    })),
  );
  return {
    enrollments,
    events: [
      {
        text: "Imported 18 sample enrollments",
        kind: "Import",
        time: Date.now(),
      },
    ],
  };
}
export function change(data, action) {
  if (action.type === "clear") return { ...data, events: [] };
  const { enrollment, time } = action;
  const old = data.enrollments.find((t) => t.id === enrollment.id);
  let enrollments, kind;
  if (action.type === "delete") {
    if (!old) throw Error("Enrollment no longer exists.");
    enrollments = data.enrollments.filter((t) => t.id !== enrollment.id);
    kind = "Deleted";
  } else {
    if (
      action.type !== "save" ||
      !enrollment.studentId?.trim() ||
      !enrollment.due ||
      !statuses.includes(enrollment.status) ||
      !courses.includes(enrollment.course) ||
      !cohorts.includes(enrollment.cohort)
    )
      throw Error("Check the enrollment fields.");
    const studentId = enrollment.studentId.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{1,32}$/.test(studentId))
      throw Error(
        "Use letters, numbers, underscores or hyphens for the student ID.",
      );
    if (
      data.enrollments.some(
        (e) =>
          e.id !== enrollment.id &&
          e.studentId === studentId &&
          e.course === enrollment.course,
      )
    )
      throw Error("This student is already enrolled in this course.");
    if (
      data.enrollments.some(
        (e) =>
          e.id !== enrollment.id &&
          e.studentId === studentId &&
          e.cohort !== enrollment.cohort,
      )
    )
      throw Error("Select the same cohort as the student’s other enrollments.");
    const next = {
      ...enrollment,
      studentId,
      completed:
        enrollment.status === "Completed"
          ? (old?.completed ?? day(0, time))
          : null,
    };
    enrollments = old
      ? data.enrollments.map((t) => (t.id === enrollment.id ? next : t))
      : [next, ...data.enrollments];
    kind = !old
      ? "Created"
      : enrollment.status !== old.status
        ? "Moved"
        : "Edited";
  }
  const text =
    kind +
    " " +
    (old && kind === "Deleted"
      ? old.studentId
      : enrollment.studentId.trim().toUpperCase()) +
    " · " +
    (kind === "Deleted" ? old.course : enrollment.course) +
    (kind === "Moved" ? " to " + enrollment.status : "");
  return {
    enrollments,
    events: [{ kind, text, time }, ...data.events].slice(0, 100),
  };
}
export function initial() {
  return { phase: "loading", data: null, error: null };
}
export function reducer(state, event) {
  switch (event.type) {
    case "load":
      return initial();
    case "saving":
      return { ...state, phase: "saving", error: null };
    case "success":
      return { phase: "ready", data: event.data, error: null };
    case "failure":
      return {
        ...state,
        phase: state.data ? "ready" : "error",
        error: event.message,
      };
    default:
      return state;
  }
}
