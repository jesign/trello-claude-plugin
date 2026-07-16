---
name: trello-list
description: List every open card in a given Trello list (column) — name, URL, due date, labels. Use when the user wants an overview of all cards in a specific Trello list/column, e.g. "what's in the Backlog list", "show me all cards in list X", "give me the cards in this column".
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/../../scripts/*)
argument-hint: <list-id> | <board-id-or-url> "<list name>"
---

# Trello List

List the cards in a Trello list.

## Usage

```
/trello-list <list-id>
/trello-list <board-id-or-url> "<list name>"
```

## Instructions

1. **If given a raw list ID** (a 24-char hex string or short link), use it directly:
   ```bash
   node ${CLAUDE_SKILL_DIR}/../../scripts/trello-cli.js list <list-id>
   ```
2. **If given a board (ID or URL) plus a list name instead** — Trello list IDs aren't derivable from names or URLs, so resolve it first:
   ```bash
   node ${CLAUDE_SKILL_DIR}/../../scripts/trello-cli.js board <board-id-or-url>
   ```
   Match the list name case-insensitively against the `## Lists` output, then run step 1 with the matched ID. If no list matches, tell the user which list names were found instead.
3. Present the returned Markdown as-is.
