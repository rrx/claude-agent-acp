import { Command } from "commander";

export type ParsedCliOptions = {
  cli: boolean;
  jsonSchema?: object;
};

/**
 * Parse argv into CLI options. For use by index entrypoint and tests.
 * Invalid --json-schema value throws an Error (caller should log and exit).
 */
export function parseArgv(argv: string[]): ParsedCliOptions {
  const program = new Command();
  program
    .name("claude-agent-acp")
    .description("ACP-compatible coding agent powered by the Claude Agent SDK")
    .option("--cli", "Delegate to Claude Agent SDK CLI")
    .option(
      "--json-schema <schema>",
      "JSON Schema for structured output validation. Example: {\"type\":\"object\",\"properties\":{\"name\":{\"type\":\"string\"}},\"required\":[\"name\"]}",
    );

  program.parse(argv);
  const opts = program.opts();

  let jsonSchema: object | undefined;
  if (opts.jsonSchema != null && opts.jsonSchema !== "") {
    try {
      const parsed = JSON.parse(opts.jsonSchema) as unknown;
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
  };
}

/**
 * Strip our known flags from argv so the SDK CLI sees a clean argv.
 */
export function stripKnownArgs(argv: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--cli") continue;
    if (argv[i] === "--json-schema") {
      i++; // skip the value
      continue;
    }
    out.push(argv[i]);
  }
  return out;
}
