const STORAGE_KEY = 'mona-bookmarks';
const SLUG_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const SLUG_LENGTH = 4;
const SLUG_PATTERN = /^mona-[0-9A-Za-z]{4}$/;

export { STORAGE_KEY as BOOKMARK_STORAGE_KEY };

export function normalizeBookmarkUrl(input) {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new TypeError('Enter a URL to bookmark.');
  }

  const hasHttpScheme = /^https?:\/\//i.test(trimmed);
  const hasUnsupportedScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed)
    && !hasHttpScheme
    && !/^[^/:?#]+:\d+(?:[/?#]|$)/.test(trimmed);
  if (hasUnsupportedScheme) {
    throw new TypeError('Only HTTP and HTTPS links can be bookmarked.');
  }

  const url = new URL(hasHttpScheme ? trimmed : `https://${trimmed}`);
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname) {
    throw new TypeError('Enter a valid HTTP or HTTPS URL.');
  }

  return url.href;
}

export function generateBookmarkSlug(existingSlugs = [], random = Math.random) {
  const used = new Set(existingSlugs);

  for (let attempt = 0; attempt < 100; attempt += 1) {
    let suffix = '';
    for (let index = 0; index < SLUG_LENGTH; index += 1) {
      suffix += SLUG_ALPHABET[Math.floor(random() * SLUG_ALPHABET.length)];
    }

    const slug = `mona-${suffix}`;
    if (!used.has(slug)) {
      return slug;
    }
  }

  throw new Error('Could not generate a unique bookmark slug.');
}

function normalizeBookmarkRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  if (typeof value.url !== 'string' || typeof value.slug !== 'string' || !SLUG_PATTERN.test(value.slug)) {
    return null;
  }

  try {
    return { url: normalizeBookmarkUrl(value.url), slug: value.slug };
  } catch {
    return null;
  }
}

export function loadBookmarks(rawValue) {
  if (typeof rawValue !== 'string' || rawValue.trim() === '') {
    return [];
  }

  let parsed;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.map(normalizeBookmarkRecord).filter((bookmark) => bookmark !== null);
}

export function formatBookmark(bookmark) {
  return `${bookmark.url} :: ${bookmark.slug}`;
}
