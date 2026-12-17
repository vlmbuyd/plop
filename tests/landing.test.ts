import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('web build uses the plop slogan, description and Korean language', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.match(html, /lang="ko"/);
  assert.match(html, /<title>plop — 할 일은 툭, 하루는 가볍게<\/title>/);
  assert.match(html, /name="description" content="[^"]*시간표/);
});
