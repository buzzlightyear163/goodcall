import { CA, isAddress, verifySig, getCall, saveCall, getBalance, qualifies, getMcap } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!CA) return res.status(400).json({ error: "The board opens when the CA is set." });
  const { wallet, link, message, signature } = req.body || {};

  if (!isAddress(wallet)) return res.status(400).json({ error: "Invalid wallet." });
  let url;
  try { url = new URL(String(link)); } catch { return res.status(400).json({ error: "Paste your pump.fun callout link." }); }
  if (url.protocol !== "https:" || !/(^|\.)pump\.fun$/.test(url.hostname)) return res.status(400).json({ error: "The link must be a pump.fun callout." });

  const m = /^GOODCALL · put my call on the board\nwallet: (\S+)\ncallout: (\S+)\ntime: (\S+)$/.exec(String(message || ""));
  if (!m || m[1] !== wallet || m[2] !== String(link)) return res.status(400).json({ error: "Message doesn't match." });
  const age = Date.now() - Date.parse(m[3]);
  if (!(age >= -60000 && age < 10 * 60000)) return res.status(400).json({ error: "Signature expired. Try again." });
  if (!verifySig(message, signature, wallet)) return res.status(401).json({ error: "Signature check failed." });

  try {
    if (await getCall(wallet)) return res.status(409).json({ error: "This wallet is already on the board. Entries are locked." });
    const balance = await getBalance(wallet);
    const q = qualifies(wallet, balance);
    if (!q.ok) return res.status(400).json({ error: q.reason === "Below 250K" ? "Hold at least 250,000 $GOODCALL to register." : q.reason + "." });
    const mcap = await getMcap();
    if (!mcap) return res.status(503).json({ error: "Couldn't read the market cap. Try again in a minute." });
    const call = { wallet, link: url.toString(), entry: mcap, at: new Date().toISOString(), balanceAtEntry: balance, signature };
    await saveCall(call);
    res.status(200).json({ call: { wallet, link: call.link, entry: mcap, at: call.at } });
  } catch (e) {
    res.status(500).json({ error: "Couldn't save your call. Try again." });
  }
}
