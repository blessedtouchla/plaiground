// Artist profile rights info. The writer IPI is private unless the artist
// turns the public switch on. The BMI writer account number is never public.
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PlaigroundRightsInfo = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var PROS = ['BMI', 'ASCAP', 'SESAC', 'Other'];

  function cleanIpi(value) {
    return String(value == null ? '' : value).trim().replace(/[\s.\-]/g, '');
  }

  function looksLikeSsn(value) {
    return /^\s*\d{3}[-\s]\d{2}[-\s]\d{4}\s*$/.test(String(value == null ? '' : value));
  }

  function validate(input) {
    var src = input && typeof input === 'object' ? input : {};
    var pro = String(src.pro || 'BMI').trim();
    if (PROS.indexOf(pro) === -1) return { error: 'Pick your PRO: BMI, ASCAP, SESAC, or Other.' };
    var proOther = String(src.pro_other || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (pro === 'Other' && !proOther) return { error: 'Type the name of your PRO.' };
    var ipiRaw = String(src.ipi == null ? '' : src.ipi);
    if (looksLikeSsn(ipiRaw)) return { error: 'That looks like a Social Security number. Paste your writer IPI instead.' };
    var ipi = cleanIpi(ipiRaw);
    if (ipi && !/^\d{9,11}$/.test(ipi)) return { error: 'Writer IPI needs 9 to 11 digits.' };
    var accountRaw = String(src.bmi_account == null ? '' : src.bmi_account);
    if (looksLikeSsn(accountRaw)) return { error: 'That looks like a Social Security number. Paste the BMI writer account number instead.' };
    var account = accountRaw.replace(/[\s-]/g, '').trim();
    if (account && !/^\d{4,20}$/.test(account)) return { error: 'BMI writer account number should be 4 to 20 digits.' };
    var publisherIpiRaw = String(src.publisher_ipi == null ? '' : src.publisher_ipi);
    if (looksLikeSsn(publisherIpiRaw)) return { error: 'That looks like a Social Security number. Paste the publisher IPI instead.' };
    var publisherIpi = cleanIpi(publisherIpiRaw);
    if (publisherIpi && !/^\d{9,11}$/.test(publisherIpi)) return { error: 'Publisher IPI needs 9 to 11 digits.' };
    var publisherName = String(src.publisher_name == null ? '' : src.publisher_name).replace(/\s+/g, ' ').trim().slice(0, 80);
    return {
      ok: true,
      writer: {
        ipi: ipi,
        pro: pro,
        pro_other: pro === 'Other' ? proOther : '',
        bmi_account: account,
        publisher_name: publisherName,
        publisher_ipi: publisherIpi,
        ipi_public: src.ipi_public === true,
        ipi_strict: true,
      },
    };
  }

  // Public profile cut. Never includes the BMI writer account number or the publisher IPI.
  function publicRights(writer) {
    var row = writer && typeof writer === 'object' ? writer : {};
    var pro = row.pro === 'Other' ? (row.pro_other || 'Other') : (row.pro || '');
    return {
      pro: pro,
      publisherName: row.publisher_name || '',
      writerIpi: row.ipi_public === true ? (row.ipi || '') : '',
    };
  }

  return {
    PROS: PROS,
    cleanIpi: cleanIpi,
    validate: validate,
    publicRights: publicRights,
  };
});
