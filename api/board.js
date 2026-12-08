import { CA, getCalls, getMcap, getState } from "./_lib.js";

export default async function handler(req, res) {
  res.setHeader("cache-control", "s-maxage=15, stale-while-revalidate=30");
  if (!CA) return res.status(200).json({ mcap: null, calls: [], note: "CA not set" });
  try {
    const [mcap, calls, round] = await Promise.all([getMcap(), getCalls(), getState("round").catch(() => null)]);
    const statuses = (round && round.statuses) || {};
    res.status(200).json({
      mcap,
      round: round ? round.round : null,
      calls: calls.map((c) => ({ wallet: c.wallet, entry: c.entry, at: c.at, link: c.link, status: statuses[c.wallet] || "active" }))
    });
  } catch (e) {
    res.status(500).json({ error: "Board unavailable" });
  }
}
