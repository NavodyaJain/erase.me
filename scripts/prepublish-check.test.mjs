// prepublish:ignore-file  (the cases below are made-up samples of what the check must catch)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkFiles, findProblems, imageProblems } from './prepublish-check.mjs';

const rules = (s) => findProblems(s).map((p) => p.rule);
// Token-shaped samples are built at run time, so no secret-shaped string sits in the repository.
const rep = (c, n) => c.repeat(n);

test('flags real email addresses and lets sample ones through', () => {
  assert.deepEqual(rules('Write to riya.s@gmail.com'), ['email']);
  assert.deepEqual(rules('grievance@realshop.in'), ['email']);
  assert.deepEqual(rules('privacy@example.com, a@b.example.test, user@example.org, team@erase.me, noreply@anthropic.com'), []);
});

test('flags phone numbers and Indian identity numbers', () => {
  assert.deepEqual(rules('Call 98765 43210'), ['phone']);
  assert.deepEqual(rules('Call +91 9876543210'), ['phone']);
  assert.deepEqual(rules('Call +44 20 7946 0958'), ['phone-intl']);
  assert.deepEqual(rules('Aadhaar 2345 6789 0123'), ['aadhaar']);
  assert.deepEqual(rules('PAN ABCPE1234F'), ['pan']);
  assert.deepEqual(rules('Version 1.2.3, 2026-12-14, 1,056 tests, 60 minutes'), []);
});

test('flags secrets', () => {
  assert.deepEqual(rules(`-----BEGIN ${'PRIVATE'} KEY-----`), ['private-key']);
  assert.deepEqual(rules(`key ${'AKIA'}${rep('Q', 16)}`), ['aws-key']);
  assert.deepEqual(rules(`token ${'gh'}p_${rep('a', 36)}`), ['github-token']);
  assert.deepEqual(rules(`${'AI'}za${rep('b', 35)}`), ['google-key']);
  assert.deepEqual(rules(`${'GOC'}SPX-${rep('c', 24)}`), ['google-oauth']);
  assert.deepEqual(rules(`${'xo'}xb-${rep('1', 12)}`), ['slack-token']);
  assert.deepEqual(rules(`${'sk'}-ant-${rep('d', 30)}`), ['api-key']);
  assert.deepEqual(rules(`${'ey'}J${rep('e', 12)}.${'ey'}J${rep('f', 12)}.${rep('g', 12)}`), ['jwt']);
  assert.deepEqual(rules(`client_secret: "${rep('h', 20)}"`), ['secret-assignment']);
  assert.deepEqual(rules(`postgres://app:${rep('i', 10)}@db.prod.internal/erase`), ['connection-string']);
});

test('lets placeholders and local development values through', () => {
  assert.deepEqual(findProblems('SESSION_SECRET=${SESSION_SECRET}'), []);
  assert.deepEqual(findProblems('client_secret: <your-client-secret>'), []);
  assert.deepEqual(findProblems('password=change-me-in-production'), []);
  assert.deepEqual(findProblems('postgres://erase:erase@localhost:5432/erase'), []);
});

test("flags paths on someone's computer", () => {
  assert.deepEqual(rules('Open /Users/navodya/Downloads/rules.pdf'), ['local-path']);
  assert.deepEqual(rules('C:\\Users\\riya\\Desktop\\x.png'), ['local-path']);
  assert.deepEqual(rules('see file:///tmp/a.html'), ['local-path']);
  assert.deepEqual(rules('/home/claude/erase.me/docs'), ['local-path']);
  assert.deepEqual(rules('/home/runner/work and /home/user are fine'), []);
});

test('honours the escape hatches', () => {
  assert.deepEqual(findProblems('riya.s@gmail.com <!-- prepublish:ignore -->'), []);
  assert.deepEqual(findProblems('<!-- prepublish:ignore-file -->\nriya.s@gmail.com'), []);
});

function png(chunks) {
  const crc = Buffer.alloc(4);
  const parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])];
  for (const [type, data] of [['IHDR', Buffer.alloc(13)], ...chunks, ['IEND', Buffer.alloc(0)]]) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    parts.push(len, Buffer.from(type, 'latin1'), data, crc);
  }
  return Buffer.concat(parts);
}

test('reads image metadata, not pixels', () => {
  assert.deepEqual(imageProblems(png([]), '.png'), []);
  assert.deepEqual(imageProblems(png([['tEXt', Buffer.from('Software\0Playwright', 'latin1')]]), '.png'), []);
  assert.deepEqual(
    imageProblems(png([['tEXt', Buffer.from('Author\0riya.s@gmail.com', 'latin1')]]), '.png').map((p) => p.rule),
    ['email'],
  );
  assert.deepEqual(imageProblems(png([['eXIf', Buffer.alloc(8)]]), '.png').map((p) => p.rule), ['image-exif']);
  assert.deepEqual(imageProblems(png([['zTXt', zlib.deflateSync('x')]]), '.png').map((p) => p.rule), ['image-text']);
  assert.deepEqual(imageProblems(Buffer.from('not a png'), '.png').map((p) => p.rule), ['image']);
  assert.deepEqual(imageProblems(Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.from('Exif\0\0', 'latin1')]), '.jpg').map((p) => p.rule), ['image-exif']);
});

test('walks a folder and lists files it cannot read', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'prepublish-'));
  fs.mkdirSync(path.join(root, 'docs'));
  fs.writeFileSync(path.join(root, 'docs', 'ok.md'), 'Write to privacy@example.com');
  fs.writeFileSync(path.join(root, 'docs', 'bad.md'), 'Write to\nriya.s@gmail.com');
  fs.writeFileSync(path.join(root, 'docs', 'brief.pdf'), '%PDF');
  fs.writeFileSync(path.join(root, 'docs', '.gitkeep'), '');
  const { results, unchecked } = checkFiles(root);
  assert.deepEqual(results, [{ file: 'docs/bad.md', problems: [{ rule: 'email', line: 2, match: 'riya.s@gmail.com', message: results[0].problems[0].message }] }]);
  assert.deepEqual(unchecked, ['docs/brief.pdf']);
  fs.rmSync(root, { recursive: true, force: true });
});
