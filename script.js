(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- mobile menu ---------- */
  var menuBtn = document.getElementById("menuBtn");
  var nav = document.getElementById("nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- oscilloscope (home) ---------- */
  var canvas = document.getElementById("scope");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var t = 0;

    var drawScope = function () {
      var w = canvas.width, h = canvas.height;
      ctx.fillStyle = "#0d0905";
      ctx.fillRect(0, 0, w, h);

      // graticule
      ctx.strokeStyle = "rgba(255,198,41,0.12)";
      ctx.lineWidth = 1;
      for (var x = 0; x <= w; x += w / 10) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (var y = 0; y <= h; y += h / 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = "rgba(255,198,41,0.28)";
      ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

      // CH1: clock-ish square wave with ringing
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ff8a3d";
      ctx.shadowColor = "#ff6a1b";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      for (var i = 0; i <= w; i++) {
        var phase = (i + t * 2) / 80;
        var sq = Math.sin(phase * Math.PI) > 0 ? 1 : -1;
        var frac = (phase % 1 + 1) % 1;
        var ring = Math.exp(-frac * 9) * Math.sin(frac * 60) * 0.35 * sq;
        var noise = (Math.random() - 0.5) * 0.04;
        var v = h * 0.32 - (sq * 0.55 + ring + noise) * (h * 0.14);
        i === 0 ? ctx.moveTo(i, v) : ctx.lineTo(i, v);
      }
      ctx.stroke();

      // CH2: SDR I/Q baseband
      ctx.strokeStyle = "#ffd34d";
      ctx.shadowColor = "#ffc629";
      ctx.beginPath();
      for (var j = 0; j <= w; j++) {
        var v2 = h * 0.72 + Math.sin((j + t * 1.2) / 46) * h * 0.11 + Math.sin((j + t) / 9) * 3;
        j === 0 ? ctx.moveTo(j, v2) : ctx.lineTo(j, v2);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = "rgba(255,198,41,0.75)";
      ctx.font = "bold 15px 'JetBrains Mono', monospace";
      ctx.fillText("CH1 1V/div", 12, 22);
      ctx.fillText("CH2 SDR-I/Q", 12, h - 14);
      ctx.fillText("10ns/div", w - 96, 22);

      t += 1;
      if (!reduce) requestAnimationFrame(drawScope);
    };
    drawScope();
  }

  /* ---------- live readouts (home) ---------- */
  var rFreq = document.getElementById("rFreq");
  var rVdd = document.getElementById("rVdd");
  var rTemp = document.getElementById("rTemp");
  var clock = document.getElementById("scopeClock");
  if (rFreq && rVdd && rTemp && clock) {
    var temp = 41.2;
    var start = Date.now();
    var pad = function (n) { return String(n).padStart(2, "0"); };
    var tick = function () {
      rFreq.textContent = (1.6 + (Math.random() - 0.5) * 0.0004).toFixed(3) + " GHz";
      rVdd.textContent = (0.9 + (Math.random() - 0.5) * 0.004).toFixed(3) + " V";
      temp = Math.min(46, Math.max(39, temp + (Math.random() - 0.48) * 0.3));
      rTemp.textContent = temp.toFixed(1) + " °C";
      var s = Math.floor((Date.now() - start) / 1000) + 9 * 3600 + 41 * 60;
      clock.textContent = pad(Math.floor(s / 3600) % 24) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60);
    };
    tick();
    setInterval(tick, 900);
  }

  /* ---------- ticker: duplicate for seamless loop ---------- */
  var ticker = document.getElementById("ticker");
  if (ticker) ticker.innerHTML += ticker.innerHTML;

  /* ---------- progress bars ---------- */
  var bars = document.querySelectorAll(".bar i");
  var pcts = document.querySelectorAll("[data-pct]");
  var fillBars = function () {
    bars.forEach(function (b) { b.style.width = b.dataset.w + "%"; });
    pcts.forEach(function (p) {
      var target = +p.dataset.pct;
      if (reduce) { p.textContent = target + "%"; return; }
      var n = 0;
      var step = function () {
        n = Math.min(target, n + 2);
        p.textContent = n + "%";
        if (n < target) requestAnimationFrame(step);
      };
      step();
    });
  };
  if (bars.length) {
    if ("IntersectionObserver" in window) {
      var bench = document.querySelector(".bench") || bars[0].closest("section");
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { fillBars(); io.disconnect(); }
      }, { threshold: 0.2 });
      io.observe(bench);
    } else { fillBars(); }
  }

  /* ---------- parts bin ---------- */
  var art = {
    mcu: '<svg viewBox="0 0 120 120" aria-hidden="true"><g stroke="var(--ink)" stroke-width="5" stroke-linecap="round">' +
      [30, 45, 60, 75, 90].map(function (p) {
        return '<line x1="' + p + '" y1="6" x2="' + p + '" y2="22"/><line x1="' + p + '" y1="98" x2="' + p + '" y2="114"/>' +
               '<line x1="6" y1="' + p + '" x2="22" y2="' + p + '"/><line x1="98" y1="' + p + '" x2="114" y2="' + p + '"/>';
      }).join("") +
      '</g><rect x="22" y="22" width="76" height="76" rx="8" fill="var(--orange)" stroke="var(--ink)" stroke-width="5"/><circle cx="36" cy="36" r="5" fill="var(--ink)"/><rect x="44" y="52" width="32" height="16" rx="3" fill="var(--yellow)" stroke="var(--ink)" stroke-width="3"/></svg>',
    power: '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="20" y="30" width="80" height="60" rx="6" fill="var(--card)" stroke="var(--ink)" stroke-width="5"/><path d="M66 38 L48 64 H62 L54 84 L76 54 H62 Z" fill="var(--yellow)" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round"/><g stroke="var(--ink)" stroke-width="5" stroke-linecap="round"><line x1="40" y1="90" x2="40" y2="108"/><line x1="80" y1="90" x2="80" y2="108"/><line x1="60" y1="12" x2="60" y2="30"/></g></svg>'
  };

  var parts = [
    { cat: "mcu", sku: "BB-16", name: "16-bit general-purpose MCU", desc: "Our workhorse. 64 KB flash, 12-bit ADC and enough timers for a small factory.", meta: ["24 MHz", "64 KB flash", "QFN-32"], ship: true },
    { cat: "mcu", sku: "BB-32L", name: "32-bit RISC-V MCU with BLE", desc: "Bluetooth Low Energy radio on die. Great for wearables and smart home gear.", meta: ["64 MHz", "512 KB flash", "BLE 5.3"], ship: true },
    { cat: "power", sku: "BP-3", name: "3 A synchronous buck converter", desc: "95 % efficient, tiny external parts list and a datasheet with real layout advice.", meta: ["3 A", "2.7–17 V in", "SOT-563"], ship: true },
    { cat: "power", sku: "BP-LDO", name: "Low-noise 300 mA LDO", desc: "Clean rails for ADCs and RF. 6 µVrms noise and 1 µA quiescent current.", meta: ["300 mA", "6 µVrms", "DFN-4"], ship: true }
  ];

  var renderParts = function (container, filter, limit) {
    var list = parts.filter(function (p) { return filter === "all" || p.cat === filter; });
    if (limit) list = list.slice(0, limit);
    container.innerHTML = list.map(function (p) {
      return '<article class="part">' +
        '<div class="part-art">' + art[p.cat] + '</div>' +
        '<div class="part-body">' +
          '<div class="part-top"><span class="part-sku">' + p.sku + '</span>' +
          '<span class="chip-tag ' + (p.ship ? 'ship">In production' : 'sample">Sample soon') + '</span></div>' +
          '<h3>' + p.name + '</h3><p>' + p.desc + '</p>' +
          '<div class="part-meta">' + p.meta.map(function (m) { return '<span>' + m + '</span>'; }).join("") + '</div>' +
        '</div></article>';
    }).join("");
  };

  var bins = document.getElementById("bins");
  if (bins) {
    renderParts(bins, "all");

    var tabs = document.querySelectorAll(".tab");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (x) { x.setAttribute("aria-selected", "false"); });
        tab.setAttribute("aria-selected", "true");
        renderParts(bins, tab.dataset.filter);
      });
    });
  }

  var previewBins = document.getElementById("previewBins");
  if (previewBins) renderParts(previewBins, "all", 3);

  /* ---------- sample form ---------- */
  var form = document.getElementById("sampleForm");
  var msg = document.getElementById("formMsg");
  if (form && msg) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      msg.className = "form-msg";
      if (!name) {
        msg.textContent = "Add your name so we know who to ship to.";
        msg.classList.add("err");
        form.elements.name.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msg.textContent = "That email looks off. Check for a missing @ or domain.";
        msg.classList.add("err");
        form.elements.email.focus();
        return;
      }
      msg.textContent = "You're on the list, " + name.split(" ")[0] + ". We'll email you about " + form.elements.chip.value + " samples.";
      msg.classList.add("ok");
      form.reset();
    });
  }

  /* ---------- theme toggle ---------- */
  var themeBtn = document.getElementById("themeBtn");
  if (themeBtn) {
    var modes = ["auto", "light", "dark"];
    var labels = { auto: "Lights: auto", light: "Lights: on", dark: "Lights: off" };
    var mode = "auto";
    try { mode = localStorage.getItem("bobo-theme") || "auto"; } catch (e) { if (e) { /* storage blocked */ } }
    var applyTheme = function () {
      if (mode === "auto") document.documentElement.removeAttribute("data-theme");
      else document.documentElement.setAttribute("data-theme", mode);
      themeBtn.textContent = labels[mode];
    };
    applyTheme();
    themeBtn.addEventListener("click", function () {
      mode = modes[(modes.indexOf(mode) + 1) % modes.length];
      try { localStorage.setItem("bobo-theme", mode); } catch (e) { if (e) { /* storage blocked */ } }
      applyTheme();
    });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
