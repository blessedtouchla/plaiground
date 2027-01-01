#!/usr/bin/env node
'use strict';

/**
 * Build-time public catalog export. Reads approved and delivered releases
 * from the account store and writes only the public fields.
 * No DATABASE_URL: writes an empty list and leaves featured pages alone.
 */

const fs = require('fs');
const path = require('path');
const { catalogFromUsers } = require('../lib/public-catalog');

async function main() {
  const outPath = path.join(__dirname, '..', 'data', 'public-catalog.json');
  let releases = [];
  if (process.env.DATABASE_URL) {
    const accounts = require('../lib/accounts');
    const users = await accounts.listUsers();
    releases = catalogFromUsers(users);
  }
  const payload = {
    generated_at: new Date().toISOString().slice(0, 10),
    fields: ['title', 'artist', 'release_date', 'cover_url', 'store_links'],
    releases: releases,
  };
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n');
  console.log('export-public-catalog.js wrote ' + releases.length + ' releases');
}

main().catch(function (err) {
  console.error(err && err.message ? err.message : err);
  process.exit(1);
});
