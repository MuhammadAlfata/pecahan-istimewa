const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const path = require('node:path');
const express = require('express');
const mongoose = require('mongoose');
const { chromium } = require('playwright');
const { Attempt } = require('../ranked/models');
const User = require('../models/User');

async function main() {
  const uri = new URL(process.env.MATH_MASTER_TEST_MONGODB_URI);
  assert.equal(uri.protocol, 'mongodb:');
  assert.ok(['127.0.0.1', 'localhost'].includes(uri.hostname));
  assert.equal(uri.search, '');
  uri.pathname = `/math_master_test_${randomUUID().replaceAll('-', '')}`;
  process.env.MONGODB_URI = uri.toString();
  const app = require('../server');
  const output = path.resolve(process.env.MATH_MASTER_TEST_BUILD || 'dist');
  app.use(express.static(output));
  app.get(['/peringkat', '/guru'], (req, res) => res.sendFile(path.join(output, 'index.html')));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    browser = await chromium.launch();
    const base = `http://127.0.0.1:${server.address().port}`;
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const appErrors = [];
    page.on('pageerror', (error) => appErrors.push(error.message));
    await page.goto(base + '/peringkat');
    await page.getByText('Belum ada hasil Ranked', { exact: false }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    const registration = await context.request.post(base + '/api/auth/register', {
      headers: { 'X-Math-Master': '1' },
      data: { username: 'browser-test', nama: 'Akun Uji Browser', password: 'browser-test-fixture' },
    });
    assert.equal(registration.status(), 201);
    const { user } = await registration.json();
    await page.reload();
    await page.getByRole('button', { name: 'Mulai Ranked Challenge', exact: true }).click();
    const input = page.getByRole('textbox', { name: 'Jawaban', exact: true });
    await input.waitFor();
    const attempt = await Attempt.findOne({ userId: user._id }).lean();
    const first = String(attempt.questions[0].answer[0]);
    await input.fill(first);
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Kirim jawaban' }).click();
    await page.getByRole('button', { name: 'Sambungkan kembali' }).waitFor();
    await context.setOffline(false);
    await page.getByRole('button', { name: 'Sambungkan kembali' }).click();
    await page.getByRole('button', { name: 'Kirim jawaban' }).click();
    await page.getByText('1 jawaban tercatat.', { exact: false }).waitFor();

    await page.route('**/api/ranked/attempts/*/answer', async (route) => {
      assert.equal((await route.fetch()).status(), 200);
      await route.abort('failed');
    }, { times: 1 });
    await input.fill(String(attempt.questions[1].answer[0]));
    await page.getByRole('button', { name: 'Kirim jawaban' }).click();
    await page.getByRole('button', { name: 'Sambungkan kembali' }).click();
    await page.getByText('2 jawaban tercatat.', { exact: false }).waitFor();

    await page.setViewportSize({ width: 375, height: 812 });
    await page.reload();
    await page.getByText('2 jawaban tercatat.', { exact: false }).waitFor();
    assert.equal(await Attempt.countDocuments({ userId: user._id }), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await Attempt.updateOne({ _id: attempt._id }, { $set: { expiresAt: new Date(Date.now() - 100) } });
    await page.reload();
    await page.getByRole('heading', { name: 'Hasil Ranked Challenge' }).waitFor();
    await page.getByRole('button', { name: 'Kembali ke peringkat' }).click();
    await page.getByRole('table').getByText('(kamu)', { exact: false }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await User.updateOne({ _id: user._id }, { $set: { role: 'admin' } });
    await page.goto(base + '/guru');
    await page.getByRole('heading', { name: 'Administrasi Ranked' }).waitFor();
    await page.getByText('Kompetisi dan partisipasi', { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(appErrors, []);
    console.log('Browser passed on 1440px and 375px, including offline retry, refresh, result and leaderboard.');
  } finally {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
