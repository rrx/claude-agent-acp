# ACP adapter for the Claude Agent SDK

[![npm](https://img.shields.io/npm/v/%40zed-industries%2Fclaude-agent-acp)](https://www.npmjs.com/package/@zed-industries/claude-agent-acp)

Use [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview#branding-guidelines) from [ACP-compatible](https://agentclientprotocol.com) clients such as [Zed](https://zed.dev)!

This tool implements an ACP agent by using the official [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview), supporting:

- Context @-mentions
- Images
- Tool calls (with permission requests)
- Following
- Edit review
- TODO lists
- Interactive (and background) terminals
- Custom [Slash commands](https://docs.anthropic.com/en/docs/claude-code/slash-commands)
- Client MCP servers

Learn more about the [Agent Client Protocol](https://agentclientprotocol.com/).

## How to use

### Zed

The latest version of Zed can already use this adapter out of the box.

To use Claude Agent, open the Agent Panel and click "New Claude Agent Thread" from the `+` button menu in the top-right:

https://github.com/user-attachments/assets/ddce66c7-79ac-47a3-ad59-4a6a3ca74903

Read the docs on [External Agent](https://zed.dev/docs/ai/external-agents) support.

### Other clients

Or try it with any of the other [ACP compatible clients](https://agentclientprotocol.com/overview/clients)!

#### Installation

Install the adapter from `npm`:

```bash
npm install -g @zed-industries/claude-agent-acp
```

You can then use `claude-agent-acp-fork` as a regular ACP agent:

```
ANTHROPIC_API_KEY=sk-... claude-agent-acp-fork
```

#### Single-file executable

Pre-built single-file binaries are available on the [Releases](https://github.com/zed-industries/claude-agent-acp/releases) page for Linux, macOS, and Windows.
These binaries bundle everything needed and don't require Node.js.

### Structured output

You can request validated JSON output from the agent by passing a JSON Schema with `--json-schema`. The agent will constrain its final response to match your schema.

Example:

```bash
claude-agent-acp-fork --json-schema '{"type":"object","properties":{"name":{"type":"string"}},"required":["name"]}'
```

Use `--model <id>` to set the Claude model (e.g. `default`, `sonnet[1m]`, `opus`, `opus[1m]`, `haiku`). This overrides any model from managed settings.

When the agent command is spawned by another process (e.g. an ACP client) that does not expand shell variables, use `@env:VAR_NAME` to read the schema from an environment variable:

```bash
export ACP_JSON_SCHEMA="$(cat schema.json)"
claude-agent-acp-fork --json-schema @env:ACP_JSON_SCHEMA
```

When the agent finishes a turn successfully with structured output, the prompt response includes the validated data under `_meta.structuredOutput` so clients can use it directly. During the turn, the same payload may be sent once as a `session_info_update` with `_meta.structuredOutput`. The agent advertises support via `agentCapabilities._meta.structuredOutput` in the `initialize` response so clients can detect the capability without relying on implementation-specific details.

**Precedence:** If a session is created with `_meta.claudeCode.options.outputFormat` (e.g. from the client), that schema overrides the `--json-schema` command-line value. Client-provided schema wins over CLI.

### Claude message logging (debugging)

Set `CLAUDE_AGENT_ACP_MESSAGE_LOG_DIR` to a directory path to log every raw message from the Claude SDK to a JSONL file per session. Files are named `{sessionId}.claude-messages.jsonl`; each line is a JSON object with `_timestamp` and `message` (the exact SDK message). Useful for debugging stream shape, `result` vs `structured_output`, etc.

```bash
export CLAUDE_AGENT_ACP_MESSAGE_LOG_DIR=/path/to/logs
claude-agent-acp-fork
```

## License

Apache-2.0
