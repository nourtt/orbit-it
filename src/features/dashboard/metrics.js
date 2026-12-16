import { day, statuses, courses } from "../../core/model.js";
export function metrics(enrollments, now = new Date()) {
  const counts = statuses.map(
    (s) => enrollments.filter((t) => t.status === s).length,
  );
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = day(i - 6, now);
    return {
      date,
      count: enrollments.filter((t) => t.completed === date).length,
    };
  });
  return {
    counts,
    week,
    percent: enrollments.length
      ? Math.round((100 * counts[2]) / enrollments.length)
      : 0,
  };
}

// Keep the denominator visible. A course without enrollments has no rate.
export function courseRates(enrollments) {
  return courses
    .map((course) => {
      const rows = enrollments.filter((e) => e.course === course);
      const completed = rows.filter((e) => e.status === "Completed").length;
      return {
        course,
        completed,
        total: rows.length,
        rate: rows.length ? completed / rows.length : null,
      };
    })
    .sort((a, b) => (a.rate ?? 2) - (b.rate ?? 2));
}
