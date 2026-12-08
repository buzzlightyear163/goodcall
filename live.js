(function () {
  var C = window.GOODCALL || {};
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var short = function (w) { return w ? w.slice(0, 4) + "…" + w.slice(-4) : ""; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var usd = function (n) {
    if (!n && n !== 0) return "—";
    if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return "$" + (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, "") + "K";
    return "$" + Math.round(n);
  };
  var pct = function (g) { return (g >= 0 ? "+" : "−") + Math.abs(Math.round(g * 100)) + "%"; };
  var num = function (n) { return Math.round(n).toLocaleString("en-US"); };

  // ---------- links + CA ----------
  if (C.ca) {
    $$("[data-ca]").forEach(function (e) { e.textContent = C.ca.slice(0, 6) + "…" + C.ca.slice(-6); e.title = C.ca; });
    $$("[data-pump]").forEach(function (e) { e.href = "https://pump.fun/coin/" + C.ca; });
    $$("[data-dex]").forEach(function (e) { e.href = "https://dexscreener.com/solana/" + C.ca; });
  }
  if (C.rewardsWallet) $$("[data-rewards]").forEach(function (e) { e.href = "https://solscan.io/account/" + C.rewardsWallet; e.textContent = "Rewards wallet " + short(C.rewardsWallet) + " ↗"; });
  if (C.x) $$("[data-x]").forEach(function (e) { e.href = C.x; });
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!C.ca) return;
      navigator.clipboard && navigator.clipboard.writeText(C.ca);
      var v = b.parentNode.querySelector("[data-ca]"); var old = v.textContent;
      v.textContent = "Copied"; setTimeout(function () { v.textContent = old; }, 1200);
    });
  });

  // ---------- round countdown (rounds end on every 10-minute mark, UTC) ----------
  var R = (C.roundMinutes || 10) * 60;
  function tick() {
    var s = Math.floor(Date.now() / 1000), left = R - (s % R);
    var t = String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
    $$("[data-cd]").forEach(function (e) { e.textContent = t; });
  }
  tick(); setInterval(tick, 1000);

  // ---------- ticker ----------
  var track = $("#track");
  function setTicker(items) {
    if (!track) return;
    var html = items.map(function (s) { return "<span class='item'>" + s + "</span>"; }).join("");
    track.innerHTML = html + html;
  }
  setTicker([
    "Good calls get <span class='up'>paid</span>",
    "creator rewards split every <b>10 minutes</b>",
    "paid in <b>SOL</b>, straight to your wallet",
    "underwater calls wait for the price",
    "sell any amount = <b>0</b> for that round",
    "entry locked at the mcap you register",
    "no wallet takes more than <b>25%</b> of a round"
  ]);

  // ---------- scoring ----------
  function score(calls, mcap) {
    var cap = C.capShare || 0.25;
    calls.forEach(function (c) {
      c.gain = mcap && c.entry ? mcap / c.entry - 1 : 0;
      c.share = 0;
      c.live = c.status !== "out" && c.status !== "excluded" && c.gain > 0;
    });
    var active = calls.filter(function (c) { return c.live; });
    var remaining = 1;
    while (active.length) {
      var total = active.reduce(function (a, c) { return a + c.gain; }, 0);
      var over = active.filter(function (c) { return remaining * c.gain / total > cap; });
      if (!over.length) { active.forEach(function (c) { c.share = remaining * c.gain / total; }); break; }
      over.forEach(function (c) { c.share = cap; remaining -= cap; });
      active = active.filter(function (c) { return over.indexOf(c) < 0; });
    }
    return calls.sort(function (a, b) { return b.share - a.share || b.gain - a.gain; });
  }

  // ---------- live board ----------
  function loadBoard() {
    fetch("/api/board", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || d.error) return;
      $$("[data-mcap]").forEach(function (e) { e.textContent = usd(d.mcap); });
      var calls = score(d.calls || [], d.mcap);
      var inProfit = calls.filter(function (c) { return c.live; }).length;
      $$("[data-inprofit]").forEach(function (e) { e.textContent = inProfit + " / " + calls.length; });
      var box = $("#live-rows");
      if (!box || !calls.length) return;
      box.innerHTML = calls.map(function (c, i) {
        var cls = c.status === "out" ? " out" : "";
        var gain = c.gain > 0 ? "<span class='up'>" + pct(c.gain) + "</span>" : "<span class='dn'>" + pct(c.gain) + "</span>";
        var sh = c.status === "out" ? "<span class='dn'>out this round</span>" :
          c.share > 0 ? "<span class='sh'><span class='bar'><i style='width:" + (c.share * 400) + "%'></i></span><span>" + (c.share * 100).toFixed(1) + "%</span></span>" :
          "<span class='dn'>waits</span>";
        return "<div class='t-row" + cls + "'><span>" + String(i + 1).padStart(2, "0") + "</span>" +
          "<span><a href='https://solscan.io/account/" + esc(c.wallet) + "' target='_blank' rel='noopener'>" + short(c.wallet) + "</a></span>" +
          "<span>" + usd(c.entry) + "</span>" + gain + sh +
          "<span><a href='" + esc(c.link) + "' target='_blank' rel='noopener'>callout ↗</a></span></div>";
      }).join("");
      var good = calls.filter(function (c) { return c.live; }).slice(0, 6);
      if (good.length) setTicker(good.map(function (c) {
        return "<b>" + short(c.wallet) + "</b> called at " + usd(c.entry) + " <span class='up'>" + pct(c.gain) + "</span> · " + (c.share * 100).toFixed(1) + "% of this round";
      }).concat(["next payout in <b data-cd>--:--</b>"]));
    }).catch(function () {});
  }

  // ---------- payouts ----------
  function loadPayouts() {
    fetch("/api/payouts", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      var list = (d && d.payouts) || [];
      var box = $("#pay-rows");
      if (!box || !list.length) return;
      box.innerHTML = list.slice(0, 30).map(function (p) {
        var t = new Date(p.time);
        return "<div class='t-row pay'><span>#" + esc(p.round) + "</span>" +
          "<span>" + t.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + "</span>" +
          "<span>" + Number(p.claimed || 0).toFixed(3) + " SOL</span>" +
          "<span class='up'>" + Number(p.toCalls || 0).toFixed(3) + " SOL</span>" +
          "<span>" + esc(p.wallets) + "</span>" +
          "<span>" + (p.tx ? "<a href='https://solscan.io/tx/" + esc(p.tx) + "' target='_blank' rel='noopener'>solscan ↗</a>" : "—") + "</span></div>";
      }).join("");
    }).catch(function () {});
  }

  loadBoard(); loadPayouts();
  setInterval(loadBoard, 20000); setInterval(loadPayouts, 60000);

  // ---------- register a call ----------
  var provider = null, wallet = null;
  var msg = $("#reg-msg");
  var say = function (t, kind) { if (msg) { msg.textContent = t; msg.className = "msg " + (kind || ""); } };
  function getProvider() {
    var w = window;
    if (w.phantom && w.phantom.solana) return w.phantom.solana;
    if (w.solflare && w.solflare.signMessage) return w.solflare;
    if (w.backpack && w.backpack.signMessage) return w.backpack;
    if (w.solana) return w.solana;
    return null;
  }
  var connectBtn = $("#connect"), regBtn = $("#register"), linkIn = $("#link");
  function refresh() { if (regBtn) regBtn.disabled = !(wallet && linkIn && /pump\.fun\//.test(linkIn.value)); }
  if (linkIn) linkIn.addEventListener("input", refresh);
  if (connectBtn) connectBtn.addEventListener("click", function () {
    provider = getProvider();
    if (!provider) { say("No Solana wallet found. Open this page in Phantom, Solflare or Backpack.", "err"); return; }
    provider.connect().then(function (r) {
      var pk = (r && r.publicKey) || provider.publicKey;
      wallet = pk.toString();
      connectBtn.textContent = "Connected · " + short(wallet);
      say(""); refresh();
    }).catch(function () { say("Connection cancelled.", "err"); });
  });
  if (regBtn) regBtn.addEventListener("click", function () {
    var link = linkIn.value.trim();
    var text = "GOODCALL · put my call on the board\nwallet: " + wallet + "\ncallout: " + link + "\ntime: " + new Date().toISOString();
    var bytes = new TextEncoder().encode(text);
    say("Check your wallet to sign. No transaction, no fee.");
    provider.signMessage(bytes, "utf8").then(function (res) {
      var sig = res && res.signature ? res.signature : res;
      var b64 = btoa(String.fromCharCode.apply(null, Array.prototype.slice.call(sig)));
      return fetch("/api/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet: wallet, link: link, message: text, signature: b64 }) });
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (!x.ok) { say(x.d.error || "Something went wrong.", "err"); return; }
        say("You're on the board. Entry locked at " + usd(x.d.call.entry) + ". Hold to stay paid.", "ok");
        loadBoard();
      }).catch(function () { say("Signing was cancelled.", "err"); });
  });

  // ---------- check a wallet ----------
  var checkBtn = $("#check-btn"), wIn = $("#wallet-in"), out = $("#check-out");
  function cell(label, val, cls) { return "<div><span>" + label + "</span><b class='" + (cls || "") + "'>" + val + "</b></div>"; }
  if (checkBtn) checkBtn.addEventListener("click", function () {
    var a = wIn.value.trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)) { out.innerHTML = cell("Error", "Not a Solana address", "no") + cell("Balance", "—") + cell("Entry", "—") + cell("Gain now", "—"); return; }
    checkBtn.textContent = "…";
    fetch("/api/wallet?address=" + encodeURIComponent(a), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      checkBtn.textContent = "Check";
      if (d.error) { out.innerHTML = cell("Error", esc(d.error), "no") + cell("Balance", "—") + cell("Entry", "—") + cell("Gain now", "—"); return; }
      var g = d.call && d.mcap ? d.mcap / d.call.entry - 1 : null;
      out.innerHTML =
        cell("Balance", num(d.balance) + " $GOODCALL") +
        cell("Qualifies", d.qualifies ? "Yes" : (d.reason || "No"), d.qualifies ? "yes" : "no") +
        cell("Entry", d.call ? usd(d.call.entry) : "Not on the board") +
        cell("Gain now", g == null ? "—" : pct(g), g > 0 ? "yes" : g == null ? "" : "no");
    }).catch(function () { checkBtn.textContent = "Check"; });
  });
})();
