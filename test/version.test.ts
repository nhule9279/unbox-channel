import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VERSION } from "../src/version.ts";

test("the version the CLI prints matches package.json", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(VERSION, pkg.version);
});

test("server.json versions match package.json", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
  const server = JSON.parse(readFileSync(new URL("../server.json", import.meta.url), "utf8")) as {
    version: string;
    packages: { version: string }[];
  };
  assert.equal(server.version, pkg.version);
  assert.equal(server.packages[0]?.version, pkg.version);
});
