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
