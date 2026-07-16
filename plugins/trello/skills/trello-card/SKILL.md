---
name: trello-card
description: Fetch a single Trello card's full details — title, description, labels, due date, assigned members, checklists, comments, and attachments — as Markdown. Use when the user shares a Trello card URL or ID and wants to see, read, or get the contents/context of that card. Trigger on phrases like "get this card", "show me this Trello card", "what's in card X", "pull up this ticket", or any Trello card link/ID paired with a retrieval intent.
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/../../scripts/*)
argument-hint: <card-url-or-id>
---

# Trello Card

Fetch full details for one Trello card and present them as Markdown.

## Usage

```
/trello-card <card-url-or-id>
```

## Instructions

1. **Parse input** — accept a full URL (`https://trello.com/c/XXXX/...`), a short card ID, or (only if the user's `TRELLO_BOARD_ID` is configured) a bare board-relative card number. If no argument was given, ask for one.
2. **Run:**
   ```bash
   node ${CLAUDE_SKILL_DIR}/../../scripts/trello-cli.js card <raw-arg>
   ```
3. If it fails with a credentials error, point the user to this plugin's README setup section — do not attempt to create or guess credentials yourself.
4. Otherwise, present the returned Markdown to the user as-is. Don't summarize it away unless they asked for a summary (use `/trello-analyze` for that).
