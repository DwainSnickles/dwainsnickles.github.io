# MaxBox rep comments — worker

GitHub Pages cannot save a comment. This small Cloudflare Worker does it.
It stores each comment in a Cloudflare key-value store (KV) and sends the list back.

| Route | Method | Answer |
| --- | --- | --- |
| `/comments` | `GET` | `{ "comments": [ { "name", "store", "message", "when" }, ... ] }`, newest first |
| `/comments` | `POST` | `{ "ok": true }`. Body: `{ "name", "store", "message", "_honey" }` |

No IP address, cookie or email address is stored.

## First deploy

Run these commands in this folder. They need a free Cloudflare account.

```bash
npx wrangler login                                   # opens the browser once
npx wrangler kv namespace create REP_COMMENTS        # prints an id
# put that id in wrangler.toml, in place of PASTE_KV_ID_HERE
npx wrangler deploy                                  # prints the worker URL
```

Then put the worker URL in `../js/rep-api.js`:

```js
window.REP_API_URL = "https://maxbox-rep-comments.<your-name>.workers.dev";
```

The form on `maxbox.html` and the list on `maxbox-rep-comments.html` use that one value.

## Test without a deploy

```bash
npx wrangler dev        # answers on http://127.0.0.1:8787
```

Local pages on `http://localhost:<port>` and `http://127.0.0.1:<port>` may call it.
