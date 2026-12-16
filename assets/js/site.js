/* Artitude site script: menu, filters, gallery lightbox, form checks and the booking flow. No libraries. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var D = JSON.parse($("#art-data").textContent), T = D.t, AR = D.lang === "ar";

  /* ---- menu */
  var header = $(".header"), burger = $(".burger");
  if (burger) burger.addEventListener("click", function () {
    var open = header.toggleAttribute("data-open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("click", function (ev) {
    $$(".nav details[open]").forEach(function (d) { if (!d.contains(ev.target)) d.removeAttribute("open"); });
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && header.hasAttribute("data-open")) { header.removeAttribute("data-open"); burger.setAttribute("aria-expanded", "false"); burger.focus(); }
  });

  /* ---- reveal on scroll */
  var rev = $$(".reveal");
  if ("IntersectionObserver" in window && rev.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rev.forEach(function (el) { io.observe(el); });
  } else rev.forEach(function (el) { el.classList.add("in"); });

  /* ---- filters (calendar and gallery) */
  $$(".filters").forEach(function (bar) {
    var scope = bar.parentNode;
    bar.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-filter]"); if (!b) return;
      $$("[data-filter]", bar).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      var f = b.getAttribute("data-filter"), shown = 0;
      $$("[data-cat]", scope).forEach(function (el) {
        var ok = f === "all" || el.getAttribute("data-cat") === f;
        el.hidden = !ok; if (ok) shown++;
      });
      $$("[data-month]", scope).forEach(function (h) {
        var n = h.nextElementSibling, any = false;
        while (n && !n.hasAttribute("data-month")) { if (n.hasAttribute("data-cat") && !n.hidden) any = true; n = n.nextElementSibling; }
        h.hidden = !any;
      });
      var empty = $("[data-empty]", scope); if (empty) empty.hidden = shown > 0;
    });
  });

  /* ---- gallery lightbox */
  var lb = $("[data-lightbox]");
  if (lb && lb.showModal) {
    $$(".masonry button").forEach(function (b) {
      b.addEventListener("click", function () {
        var im = $("img", lb); im.src = b.getAttribute("data-full"); im.alt = b.getAttribute("data-cap");
        $("p", lb).textContent = b.getAttribute("data-cap"); lb.showModal();
      });
    });
    lb.addEventListener("click", function (ev) { if (ev.target === lb) lb.close(); });
  }

  /* ---- form checks */
  function check(form) {
    var ok = true, first = null;
    $$(".field", form).forEach(function (f) {
      var el = $(".input", f); if (!el) return;
      var v = el.value.trim(), msg = "";
      if (el.required && !v) msg = T.req;
      else if (v && el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = T.bad_email;
      else if (v && el.type === "tel" && !/^[+\d][\d\s-]{6,}$/.test(v)) msg = T.bad_phone;
      var e = $(".err", f);
      if (msg) { f.setAttribute("data-bad", ""); el.setAttribute("aria-invalid", "true"); if (e) e.textContent = msg; ok = false; first = first || el; }
      else { f.removeAttribute("data-bad"); el.removeAttribute("aria-invalid"); }
    });
    var must = $$("[data-must]", form).filter(function (c) { return !c.closest("[hidden]") && !c.checked; });
    var me = $("[data-err-must]", form);
    if (me) me.style.display = must.length ? "block" : "none";
    if (must.length) { ok = false; first = first || must[0]; }
    if (first) first.focus();
    return ok;
  }
  $$("form[data-demo]").forEach(function (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault(); if (!check(form)) return;
      var box = document.createElement("div"); box.className = "ok"; box.setAttribute("role", "status"); box.textContent = T.sent;
      form.replaceWith(box);
    });
  });

  /* ---- booking */
  var book = $("[data-book]");
  if (!book) return;
  var S = D.sessions, sel = $("#b-session"), qty = 1, step = 1, ref = "";
  var want = new URLSearchParams(location.search).get("s");
  if (want && S.some(function (x) { return x.id === want && x.left > 0; })) sel.value = want;
  function cur() { return S.filter(function (x) { return x.id === sel.value; })[0]; }
  function money(n) { return AR ? n + " " + T.bhd : T.bhd + " " + n; }
  function niceDate(iso) { var d = new Date(iso + "T00:00:00"); return T.days[d.getDay()] + " " + d.getDate() + " " + T.months[d.getMonth()] + " " + d.getFullYear(); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; }
  function render() {
    var s = cur(); if (!s) return;
    qty = Math.max(1, Math.min(qty, Math.min(s.left, 6)));
    $("[data-qty-out]", book).textContent = qty;
    var total = s.price * qty;
    $("[data-summary-body]", book).innerHTML = "<p><b>" + esc(s.title) + "</b><br><a class='link-arrow' href='" + s.url + "'>" + esc(T.about_class) + "</a></p><dl>" +
      "<dt>" + T.date + "</dt><dd>" + esc(niceDate(s.date)) + "</dd>" +
      "<dt>" + T.time + "</dt><dd><bdi dir='ltr'>" + s.start + "–" + s.end + "</bdi></dd>" +
      "<dt>" + T["for"] + "</dt><dd>" + esc(s.who) + "</dd>" +
      (s.weeks ? "<dt></dt><dd>" + esc(T.weeks.replace("{n}", s.weeks)) + "</dd>" : "") +
      "<dt>" + T.places + "</dt><dd>" + qty + " × " + money(s.price) + "</dd></dl>" +
      "<div class='total'><span>" + T.total + "</span><span>" + money(total) + "</span></div>";
    var pt = $("[data-pay-total]", book); if (pt) pt.textContent = "· " + money(total);
  }
  function go(n) {
    step = n;
    $$("[data-step]", book).forEach(function (x) { x.hidden = +x.getAttribute("data-step") !== n; });
    $$("[data-progress] li", book).forEach(function (li, i) { li.toggleAttribute("data-on", i < n); });
    book.scrollIntoView({ behavior: "smooth", block: "start" });
    var h = $("[data-step='" + n + "'] h2", book); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  sel.addEventListener("change", function () { qty = 1; render(); });
  $$("[data-qty]", book).forEach(function (b) { b.addEventListener("click", function () { qty += +b.getAttribute("data-qty"); render(); }); });
  $("[data-next]", book).addEventListener("click", function () { go(2); });
  $$("[data-back]", book).forEach(function (b) { b.addEventListener("click", function () { go(step - 1); }); });
  var details = $("[data-details]", book), needs = $("#f-bneeds"), health = $("[data-health]", book);
  needs.addEventListener("input", function () {
    var on = needs.value.trim().length > 0; health.hidden = !on;
    var c = $("input", health); if (on) c.setAttribute("data-must", ""); else { c.removeAttribute("data-must"); c.checked = false; }
  });
  var payBtn = $("[data-pay]", book);   /* present only when the site takes online payment */
  function finish() {
    var s = cur(); ref = "ART-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    $("[data-ref]", book).textContent = ref;
    $("[data-share]", book).href = D.wa + encodeURIComponent(T.wa_booked + s.title + ", " + niceDate(s.date) + " " + s.start + " (" + ref + ")");
    go(4);
  }
  details.addEventListener("submit", function (ev) { ev.preventDefault(); if (!check(details)) return; if (payBtn) go(3); else finish(); });
  if (payBtn) payBtn.addEventListener("click", function () {
    payBtn.disabled = true;
    setTimeout(function () { payBtn.disabled = false; finish(); }, 700);
  });
  $("[data-ics]", book).addEventListener("click", function () {
    var s = cur(), day = s.date.replace(/-/g, ""), z = function (t) { return t.replace(":", "") + "00"; };
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Artitude//Booking//EN", "BEGIN:VEVENT", "UID:" + ref + "@artitude",
      "DTSTART;TZID=Asia/Bahrain:" + day + "T" + z(s.start), "DTEND;TZID=Asia/Bahrain:" + day + "T" + z(s.end),
      "SUMMARY:" + s.title + " - Artitude", "DESCRIPTION:" + T.ref + " " + ref, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "artitude-" + s.id + ".ics"; document.body.appendChild(a); a.click(); a.remove();
  });
  render();
})();
