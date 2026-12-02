'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const rights = require('./rights-info');

const ok = rights.validate({
  pro: 'BMI',
  ipi: '00 1234 56789',
  bmi_account: '44-5566',
  publisher_name: 'Night Songs',
  publisher_ipi: '10987654321',
  ipi_public: false,
});
assert.ok(ok.ok, JSON.stringify(ok));
assert.strictEqual(ok.writer.ipi, '00123456789');
assert.strictEqual(ok.writer.pro, 'BMI');
assert.strictEqual(ok.writer.bmi_account, '445566');
assert.strictEqual(ok.writer.ipi_public, false);
assert.strictEqual(ok.writer.ipi_strict, true);

assert.strictEqual(rights.validate({ pro: 'BMI' }).writer.pro, 'BMI', 'PRO defaults to BMI');
assert.ok(/9 to 11/.test(rights.validate({ pro: 'BMI', ipi: '12345678' }).error));
assert.ok(/9 to 11/.test(rights.validate({ pro: 'BMI', ipi: '123456789012' }).error));
assert.ok(/Social Security/.test(rights.validate({ pro: 'BMI', ipi: '123-45-6789' }).error));
assert.ok(/Social Security/.test(rights.validate({ pro: 'BMI', bmi_account: '123-45-6789' }).error));
assert.ok(/Publisher IPI/.test(rights.validate({ pro: 'BMI', publisher_ipi: '1234' }).error));
assert.ok(rights.validate({ pro: 'BMI', publisher_ipi: '' }).ok, 'publisher IPI is optional');
assert.ok(/name of your PRO/.test(rights.validate({ pro: 'Other', pro_other: '' }).error));

const stored = {
  ipi: '00123456789',
  pro: 'BMI',
  bmi_account: '445566',
  publisher_name: 'Night Songs',
  publisher_ipi: '10987654321',
  ipi_public: false,
};
const hidden = rights.publicRights(stored);
assert.strictEqual(hidden.pro, 'BMI');
assert.strictEqual(hidden.publisherName, 'Night Songs');
assert.strictEqual(hidden.writerIpi, '');
assert.strictEqual(JSON.stringify(hidden).indexOf('445566'), -1, 'account number is never public');
assert.strictEqual(JSON.stringify(hidden).indexOf('10987654321'), -1, 'publisher IPI stays private');
const shown = rights.publicRights(Object.assign({}, stored, { ipi_public: true }));
assert.strictEqual(shown.writerIpi, '00123456789');
assert.strictEqual(JSON.stringify(shown).indexOf('445566'), -1);

const html = fs.readFileSync(path.join(__dirname, '..', 'artists.html'), 'utf8');
const sheet = fs.readFileSync(path.join(__dirname, '..', 'split-sheet.html'), 'utf8');
assert.ok(html.includes('Never shown on the public profile'));
assert.ok(sheet.includes('The BMI writer account number stays off this sheet.'));
assert.ok(sheet.includes("!String(writers[0].pro || '').trim() && nextPro"));
assert.ok(!/\u2014/.test(fs.readFileSync(path.join(__dirname, 'rights-info.js'), 'utf8')));
assert.ok(!/Suno/i.test(html));

console.log('rights-info tests passed');
