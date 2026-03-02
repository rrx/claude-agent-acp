import { Command } from "commander";

export type ParsedCliOptions = {
  cli: boolean;
  jsonSchema?: object;
  model?: string;
};

/**
 * Parse argv into CLI options. For use by index entrypoint and tests.
 * Invalid --json-schema value throws an Error (caller should log and exit).
 */
export function parseArgv(argv: string[]): ParsedCliOptions {
  const program = new Command();
  program
    .name("claude-agent-acp-fork")
    .description("ACP-compatible coding agent powered by the Claude Agent SDK")
    .option("--cli", "Delegate to Claude Agent SDK CLI")
    .option(
      "--json-schema <schema>",
      "JSON Schema for structured output (inline JSON, or @env:VAR_NAME to read from an env var). Example: {\"type\":\"object\",\"properties\":{\"name\":{\"type\":\"string\"}},\"required\":[\"name\"]} or @env:ACP_JSON_SCHEMA",
    )
    .option(
      "--model <id>",
      "Claude model to use (e.g. default, sonnet[1m], opus, opus[1m], haiku). Overrides managed settings.",
    );

  program.parse(argv);
  const opts = program.opts();

  let jsonSchema: object | undefined;
  if (opts.jsonSchema != null && opts.jsonSchema !== "") {
    let raw = opts.jsonSchema as string;
    const envMatch = raw.match(/^@env:(.+)$/);
    if (envMatch) {
      const varName = envMatch[1].trim();
      if (!varName) {
        throw new Error("--json-schema @env: requires an environment variable name");
      }
      const value = process.env[varName];
      if (value === undefined || value === "") {
        throw new Error(`--json-schema @env:${varName}: environment variable is not set or empty`);
      }
      raw = value;
    }
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        jsonSchema = parsed as object;
      } else {
        throw new Error("--json-schema must be a JSON object");
      }
    } catch (err) {
      if (err instanceof SyntaxError) {
        throw new Error("--json-schema must be valid JSON");
      }
      throw err;
    }
  }

  return {
    cli: opts.cli === true,
    jsonSchema,
    model: typeof opts.model === "string" && opts.model.trim() !== "" ? opts.model.trim() : undefined,
  };
}

/**
 * Strip our known flags from argv so the SDK CLI sees a clean argv.
 */
export function stripKnownArgs(argv: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--cli") continue;
    if (argv[i] === "--json-schema" || argv[i] === "--model") {
      i++; // skip the value
      continue;
    }
    out.push(argv[i]);
  }
  return out;
}
