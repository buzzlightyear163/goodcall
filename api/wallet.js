import { CA, isAddress, getBalance, qualifies, getCall, getMcap } from "./_lib.js";

export default async function handler(req, res) {
  const address = String((req.query && req.query.address) || "");
  if (!isAddress(address)) return res.status(400).json({ error: "Not a Solana address" });
  if (!CA) return res.status(200).json({ error: "CA not set yet" });
  try {
    const [balance, call, mcap] = await Promise.all([getBalance(address), getCall(address).catch(() => null), getMcap()]);
    const q = qualifies(address, balance);
    res.status(200).json({ balance, qualifies: q.ok, reason: q.reason || null, call: call ? { entry: call.entry, at: call.at, link: call.link } : null, mcap });
  } catch {
    res.status(500).json({ error: "Lookup failed, try again" });
  }
}
