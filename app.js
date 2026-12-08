(function () {
  // ---------- example round (illustration until live data is wired) ----------
  var path = [[0,22],[.04,30],[.07,38],[.10,34],[.14,52],[.18,70],[.22,96],[.26,88],[.30,120],[.34,150],[.37,138],[.40,128],[.44,142],[.48,180],[.52,210],[.56,260],[.60,240],[.64,300],[.68,380],[.72,440],[.75,480],[.78,515],[.80,500],[.83,470],[.86,430],[.89,350],[.92,380],[.95,400],[1,412]];
  var NOW = 412;
  var calls = [
    { i: 2,  w: "7xQe…k2", label: true },
    { i: 6,  w: "Bf3n…Ua" },
    { i: 9,  w: "Cq2L…8m" },
    { i: 11, w: "Hk9P…r1" },
    { i: 15, w: "Dw7s…Lc" },
    { i: 20, w: "4mNb…Yo" },
    { i: 21, w: "9Rtw…Zp", label: true },
    { i: 25, w: "Ej1v…Q3" }
  ];
  var rows = [
    { w: "7xQe…k2", at: "$38K",  g: "+984%", s: 25.0, p: "0.64" },
    { w: "Bf3n…Ua", at: "$96K",  g: "+329%", s: 25.0, p: "0.64" },
    { w: "Hk9P…r1", at: "$128K", g: "+222%", s: 23.5, p: "0.60" },
    { w: "Cq2L…8m", at: "$150K", g: "+175%", s: 18.5, p: "0.47" },
    { w: "9Rtw…Zp", at: "$515K", g: "−20%",  s: 0,    p: "waits", off: true }
  ];

  // ---------- chart ----------
  var svg = document.getElementById("chart");
  if (svg) {
    var X0 = 22, X1 = 528, Y0 = 26, Y1 = 236, MAX = 560;
    var x = function (t) { return X0 + t * (X1 - X0); };
    var y = function (m) { return Y1 - (m / MAX) * (Y1 - Y0); };
    var ns = "http://www.w3.org/2000/svg";
    var el = function (tag, attrs, parent) {
      var n = document.createElementNS(ns, tag);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      (parent || svg).appendChild(n);
      return n;
    };

    var defs = el("defs", {});
    var lg = el("linearGradient", { id: "area", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: "0", "stop-color": "#3DF59A", "stop-opacity": ".16" }, lg);
    el("stop", { offset: "1", "stop-color": "#3DF59A", "stop-opacity": "0" }, lg);
    var gl = el("filter", { id: "glow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: "3.2", result: "b" }, gl);
    var mg = el("feMerge", {}, gl);
    el("feMergeNode", { in: "b" }, mg); el("feMergeNode", { in: "SourceGraphic" }, mg);

    // grid
    [100, 200, 300, 400, 500].forEach(function (m) {
      el("line", { x1: X0, x2: X1, y1: y(m), y2: y(m), stroke: "#18211B", "stroke-width": 1 });
      var t = el("text", { x: X1 + 14, y: y(m) + 3.5, fill: "#4A524C", "font-family": "Geist Mono", "font-size": 10 });
      t.textContent = "$" + m + "K";
    });

    // price path
    var d = path.map(function (p, k) { return (k ? "L" : "M") + x(p[0]).toFixed(1) + " " + y(p[1]).toFixed(1); }).join(" ");
    el("path", { d: d + " L" + x(1) + " " + Y1 + " L" + x(0) + " " + Y1 + " Z", fill: "url(#area)" });
    var line = el("path", { d: d, fill: "none", stroke: "#DDE5DF", "stroke-width": 1.8, "stroke-linejoin": "round", class: "price" });

    // NOW line
    var ny = y(NOW);
    el("line", { x1: X0, x2: X1, y1: ny, y2: ny, stroke: "#3DF59A", "stroke-width": 1, "stroke-dasharray": "3 4", opacity: .7 });
    el("rect", { x: X1 + 4, y: ny - 10, width: 62, height: 20, rx: 6, fill: "#3DF59A" });
    var nt = el("text", { x: X1 + 35, y: ny + 3.8, "text-anchor": "middle", fill: "#06110B", "font-family": "Geist Mono", "font-size": 10.5, "font-weight": 600 });
    nt.textContent = "$412K";
    var nl = el("text", { x: X1 - 4, y: ny - 7, "text-anchor": "end", fill: "#3DF59A", "font-family": "Geist Mono", "font-size": 9.5, "letter-spacing": ".12em" });
    nl.textContent = "NOW";

    // calls
    calls.forEach(function (c, k) {
      var p = path[c.i], cx = x(p[0]), cy = y(p[1]), good = p[1] < NOW;
      var g = el("g", { class: "call", style: "animation-delay:" + (0.9 + k * 0.08) + "s" });
      if (good) {
        el("line", { x1: cx, x2: cx, y1: cy - 7, y2: ny, stroke: "#3DF59A", "stroke-width": 1.4, opacity: .45 }, g);
        el("circle", { cx: cx, cy: cy, r: 9, fill: "#3DF59A", opacity: .14 }, g);
        el("circle", { cx: cx, cy: cy, r: 5, fill: "#3DF59A", filter: "url(#glow)" }, g);
      } else {
        el("line", { x1: cx, x2: cx, y1: cy + 7, y2: ny, stroke: "#6E7670", "stroke-width": 1.2, "stroke-dasharray": "2 3" }, g);
        el("circle", { cx: cx, cy: cy, r: 5, fill: "#0A0E0B", stroke: "#8A918C", "stroke-width": 1.6 }, g);
      }
      if (c.label) {
        var pct = Math.round((NOW / p[1] - 1) * 100);
        var txt = (pct >= 0 ? "+" : "−") + Math.abs(pct) + "%" + (good ? " · paid" : " · waits");
        var lx = good ? cx + 10 : cx - 10, ly = good ? (cy + ny) / 2 + 4 : cy - 14;
        var w = txt.length * 6.4 + 16;
        el("rect", { x: good ? lx : lx - w, y: ly - 13, width: w, height: 20, rx: 6, fill: good ? "#0F2A1C" : "#1A201C", stroke: good ? "#245C3E" : "#2C342E" }, g);
        var tt = el("text", { x: good ? lx + 8 : lx - w + 8, y: ly + 1, fill: good ? "#3DF59A" : "#A3ABA5", "font-family": "Geist Mono", "font-size": 10.5, "font-weight": 500 }, g);
        tt.textContent = txt;
        var at = el("text", { x: cx, y: good ? cy + 20 : cy - 30, "text-anchor": "middle", fill: "#5E665F", "font-family": "Geist Mono", "font-size": 9.5 }, g);
        at.textContent = "called $" + p[1] + "K";
      }
    });

    // draw-on animation
    var len = line.getTotalLength();
    line.style.strokeDasharray = len;
    line.style.strokeDashoffset = len;
    line.getBoundingClientRect();
    line.style.transition = "stroke-dashoffset 1.4s cubic-bezier(.6,.1,.2,1)";
    line.style.strokeDashoffset = 0;
    var st = document.createElementNS(ns, "style");
    st.textContent = ".call{opacity:0;animation:pop .45s ease forwards}@keyframes pop{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}";
    svg.appendChild(st);
  }

  // ---------- example rows (hero) ----------
  var rEl = document.getElementById("rows");
  if (rEl) {
    rEl.innerHTML = rows.map(function (r, k) {
      return '<div class="row' + (r.off ? " off" : "") + '">' +
        '<span class="rk">' + (r.off ? "—" : String(k + 1).padStart(2, "0")) + '</span>' +
        '<span class="w">' + r.w + ' <i>@ ' + r.at + '</i></span>' +
        '<span class="g">' + r.g + '</span>' +
        '<span class="bar"><i style="width:' + (r.s * 4) + '%"></i></span>' +
        '<span class="p">' + (r.off ? r.p : r.p + " SOL") + '</span></div>';
    }).join("");
  }
})();
