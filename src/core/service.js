import { apply, register, view } from "./accounts.js";
async function derive(password, salt) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations: 600000,
      salt: bytes.encode(salt),
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits)).join(".");
}
// Both transports use the same account and enrollment rules. Only the server owns trusted state.
export function service(store, sessions) {
  return async function execute(command, token) {
    const { type, email, password } = command;
    if (type === "logout") {
      sessions.remove(token);
      return { data: view(store.load()), token: null };
    }
    if (type === "login" || type === "register") {
      if (
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 128
      )
        throw Error("Use 8 to 128 characters for your password.");
      const address = String(email).trim().toLowerCase();
      const previous = store.load().users.find((u) => u.email === address);
      const salt =
        type === "login" && previous
          ? previous.credential.salt
          : crypto.randomUUID();
      const digest = await derive(password, salt);
      // Re-read after asynchronous hashing so concurrent registrations cannot overwrite one another.
      let db = store.load(),
        user;
      if (type === "register") {
        db = register(db, command, { salt, digest });
        store.save(db);
        user = db.users.at(-1);
      } else {
        user = db.users.find((u) => u.email === address);
        if (!user || user.credential.digest !== digest)
          throw Error("Incorrect email or password.");
      }
      sessions.remove(token);
      return { data: view(db, user.id), token: sessions.create(user.id) };
    }
    const db = store.load(),
      id = sessions.get(token);
    if (type === "load" || !id) return { data: view(db, id) };
    if (id !== command.actor) throw Error("Account changed. Refresh the page.");
    const next = apply(db, id, command);
    store.save(next);
    return { data: view(next, id) };
  };
}
