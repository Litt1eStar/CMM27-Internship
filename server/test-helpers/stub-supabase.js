/**
 * A tiny in-memory stand-in for Supabase (auth + PostgREST), so API tests run the
 * real Express app and the real supabase-js client without any network access.
 * Supports only what the API uses: eq / neq / is.null / in / ilike filters, column
 * lists, insert, upsert, update and delete.
 */
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const body = async (req) => {
  let text = '';
  for await (const chunk of req) text += chunk;
  return text ? JSON.parse(text) : null;
};

function matches(row, column, filter) {
  const dot = filter.indexOf('.');
  const op = filter.slice(0, dot);
  const value = filter.slice(dot + 1);
  const actual = row[column] ?? null;
  if (op === 'eq') return String(actual) === value;
  if (op === 'neq') return String(actual) !== value;
  if (op === 'is') return value === 'null' ? actual === null : String(actual) === value;
  if (op === 'in') return value.slice(1, -1).split(',').map((v) => v.replace(/^"|"$/g, '')).includes(String(actual));
  if (op === 'ilike') return String(actual).toLowerCase().includes(value.replace(/^%|%$/g, '').toLowerCase());
  throw new Error(`stub: unsupported filter ${column}=${filter}`);
}

const pick = (row, select) =>
  !select || select === '*' ? row : Object.fromEntries(select.split(',').map((c) => [c, row[c] ?? null]));

/**
 * tables: { name: [rows] } — mutated in place, so tests can inspect them.
 * tokens: { accessToken: { id, email } }
 */
export async function startStub({ tables, tokens }) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://stub');
    const send = (status, json) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(json === undefined ? '' : JSON.stringify(json));
    };
    try {
      if (url.pathname === '/auth/v1/user') {
        if (/outage$/.test(req.headers.authorization)) return send(503, { message: 'down' });
        const user = tokens[(req.headers.authorization ?? '').replace('Bearer ', '')];
        return user ? send(200, { ...user, user_metadata: {} }) : send(401, { message: 'invalid token' });
      }

      const table = url.pathname.replace('/rest/v1/', '');
      const rows = tables[table];
      if (!rows) throw new Error(`stub: unknown table ${table}`);
      const control = new Set(['select', 'order', 'limit', 'on_conflict', 'columns']);
      const filters = [...url.searchParams].filter(([k]) => !control.has(k));
      const hit = rows.filter((row) => filters.every(([k, f]) => matches(row, k, f)));

      let result = hit;
      if (req.method === 'POST') {
        const input = [await body(req)].flat();
        const keys = url.searchParams.get('on_conflict')?.split(',');
        result = input
          .filter((row) => !keys || !rows.some((r) => keys.every((k) => r[k] === row[k])))
          .map((row) => ({ id: randomUUID(), created_at: new Date().toISOString(), ...row }));
        rows.push(...result);
      } else if (req.method === 'PATCH') {
        const patch = await body(req);
        hit.forEach((row) => Object.assign(row, patch));
      } else if (req.method === 'DELETE') {
        hit.forEach((row) => rows.splice(rows.indexOf(row), 1));
      }

      if (req.method !== 'GET' && !/return=representation/.test(req.headers.prefer ?? '')) return send(204);
      const out = result.map((row) => pick(row, url.searchParams.get('select')));
      if (!/pgrst\.object/.test(req.headers.accept ?? '')) return send(200, out);
      if (out.length === 1) return send(200, out[0]);
      return send(406, { code: 'PGRST116', message: 'not a single row', details: `The result contains ${out.length} rows` });
    } catch (err) {
      return send(500, { message: err.message });
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
