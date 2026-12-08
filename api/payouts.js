import { ADMIN_KEY, getState, setState } from "./_lib.js";

// GET: public payout history.  POST: payout bot reports a finished round (needs x-admin-key).
export default async function handler(req, res) {
  if (req.method === "GET") {
    res.setHeader("cache-control", "s-maxage=20, stale-while-revalidate=60");
    const s = await getState("payouts").catch(() => null);
    return res.status(200).json({ payouts: (s && s.payouts) || [] });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "GET or POST" });
  if (!ADMIN_KEY || req.headers["x-admin-key"] !== ADMIN_KEY) return res.status(401).json({ error: "unauthorized" });

  const { round, claimed, toCalls, wallets, tx, statuses } = req.body || {};
  if (statuses && typeof statuses === "object") await setState("round", { round, statuses, at: new Date().toISOString() });
  if (tx || claimed) {
    const s = (await getState("payouts").catch(() => null)) || { payouts: [] };
    s.payouts.unshift({ round, time: new Date().toISOString(), claimed: Number(claimed) || 0, toCalls: Number(toCalls) || 0, wallets: Number(wallets) || 0, tx: tx || null });
    s.payouts = s.payouts.slice(0, 300);
    await setState("payouts", s);
  }
  res.status(200).json({ ok: true });
}
