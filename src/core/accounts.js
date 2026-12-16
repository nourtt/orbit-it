import { change, seed } from "./model.js";
export function database(workspace = seed()) {
  return { ...workspace, users: [] };
}
export const roles = ["Admin", "Member", "Viewer"];
export function can(role, command) {
  if (!roles.includes(role)) return false;
  if (["profile", "preferences", "read", "readAll"].includes(command))
    return true;
  if (command === "save") return role !== "Viewer";
  return role === "Admin" && ["delete", "clear", "role"].includes(command);
}
function identity({ name, email }) {
  if (typeof name !== "string" || !name.trim() || name.length > 60)
    throw Error("Enter a name of up to 60 characters.");
  if (
    typeof email !== "string" ||
    email.length > 150 ||
    !/^\S+@[^@\s]+\.[^@\s]+$/.test(email.trim())
  )
    throw Error("Enter a valid email address.");
  return { name: name.trim(), email: email.trim().toLowerCase() };
}
function unique(db, email, id) {
  if (db.users.some((u) => u.id !== id && u.email === email))
    throw Error("Email already in use.");
}
export function register(db, fields, credential) {
  const profile = identity(fields);
  unique(db, profile.email);
  const role = db.users.length ? "Viewer" : "Admin";
  const user = {
    ...profile,
    id: crypto.randomUUID(),
    role,
    credential,
    compact: false,
    alerts: true,
    home: "Overview",
    inbox: [notice("Welcome to Orbit. Your role is " + role + ".", Date.now())],
  };
  return { ...db, users: [...db.users, user] };
}
function notice(text, time) {
  return { text, time, id: crypto.randomUUID(), read: false };
}
function notify(user, message) {
  return { ...user, inbox: [message, ...user.inbox].slice(0, 100) };
}
export function view(db, id) {
  const user = db.users.find((u) => u.id === id);
  if (!user) return { user: null, first: db.users.length === 0 };
  const { credential, ...profile } = user;
  return {
    user: profile,
    enrollments: db.enrollments,
    events: db.events,
    team:
      user.role === "Admin"
        ? db.users.map(({ id, name, email, role }) => ({
            id,
            name,
            email,
            role,
          }))
        : [],
  };
}
export function apply(db, id, command) {
  const me = db.users.find((u) => u.id === id);
  const { type } = command;
  if (!me || !can(me.role, type))
    throw Error("You do not have permission for this action.");
  const time = Date.now();
  const update = (target, patch) => ({
    ...db,
    users: db.users.map((u) => (u.id === target ? { ...u, ...patch } : u)),
  });
  switch (type) {
    case "profile": {
      const profile = identity(command);
      unique(db, profile.email, id);
      return update(id, profile);
    }
    case "preferences": {
      const { compact, alerts, home } = command;
      if (
        !["Overview", "Enrollments", "Activity"].includes(home) ||
        typeof compact !== "boolean" ||
        typeof alerts !== "boolean"
      )
        throw Error("Invalid preferences.");
      return update(id, { compact, alerts, home });
    }
    case "role": {
      const target = db.users.find((u) => u.id === command.target);
      if (!target || target.id === id || !roles.includes(command.role))
        throw Error("Invalid role change.");
      return update(
        target.id,
        notify(
          { ...target, role: command.role },
          notice(me.name + " changed your role to " + command.role + ".", time),
        ),
      );
    }
    case "read":
    case "readAll":
      return update(id, {
        inbox: me.inbox.map((n) =>
          type === "readAll" || n.id === command.id ? { ...n, read: true } : n,
        ),
      });
    case "clear":
      return change(db, { type });
    default: {
      const {
        id: enrollmentId,
        studentId,
        course,
        status,
        due,
        cohort,
      } = command.enrollment ?? {};
      if (
        typeof enrollmentId !== "string" ||
        !enrollmentId ||
        enrollmentId.length > 64
      )
        throw Error("Invalid enrollment ID.");
      if (
        type === "save" &&
        (typeof studentId !== "string" ||
          studentId.length > 100 ||
          typeof due !== "string" ||
          !/^\d{4}-\d\d-\d\d$/.test(due) ||
          !Number.isFinite(Date.parse(due)))
      )
        throw Error("Invalid enrollment details.");
      const result = change(db, {
        type,
        time,
        enrollment: {
          id: enrollmentId,
          studentId,
          course,
          status,
          due,
          cohort,
        },
      });
      const event = result.events[0];
      event.text = me.name + " · " + event.text;
      const message = notice(event.text, time);
      return {
        ...result,
        users: db.users.map((u) => (u.alerts ? notify(u, message) : u)),
      };
    }
  }
}
