#!/usr/bin/env node

const https = require('https');
const fs = require('fs');
const os = require('os');
const path = require('path');

// ── Credentials ──────────────────────────────────────────────────
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  fs.readFileSync(filePath, 'utf8')
    .split('\n')
    .forEach((line) => {
      const match = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
    });
}

loadEnvFile(path.join(os.homedir(), '.trello-credentials'));

const KEY = process.env.TRELLO_API_KEY;
const TOKEN = process.env.TRELLO_TOKEN;
const BOARD_ID = process.env.TRELLO_BOARD_ID;

function requireCredentials() {
  if (!KEY || !TOKEN) {
    console.error('Error: Missing credentials.');
    console.error('Create ~/.trello-credentials with:');
    console.error('  TRELLO_API_KEY=your_key');
    console.error('  TRELLO_TOKEN=your_token');
    process.exit(1);
  }
}

// ── HTTP helper ──────────────────────────────────────────────────
function get(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            const data = JSON.parse(body);
            if (res.statusCode >= 400) {
              reject(new Error(data.message || `HTTP ${res.statusCode}`));
            } else {
              resolve(data);
            }
          } catch {
            reject(new Error('Invalid JSON response'));
          }
        });
      })
      .on('error', reject);
  });
}

// ── card ─────────────────────────────────────────────────────────
// Returns { type: 'shortId'|'boardNumber', value }
function parseCardInput(raw) {
  const urlMatch = raw.match(/trello\.com\/c\/([^/?#]+)/);
  if (urlMatch) return { type: 'shortId', value: urlMatch[1] };
  if (/^\d+$/.test(raw)) return { type: 'boardNumber', value: parseInt(raw, 10) };
  return { type: 'shortId', value: raw };
}

async function resolveCardId(input) {
  if (input.type === 'shortId') return input.value;

  // board-relative number → fetch board cards and match by idShort
  if (!BOARD_ID) {
    console.error('Error: TRELLO_BOARD_ID is required to look up cards by number.');
    console.error('Add it to ~/.trello-credentials:');
    console.error('  TRELLO_BOARD_ID=your_board_id');
    process.exit(1);
  }

  const params = new URLSearchParams({ key: KEY, token: TOKEN, fields: 'id,idShort', filter: 'open' });
  const cards = await get(`https://api.trello.com/1/boards/${BOARD_ID}/cards?${params}`);
  const found = cards.find((c) => c.idShort === input.value);
  if (!found) {
    console.error(`Error: No card with number ${input.value} found on board ${BOARD_ID}`);
    process.exit(1);
  }
  return found.id;
}

function formatCard(card) {
  const lines = [];

  lines.push(`# Trello Card: ${card.name}`);
  lines.push(`**URL:** ${card.shortUrl}`);

  if (card.labels && card.labels.length)
    lines.push(`**Labels:** ${card.labels.map((l) => l.name || l.color).join(', ')}`);

  if (card.due)
    lines.push(`**Due:** ${new Date(card.due).toLocaleDateString('en-US', { dateStyle: 'medium' })}`);

  if (card.members && card.members.length)
    lines.push(`**Assigned to:** ${card.members.map((m) => m.fullName || m.username).join(', ')}`);

  if (card.desc) {
    lines.push('');
    lines.push('## Description');
    lines.push(card.desc);
  }

  if (card.checklists && card.checklists.length) {
    for (const cl of card.checklists) {
      lines.push('');
      lines.push(`## Checklist: ${cl.name}`);
      for (const item of cl.checkItems) lines.push(`- [${item.state === 'complete' ? 'x' : ' '}] ${item.name}`);
    }
  }

  const comments = (card.actions || []).filter((a) => a.type === 'commentCard');
  if (comments.length) {
    lines.push('');
    lines.push('## Comments');
    for (const a of comments) {
      const author = a.memberCreator?.fullName || a.memberCreator?.username || 'Unknown';
      const date = new Date(a.date).toLocaleDateString('en-US', { dateStyle: 'medium' });
      lines.push(`\n**${author}** (${date}):\n${a.data.text}`);
    }
  }

  if (card.attachments && card.attachments.length) {
    lines.push('');
    lines.push('## Attachments');
    for (const att of card.attachments) lines.push(`- [${att.name}](${att.url})`);
  }

  return lines.join('\n');
}

async function cmdCard(raw) {
  const cardId = await resolveCardId(parseCardInput(raw));
  const params = new URLSearchParams({
    key: KEY,
    token: TOKEN,
    fields: 'id,name,desc,due,dueComplete,labels,idMembers,idList,shortUrl',
    attachments: 'true',
    attachment_fields: 'id,name,url,mimeType',
    actions: 'commentCard',
    action_limit: '50',
    members: 'true',
    member_fields: 'id,fullName,username',
    checklists: 'all',
    checklist_fields: 'all',
  });
  const card = await get(`https://api.trello.com/1/cards/${cardId}?${params}`);
  console.log(formatCard(card));
}

// ── list ─────────────────────────────────────────────────────────
function formatListCards(list, listId) {
  const cards = list.cards || [];
  const lines = [];

  lines.push(`# Cards in List: ${list.name}`);
  lines.push(`**List ID:** ${listId}`);
  lines.push(`**Total cards:** ${cards.length}`);
  lines.push('');

  if (!cards.length) {
    lines.push('_No open cards in this list._');
    return lines.join('\n');
  }

  for (const card of cards) {
    const due = card.due ? new Date(card.due).toLocaleDateString('en-US', { dateStyle: 'medium' }) : '—';
    const labels = card.labels && card.labels.length ? card.labels.map((l) => l.name || l.color).join(', ') : 'none';
    lines.push(`- [${card.name}](${card.shortUrl}) — Due: ${due} — Labels: ${labels}`);
  }

  return lines.join('\n');
}

async function cmdList(listId) {
  const params = new URLSearchParams({
    key: KEY,
    token: TOKEN,
    fields: 'name',
    cards: 'open',
    card_fields: 'id,name,shortUrl,due,labels,idShort',
  });
  const list = await get(`https://api.trello.com/1/lists/${listId}?${params}`);
  console.log(formatListCards(list, listId));
}

// ── board ────────────────────────────────────────────────────────
function parseBoardInput(raw) {
  const urlMatch = raw.match(/trello\.com\/b\/([^/?#]+)/);
  return urlMatch ? urlMatch[1] : raw;
}

function formatBoard(board) {
  const lines = [];

  if (board.closed) lines.push('> **Note:** This board is archived/closed.', '');

  lines.push(`# Trello Board: ${board.name}`);
  lines.push(`**URL:** ${board.url}`);
  lines.push('');
  lines.push('## Description');
  lines.push(board.desc || '_(none)_');

  const lists = board.lists || [];
  lines.push('');
  lines.push('## Lists');
  if (!lists.length) {
    lines.push('_No open lists on this board._');
  } else {
    for (const list of lists) lines.push(`- ${list.name} (\`${list.id}\`)`);
  }

  return lines.join('\n');
}

async function cmdBoard(raw) {
  const boardId = parseBoardInput(raw);
  const params = new URLSearchParams({
    key: KEY,
    token: TOKEN,
    fields: 'name,desc,url,closed',
    lists: 'open',
    list_fields: 'name,id',
  });
  const board = await get(`https://api.trello.com/1/boards/${boardId}?${params}`);
  console.log(formatBoard(board));
}

// ── Main ─────────────────────────────────────────────────────────
function printUsage() {
  console.error('Usage:');
  console.error('  trello-cli.js card <card-url-or-id-or-number>');
  console.error('  trello-cli.js list <list-id>');
  console.error('  trello-cli.js board <board-id-or-url>');
}

async function main() {
  const [subcommand, arg] = process.argv.slice(2);

  if (!subcommand || !arg || !['card', 'list', 'board'].includes(subcommand)) {
    printUsage();
    process.exit(1);
  }

  requireCredentials();

  try {
    if (subcommand === 'card') await cmdCard(arg.trim());
    else if (subcommand === 'list') await cmdList(arg.trim());
    else if (subcommand === 'board') await cmdBoard(arg.trim());
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

main();
