import { build } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
mkdirSync("dist", { recursive: true });
const opts = {
  entryPoints: ["src/main.jsx"],
  bundle: true,
  jsx: "automatic",
  outfile: "dist/app.js",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
};
writeFileSync(
  "dist/index.html",
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Orbit • IT course analytics</title><link rel="stylesheet" href="app.css"><div id="root"></div><script src="app.js"></script></html>',
);
await build(opts);
{
  const read = (name) => readFileSync("dist/" + name, "utf8");
  const notices = ["react", "react-dom", "scheduler", "lucide-react"]
    .map(
      (p) => p + "\n" + readFileSync("node_modules/" + p + "/LICENSE", "utf8"),
    )
    .join("\n");
  writeFileSync(
    "dist/Orbit.html",
    read("index.html")
      .replace(/<link[^>]*>/, () => "<style>" + read("app.css") + "</style>")
      .replace(
        '<script src="app.js"></script>',
        () =>
          "<script>" +
          read("app.js").replaceAll("</script", "<\\/script") +
          "</script><!--\n" +
          notices +
          "\n-->",
      ),
  );
}
