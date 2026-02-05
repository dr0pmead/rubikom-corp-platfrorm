import { rmSync } from "node:fs";
import { spawn } from "node:child_process";

rmSync(new URL("../.next", import.meta.url), { recursive: true, force: true });

const npmExecPath = process.env.npm_execpath;
const isWin = process.platform === "win32";

const child = npmExecPath
  ? spawn(process.execPath, [npmExecPath, "run", "dev"], { stdio: "inherit" })
  : spawn(isWin ? "npm.cmd" : "npm", ["run", "dev"], {
      stdio: "inherit",
      shell: isWin,
    });

child.on("exit", (code) => process.exit(code ?? 0));
