/* ============================================================================
   CORE.JS — Noyau commun des pages /guides/
   ----------------------------------------------------------------------------
   Injecte les blocs identiques sur toutes les pages (topbar, boutons
   iPhone/Android, pied de page). Pour changer un lien partout : site-data.js.

   UTILISATION DANS UNE PAGE :
     <div id="hs-topbar" data-stamp="à jour juin 2026 · IDCC 16"></div>
     <div id="hs-hero-cta" data-label="Calculer mes heures sup"></div>
     <div id="hs-app-cta"></div>
     <div id="hs-prevnext-top" data-page="nom-du-fichier.html"></div>   (haut de page)
     <div id="hs-prevnext-bottom" data-page="nom-du-fichier.html"></div> (bas de page, avant le footer)
     <div id="hs-footer"></div>
     <script src="assets/search-index.js"></script>  (requis pour le prev/next — liste ordonnée des 850 pages)
     <script src="assets/site-data.js"></script>
     <script src="assets/core.js"></script>
   ========================================================================== */
/* Bouton flottant "retour en haut" : injecté automatiquement sur TOUTE page
   qui charge ce script — pas de balise à ajouter, rien à re-pousser. */

(function () {
  "use strict";

  var S = window.HS_SITE || {
    brand:        "Heures Supplémentaires France",
    appUrl:       "https://simulateurheuressupfrance.pages.dev/menu",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.tonytonic.heuressup",
    cguUrl:       "conditions-utilisation",
    stampDefault: "à jour juin 2026",
    year:         2026
  };

  function brandHtml() {
    return S.brand.replace(/ /g, "&nbsp;");
  }

  function detectPlatform() {
    var ua = navigator.userAgent || navigator.vendor || window.opera || "";
    if (/android/i.test(ua)) return "android";
    if (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) return "ios";
    return "other";
  }

  var appIconHtml = '<img class="plat-ic" src="assets/img/app-icon.png" alt="" loading="lazy">';

  function renderTopbar() {
    var mount = document.getElementById("hs-topbar");
    if (!mount) return;
    var stamp = mount.getAttribute("data-stamp") || S.stampDefault;
    mount.outerHTML =
      '<div class="topbar"><div class="wrap">' +
        '<a class="brand" href="/"><span class="mark">🦊</span> ' + brandHtml() + "</a>" +
        '<div class="stamp">' + stamp + "</div>" +
      "</div></div>";
  }

  function renderHeroCta() {
    var mount = document.getElementById("hs-hero-cta");
    if (!mount) return;
    var label = mount.getAttribute("data-label") || "Ouvrir le simulateur";
    var platform = detectPlatform();

    var btnIosPrimary      = '<a class="btn" href="' + S.appUrl + '" target="_blank" rel="noopener">' + label + ' <span class="arr">→</span></a>';
    var btnAndroidPrimary  = '<a class="btn" href="' + S.playStoreUrl + '" target="_blank" rel="noopener">' + appIconHtml + ' Télécharger sur le Play Store <span class="arr">→</span></a>';

    var btnApercu          = '<a class="btn-outline" href="/apercu.html">👀 Voir l\'appli en aperçu <span class="arr">→</span></a>';

    var buttons, sub;
    if (platform === "android") {
      buttons = btnAndroidPrimary + btnApercu;
      sub = "disponible sur le Play Store — ou explore-la en aperçu avant.";
    } else if (platform === "ios") {
      buttons = btnIosPrimary + btnApercu;
      sub = "web app, ajoute-la à ton écran d'accueil — ou explore-la en aperçu avant.";
    } else {
      // PC/Mac : l'appli tourne désormais bien sur grand écran → on propose un
      // aperçu, tout en gardant le mobile comme usage principal (objectif : téléchargement mobile).
      buttons = '<a class="btn-outline" href="/apercu.html">🖥️ Aperçu sur ordinateur <span class="arr">→</span></a>';
      sub = "pensée pour le mobile — pour l'usage quotidien, ouvre cette page sur iPhone ou Android.";
    }

    mount.outerHTML =
      '<div class="cta-row rise d3">' +
        '<div class="btn-group">' + buttons + "</div>" +
        '<span class="btn-sub"><b>Gratuit, sans compte</b> — ' + sub + "</span>" +
      "</div>";
  }

  function appCtaHtml() {
    var platform = detectPlatform();
    var btnIos             = '<a class="btn-light" href="' + S.appUrl + '" target="_blank" rel="noopener">' + appIconHtml + ' iPhone (web) <span class="arr">→</span></a>';
    var btnAndroidPrimary  = '<a class="btn-light" href="' + S.playStoreUrl + '" target="_blank" rel="noopener">' + appIconHtml + ' Télécharger sur le Play Store <span class="arr">→</span></a>';
    var desktopPreview     = '<a class="btn-outline-light" href="/apercu.html">🖥️ Aperçu sur ordinateur <span class="arr">→</span></a>';

    if (platform === "android") return btnAndroidPrimary;
    if (platform === "ios") return btnIos;
    return desktopPreview; // PC/Mac : aperçu de la version grand écran (usage principal : mobile)
  }
  window.HS_appCtaHtml = appCtaHtml; // réutilisable par d'autres scripts de la page (ex: switchTab dans index.html)

  function renderAppCta() {
    var mount = document.getElementById("hs-app-cta");
    if (!mount) return;
    mount.outerHTML = '<div class="btn-group" style="justify-content:center">' + appCtaHtml() + "</div>";
  }

  /* 01/11/2026 : bouton « Buy me a coffee » retiré (l'écosystème est édité par une
     micro-entreprise depuis le 1er novembre 2026). */

  function renderFooter() {
    var mount = document.getElementById("hs-footer");
    if (!mount) return;
    var cgu = S.cguUrl || "conditions-utilisation";
    var privacy = S.privacyUrl || "confidentialite";
    mount.outerHTML =
      "<footer><div class=\"wrap\">" +
        S.brand + " · Simulateur indépendant du droit du travail français · " + S.year + "<br>" +
        "Informations à titre indicatif — " +
        "<a href=\"" + cgu + "\">Mentions légales &amp; CGU</a> · " +
        "<a href=\"" + privacy + "\">Confidentialité</a>." +
      "</div></footer>";
  }

  function renderBackToGuides() {
    if (document.getElementById("hs-back-guides")) return; // déjà présent
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    if (page === "" || page === "index.html") return; // déjà sur la liste des guides, inutile ici
    var a = document.createElement("a");
    a.id = "hs-back-guides";
    a.href = "/";
    a.innerHTML = '<span class="hs-bg-ic">🦊</span><span class="hs-bg-txt">Tous les guides</span>';
    document.body.appendChild(a);
  }

  /* Bouton "← Retour" : revient à la page précédente dans l'historique du
     navigateur (recherche, sommaire, guide précédent...) au lieu de toujours
     ramener à l'accueil. Ne s'affiche que s'il y a réellement un historique
     de navigation à consulter ; sinon on laisse uniquement "Tous les guides". */
  function renderBackPrev() {
    if (document.getElementById("hs-back-prev")) return; // déjà présent
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    if (page === "" || page === "index.html") return; // pas utile sur l'accueil
    if (!(window.history && window.history.length > 1)) return; // rien à quoi revenir

    var btn = document.createElement("button");
    btn.id = "hs-back-prev";
    btn.type = "button";
    btn.setAttribute("aria-label", "Retour à la page précédente");
    btn.innerHTML = '<span class="hs-bp-ic">←</span><span class="hs-bp-txt">Retour</span>';
    document.body.appendChild(btn);

    btn.addEventListener("click", function () {
      // Un referrer externe (ex: résultat Google) doit quand même ramener
      // au sommaire du site plutôt que de faire sortir l'utilisateur du site.
      var ref = document.referrer;
      var sameOrigin = ref && ref.indexOf(location.origin) === 0;
      if (sameOrigin || window.history.length > 2) {
        window.history.back();
      } else {
        location.href = "/";
      }
    });
  }

  function renderBackToTop() {
    if (document.getElementById("hs-back-to-top")) return; // déjà présent, ne pas dupliquer
    var btn = document.createElement("button");
    btn.id = "hs-back-to-top";
    btn.type = "button";
    btn.setAttribute("aria-label", "Retour en haut de page");
    btn.innerHTML = "↑";
    document.body.appendChild(btn);

    function toggle() {
      if (window.scrollY > 400) btn.classList.add("visible");
      else btn.classList.remove("visible");
    }
    window.addEventListener("scroll", toggle, { passive: true });
    toggle();

    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function escapeHtml(str) {
    return (str || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c];
    });
  }

  function renderPrevNext(mountId) {
    var mount = document.getElementById(mountId);
    if (!mount) return;
    var list = window.HS_SEARCH_INDEX;
    if (!list || !list.length) return;
    var current = mount.getAttribute("data-page");
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].url === current) { idx = i; break; }
    }
    if (idx === -1) return;
    var prev = idx > 0 ? list[idx - 1] : null;
    var next = idx < list.length - 1 ? list[idx + 1] : null;

    var html = '<nav class="hs-prevnext" aria-label="Navigation entre guides">';
    html += prev
      ? '<a class="hs-pn prev" href="' + prev.url + '"><span class="hs-pn-arrow">←</span><span class="hs-pn-txt">' + escapeHtml(prev.title) + "</span></a>"
      : '<span class="hs-pn disabled"><span class="hs-pn-arrow">←</span><span class="hs-pn-txt">Début du guide</span></span>';
    html += '<a class="hs-pn home" href="/" title="Tous les guides">🦊</a>';
    html += next
      ? '<a class="hs-pn next" href="' + next.url + '"><span class="hs-pn-txt">' + escapeHtml(next.title) + '</span><span class="hs-pn-arrow">→</span></a>'
      : '<span class="hs-pn disabled next"><span class="hs-pn-txt">Fin du guide</span><span class="hs-pn-arrow">→</span></span>';
    html += "</nav>";

    mount.outerHTML = html;
  }

  /* Bandeau promotionnel MonLegiTexte — ÉPHÉMÈRE : visible jusqu'au 30/09/2026
     inclus, puis n'apparaît plus (disparaît le 1er octobre). Fermable par
     l'utilisateur (mémorisé). Annonce le lancement de l'appli, réservé aux
     utilisateurs de l'application (non disponible en ligne). */
  function renderPromoMLT() {
    // ÉPHÉMÈRE : visible jusqu'au 30/09/2026 inclus, puis plus rien (disparaît
    // le 1er octobre). PERMANENT sur toute la période : aucun bouton de fermeture.
    if (new Date() >= new Date("2026-10-01T00:00:00")) return;
    // Insertion en tête du contenu principal (guides ET page d'accueil/menu).
    var main = document.querySelector("main.wrap") || document.querySelector("main");
    if (!main) return;
    var el = document.createElement("aside");
    el.className = "mlt-promo";
    el.setAttribute("role", "complementary");
    el.setAttribute("aria-label", "Annonce MonLegiTexte");
    el.innerHTML =
      '<div class="mlt-promo-media"><img src="/assets/img/promo-mlt.webp" alt="Aper\u00e7u de l\'application MonLegiTexte" loading="lazy" width="492" height="528"></div>' +
      '<div class="mlt-promo-body">' +
        '<span class="mlt-promo-badge">Nouveau \u00b7 rentr\u00e9e septembre</span>' +
        '<h3 class="mlt-promo-title">Mon<span class="mlt-gold">LegiTexte</span> \u2014 moteur de recherche juridique</h3>' +
        '<p class="mlt-promo-lead">Les <b>vraies sources</b> \u2014 API <span class="mlt-gold">L\u00e9gifrance</span> &amp; <span class="mlt-gold">Judilibre</span>. Conventions collectives, Code du travail, S\u00e9curit\u00e9 sociale, jurisprudence, Journal Officiel &amp; accords d\'entreprise.</p>' +
        '<p class="mlt-promo-free">\u2713 <b>100\u202f% gratuit</b>, pens\u00e9 pour les salari\u00e9s.</p>' +
        '<p class="mlt-promo-note">Lancement \u00e0 la <b>rentr\u00e9e, septembre 2026</b> \u2014 r\u00e9serv\u00e9 aux utilisateurs de l\'application (non disponible en ligne). Un peu de patience.</p>' +
      '</div>';
    main.insertBefore(el, main.firstChild);
  }

  /* 29/12/2026 : encart Vezoria (l'appli de voyage du même créateur), en bas de
     chaque page, sauf mentions légales et confidentialité. Style et logo inclus ici :
     un seul fichier à pousser. Pour l'enlever : retirer renderVezoria de la liste
     plus bas. */
  function renderVezoria() {
    if (document.getElementById("vz-promo")) return;
    var page = (location.pathname.split("/").pop() || "").toLowerCase().replace(/\.html$/, "");
    if (page === "conditions-utilisation" || page === "confidentialite") return;
    var main = document.querySelector("main.wrap") || document.querySelector("main");
    if (!main) return;
    var st = document.createElement("style");
    st.textContent =
      "#vz-promo{display:block;margin:32px 0 0;padding:24px 22px 22px;border-radius:20px;text-align:center;text-decoration:none;color:#fff;background:linear-gradient(180deg,#2A1238,#4C1D5C 60%,#6E2860)}" +
      "#vz-promo .vz-tag{display:block;font-size:13px;color:#E9D5EE;margin-bottom:14px}" +
      "#vz-promo img{display:block;width:76px;height:76px;margin:0 auto 8px}" +
      "#vz-promo .vz-nom{display:block;font-family:var(--display);font-style:italic;font-weight:600;font-size:34px;line-height:1.1}" +
      "#vz-promo .vz-slo{display:block;font-family:var(--display);font-style:italic;font-weight:600;font-size:22px;line-height:1.25;color:#F0B878;margin:6px 0 12px}" +
      "#vz-promo .vz-txt{display:block;font-size:15.5px;line-height:1.55;color:#F3E8F5;max-width:46ch;margin:0 auto 18px}" +
      "#vz-promo .vz-btn{display:inline-block;background:#C9305F;color:#fff;font-weight:600;font-size:18px;padding:13px 34px;border-radius:999px}" +
      "#vz-promo .vz-sub{display:block;font-size:13.5px;color:#E9D5EE;margin-top:12px}" +
      "#vz-promo:focus-visible{outline:3px solid #F0B878;outline-offset:3px}";
    document.head.appendChild(st);
    var a = document.createElement("a");
    a.id = "vz-promo";
    a.href = "https://vezoria.fr/";
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML =
      '<span class="vz-tag">Publicité · Par le créateur de ce guide</span>' +
      '<img src="data:image/webp;base64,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" alt="" width="76" height="76">' +
      '<span class="vz-nom">Vezoria</span>' +
      '<span class="vz-slo">Le boulot attendra.<br>Tes vacances, non.</span>' +
      '<span class="vz-txt">Mon autre appli, pour organiser tes voyages à plusieurs : programme jour par jour, budget partagé, réservations et souvenirs au même endroit.</span>' +
      '<span class="vz-btn">vezoria.fr</span>' +
      '<span class="vz-sub">Gratuit · Android, iPhone, ordinateur</span>';
    main.appendChild(a);
  }

  [renderTopbar, renderHeroCta, renderAppCta, renderFooter, renderBackToGuides, renderBackPrev, renderBackToTop, renderPromoMLT, renderVezoria].forEach(function (fn) {
    try { fn(); } catch (e) { /* une balise manquante ne doit jamais casser la page */ }
  });

  ["hs-prevnext-top", "hs-prevnext-bottom"].forEach(function (id) {
    try { renderPrevNext(id); } catch (e) { /* idem */ }
  });
})();
