import { test } from "node:test";
import assert from "node:assert/strict";
import { database, apply, view, register } from "../src/core/accounts.js";
import { handler } from "../server/app.js";
import { createServer } from "node:http";
import { once } from "node:events";
function setup() {
  const db = register(
    register(database(), { name: "Admin", email: "admin@example.com" }, {}),
    { name: "Reader", email: "reader@example.com" },
    {},
  );
  const [a, v] = db.users.map((u) => u.id);
  return { db, a, v };
}
test("viewers and members have distinct enrollment permissions", () => {
  const { db, a, v } = setup();
  const enrollment = { ...db.enrollments[0], status: "Completed" };
  for (const type of ["save", "delete", "role", "clear"])
    assert.throws(() => apply(db, v, { type, enrollment }), /permission/);
  const promoted = apply(db, a, { type: "role", target: v, role: "Member" });
  assert.equal(
    apply(promoted, v, { type: "save", enrollment }).enrollments[0].status,
    "Completed",
  );
  assert.throws(
    () => apply(promoted, v, { type: "delete", enrollment }),
    /permission/,
  );
  assert.throws(() =>
    apply(db, a, { type: "role", target: a, role: "Viewer" }),
  );
  assert.equal(
    apply(db, a, { type: "delete", enrollment }).enrollments.length,
    17,
  );
});
test("profile edits preserve role and reject duplicate email", () => {
  const { db, v } = setup();
  const profile = {
    type: "profile",
    name: "New",
    email: "new@test.net",
    role: "Admin",
  };
  const user = view(apply(db, v, profile), v).user;
  assert.equal(user.name, "New");
  assert.equal(user.role, "Viewer");
  assert.throws(
    () => apply(db, v, { ...profile, email: "ADMIN@example.com" }),
    /already/,
  );
});
test("inbox read state and alert preferences belong to the recipient", () => {
  const { db, v, a } = setup();
  const save = { type: "save", enrollment: db.enrollments[0] };
  const update = apply(db, a, save);
  const item = view(update, v).user.inbox[0];
  const read = apply(update, v, { type: "read", id: item.id });
  assert.equal(view(read, v).user.inbox[0].read, true);
  assert.equal(view(read, a).user.inbox[0].read, false);
  const muted = apply(read, v, {
    type: "preferences",
    alerts: false,
    compact: true,
    home: "Enrollments",
  });
  const next = apply(muted, a, save);
  assert.equal(view(next, v).user.inbox.length, 2);
  assert.equal(view(next, a).user.inbox.length, 3);
  assert.equal(view(next, v).user.home, "Enrollments");
  assert.ok(
    view(apply(next, a, { type: "readAll" }), a).user.inbox.every(
      (n) => n.read,
    ),
  );
});
test("HTTP sessions, role enforcement, profile login and logout", async (t) => {
  let data = database();
  const server = createServer(
    handler({
      load: () => data,
      save: (next) => {
        data = next;
      },
    }),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/api";
  async function post(body, cookie = "") {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify(body),
    });
    return {
      data: await response.json(),
      cookie: response.headers.get("set-cookie")?.split(";")[0],
      status: response.status,
    };
  }
  const fields = {
    type: "register",
    name: "Alex",
    email: "alex@test.net",
    password: "sample-only",
  };
  const admin = await post(fields);
  assert.equal(admin.data.user.role, "Admin");
  assert.ok(!JSON.stringify(admin.data).includes("credential"));
  assert.ok(!JSON.stringify(data).includes(fields.password));
  const second = await post({
    ...fields,
    email: "user@test.net",
    role: "Admin",
  });
  const actor = second.data.user.id;
  assert.equal(second.data.user.role, "Viewer");
  assert.equal(second.data.team.length, 0);
  assert.equal(
    (await post({ type: "clear", actor }, second.cookie)).status,
    400,
  );
  assert.equal(
    (await post({ type: "clear", actor: admin.data.user.id }, second.cookie))
      .status,
    400,
  );
  assert.equal((await post({ type: "load" })).data.enrollments, undefined);
  await post(
    { type: "role", actor: admin.data.user.id, target: actor, role: "Member" },
    admin.cookie,
  );
  assert.equal(
    (await post({ type: "load" }, second.cookie)).data.user.role,
    "Member",
  );
  const email = "renamed@test.net";
  await post({ type: "profile", actor, name: "Renamed", email }, second.cookie);
  await post({ type: "logout" }, second.cookie);
  assert.equal((await post({ type: "load" }, second.cookie)).data.user, null);
  assert.equal(
    (await post({ type: "login", email, password: "wrong-pass" })).status,
    400,
  );
  assert.equal(
    (await post({ type: "login", email, password: fields.password })).data.user
      .name,
    "Renamed",
  );
});
