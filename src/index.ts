#!/usr/bin/env node

import { loadManagedSettings, applyEnvironmentSettings } from "./utils.js";
import { runAcp } from "./acp-agent.js";
import { parseArgv, stripKnownArgs } from "./cli.js";

try {
  const opts = parseArgv(process.argv);

  if (opts.cli) {
    process.argv = stripKnownArgs(process.argv);
    // Exit promptly on Ctrl+C / SIGTERM instead of hanging (SDK CLI may not exit the process)
    const exitOnSignal = () => process.exit(130);
    process.once("SIGINT", exitOnSignal);
    process.once("SIGTERM", exitOnSignal);
    // @ts-expect-error -- no types
    await import("@anthropic-ai/claude-agent-sdk/cli.js");
  } else {
    const outputFormat =
      opts.jsonSchema != null
        ? { type: "json_schema" as const, schema: opts.jsonSchema }
        : undefined;

    const modelId = opts.model;

    const managedSettings = loadManagedSettings();
    if (managedSettings) {
      applyEnvironmentSettings(managedSettings);
    }

    // stdout is used to send messages to the client
    // we redirect everything else to stderr to make sure it doesn't interfere with ACP
    console.log = console.error;
    console.info = console.error;
    console.warn = console.error;
    console.debug = console.error;

    process.on("unhandledRejection", (reason, promise) => {
      console.error("Unhandled Rejection at:", promise, "reason:", reason);
    });

    runAcp({ outputFormat, modelId });

    // Keep process alive
    process.stdin.resume();
  }
} catch (err) {
  if (err instanceof Error) {
    console.error("claude-agent-acp-fork:", err.message);
  }
  process.exit(1);
}
