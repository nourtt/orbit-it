import { database } from "./accounts.js";
import { service } from "./service.js";
export function localTransport(storage, tab) {
  const key = "orbit-it-v1";
  const execute = service(
    {
      load() {
        const raw = storage.getItem(key);
        if (raw) return JSON.parse(raw);

        const db = database();
        storage.setItem(key, JSON.stringify(db));
        return db;
      },
      save: (data) => storage.setItem(key, JSON.stringify(data)),
    },
    {
      create(id) {
        tab.setItem("orbit-it-session", id);
        return id;
      },
      get: () => tab.getItem("orbit-it-session"),
      remove: () => tab.removeItem("orbit-it-session"),
    },
  );
  return async (command) => (await execute(command)).data;
}
export async function remoteTransport(command) {
  const response = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Request failed.");
  return result;
}
export function workspaceApi(send, failFirst = false, delay = 400) {
  return {
    async read() {
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (failFirst) {
        failFirst = false;
        throw Error("Simulated connection failure.");
      }
      return send({ type: "load" });
    },
    write: (data, action) => send({ ...action, actor: data.user?.id }),
  };
}
