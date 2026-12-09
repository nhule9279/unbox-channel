// Issue #16: skills only word results. Channels and videos named here are fictional.
// Fictional case the skills must handle: channel "North Glass Notes", video
// fictional01a "How a kiln shelf cracks", transcript path fixtures/kiln-shelf.vtt,
// draft title "Why kiln shelves crack at the edge". An agent following either skill
// calls teardown_video for that video and check_differentiation for that title, and
// copies only fields those tools return. `--transcript -` is not a teardown_video argument.
// The plugin version, server.json and package.json agree. The launcher is not the
// 0.3.0 includes the mcp command. This release leaves the plugin launch line on the git source.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = (path: string) => new URL(`../${path}`, import.meta.url);

const read = (path: string) => readFileSync(root(path), "utf8");

const SKILLS = ["channel-breakdown", "video-teardown"] as const;

/** Banned by CONTRIBUTING.md rule 3 and PRD principle 3. Listed, never recommended. */
const BANNED = ["clone", "copy what works", "viral score", "safe", "guaranteed", "secret", "formula", "what works", "makes"] as const;

const SKILL_FILES = (name: (typeof SKILLS)[number]) =>
  [`skills/${name}/SKILL.md`, `skills/${name}/references/judgment-rubric.md`, `skills/${name}/references/wording.md`] as const;

/** A line that still tells the agent a tool or command on main is missing. */
const UNAVAILABLE = [
  /not available/i,
  /does not exist/i,
  /do not exist/i,
  /There is no `unbox-channel video`/,
  /There is no `unbox-channel diff`/,
  /no `unbox-channel video` command/,
  /no `unbox-channel diff` command/,
  /Do not call `teardown_video`/,
  /Do not call `check_differentiation`/,
  /Do not call `break_down_channel`/,
] as const;

test("banned words are listed, and the skills do not tell an agent to invent a number", () => {
  for (const name of SKILLS) {
    const skill = read(`skills/${name}/SKILL.md`);
    const wording = read(`skills/${name}/references/wording.md`);
    const rubric = read(`skills/${name}/references/judgment-rubric.md`);
    assert.match(skill, /^---\nname: /);
    assert.match(skill, new RegExp(`name: ${name}\\n`));
    assert.match(skill, /description: Use when /);

    const listed = wording.slice(wording.indexOf("## Banned"), wording.indexOf("## Allowed"));
    for (const word of BANNED) assert.ok(listed.includes(word), `${name} wording lists ${word}`);

    for (const file of [skill, rubric]) {
      assert.match(file, /Never produce a number\./, name);
      assert.match(file, /Never change a number\./, name);
      assert.doesNotMatch(file, /you (?:can|should|may) (?:calculate|compute|estimate|guess|count)/i, name);
      assert.doesNotMatch(file, /(?:^|\n)(?!.*(?:Do not|Never|do not|never)).*\binvent a (?:ratio|count|number)/i, name);
    }

    assert.match(wording, /Unbox estimate · not YouTube data/);
    assert.match(wording, /\(provisional\)/);
    assert.match(wording, /Correlation, not cause/);
    assert.match(wording, /judgment/);
    assert.match(rubric, /judgment/);
    assert.match(rubric, /measured/);

    assert.match(skill, /(?<!Do not )call `teardown_video`/);
    assert.match(skill, /(?<!Do not )call `check_differentiation`/);
    assert.match(skill, /--transcript -` is not a `teardown_video` argument/);
    assert.match(skill, /\.srt/);
    assert.match(skill, /\.vtt/);
    assert.match(skill, /\.txt/);
    assert.match(skill, /`title`/);
    assert.match(skill, /`against`/);
    assert.match(rubric, /(?<!Do not )call `teardown_video`/);
    assert.match(rubric, /(?<!Do not )call `check_differentiation`/);
    if (name === "channel-breakdown") assert.match(skill, /(?<!Do not )call `break_down_channel`/);
    if (name === "video-teardown") {
      assert.match(skill, /`break_down_channel` is on the server/);
      assert.match(skill, /This skill does not call it\./);
      assert.doesNotMatch(wording, /Do not write a hook/);
      assert.match(wording, /hook\.words/);
    }

    for (const path of SKILL_FILES(name)) {
      const text = read(path);
      for (const pattern of UNAVAILABLE) assert.doesNotMatch(text, pattern, `${path} ${pattern}`);
    }

    assert.match(skill, /teardown_channel/);
    assert.match(skill, /explain_signal/);
    assert.doesNotMatch(skill, /unbox-channel@0\.2\.0/);
    assert.doesNotMatch(skill, /npx -y unbox-channel mcp/);
  }
});

test("the plugin version, server.json and package.json agree", () => {
  const plugin = JSON.parse(read(".claude-plugin/plugin.json")) as {
    version: string;
    skills: string;
    mcpServers: Record<string, { command: string; args: string[] }>;
  };
  const marketplace = JSON.parse(read(".claude-plugin/marketplace.json")) as {
    name: string;
    plugins: { name: string; source: string }[];
  };
  const pkg = JSON.parse(read("package.json")) as { name: string; version: string; mcpName: string; files: string[] };
  const server = JSON.parse(read("server.json")) as {
    name: string;
    version: string;
    description: string;
    packages: { identifier: string; version: string; transport: { type: string }; packageArguments: { type: string; value: string }[] }[];
  };

  assert.equal(plugin.version, pkg.version);
  assert.equal(plugin.skills, "./skills");
  assert.equal(server.name, pkg.mcpName);
  assert.equal(server.name, "io.github.udify-hq/unbox-channel");
  assert.equal(server.version, pkg.version);
  assert.equal(server.packages[0]!.identifier, pkg.name);
  assert.equal(server.packages[0]!.version, pkg.version);
  assert.equal(server.packages[0]!.transport.type, "stdio");
  assert.equal(server.packages[0]!.packageArguments[0]!.value, "mcp");
  assert.ok(server.description.length <= 100, "the MCP Registry limits the description to 100 characters");
  assert.ok(pkg.files.includes("skills"));

  // 0.3.0 includes mcp. The plugin launch line stays on the git source and does not pin the npm package.
  const launch = plugin.mcpServers["unbox-channel"]!;
  assert.equal(launch.command, "npx");
  assert.deepEqual(launch.args, ["-y", "github:udify-hq/unbox-channel", "mcp"]);
  assert.ok(!launch.args.includes(`unbox-channel@${pkg.version}`));

  assert.equal(marketplace.name, "unbox");
  assert.equal(marketplace.plugins[0]!.name, "unbox-channel");
  assert.equal(marketplace.plugins[0]!.source, "./");
});
