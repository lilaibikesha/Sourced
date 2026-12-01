/* Application Buddy embed: add Buddy to any web page with two lines.

     <div data-application-buddy></div>
     <script src="https://lilaibikesha.github.io/Sourced/application-buddy/embed.js" async></script>

   Options on the div:
     data-style="card"    (default) a small card with two buttons
     data-style="button"  just one "Plan my application" button
     data-style="widget"  the whole Buddy inside the page (an iframe)
   Draws inside a shadow root, so the host page's CSS can't break it and it can't
   break the host page. No cookies, no tracking, no network requests of its own. */
(function () {
  var me = document.currentScript;
  var BASE = me && me.src ? me.src.replace(/embed\.js(\?.*)?$/, "") : "https://lilaibikesha.github.io/Sourced/application-buddy/";
  var APP = BASE + "app/", ABOUT = BASE, INSTALL = BASE + "#install";
  var CSS =
    ":host{all:initial;display:block}" +
    ".c{font:15px/1.5 ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1f2937;background:#fff;border:1px solid #e3ddd6;border-top:4px solid #f0b91e;border-radius:6px;padding:18px 20px;max-width:520px}" +
    ".h{display:flex;align-items:center;gap:10px;font:400 21px ui-serif,Georgia,Cambria,'Times New Roman',serif;color:#000;margin:0 0 6px}" +
    "p{margin:0 0 14px}.s{font-size:12.5px;color:#6b665f;margin:12px 0 0}" +
    ".b{display:inline-block;margin:0 8px 8px 0;padding:10px 16px;border-radius:8px;border:1px solid #f0b91e;background:#f0b91e;color:#000;font-weight:700;text-decoration:none}" +
    ".b:hover{background:#d9a510}.g{background:#fff}.g:hover{background:#fdf3d6}" +
    ".s a{color:#1f2937;font-weight:700;text-decoration:underline 2px #f0871e;text-underline-offset:3px}" +
    "a:focus-visible{outline:3px solid #f0871e;outline-offset:2px}" +
    "iframe{width:100%;border:1px solid #e3ddd6;border-radius:6px;display:block}";
  var LOGO = '<svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#f0b91e"/><path d="M5.8 10.4l2.7 2.7 5.7-6" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function render(el) {
    if (el.__buddy) return; el.__buddy = true;
    var style = (el.getAttribute("data-style") || "card").toLowerCase();
    var root = el.attachShadow ? el.attachShadow({ mode: "open" }) : el;
    var html;
    if (style === "button") {
      html = '<a class="b" href="' + APP + '" target="_blank" rel="noopener">Plan my application</a>';
    } else if (style === "widget") {
      var h = parseInt(el.getAttribute("data-height"), 10) || 760;
      html = '<iframe src="' + APP + '?embed=1" height="' + h + '" title="Application Buddy: plan your Minerva application" loading="lazy"></iframe>';
    } else {
      html = '<div class="c"><div class="h">' + LOGO + 'Application Buddy</div>' +
        "<p>See your next step on the Minerva application, fit the rest into your week, and check facts against official sources. Free, and your progress stays on your device.</p>" +
        '<a class="b" href="' + APP + '" target="_blank" rel="noopener">Open Application Buddy</a>' +
        '<a class="b g" href="' + INSTALL + '" target="_blank" rel="noopener">Get the Chrome extension</a>' +
        '<p class="s">Student-made helper. Official requirements: <a href="https://www.minerva.edu/apply/" target="_blank" rel="noopener">minerva.edu/apply</a></p></div>';
    }
    root.innerHTML = "<style>" + CSS + "</style>" + html;
  }
  function run() { var els = document.querySelectorAll("[data-application-buddy]"); for (var i = 0; i < els.length; i++) render(els[i]); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
