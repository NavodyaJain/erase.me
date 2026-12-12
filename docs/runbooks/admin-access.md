# Admin access

The admin API (`/v1/admin/...`) is for staff only. Staff sign in with Google and then a six-digit code from an
authenticator app. See ADR 0022 for the design.

## Turn it on

| Where | Setting | What it does |
| --- | --- | --- |
| API `.env` | `ADMIN_WEB_ORIGIN` | The admin app's origin (for example `http://localhost:3001`, later `https://admin.erase.me`). Must differ from `WEB_ORIGIN`. Empty turns admin sign-in off (503 `admin_not_configured`). |
| API `.env` | `ADMIN_IP_ALLOWLIST` | Addresses or CIDR ranges allowed to call any admin route. Empty means this machine only. Required in staging and production. |
| API `.env` | `TRUST_PROXY_HOPS` | How many proxies sit in front of the API. Leave 0 locally. Set it to the real number behind a load balancer, or every caller looks like the proxy. |
| Google Cloud | Authorised redirect URI | Add a **second** one: `<API_PUBLIC_URL>/v1/admin/auth/google/callback`. |
| Google Cloud | Authorised JavaScript origin | Add `ADMIN_WEB_ORIGIN`. |

## Add the first owner

Once, from a machine that can reach the database:

```
pnpm --filter @erase/api admin add-owner you@example.com
```

In production the built command is `node dist/admin-cli.js add-owner you@example.com`. It refuses if an active owner
already exists: after that, owners add staff in the admin app. Then sign in with Google at that address and set up the
authenticator from the code the app shows. The first Google account that signs in at that address is tied to it.

## Someone lost their authenticator

Another owner resets it from the staff list. If the only owner lost theirs:

```
pnpm --filter @erase/api admin reset-2fa you@example.com
```

Their sessions end, and their next sign-in sets up a new authenticator. Both commands are written to the audit log as
`system`.

## Five wrong codes

That sign-in ends and the cookie is cleared. The person starts again with Google; nothing else is locked.
