import { createServer } from "node:http";
import {
  mkdirSync,
  existsSync,
  writeFileSync,
  readFileSync,
  renameSync,
} from "node:fs";
import { handler } from "./app.js";
import { database } from "../src/core/accounts.js";
mkdirSync(".orbit", { recursive: true, mode: 0o700 });
const file = ".orbit/education.json";
const store = {
  load: () => JSON.parse(readFileSync(file, "utf8")),
  save(data) {
    writeFileSync(file + ".tmp", JSON.stringify(data), { mode: 0o600 });
    renameSync(file + ".tmp", file);
  },
};
if (!existsSync(file)) store.save(database());
createServer(handler(store)).listen(5175, "127.0.0.1", () =>
  console.log("Open http://127.0.0.1:5175"),
);
