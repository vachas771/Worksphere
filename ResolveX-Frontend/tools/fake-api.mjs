// Stand-in for the real API. Run with:  node tools/fake-api.mjs
// Tricks: ask the assistant "expire" (401), "crash" (500 with leaky text), "bad" (malformed reply),
// "evil" (a link to another site), "slow" (answers after 20 s). Register with an @blocked.test email (400).
import http from 'node:http';

const PORT = 5000;
const ORIGIN = 'http://localhost:4200';
const DEPARTMENTS = { 1: 'Information Technology', 2: 'Human Resources', 3: 'Finance', 4: 'Sales', 5: 'Operations', 6: 'Marketing', 7: 'Administration', 8: 'Legal' };
const users = [
  { id: 1, fullName: 'Aarav Sharma', email: 'employee@resolvex.dev', role: 'employee', departmentId: 3 },
  { id: 2, fullName: 'Priya Nair', email: 'support@resolvex.dev', role: 'support', departmentId: 1 },
  { id: 3, fullName: 'Rohan Mehta', email: 'hr@resolvex.dev', role: 'hr', departmentId: 2 },
  { id: 4, fullName: 'Neha Verma', email: 'admin@resolvex.dev', role: 'admin', departmentId: 7 },
].map((u) => ({ ...u, department: DEPARTMENTS[u.departmentId], active: true }));
let nextId = 100;

const CORS = { 'Access-Control-Allow-Origin': ORIGIN, Vary: 'Origin' };

function send(res, status, body) {
  res.writeHead(status, { ...CORS, 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' });
  res.end(body === undefined ? '' : JSON.stringify(body));
}
const problem = (res, status, title, detail, errors) =>
  send(res, status, { type: 'about:blank', title, status, detail, traceId: crypto.randomUUID(), ...(errors ? { errors } : {}) });

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { return null; }
}

http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;

  if (req.method === 'OPTIONS') { // the browser's CORS "preflight" question
    res.writeHead(204, { ...CORS, 'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '600' });
    return res.end();
  }
  const body = await readJson(req);
  if (body === null) return problem(res, 400, 'Bad request', 'The request body is not valid JSON.');

  if (req.method === 'POST' && path === '/api/auth/login') {
    const user = users.find((u) => u.email === String(body.email ?? '').trim().toLowerCase());
    if (!user || !body.password || body.password === 'wrong') return problem(res, 401, 'Unauthorized', 'Bad credentials.');
    return send(res, 200, { token: `fake-jwt-${user.id}`, user });
  }

  if (req.method === 'POST' && path === '/api/auth/register') {
    const email = String(body.email ?? '').trim().toLowerCase();
    if (email.endsWith('@blocked.test')) return problem(res, 400, 'Validation failed', 'Please correct the highlighted fields.', { Email: ['This email domain is not allowed.'] });
    if (String(body.fullName ?? '').trim().length < 2) return problem(res, 400, 'Validation failed', 'Full name must be 2 to 60 characters.', { FullName: ['Too short.'] });
    if (users.some((u) => u.email === email)) return problem(res, 409, 'Conflict', 'Email already registered.');
    const user = { id: nextId++, fullName: body.fullName.trim(), email, role: 'employee', departmentId: body.departmentId, department: DEPARTMENTS[body.departmentId] ?? 'Unknown', active: true };
    users.push(user);
    return send(res, 201, user);
  }

  if (req.method === 'POST' && path === '/api/auth/forgot-password') return send(res, 202);

  if (req.method === 'POST' && path === '/api/assistant/messages') {
    if (!/^Bearer fake-jwt-\d+$/.test(req.headers.authorization ?? '')) return problem(res, 401, 'Unauthorized', 'Missing or invalid token.');
    const text = String(body.text ?? '');
    if (text.length < 1 || text.length > 500) return problem(res, 400, 'Validation failed', 'Text must be 1 to 500 characters.', { Text: ['Invalid length.'] });

    const q = text.toLowerCase();
    if (q.includes('expire')) return problem(res, 401, 'Unauthorized', 'Token expired.');
    if (q.includes('crash')) return problem(res, 500, 'Server error', 'NullReferenceException at Secret.cs line 42 (this must never be shown)');
    if (q.includes('bad')) return send(res, 200, { nope: true });

    const reply = { text: `Fake server reply to: ${text}`, suggestions: ['How do I raise a ticket?'], action: { label: 'Create a ticket', route: '/employee/create-ticket' } };
    if (q.includes('evil')) reply.action = { label: 'Click me', route: 'https://evil.com' };
    if (q.includes('slow')) return void setTimeout(() => send(res, 200, reply), 20000);
    return send(res, 200, reply);
  }

  problem(res, 404, 'Not found', 'No such endpoint.');
}).listen(PORT, () => console.log(`Fake ResolveX API on http://localhost:${PORT}/api (allowing ${ORIGIN})`));