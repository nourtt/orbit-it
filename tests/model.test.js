import test from "node:test";
import assert from "node:assert/strict";
import { initial, reducer, seed, change, day } from "../src/core/model.js";
import { localTransport, workspaceApi } from "../src/core/api.js";
import { metrics } from "../src/features/dashboard/metrics.js";
const time = new Date(2026, 0, 1, 12).getTime();
const save = (data, enrollment) =>
  change(data, { type: "save", enrollment, time });
test("creating and deleting records also updates history", () => {
  const before = seed(),
    enrollment = {
      ...before.enrollments[0],
      id: "unique",
      studentId: "  Review  ",
    };
  const after = save(before, enrollment);
  assert.equal(after.enrollments[0].studentId, "REVIEW");
  assert.equal(after.events[0].kind, "Created");
  assert.equal(before.enrollments.length, 18);
  const end = change(after, { type: "delete", enrollment, time });
  assert.deepEqual(end.enrollments, before.enrollments);
  assert.equal(end.events[0].kind, "Deleted");
});
test("completion, edit and reopening have consistent totals", () => {
  const data = { enrollments: [], events: [] };
  assert.equal(metrics([], time).percent, 0);
  const done = save(data, { ...seed().enrollments[0], status: "Completed" });
  const edited = change(done, {
    type: "save",
    enrollment: { ...done.enrollments[0], studentId: "Change" },
    time: time + 86400000,
  });
  assert.equal(edited.enrollments[0].completed, "2026-01-01");
  assert.equal(metrics(edited.enrollments, time).week[6].count, 1);
  assert.equal(metrics(edited.enrollments, time).percent, 100);
  const reopened = save(edited, {
    ...edited.enrollments[0],
    status: "Not started",
  });
  assert.equal(reopened.enrollments[0].completed, null);
  assert.equal(metrics(reopened.enrollments, time).week[6].count, 0);
  assert.equal(day(-1, time), "2025-12-31");
});
test("invalid inputs never enter the snapshot", () => {
  const data = seed();
  for (const field of [{ studentId: " " }, { status: "Waiting" }, { due: "" }])
    assert.throws(() => save(data, { ...data.enrollments[0], ...field }));
});
test("history stays bounded and clear preserves enrollments", () => {
  let data = seed();
  for (let i = 0; i < 104; i++) data = save(data, data.enrollments[0]);
  assert.equal(data.events.length, 100);
  assert.deepEqual(change(data, { type: "clear" }), {
    enrollments: data.enrollments,
    events: [],
  });
});
test("failed load can retry and failed save retains last success", () => {
  const fail = { type: "failure", message: "offline" };
  const error = reducer(initial(), fail);
  assert.equal(error.phase, "error");
  const loading = reducer(error, { type: "load" });
  assert.deepEqual(loading, initial());
  const data = seed();
  const ready = reducer(loading, { type: "success", data });
  const saving = reducer(ready, { type: "saving" });
  assert.equal(saving.phase, "saving");
  assert.deepEqual(reducer(saving, fail), { ...ready, error: "offline" });
});
test("offline transport retries, persists and propagates storage failures", async () => {
  const memory = new Map();
  const storage = {
    getItem: (k) => memory.get(k),
    setItem: (k, v) => memory.set(k, v),
    removeItem: (k) => memory.delete(k),
  };
  const api = workspaceApi(localTransport(storage, storage), true, 0);
  await assert.rejects(api.read(), /Simulated/);
  const empty = await api.read();
  assert.equal(empty.user, null);
  const data = await api.write(empty, {
    type: "register",
    name: "Local",
    email: "test@example.test",
    password: "testing1",
  });
  const saved = await api.write(data, { type: "clear" });
  assert.deepEqual(await api.read(), saved);
  storage.setItem = () => {
    throw Error("quota");
  };
  await assert.rejects(
    api.write(saved, { type: "delete", enrollment: saved.enrollments[0] }),
    /quota/,
  );
  assert.deepEqual(await api.read(), saved);
});
import { courseRates } from "../src/features/dashboard/metrics.js";
test("program rates count enrollments and respond to cohort and status", () => {
  const db = seed();
  assert.deepEqual(
    courseRates(db.enrollments).map((r) => [r.completed, r.total]),
    [
      [2, 6],
      [3, 6],
      [5, 6],
    ],
  );
  assert.equal(metrics(db.enrollments).percent, 56);
  const cohort = db.enrollments.filter((e) => e.cohort === "CS-01");
  assert.equal(metrics(cohort).percent, 56);
  assert.equal(
    courseRates(cohort).find((r) => r.course === "Web Development").rate,
    1,
  );
  const updated = save(db, { ...db.enrollments[0], status: "Completed" });
  assert.equal(metrics(updated.enrollments).percent, 61);
  assert.equal(courseRates(updated.enrollments)[0].rate, 0.5);
  assert.equal(courseRates([])[0].rate, null);
});
test("duplicate enrollments and inconsistent cohorts are rejected", () => {
  const db = seed();
  const row = db.enrollments[0];
  assert.throws(
    () => save(db, { ...row, id: "other", studentId: " st-101 " }),
    /already enrolled/,
  );
  assert.throws(() => save(db, { ...row, cohort: "CS-02" }), /same cohort/);
});
