import test from 'node:test';
import assert from 'node:assert/strict';
import { put, del } from '@vercel/blob';
import sharp from 'sharp';
import { sanitizeCmsHtml } from '../src/lib/cms.ts';

test('CMS sanitizer preserves normal content and safe external links', () => {
  const html = sanitizeCmsHtml('<p><strong>Advisory</strong> <a href="/services">Services</a> <a href="https://example.com" target="_blank">Read more</a></p><img src="https://example.com/image.webp" alt="Preview">');
  assert.match(html, /<strong>Advisory<\/strong>/);
  assert.match(html, /href="\/services"/);
  assert.match(html, /href="https:\/\/example\.com"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /loading="lazy"/);
});

test('CMS sanitizer rejects script tags, unsafe URLs, event attributes and disallowed SVG', () => {
  const html = sanitizeCmsHtml('<p>Keep this</p><script>unsafe()</script><a href="javascript:unsafe()">Link</a><img src="data:image/png;base64,AAA" onerror="unsafe()"><svg><animate></animate></svg><meta http-equiv="refresh" content="0;url=javascript:unsafe()">');
  assert.match(html, /<p>Keep this<\/p>/);
  assert.doesNotMatch(html, /<script|<svg|<animate|<meta|javascript:|data:|onerror\s*=/i);
});

test('native image processing still generates supported web formats', async () => {
  for (const format of ['webp', 'avif']) {
    const buffer = await sharp({
      create: { width: 4, height: 4, channels: 3, background: '#08789a' },
    }).toFormat(format).toBuffer();
    const metadata = await sharp(buffer).metadata();
    assert.equal(metadata.width, 4);
    assert.equal(metadata.height, 4);
    assert.ok(buffer.length > 0);
  }
});

test('Blob SDK still exports server upload and deletion functions without connecting to storage', () => {
  assert.equal(typeof put, 'function');
  assert.equal(typeof del, 'function');
});
