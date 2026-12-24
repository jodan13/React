const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

// Run npm run build first. Set CHROMIUM to use a custom browser executable.
test('loads and completes a quiz', async t => {
  const root = path.resolve('build');
  assert.ok(fs.existsSync(path.join(root, 'index.html')), 'Run npm run build first');
  const browser = await chromium.launch(process.env.CHROMIUM
    ? { executablePath: process.env.CHROMIUM }
    : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ serviceWorkers: 'block' });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const cors = { 'Access-Control-Allow-Origin': '*' };
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === 'http://localhost') {
      const file = path.resolve(root, url.pathname.slice(1) || 'index.html');
      if (file.startsWith(root + path.sep) && fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
        return route.fulfill({ path: file });
      }
    }
    if (url.pathname === '/quizes.json') {
      return route.fulfill({ json: { q1: {} }, headers: cors });
    }
    if (url.pathname === '/quizes/q1.json') {
      const question = { id: 1, question: 'Trial', rightAnswerId: 1, answers: [{ text: 'OK', id: 1 }] };
      return route.fulfill({ json: [question], headers: cors });
    }
    return route.abort();
  });
  await page.goto('http://localhost/');
  await page.locator('a[href="/quiz/q1"]').click();
  await page.getByText('OK', { exact: true }).click();
  await page.getByText('Правильно 1 из 1').waitFor();
  assert.deepEqual(errors, []);
});
