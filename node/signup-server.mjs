// Example signup endpoint. Run: node signup-server.mjs
// Try:  curl -X POST http://localhost:3000/signup -H "Content-Type: application/json" -d '{"email":"user@example.com"}'
import http from 'node:http';
import { checkSignup } from './pingovo.mjs';

const port = Number(process.env.PORT ?? 3000);

const server = http.createServer(async (req, res) => {
  const reply = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };

  if (req.method !== 'POST' || req.url !== '/signup') return reply(404, { error: 'Not found' });

  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10_000) return reply(413, { error: 'Request too large' });
  }

  let email;
  try {
    email = String(JSON.parse(raw).email ?? '').trim();
  } catch {
    return reply(400, { error: 'Send JSON with an email field' });
  }

  const decision = await checkSignup(email);
  if (!decision.allow) return reply(422, { error: decision.reason });

  // Create the account here, then send a confirmation email if needed.
  reply(201, { ok: true, needsConfirmation: decision.needsConfirmation });
});

server.listen(port, () => console.log(`Listening on http://localhost:${port}`));
