# Pingovo API examples

Working examples for the [Pingovo](https://pingovo.com) email verification API in Node.js, Python and Postman. No packages to install.

Use them to catch mistyped, fake and disposable email addresses when someone signs up.

## Before you start

1. Get an API key from **Dashboard → API**. API access needs a paid plan (Lite and above). See [plans](https://pingovo.com/plans).
2. Set it as an environment variable. Keep it on your server, never in a browser or mobile app.

```bash
export PINGOVO_API_KEY="your_key"
```

On Windows PowerShell: `$env:PINGOVO_API_KEY = "your_key"`

## cURL

Check your key and balance (free):

```bash
curl https://api.pingovo.com/api/v1/credits -H "X-API-Key: $PINGOVO_API_KEY"
```

Verify one address (1 credit):

```bash
curl -X POST https://api.pingovo.com/api/v1/verify \
  -H "X-API-Key: $PINGOVO_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com"}'
```

## Node.js (18 or newer)

```js
import { verifyEmail, checkSignup } from './node/pingovo.mjs';

const result = await verifyEmail('user@example.com');
console.log(result.status); // safe, risky, invalid or unknown

const decision = await checkSignup('user@example.com');
console.log(decision.allow);
```

Run the example signup server:

```bash
node node/signup-server.mjs
```

## Python (3.9 or newer)

```bash
python python/verify.py user@example.com
```

## Postman

Import `postman/pingovo.postman_collection.json` and set the `apiKey` variable.

## What the statuses mean

| Status | Meaning | At signup |
|---|---|---|
| `safe` | The mail server confirmed the mailbox | Allow |
| `risky` | Uncertain, for example a catch-all domain | Allow, then confirm by email |
| `invalid` | Cannot receive mail | Ask for another address |
| `unknown` | The mail server gave no clear answer | Allow, then confirm by email |

These examples also reject disposable addresses, which Pingovo marks as `risky` with `misc.isDisposable: true`.

## Errors

| HTTP | What to do |
|---|---|
| 400, 401, 403 | Fix the request, key or plan. Do not retry |
| 402 | Add credits |
| 429 | Wait for the seconds in `Retry-After`, then retry |
| 500, 502 | Retry with increasing delays |

## Links

- [API documentation](https://pingovo.com/docs/api-overview)
- [Email verification API](https://pingovo.com/email-verification-api)
- [Free SPF, DKIM and DMARC checker](https://pingovo.com/deliverability)
- [Free email warmup calculator](https://pingovo.com/warmup-calculator)

Maintained by the Pingovo team. Questions: support@pingovo.com
