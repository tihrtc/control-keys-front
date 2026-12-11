const { spawn } = require("child_process");
const path = require("path");

const agentPath = path.join(__dirname, "print-agent.js");
const nextBin = require.resolve("next/dist/bin/next");

const printerProcess = spawn(process.execPath, [agentPath], {
  stdio: "inherit",
});

const nextProcess = spawn(process.execPath, [nextBin, "dev"], {
  stdio: "inherit",
});

function shutdown(signal) {
  printerProcess.kill(signal);
  nextProcess.kill(signal);
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

nextProcess.on("exit", (code) => {
  printerProcess.kill();
  process.exit(code ?? 0);
});