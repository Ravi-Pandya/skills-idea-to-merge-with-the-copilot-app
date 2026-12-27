import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBookmark,
  generateBookmarkSlug,
  loadBookmarks,
  normalizeBookmarkUrl,
} from '../src/lib/bookmarks.js';

test('normalizes scheme-less and HTTPS URLs to the same saved value', () => {
  const withScheme = normalizeBookmarkUrl('https://www.example.com/path?q=1');
  const withoutScheme = normalizeBookmarkUrl('www.example.com/path?q=1');

  assert.equal(withoutScheme, withScheme);
  assert.equal(withoutScheme, 'https://www.example.com/path?q=1');
});

test('recovers from empty, corrupted, legacy, and non-array storage values', () => {
  const invalidValues = [
    null,
    '',
    '   ',
    '{broken json',
    JSON.stringify(['https://old.example']),
    JSON.stringify({ url: 'https://example.com', slug: 'mona-1234' }),
  ];

  for (const rawValue of invalidValues) {
    assert.doesNotThrow(() => loadBookmarks(rawValue));
    assert.deepEqual(loadBookmarks(rawValue), []);
  }
});

test('drops malformed records and returns only validated bookmarks', () => {
  const rawValue = JSON.stringify([
    { url: 'https://www.example.com', slug: 'mona-7fk2' },
    { url: 'javascript:alert(1)', slug: 'mona-1abc' },
    { url: 'https://example.com/', slug: 'bad-slug' },
    'legacy-value',
  ]);

  assert.deepEqual(loadBookmarks(rawValue), [
    { url: 'https://www.example.com/', slug: 'mona-7fk2' },
  ]);
});

test('formats a bookmark with the exact visible separator', () => {
  assert.equal(
    formatBookmark({ url: 'https://www.example.com', slug: 'mona-7fk2' }),
    'https://www.example.com :: mona-7fk2',
  );
});

test('generates a short base62 slug and avoids existing slugs', () => {
  let calls = 0;
  const slug = generateBookmarkSlug(['mona-0000'], () => {
    calls += 1;
    return calls <= 4 ? 0 : (calls - 4) / 62;
  });

  assert.match(slug, /^mona-[0-9A-Za-z]{4}$/);
  assert.notEqual(slug, 'mona-0000');
});
