import { describe, it, expect } from "vitest";
import { parseArgv, stripKnownArgs } from "../cli.js";

describe("parseArgv", () => {
  it("parses no flags as ACP mode", () => {
    const argv = ["node", "dist/index.js"];
    const opts = parseArgv(argv);
    expect(opts.cli).toBe(false);
    expect(opts.jsonSchema).toBeUndefined();
    expect(opts.model).toBeUndefined();
  });

  it("parses --cli", () => {
    const opts = parseArgv(["node", "index.js", "--cli"]);
    expect(opts.cli).toBe(true);
    expect(opts.jsonSchema).toBeUndefined();
  });

  it("parses --json-schema with valid JSON object", () => {
    const schema = '{"type":"object","properties":{"name":{"type":"string"}},"required":["name"]}';
    const opts = parseArgv(["node", "index.js", "--json-schema", schema]);
    expect(opts.cli).toBe(false);
    expect(opts.jsonSchema).toEqual({
      type: "object",
      properties: { name: { type: "string" } },
      required: ["name"],
    });
  });

  it("throws on invalid JSON for --json-schema", () => {
    expect(() => parseArgv(["node", "index.js", "--json-schema", "not-json"])).toThrow(
      "--json-schema must be valid JSON",
    );
  });

  it("throws when --json-schema value is not a JSON object", () => {
    expect(() => parseArgv(["node", "index.js", "--json-schema", "[]"])).toThrow(
      "--json-schema must be a JSON object",
    );
    expect(() => parseArgv(["node", "index.js", "--json-schema", "42"])).toThrow(
      "--json-schema must be a JSON object",
    );
  });

  it("reads --json-schema from env when value is @env:VAR_NAME", () => {
    const schema = '{"type":"object","properties":{"x":{"type":"number"}},"required":["x"]}';
    const orig = process.env.CLAUDE_AGENT_ACP_TEST_SCHEMA;
    process.env.CLAUDE_AGENT_ACP_TEST_SCHEMA = schema;
    try {
      const opts = parseArgv(["node", "index.js", "--json-schema", "@env:CLAUDE_AGENT_ACP_TEST_SCHEMA"]);
      expect(opts.jsonSchema).toEqual({
        type: "object",
        properties: { x: { type: "number" } },
        required: ["x"],
      });
    } finally {
      if (orig !== undefined) {
        process.env.CLAUDE_AGENT_ACP_TEST_SCHEMA = orig;
      } else {
        delete process.env.CLAUDE_AGENT_ACP_TEST_SCHEMA;
      }
    }
  });

  it("parses --model", () => {
    const opts = parseArgv(["node", "index.js", "--model", "opus"]);
    expect(opts.model).toBe("opus");
  });

  it("parses --model with value that gets trimmed", () => {
    const opts = parseArgv(["node", "index.js", "--model", "  sonnet[1m]  "]);
    expect(opts.model).toBe("sonnet[1m]");
  });

  it("throws when @env:VAR_NAME env var is unset", () => {
    const orig = process.env.CLAUDE_AGENT_ACP_NONEXISTENT_VAR;
    delete process.env.CLAUDE_AGENT_ACP_NONEXISTENT_VAR;
    try {
      expect(() =>
        parseArgv(["node", "index.js", "--json-schema", "@env:CLAUDE_AGENT_ACP_NONEXISTENT_VAR"]),
      ).toThrow("environment variable is not set or empty");
    } finally {
      if (orig !== undefined) {
        process.env.CLAUDE_AGENT_ACP_NONEXISTENT_VAR = orig;
      }
    }
  });
});

describe("stripKnownArgs", () => {
  it("removes --cli and leaves the rest", () => {
    const argv = ["node", "index.js", "--cli", "other"];
    expect(stripKnownArgs(argv)).toEqual(["node", "index.js", "other"]);
  });

  it("removes --json-schema and its value", () => {
    const argv = ["node", "index.js", "--json-schema", '{"a":1}', "rest"];
    expect(stripKnownArgs(argv)).toEqual(["node", "index.js", "rest"]);
  });

  it("removes both --cli and --json-schema with value", () => {
    const argv = ["node", "index.js", "--cli", "--json-schema", "{}"];
    expect(stripKnownArgs(argv)).toEqual(["node", "index.js"]);
  });

  it("removes --model and its value", () => {
    const argv = ["node", "index.js", "--model", "opus", "rest"];
    expect(stripKnownArgs(argv)).toEqual(["node", "index.js", "rest"]);
  });
});
