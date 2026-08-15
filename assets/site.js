/* ==========================================================================
   Belharea Digital — comportements du site
   Aucune dépendance externe. Aucun stockage navigateur : ni local, ni de session.
   ========================================================================== */
(function () {
  'use strict';

  var d = document;
  var root = d.documentElement;
  var $ = function (id) { return d.getElementById(id); };
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ------------------------------------------------------------------
     1. Apparition de la page — fondu montant ~420 ms
     ------------------------------------------------------------------ */
  var shown = false;
  function show() {
    if (shown) return;
    shown = true;
    root.classList.add('ready');
  }
  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', show);
  } else {
    show();
  }
  window.addEventListener('load', show);
  setTimeout(show, 300);              /* garde-fou : la page apparaît quoi qu'il arrive */

  /* Retour arrière depuis le cache : on remet la page visible. */
  window.addEventListener('pageshow', function () {
    root.classList.remove('leaving');
    shown = false; show();
  });

  /* ------------------------------------------------------------------
     2. Transition de sortie — fondu descendant ~260 ms, puis navigation
     ------------------------------------------------------------------ */
  var leaving = false;

  function leave(url) {
    if (leaving) return;
    leaving = true;
    root.classList.add('leaving');
    setTimeout(function () { location.href = url; }, 260);
    /* Garde-fou : si la navigation n'aboutit pas, la page redevient visible. */
    setTimeout(function () {
      root.classList.remove('leaving');
      leaving = false;
    }, 1000);
  }

  function closestLink(node) {
    while (node && node !== d) {
      if (node.nodeType === 1 && node.tagName && node.tagName.toLowerCase() === 'a') return node;
      node = node.parentNode;
    }
    return null;
  }

  d.addEventListener('click', function (ev) {
    if (reduce) return;                                   /* navigation instantanée */
    if (ev.defaultPrevented) return;
    if (ev.button !== 0) return;                          /* molette, clic droit */
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;

    var a = closestLink(ev.target);
    if (!a) return;

    var href = a.getAttribute('href');
    if (!href) return;
    if (href.charAt(0) === '#') return;                   /* ancre */
    if (/^(mailto:|tel:|javascript:)/i.test(href)) return;
    if (a.hasAttribute('download')) return;
    if (a.target && a.target !== '' && a.target !== '_self') return;
    if (a.protocol !== 'http:' && a.protocol !== 'https:') return;
    if (a.host !== location.host) return;                 /* lien externe (Calendly, CNIL…) */
    if (a.pathname === location.pathname && a.hash) return; /* ancre de la même page */
    if (a.href === location.href) return;

    ev.preventDefault();
    closeMenu();
    leave(a.href);
  }, false);

  /* ------------------------------------------------------------------
     3. En-tête et menu mobile
     ------------------------------------------------------------------ */
  var hd = $('hd');
  if (hd) {
    var onScroll = function () { hd.classList.toggle('stuck', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  var burger = $('burger');
  var mnav = $('mnav');

  function closeMenu() {
    if (!burger || !mnav) return;
    root.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Ouvrir le menu');
  }
  function openMenu() {
    if (!burger || !mnav) return;
    root.classList.add('menu-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Fermer le menu');
  }
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      if (root.classList.contains('menu-open')) closeMenu(); else openMenu();
    });
    d.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' || ev.keyCode === 27) closeMenu();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) closeMenu();
    });
  }

  /* ------------------------------------------------------------------
     4. Apparitions au défilement
     ------------------------------------------------------------------ */
  var rv = [].slice.call(d.querySelectorAll('.rv'));
  if (rv.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      rv.forEach(function (el) { io.observe(el); });
    } else {
      rv.forEach(function (el) { el.classList.add('in'); });
    }
  }

  /* ------------------------------------------------------------------
     5. Calculateurs — chaque bloc est optionnel, rien ne plante s'il manque
     ------------------------------------------------------------------ */
  var eur = function (n) { return Math.round(n).toLocaleString('fr-FR') + ' €'; };

  function anim(el, to, fmt) {
    if (!el) return;
    var from = parseFloat(el.getAttribute('data-v') || '0');
    var start = null, dur = reduce ? 0 : 360;
    el.setAttribute('data-v', to);
    if (!dur) { el.textContent = fmt(to); return; }
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* onglets : chaque .tab porte data-pane="id-du-panneau" */
  var tabs = [].slice.call(d.querySelectorAll('.tab[data-pane]'));
  if (tabs.length > 1) {
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (o) {
          var on = (o === t);
          o.classList.toggle('on', on);
          o.setAttribute('aria-selected', on ? 'true' : 'false');
          var p = $(o.getAttribute('data-pane'));
          if (p) p.classList.toggle('on', on);
        });
      });
    });
  }

  /* --- cabinet d'expertise comptable --- */
  var c1 = $('c1'), c2 = $('c2'), c3 = $('c3'), c4 = $('c4');
  if (c1 && c2 && c3 && c4) {
    var txt = function (id, v) { var el = $(id); if (el) el.textContent = v; };
    var updC = function () {
      var h1 = +c1.value, h2 = +c2.value, h3 = +c3.value, t = +c4.value;
      txt('c1v', h1 + ' h'); txt('c2v', h2 + ' h'); txt('c3v', h3 + ' h'); txt('c4v', t + ' €');
      var L = (h1 + h2 + h3) * t, P = Math.max(300, Math.round(L / 3 / 10) * 10);
      anim($('cLoss'), L, eur);
      anim($('cYear'), L * 12, eur);
      anim($('cPrice'), P, eur);
      anim($('cKeep'), Math.max(0, L - P), eur);
    };
    [c1, c2, c3, c4].forEach(function (el) { el.addEventListener('input', updC); });
    updC();
  }

  /* --- boutique en ligne --- */
  var e1 = $('e1'), e2 = $('e2'), e3 = $('e3'), e4 = $('e4');
  if (e1 && e2 && e3 && e4) {
    var txtE = function (id, v) { var el = $(id); if (el) el.textContent = v; };
    var updE = function () {
      var vol = +e1.value, pct = +e2.value / 100, sans = +e3.value, panier = +e4.value;
      if (sans > vol) { sans = vol; e3.value = vol; }
      txtE('e1v', vol); txtE('e2v', (+e2.value) + ' %'); txtE('e3v', sans); txtE('e4v', panier + ' €');
      var cmdMois = sans * pct * 4.33, margePerdue = cmdMois * panier * 0.30;
      var coutTemps = (vol * 4.33 * 3 / 60) * 22;
      var L = margePerdue + coutTemps, P = Math.max(300, Math.round(L / 3 / 10) * 10);
      anim($('eLoss'), L, eur);
      anim($('eCmd'), cmdMois, function (n) { return Math.round(n).toLocaleString('fr-FR') + ' commandes'; });
      anim($('ePrice'), P, eur);
      anim($('eKeep'), Math.max(0, L - P), eur);
    };
    [e1, e2, e3, e4].forEach(function (el) { el.addEventListener('input', updE); });
    updE();
  }
})();
