export const PAGE_SIZES = [10, 20, 50];

/** Reads ?page= and ?per= from the URL. Anything unexpected becomes page 1 of 10 rows. */
export function pageFromUrl(params) {
  const page = Number(params.get('page'));
  const size = Number(params.get('per'));
  return { page: Number.isInteger(page) && page > 0 ? page : 1, size: PAGE_SIZES.includes(size) ? size : PAGE_SIZES[0] };
}

/** Adds the page to a filter query, leaving out the defaults. */
export function withPage(search, { page = 1, size }) {
  const params = new URLSearchParams(search);
  if (page > 1) params.set('page', page);
  if (size !== PAGE_SIZES[0]) params.set('per', size);
  return params.toString();
}

/** The rows of one page. A page past the end shows the last one. */
export function pageOf(rows, { page, size }) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const at = Math.min(page, pages);
  const start = (at - 1) * size;
  return { at, pages, start, rows: rows.slice(start, start + size) };
}

/** Page buttons, five at most so they fit a phone. null is a gap: [1, null, 4, null, 8] */
export function pageButtons(at, pages) {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  if (at <= 3) return [1, 2, 3, null, pages];
  if (at >= pages - 2) return [1, null, pages - 2, pages - 1, pages];
  return [1, null, at, null, pages];
}
