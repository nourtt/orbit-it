import { service } from "../src/core/service.js";
import { readFileSync } from "node:fs";
export function handler(store) {
  const tokens = new Map();
  const execute = service(store, {
    create(id) {
      const token = crypto.randomUUID();
      tokens.set(token, { id, expires: Date.now() + 28800000 });
      return token;
    },
    get(token) {
      const session = tokens.get(token);
      if (session?.expires > Date.now()) return session.id;
      tokens.delete(token);
    },
    remove(token) {
      tokens.delete(token);
    },
  });
  const files = new Map([
    ["/", ["index.html", "text/html"]],
    ["/app.js", ["app.js", "text/javascript"]],
    ["/app.css", ["app.css", "text/css"]],
  ]);
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const path = req.url.split("?")[0];
    if (req.method === "GET" && files.has(path)) {
      const [name, mime] = files.get(path);
      res.setHeader("Content-Type", mime + "; charset=utf-8");
      return res.end(readFileSync("dist/" + name));
    }
    res.setHeader("Content-Type", "application/json");
    try {
      if (
        req.method !== "POST" ||
        path !== "/api" ||
        req.headers["content-type"] !== "application/json" ||
        (req.headers.origin &&
          req.headers.origin !== "http://" + req.headers.host)
      ) {
        res.statusCode = 403;
        return res.end(JSON.stringify({ error: "Request rejected." }));
      }
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 10000) throw Error("Request too large.");
      }
      const token = req.headers.cookie?.match(/(?:^|; *)orbitIT=([^;]+)/)?.[1];
      const result = await execute(JSON.parse(raw), token);
      if (result.token !== undefined)
        res.setHeader(
          "Set-Cookie",
          "orbitIT=" +
            (result.token ?? "") +
            "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
            (result.token ? 28800 : 0),
        );
      res.end(JSON.stringify(result.data));
    } catch (error) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: error.message }));
    }
  };
}
