import { build } from "esbuild";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { seed } from "../src/core/model.js";
import { metrics } from "../src/features/dashboard/metrics.js";
// Compile JSX in memory, retaining the test runner's React instance.
const result = await build({
  stdin: {
    contents: `
export {Charts} from './src/features/dashboard/Dashboard'
export {EventList} from './src/features/activity/Activity'
export {EnrollmentTable} from './src/features/enrollments/Enrollments'
`,
    resolveDir: process.cwd(),
  },
  write: false,
  platform: "node",
  format: "cjs",
  packages: "external",
  bundle: true,
  jsx: "automatic",
});
import { createRequire } from "node:module";
const mod = { exports: {} };
new Function("module", "require", result.outputFiles[0].text)(
  mod,
  createRequire(import.meta.url),
);
const render = (name, props) =>
  renderToStaticMarkup(React.createElement(mod.exports[name], props));
test("presenters reflect the same sample snapshot", () => {
  const { enrollments, events } = seed();
  assert.match(render("Charts", metrics(enrollments)), /56%/);
  assert.match(render("EventList", { events }), /Imported 18/);
  assert.match(render("EnrollmentTable", { rows: enrollments }), /ST-101/);
});
test("empty views remain meaningful", () => {
  assert.match(render("Charts", metrics([])), /—/);
  assert.match(render("EventList", { events: [] }), /No events/);
  assert.match(
    render("EnrollmentTable", { rows: [] }),
    /No matching enrollments/,
  );
});
