'use strict';

/**
 * Import a slang CSV into internal/slang/slang.json (raw, not deployed) and internal/slang/slang-public.json (curated fields only).
 *
 * Usage:
 *   node scripts/import-slang.js
 *   node scripts/import-slang.js path/to/slang-log.csv
 *
 * Columns: word, meaning, example, region_tag, region_detail, (optional genre, ; separated),
 * source_url, source_url_2, first_seen, logged_on, confidence, notes,
 * plus Song Lab fields: define, explicit (yes/no), variants (; separated), source_note (who vouched when there is no URL).
 * Profanity is flagged from the notes and from a small word list.
 * The script does not call the network.
 */

const fs = require('fs');
const path = require('path');

const PROFANITY_RE = /\b(bih|bitch|fuck|fucking|shit|nigga|nigger|asshole|pussy|cock|dick)\b/i;

function parseCsv(text) {
  var rows = [];
  var row = [];
  var cell = '';
  var inQuotes = false;
  var i = 0;
  var src = String(text || '').replace(/^\uFEFF/, '');
  while (i < src.length) {
    var ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      cell += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === ',') {
      row.push(cell);
      cell = '';
      i += 1;
      continue;
    }
    if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell);
      cell = '';
      if (row.some(function (value) { return String(value || '').trim(); })) rows.push(row);
      row = [];
      i += 1;
      continue;
    }
    cell += ch;
    i += 1;
  }
  if (cell.length || row.length) {
    row.push(cell);
    if (row.some(function (value) { return String(value || '').trim(); })) rows.push(row);
  }
  return rows;
}

function flagProfanity(entry) {
  var blob = [entry.word, entry.example, entry.notes].join(' ');
  if (/profan/i.test(entry.notes || '')) return true;
  return PROFANITY_RE.test(blob);
}

function toEntry(header, cells) {
  var raw = {};
  header.forEach(function (key, index) {
    raw[String(key || '').trim()] = String(cells[index] || '').trim();
  });
  var sources = [raw.source_url, raw.source_url_2].filter(Boolean);
  var entry = {
    word: raw.word,
    meaning: raw.meaning,
    example: raw.example,
    region_tag: raw.region_tag,
    region_detail: raw.region_detail,
    sources: sources,
    first_seen: raw.first_seen,
    logged_on: raw.logged_on,
    confidence: raw.confidence,
    notes: raw.notes,
    genre: String(raw.genre || '').split(/[;|]/).map(function (g) { return g.trim(); }).filter(Boolean),
  };
  // Song Lab tap-to-define fields. Kept on import so the CSV is the full source of truth.
  if (raw.define) entry.define = raw.define;
  if (raw.source_note) entry.source_note = raw.source_note;
  if (raw.variants) entry.variants = raw.variants.split(/[;|]/).map(function (v) { return v.trim(); }).filter(Boolean);
  entry.explicit = /^(1|true|yes|y)$/i.test(raw.explicit || '');
  entry.profanity = flagProfanity(entry);
  return entry;
}

function importCsv(csvText) {
  var rows = parseCsv(csvText);
  if (!rows.length) return [];
  var header = rows[0].map(function (key) { return String(key || '').trim(); });
  return rows.slice(1).map(function (cells) { return toEntry(header, cells); }).filter(function (entry) {
    return entry.word;
  });
}

// Fields that may leave the building. Everything else in the raw log (notes, source_note,
// confidence, first_seen) stays internal. Add a field here only on purpose.
var PUBLIC_FIELDS = ['word', 'meaning', 'define', 'example', 'variants', 'region_tag', 'region_detail', 'genre', 'sources', 'logged_on', 'explicit', 'profanity'];

function publicEntry(entry) {
  var out = {};
  PUBLIC_FIELDS.forEach(function (key) {
    if (entry[key] !== undefined) out[key] = entry[key];
  });
  return out;
}

function publicPayload(entries) {
  var rows = entries.map(publicEntry);
  return { count: rows.length, entries: rows };
}

function main() {
  var dir = path.join(__dirname, '..', 'internal', 'slang');
  var input = process.argv[2] || path.join(dir, 'slang-log.csv');
  var output = path.join(dir, 'slang.json');
  var publicOutput = path.join(dir, 'slang-public.json');
  var csv = fs.readFileSync(input, 'utf8');
  var entries = importCsv(csv);
  var payload = {
    imported_from: path.basename(input),
    count: entries.length,
    entries: entries,
  };
  fs.writeFileSync(output, JSON.stringify(payload, null, 2) + '\n');
  fs.writeFileSync(publicOutput, JSON.stringify(publicPayload(entries), null, 2) + '\n');
  console.log('Wrote ' + entries.length + ' slang rows to ' + output + ' and the curated copy to ' + publicOutput);
}

if (require.main === module) main();

module.exports = {
  importCsv: importCsv,
  parseCsv: parseCsv,
  flagProfanity: flagProfanity,
  publicEntry: publicEntry,
  publicPayload: publicPayload,
  PUBLIC_FIELDS: PUBLIC_FIELDS,
};
