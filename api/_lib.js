import { put, list, del } from "@vercel/blob";
import nacl from "tweetnacl";
import bs58 from "bs58";

// ---- config (set these as Vercel env vars at launch) ----
export const CA = process.env.TOKEN_MINT || "";
export const REWARDS_WALLET = process.env.REWARDS_WALLET || "";
export const DEV_WALLET = process.env.DEV_WALLET || "";
export const ADMIN_KEY = process.env.ADMIN_KEY || "";
export const RPC = process.env.RPC_URL || "https://api.mainnet-beta.solana.com";
export const MIN_HOLD = 250000;
export const MAX_HOLD = 30000000; // 3% of 1B supply

export const isAddress = (a) => {
  if (typeof a !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)) return false;
  try { return bs58.decode(a).length === 32; } catch { return false; }
};

export function verifySig(message, sigB64, wallet) {
  try {
    const sig = Uint8Array.from(Buffer.from(sigB64, "base64"));
    return nacl.sign.detached.verify(new TextEncoder().encode(message), sig, bs58.decode(wallet));
  } catch { return false; }
}

// ---- market cap ----
export async function getMcap() {
  if (!CA) return null;
  try {
    const r = await fetch(`https://api.dexscreener.com/tokens/v1/solana/${CA}`);
    const pairs = await r.json();
    if (Array.isArray(pairs) && pairs.length) {
      pairs.sort((a, b) => ((b.liquidity && b.liquidity.usd) || 0) - ((a.liquidity && a.liquidity.usd) || 0));
      const m = pairs[0].marketCap || pairs[0].fdv;
      if (m) return Number(m);
    }
  } catch {}
  try {
    const r = await fetch(`https://frontend-api-v3.pump.fun/coins/${CA}`);
    const d = await r.json();
    if (d && d.usd_market_cap) return Number(d.usd_market_cap);
  } catch {}
  return null;
}

// ---- token balance ----
export async function getBalance(owner) {
  const r = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTokenAccountsByOwner", params: [owner, { mint: CA }, { encoding: "jsonParsed" }] })
  });
  const d = await r.json();
  if (d.error) throw new Error("rpc");
  return (d.result.value || []).reduce((s, a) => s + Number(a.account.data.parsed.info.tokenAmount.uiAmount || 0), 0);
}

export function qualifies(wallet, balance) {
  if (wallet === DEV_WALLET || wallet === REWARDS_WALLET) return { ok: false, reason: "Excluded wallet" };
  if (balance < MIN_HOLD) return { ok: false, reason: "Below 250K" };
  if (balance >= MAX_HOLD) return { ok: false, reason: "3%+ of supply" };
  return { ok: true };
}

// ---- storage (Vercel Blob) ----
// calls/<wallet>.json  — written once, never overwritten (entry is locked)
// state/round-*.json   — latest round statuses from the payout bot
// state/payouts-*.json — latest payout history from the payout bot
async function readJson(url) { const r = await fetch(url, { cache: "no-store" }); return r.json(); }

export async function getCalls() {
  const out = []; let cursor;
  do {
    const page = await list({ prefix: "calls/", cursor, limit: 1000 });
    out.push(...page.blobs); cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const rows = await Promise.all(out.map((b) => readJson(b.url).catch(() => null)));
  return rows.filter(Boolean);
}

export async function getCall(wallet) {
  const { blobs } = await list({ prefix: `calls/${wallet}.json`, limit: 1 });
  return blobs.length ? readJson(blobs[0].url) : null;
}

export async function saveCall(call) {
  await put(`calls/${call.wallet}.json`, JSON.stringify(call), { access: "public", addRandomSuffix: false, contentType: "application/json" });
}

export async function getState(name) {
  const { blobs } = await list({ prefix: `state/${name}-` });
  if (!blobs.length) return null;
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  return readJson(blobs[0].url);
}

export async function setState(name, data) {
  const { blobs } = await list({ prefix: `state/${name}-` });
  await put(`state/${name}-${Date.now()}.json`, JSON.stringify(data), { access: "public", addRandomSuffix: true, contentType: "application/json" });
  if (blobs.length) await del(blobs.map((b) => b.url));
}
