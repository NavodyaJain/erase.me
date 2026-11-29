# 0015 No Calendar or Drive connectors
Status: accepted · 2026-11-29 · Owner decision · PRD section 9 · TRD 4, 7.1

## Context
The TRD planned a Calendar and Drive stub beside the Gmail MCP server, to show MCP connectors.

## Decision
Calendar and Drive connectors are **not in launch scope**, not even as stubs. The only MCP connector is the **read-only Gmail
server** (metadata and thread headers, no send tool).

## Why
- Every extra Google permission makes Google's verification harder.
- Gmail is enough to show MCP in real use.

## Consequences
- No Calendar or Drive scope is requested, in any environment.
- Adding one later needs a new decision.
