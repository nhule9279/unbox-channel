import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { runChannelCommand } from "./channel-run.ts";
import { CHANNELS } from "./config.ts";
import { explainResult } from "./explain.ts";
import { THUMBNAIL_LABELS } from "./signals/thumbnails.ts";
import { VERSION } from "./version.ts";

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

const textResult = (text: string, isError = false): ToolResult => ({
  content: [{ type: "text", text }],
  ...(isError ? { isError } : {}),
});

/**
 * Read-only MCP server for the commands that exist (issue #15).
 * teardown_channel is `channel --json` without the HTML report. explain_signal is `explain`.
 * break_down_channel, teardown_video and check_differentiation wait until those commands exist.
 */
export function createMcpServer(): McpServer {
  const server = new McpServer({ name: "unbox-channel", version: VERSION });

  server.registerTool(
    "teardown_channel",
    {
      title: "Tear down a channel",
      description: `Same JSON as \`unbox-channel channel ... --json\`. One channel, or up to ${CHANNELS.maxPerRun} side by side. Give channel references in channels, or snapshot files in from, not both. Read-only. Does not write the HTML report.`,
      inputSchema: {
        channels: z.array(z.string()).optional().describe("@handle, channel id or channel URL"),
        from: z.array(z.string()).optional().describe("Paths to channel snapshot JSON files, instead of fetching"),
        top: z.number().optional().describe("How many most viewed and newest videos to list. A whole number of 1 or more. Default 5."),
        thumbnailLabels: z
          .record(z.string(), z.array(z.string()))
          .optional()
          .describe(`What each thumbnail shows, by video id. Labels: ${THUMBNAIL_LABELS.join(", ")}. Lines built from them are marked "judgment".`),
        commentThemeNames: z
          .record(z.string(), z.string())
          .optional()
          .describe('A name for a comment keyword: {"<keyword>": "<name>"}. The name is marked "judgment". The tool does not write a name.'),
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async (args) => {
      try {
        const prepared = await runChannelCommand({
          files: args.from ?? [],
          refs: args.channels ?? [],
          top: args.top === undefined ? undefined : String(args.top),
          lang: undefined,
          thumbnailLabelsPath: undefined,
          ...(args.thumbnailLabels !== undefined ? { thumbnailLabelsRaw: args.thumbnailLabels } : {}),
          ...(args.commentThemeNames !== undefined ? { commentThemeNamesRaw: args.commentThemeNames } : {}),
          json: true,
        });
        if (prepared.status === 2) return textResult(prepared.stderr, true);
        return textResult(prepared.stdout);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return textResult(`${message}\n`, true);
      }
    },
  );

  server.registerTool(
    "explain_signal",
    {
      title: "Explain a signal",
      description: "How each number is computed and the thresholds it uses. Same text as `unbox-channel explain [signal]`. Omit signal to print every signal. Read-only.",
      inputSchema: {
        signal: z.string().optional().describe("One signal name. Omit to print every signal."),
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ signal }) => {
      const result = explainResult(signal);
      if (result.status !== 0) return textResult(result.stderr, true);
      return textResult(result.stdout);
    },
  );

  return server;
}

export async function startMcpServer(): Promise<void> {
  await createMcpServer().connect(new StdioServerTransport());
}
