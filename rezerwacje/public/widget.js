/*! The Domain · Rezerwacje · widget v1
 * Jedna linijka na dowolnej stronie (WordPress, Wix, Shopify, Webflow, HTML):
 *   <script src="https://ADRES/widget.js" data-firma="twoja-firma" async></script>
 * Opcje (atrybuty skryptu): data-tekst="Zarezerwuj", data-kolor="#111111", data-pozycja="prawo|lewo", data-przycisk="nie"
 * Każdy link/przycisk z href="#rezerwuj" albo atrybutem data-rezerwuj otwiera okno rezerwacji.
 * <div data-rezerwacje></div> wstawia formularz bezpośrednio w stronę.
 */
(function () {
  var s = document.currentScript || document.querySelector("script[data-firma]");
  if (!s || window.DomainRezerwacje) return;
  var firma = s.getAttribute("data-firma");
  if (!firma) return console.warn("[rezerwacje] brak data-firma w skrypcie");
  var base = new URL(s.src, location.href).origin;
  var url = base + "/r/" + encodeURIComponent(firma);
  var tekst = s.getAttribute("data-tekst") || "Zarezerwuj";
  var kolor = s.getAttribute("data-kolor") || "#111111";
  var lewo = s.getAttribute("data-pozycja") === "lewo";
  var przycisk = s.getAttribute("data-przycisk") !== "nie";
  var P = "dr" + Math.random().toString(36).slice(2, 7);

  // meldunek: panel firmy pokaże „Połączono z twoja-strona.pl”
  try { fetch(base + "/api/public/" + encodeURIComponent(firma) + "/ping", { method: "POST", body: JSON.stringify({ host: location.host }), keepalive: true, mode: "no-cors" }); } catch (e) {}

  var css =
    "." + P + "-fab{position:fixed;bottom:20px;" + (lewo ? "left" : "right") + ":20px;z-index:2147483000;display:flex;align-items:center;gap:10px;height:56px;padding:0 24px;border:0;background:" + kolor + ";color:#fff;font:600 16px/1 Inter,system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.25);transition:transform .2s}" +
    "." + P + "-fab:hover{transform:translateY(-2px)}" +
    "." + P + "-fab i{width:8px;height:8px;border-radius:50%;background:#3ddc84;box-shadow:0 0 0 0 rgba(61,220,132,.7);animation:" + P + "p 2s infinite}" +
    "@keyframes " + P + "p{70%{box-shadow:0 0 0 8px rgba(61,220,132,0)}100%{box-shadow:0 0 0 0 rgba(61,220,132,0)}}" +
    "." + P + "-ov{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s}" +
    "." + P + "-ov.on{opacity:1}" +
    "." + P + "-box{position:relative;width:min(680px,100vw);height:min(860px,100vh);background:#fff;transform:translateY(16px);transition:transform .25s}" +
    "." + P + "-ov.on ." + P + "-box{transform:none}" +
    "." + P + "-box iframe{width:100%;height:100%;border:0;display:block}" +
    "." + P + "-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;background:#fff;font:400 28px/1 system-ui;cursor:pointer;z-index:1}" +
    "@media(max-width:700px){." + P + "-box{width:100vw;height:100%}." + P + "-fab{bottom:14px;" + (lewo ? "left" : "right") + ":14px}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  var ov = null, lastFocus = null;
  function open() {
    if (ov) return;
    lastFocus = document.activeElement;
    ov = document.createElement("div");
    ov.className = P + "-ov";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Rezerwacja online");
    ov.innerHTML = '<div class="' + P + '-box"><button class="' + P + '-x" aria-label="Zamknij">×</button><iframe title="Rezerwacja online" src="' + url + '?embed=1" allow="payment"></iframe></div>';
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    ov.querySelector("button").addEventListener("click", close);
    document.body.appendChild(ov);
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(function () { ov.classList.add("on"); ov.querySelector("button").focus(); });
  }
  function close() {
    if (!ov) return;
    var o = ov;
    ov = null;
    o.classList.remove("on");
    document.documentElement.style.overflow = "";
    setTimeout(function () { o.remove(); }, 200);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

  // przechwyć przyciski „Zarezerwuj” na stronie klienta
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('[data-rezerwuj],a[href="#rezerwuj"],a[href^="' + url + '"]');
    if (!a) return;
    e.preventDefault();
    open();
  }, true);

  function mount() {
    if (przycisk) {
      var b = document.createElement("button");
      b.className = P + "-fab";
      b.type = "button";
      b.innerHTML = "<i></i>" + tekst.replace(/[<>&]/g, "");
      b.addEventListener("click", open);
      document.body.appendChild(b);
    }
    // osadzenie w treści strony
    var boxes = document.querySelectorAll("[data-rezerwacje]");
    for (var i = 0; i < boxes.length; i++) {
      var f = document.createElement("iframe");
      f.title = "Rezerwacja online";
      f.src = url + "?embed=1";
      f.style.cssText = "width:100%;min-height:640px;border:0;display:block";
      boxes[i].appendChild(f);
    }
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== base || !e.data || !e.data.domainRezerwacje) return;
    if (e.data.domainRezerwacje === "height") {
      var fr = document.querySelectorAll("iframe");
      for (var i = 0; i < fr.length; i++) if (fr[i].contentWindow === e.source && !fr[i].closest("." + P + "-box")) fr[i].style.height = Math.max(480, e.data.h + 8) + "px";
    }
  });
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
  window.DomainRezerwacje = { open: open, close: close };
})();
