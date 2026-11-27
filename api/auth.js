import { bodyOf, cookieHeader, createSession, isAdmin, matchesPassword, send } from '../lib/backend.js';
export default function handler(req, res) {
  if (req.method === 'GET') return send(res, 200, { ok: true, authenticated: isAdmin(req) });
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', cookieHeader(req, '', true));
    return send(res, 200, { ok: true });
  }
  if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'Method not allowed' });
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.includes('REPLACE_WITH')) return send(res, 503, { ok: false, error: 'Admin access has not been configured on Vercel yet.' });
  const input = bodyOf(req);
  if (!matchesPassword(input.password)) return send(res, 401, { ok: false, error: 'Incorrect admin password.' });
  res.setHeader('Set-Cookie', cookieHeader(req, createSession()));
  return send(res, 200, { ok: true, authenticated: true });
}
