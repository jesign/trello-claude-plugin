---
name: trello-board
description: Show a Trello board's name, description, and its lists (columns). Use when the user wants an overview of a board itself rather than its cards — its purpose, or what lists/columns it has. Trigger on phrases like "show me this board", "what lists are on this board", "describe this Trello board".
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/../../scripts/*)
argument-hint: <board-id-or-url>
---

# Trello Board

Show a board's name, description, and lists.

## Usage

```
/trello-board <board-id-or-url>
```

## Instructions

1. Accept either a full board URL (`https://trello.com/b/BOARD_ID/board-name`) or a raw board ID.
2. Run:
   ```bash
   node ${CLAUDE_SKILL_DIR}/../../scripts/trello-cli.js board <raw-arg>
   ```
3. Present the returned Markdown as-is.
