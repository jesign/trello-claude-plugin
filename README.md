# trello-tools

A Claude Code plugin that brings Trello card, list, and board content into your
Claude Code context as clean Markdown — no `npm install`, no external server,
just your own Trello API key.

## Prerequisites

- Node.js 18+ (used to run the bundled script — no dependencies installed)
- A Trello account and API key/token
- Claude Code

## Install

```
/plugin marketplace add jesign/trello-claude-plugin
/plugin install trello@trello-tools
```

## Configure your Trello credentials

1. Get a Trello API key at [trello.com/power-ups/admin](https://trello.com/power-ups/admin).
2. Generate a **read-only** personal token (this plugin never writes to Trello):
   ```
   https://trello.com/1/authorize?expiration=never&scope=read&response_type=token&name=trello-claude-plugin&key=YOUR_API_KEY
   ```
3. Create `~/.trello-credentials` — a small dotfile in your home directory (outside
   this repo, never committed) holding your personal Trello API key/token:
   ```
   TRELLO_API_KEY=your_api_key_here
   TRELLO_TOKEN=your_token_here
   TRELLO_BOARD_ID=your_board_id_here   # optional, only for numeric card shorthand
   ```

Environment variables `TRELLO_API_KEY` / `TRELLO_TOKEN`, if already exported in your
shell, always take priority over the file.

**Why manual setup, not an install-time prompt?** Claude Code's `userConfig` field can
prompt for and securely store values like this at install time, but that mechanism only
reaches MCP/LSP server processes and hook commands — not the shell command a skill uses to
invoke a bundled script (that path explicitly rejects `${user_config.*}` substitution to
prevent secrets from leaking into a shell string). Wiring `userConfig` up here would mean
adding a bootstrap hook just to write this same file for you. Given this plugin is
intentionally a single dependency-free script, manual setup keeps it simple with no extra
moving parts.

## Usage

### `/trello-card <card-url-or-id>`

Fetch a single card's title, description, labels, due date, assignees, checklists,
comments, and attachments.

```
/trello-card https://trello.com/c/abc123/42-fix-login-redirect
```

### `/trello-list <list-id>`

List every open card in a Trello list (column) — name, URL, due date, labels.

```
/trello-list 5f8a1b2c3d4e5f6789abcdef
```

### `/trello-board <board-id-or-url>`

Show a board's name, description, and lists.

```
/trello-board https://trello.com/b/xyz789/my-board
```

### `/trello-analyze <card-url-or-id>`

Fetch a card and get a structured assessment: type, summary, key details,
missing info/risks, and suggested next steps.

```
/trello-analyze https://trello.com/c/abc123/42-fix-login-redirect
```

## How it works

Each skill shells out to a single bundled, dependency-free Node script
(`plugins/trello/scripts/trello-cli.js`) that calls the Trello REST API directly.
Credentials are read only from your local `~/.trello-credentials` file or environment
variables — never transmitted anywhere but `api.trello.com`, and never stored in
this repo.

## Troubleshooting

- **Missing credentials** — the script exits with instructions to create
  `~/.trello-credentials`. See [Configure your Trello credentials](#configure-your-trello-credentials).
- **401 Unauthorized** — your API key/token is invalid or expired; regenerate the token.
- **404 Not Found** — the card/list/board ID is wrong, or your token doesn't have
  access to that board.
- **429 Too Many Requests** — you've hit Trello's rate limit; wait and retry.

## Roadmap / not included

- Write operations (create/update a card, add a comment) — deliberately out of
  scope for v0.1. This plugin is read-only by design.
- "Cards assigned to me" across a board.
- Assignee-name resolution in `/trello-list` and `/trello-board` output.

## License

MIT — see [LICENSE](LICENSE).
