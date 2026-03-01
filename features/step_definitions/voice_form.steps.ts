const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');
const { execFileSync } = require('child_process');

async function attachReportLog(world, name, content) {
  if (world && typeof world.attach === 'function') {
    await world.attach(`[${name}] ${String(content)}`, 'text/plain');
  }
}

Given('I open the STD voice form page', async function () {
  await this.page.goto('https://std-voice-form.vercel.app', {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  await this.page.waitForSelector('input[name="firstName"]', { timeout: 30000 });
  await attachReportLog(this, 'Voice Form URL', this.page.url());
});

When('I fill the STD voice form with:', async function (dataTable) {
  const values = dataTable.rowsHash();
  this.voiceFormValues = values;
  await attachReportLog(this, 'Voice Form Input Payload', JSON.stringify(values, null, 2));

  await this.page.fill('input[name="firstName"]', values.firstName || '');
  await this.page.fill('input[name="lastName"]', values.lastName || '');
  await this.page.fill('input[name="instructor"]', values.instructor || '');
  await this.page.fill('input[name="className"]', values.className || '');
  await this.page.fill('input[name="enrollmentId"]', values.enrollmentId || '');
  await this.page.fill('textarea[name="message"]', values.message || '');
});

When('I submit the STD voice form', async function () {
  await this.page.click('button[type="submit"]');
  await this.page.waitForTimeout(1200);
  await attachReportLog(this, 'Form Submit', 'Submit button clicked and post-submit wait completed');
});

Then('the STD voice form should keep the entered values', async function () {
  const expected = this.voiceFormValues || {};
  const actual = {
    firstName: await this.page.inputValue('input[name="firstName"]'),
    lastName: await this.page.inputValue('input[name="lastName"]'),
    instructor: await this.page.inputValue('input[name="instructor"]'),
    className: await this.page.inputValue('input[name="className"]'),
    enrollmentId: await this.page.inputValue('input[name="enrollmentId"]'),
    message: await this.page.inputValue('textarea[name="message"]')
  };

  assert.strictEqual(actual.firstName, expected.firstName || '', 'firstName mismatch');
  assert.strictEqual(actual.lastName, expected.lastName || '', 'lastName mismatch');
  assert.strictEqual(actual.instructor, expected.instructor || '', 'instructor mismatch');
  assert.strictEqual(actual.className, expected.className || '', 'className mismatch');
  assert.strictEqual(actual.enrollmentId, expected.enrollmentId || '', 'enrollmentId mismatch');
  assert.strictEqual(actual.message, expected.message || '', 'message mismatch');
  await attachReportLog(this, 'Voice Form Retained Values', JSON.stringify(actual, null, 2));
});

Then('the STD voice form action buttons should be visible', async function () {
  await this.page.waitForSelector('button:has-text("Submit Form")', { state: 'visible', timeout: 30000 });
  await this.page.waitForSelector('button:has-text("Download Word")', { state: 'visible', timeout: 30000 });
  await this.page.waitForSelector('button:has-text("Download PDF")', { state: 'visible', timeout: 30000 });
});

When('I download the filled PDF into {string} folder', async function (folderName) {
  const downloadDir = path.resolve(process.cwd(), folderName);
  fs.mkdirSync(downloadDir, { recursive: true });

  for (const file of fs.readdirSync(downloadDir)) {
    if (file.toLowerCase().endsWith('.pdf')) {
      fs.unlinkSync(path.join(downloadDir, file));
    }
  }

  const [download] = await Promise.all([
    this.page.waitForEvent('download', { timeout: 30000 }),
    this.page.click('button:has-text("Download PDF")')
  ]);

  const suggestedName = download.suggestedFilename() || 'voice_form.pdf';
  const filePath = path.join(downloadDir, suggestedName);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  await download.saveAs(filePath);

  this.downloadedPdfPath = filePath;
  await attachReportLog(this, 'Downloaded PDF Path', filePath);
});

Then('the downloaded PDF should contain the filled voice form values', async function () {
  assert.ok(this.downloadedPdfPath, 'No downloaded PDF path found');
  assert.ok(fs.existsSync(this.downloadedPdfPath), `Downloaded PDF not found at ${this.downloadedPdfPath}`);

  const pdfBuffer = fs.readFileSync(this.downloadedPdfPath);
  const parser = new PDFParse({ data: pdfBuffer });
  let extractedText = '';
  try {
    const result = await parser.getText();
    extractedText = result.text || '';
  } finally {
    await parser.destroy();
  }

  if (!extractedText || extractedText.trim().length < 20) {
    await attachReportLog(this, 'PDF Extraction Mode', 'OCR fallback');
    extractedText = execFileSync(
      'python3',
      [path.resolve(process.cwd(), 'scripts/extract_pdf_text.py'), '--pdf', this.downloadedPdfPath],
      { encoding: 'utf8' }
    );
  } else {
    await attachReportLog(this, 'PDF Extraction Mode', 'Native text extraction');
  }

  const normalize = (v) => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const normalizeTight = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const normalizedPdfText = normalize(extractedText);
  const normalizedPdfTextTight = normalizeTight(extractedText);
  const expected = this.voiceFormValues || {};

  const fieldsToCheck = ['firstName', 'lastName', 'instructor', 'className', 'enrollmentId', 'message'];
  for (const field of fieldsToCheck) {
    const value = expected[field] || '';
    assert.ok(value, `Expected value missing for ${field}`);
    const expectedLoose = normalize(value);
    const expectedTight = normalizeTight(value);
    assert.ok(
      normalizedPdfText.includes(expectedLoose) || normalizedPdfTextTight.includes(expectedTight),
      `Downloaded PDF does not contain ${field}: "${value}"`
    );
  }
  await attachReportLog(this, 'PDF Extracted Text Preview', extractedText.slice(0, 2000));
});

export {};
