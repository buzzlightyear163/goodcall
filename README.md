# GOODCALL

Good calls get paid. Site + API for $GOODCALL.

- Static site: `index.html`, `styles.css`, `app.js`, `live.js`, `config.js`
- API (Vercel functions): `api/board`, `api/register`, `api/wallet`, `api/payouts`
- Storage: Vercel Blob (`BLOB_READ_WRITE_TOKEN`)

## At launch
1. `config.js`: set `ca`, `rewardsWallet`, `x`
2. Vercel env vars: `TOKEN_MINT`, `REWARDS_WALLET`, `DEV_WALLET`, `ADMIN_KEY` (any long random string), optional `RPC_URL`
