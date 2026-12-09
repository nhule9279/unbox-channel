import { spawn } from "node:child_process";

/**
 * The command that opens one saved report. The path is a single argument.
 * On Windows, `start` takes an empty title first so the path is not read as a title.
 * The shell is off: the path is not passed through shell syntax.
 */
export function openerCommand(platform: NodeJS.Platform, file: string): { command: string; args: string[] } {
  if (platform === "darwin") return { command: "open", args: [file] };
  if (platform === "win32") return { command: "cmd.exe", args: ["/c", "start", "", file] };
  return { command: "xdg-open", args: [file] };
}

/** Start the opener and return once it has launched. The process is not waited on. */
export function openSavedReport(file: string): Promise<void> {
  const { command, args } = openerCommand(process.platform, file);
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { shell: false, detached: true, stdio: "ignore", windowsHide: true });
    child.once("error", reject);
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  });
}
