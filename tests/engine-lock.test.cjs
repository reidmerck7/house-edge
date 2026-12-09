'use strict';
// The 0.5.0 overhaul is presentation only. The rules, data, and economy must stay
// byte-identical to the approved 0.4.2 Balanced Preview (commit 106bea0).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const APPROVED_042 = 'd1dbdd74a7e739af92def60ba7d5774c989fff88cc4b84eb01421fbe22247169';

test('engine segment is byte-identical to the approved 0.4.2 build', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const a = html.indexOf('/* HOUSE EDGE — game data');
  const b = html.indexOf('/* HOUSE EDGE — canvas renderer');
  assert.ok(a > 0 && b > a, 'engine markers present');
  const hash = crypto.createHash('sha256').update(html.slice(a, b)).digest('hex');
  assert.equal(hash, APPROVED_042);
});
