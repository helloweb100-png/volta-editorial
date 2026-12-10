/* =====================================================================
   VOLTA EDITORIAL — script.js
   Sin librerías externas. Un único bucle rAF (motor de escenas) lee la
   geometría primero y escribe después. Todo degrada con gracia: si algo
   falla, el contenido ya es visible por CSS.
   ===================================================================== */
(() => {
  'use strict';

  /* ---------- Constante única de WhatsApp (si queda vacía, se oculta todo) ---------- */
  const WHATSAPP_NUMERO = '525573820904';

  const MENSAJES = {
    general: 'Hola, vi la página de Volta Editorial y quiero mi ejemplar. ¿Me cuentas qué libros tienes disponibles?',
    hanna: 'Hola, vi la página de Volta Editorial. Quiero mi ejemplar de “Hanna Lyz: Memorias de una ladyboy (Trans)”. Soy mayor de 18 años. ¿Cómo lo consigo?',
    ice: 'Hola, vi la página de Volta Editorial. Quiero mi ejemplar de “I.C.E. Robando sueños, destruyendo vidas”. ¿Cómo lo consigo?',
    meme: 'Hola, vi la página de Volta Editorial. Quiero que me avisen cuando salga “El Meme: La vida que me tocó vivir”.'
  };

  const doc = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let vw = innerWidth, vh = innerHeight;

  /* ---------- WhatsApp ---------- */
  const waUrl = (k) => 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(MENSAJES[k] || MENSAJES.general);
  if (!WHATSAPP_NUMERO) {
    doc.classList.add('sin-wa');
  } else {
    $$('[data-wa]').forEach((a) => { a.href = waUrl(a.dataset.wa); });
  }

  /* ---------- Cargador ---------- */
  (function cargador() {
    const c = $('#cargador');
    if (!c) return;
    if (rm) { c.remove(); doc.classList.add('listo'); return; }
    const n = $('#cargN');
    const t0 = performance.now();
    (function paso(now) {
      const t = clamp((now - t0) / 1500);
      if (n) n.textContent = String(Math.max(1, Math.round(easeOut(t) * 100))).padStart(3, '0');
      if (t < 1) requestAnimationFrame(paso);
    })(t0);
    setTimeout(() => doc.classList.add('listo'), 1900);
    setTimeout(() => c.remove(), 2500);
  })();

  /* ---------- Menú móvil ---------- */
  const burger = $('#burger'), menu = $('#menu');
  function menuToggle(abrir) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', String(abrir));
    burger.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
    menu.classList.toggle('abierto', abrir);
    menu.setAttribute('aria-hidden', String(!abrir));
    document.body.style.overflow = abrir ? 'hidden' : '';
  }
  if (burger) {
    burger.addEventListener('click', () => menuToggle(burger.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => menuToggle(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') menuToggle(false); });
  }

  /* ---------- Revelado con respaldo por geometría ---------- */
  const revs = $$('[data-reveal]');
  const mostrar = (el) => el.classList.add('is-in');
  if (rm || !('IntersectionObserver' in window)) {
    revs.forEach(mostrar);
  } else {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revs.forEach((el) => io.observe(el));
  }
  let geoPend = false;
  function revelarGeo() {
    geoPend = false;
    revs.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) mostrar(el);
    });
  }
  const pedirGeo = () => { if (!geoPend) { geoPend = true; requestAnimationFrame(revelarGeo); } };
  addEventListener('scroll', pedirGeo, { passive: true });
  addEventListener('resize', pedirGeo);
  setTimeout(revelarGeo, 2000);
  setTimeout(() => revs.forEach(mostrar), 7000); // último recurso: nada queda oculto

  /* ---------- Prólogo: palabras que se «escriben» con el scroll ---------- */
  const palabras = [];
  const prologoTxt = $('#prologoTxt');
  (function dividir(nodo) {
    Array.from(nodo.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); return; }
          const s = document.createElement('span');
          s.className = 'w'; s.textContent = tok;
          palabras.push(s); frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) dividir(n);
    });
  })(prologoTxt);
  if (!rm) palabras.forEach((w) => { w.style.opacity = '.16'; });
  const marca = $('.marca-txt');

  /* ---------- Escenas (lectura primero, escritura después) ---------- */
  const escenas = [];
  const escena = (leer, escribir) => escenas.push({ leer, escribir });
  const rectDe = (el) => () => el.getBoundingClientRect();

  /* Barra de progreso, encabezado, folio y navegación activa */
  const barra = $('#barra'), cab = $('#cab'), folioN = $('#folioN');
  const idsSec = ['inicio', 'prologo', 'cinta', 'libros', 'voces', 'lectura', 'camino', 'meme', 'preguntas', 'contacto'];
  const secs = idsSec.map((id) => document.getElementById(id));
  const navLinks = $$('.nav a[data-nav]');
  let actual = -1, yPrev = scrollY, menuAbierto = () => menu && menu.classList.contains('abierto');
  escena(
    () => ({ sy: scrollY, h: doc.scrollHeight, rs: secs.map((s) => s.getBoundingClientRect().top) }),
    (d) => {
      barra.style.transform = 'scaleX(' + clamp(d.sy / Math.max(1, d.h - vh)).toFixed(4) + ')';
      cab.classList.toggle('fondo', d.sy > 40);
      if (d.sy > yPrev + 4 && d.sy > 200 && !menuAbierto()) cab.classList.add('oculto');
      else if (d.sy < yPrev - 4 || d.sy < 100) cab.classList.remove('oculto');
      yPrev = d.sy;
      let k = 0;
      d.rs.forEach((t, i) => { if (t <= vh * 0.45) k = i; });
      if (k !== actual) {
        actual = k;
        folioN.textContent = String(k + 1).padStart(2, '0');
        navLinks.forEach((a) => a.classList.toggle('act', a.dataset.nav === idsSec[k]));
      }
    }
  );

  /* HERO: parallax del puntero, salida con scroll, polvo */
  const hero = $('#inicio'), heroTxt = $('#heroTxt'), rig = $('#rig');
  let ptx = 0, pty = 0, px = 0, py = 0, mx = -999, my = -999, heroVis = true;
  if (fino && !rm) {
    addEventListener('pointermove', (e) => {
      ptx = (e.clientX / vw - 0.5) * 2; pty = (e.clientY / vh - 0.5) * 2;
      mx = e.clientX; my = e.clientY;
    }, { passive: true });
  }

  const cv = $('#polvo');
  const ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  let W = 0, H = 0;
  const motas = [], hojas = [];
  function medirPolvo() {
    if (!ctx) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function iniciarPolvo() {
    if (!ctx || rm) return;
    medirPolvo();
    motas.length = 0; hojas.length = 0;
    const n = vw < 700 ? 26 : 58;
    for (let i = 0; i < n; i++) motas.push({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.8, a: 0.15 + Math.random() * 0.45, c: Math.random() < 0.6 ? '224,162,60' : '255,75,46', vy: 8 + Math.random() * 18, ph: Math.random() * 6.28, sw: 8 + Math.random() * 16, f: 0.3 + Math.random() * 0.7 });
    for (let i = 0; i < 7; i++) { const w = 8 + Math.random() * 6; hojas.push({ x: Math.random() * W, y: Math.random() * H, w, h: w * 1.4, vy: 14 + Math.random() * 16, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 1.2, ph: Math.random() * 6.28, sw: 14 + Math.random() * 20 }); }
  }
  function pintarPolvo(t, dt, top) {
    if (!ctx) return;
    const cx = mx, cy = my - top;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    motas.forEach((m) => {
      m.y -= m.vy * dt;
      if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; }
      let x = m.x + Math.sin(t * 0.001 * m.f + m.ph) * m.sw;
      const dx = x - cx, dy = m.y - cy, d = Math.hypot(dx, dy);
      if (d < 120 && d > 0.1) { const f = (120 - d) * 0.35; m.x += (dx / d) * f * dt * 8; x = m.x; }
      ctx.beginPath(); ctx.fillStyle = 'rgba(' + m.c + ',' + m.a + ')';
      ctx.arc(x, m.y, m.r * 2.2, 0, 6.283); ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
    hojas.forEach((h) => {
      h.y += h.vy * dt; h.rot += h.vr * dt;
      if (h.y > H + 20) { h.y = -20; h.x = Math.random() * W; }
      const x = h.x + Math.sin(t * 0.0006 + h.ph) * h.sw;
      ctx.save(); ctx.translate(x, h.y); ctx.rotate(h.rot);
      ctx.fillStyle = 'rgba(244,237,224,.22)'; ctx.fillRect(-h.w / 2, -h.h / 2, h.w, h.h); ctx.restore();
    });
  }
  iniciarPolvo();

  if (!rm) {
    escena(rectDe(hero), (r, dt, now) => {
      const hp = clamp(-r.top / (r.height * 0.9));
      heroVis = r.bottom > 0 && r.top < vh;
      px = lerp(px, ptx, 0.06); py = lerp(py, pty, 0.06);
      const ry = (fino ? px * 9 : 0) + hp * 200;
      const rx = fino ? -py * 9 : -hp * 10;
      rig.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + (1 - 0.22 * hp).toFixed(3) + ')';
      heroTxt.style.transform = 'translateY(' + (-12 * hp).toFixed(2) + 'vh)';
      heroTxt.style.opacity = (1 - 0.85 * hp).toFixed(3);
      if (heroVis) pintarPolvo(now, dt, r.top);
    });
  }

  /* PRÓLOGO */
  const prologo = $('#prologo');
  let marcaOn = false;
  if (!rm) {
    escena(rectDe(prologo), (r) => {
      const p = clamp((vh * 0.85 - r.top) / (r.height * 0.8 + vh * 0.2));
      const t = p * 1.3;
      const n = palabras.length;
      palabras.forEach((w, i) => {
        const o = 0.16 + 0.84 * clamp((t * n - i) / 5);
        const v = o.toFixed(2);
        if (w._o !== v) { w.style.opacity = v; w._o = v; }
      });
      prologo.style.setProperty('--pp', p.toFixed(3));
      if (marca && p > 0.62 && !marcaOn) { marcaOn = true; marca.classList.add('on'); }
    });
  } else if (marca) marca.classList.add('on');

  /* CINTA */
  const cinta = $('#cinta');
  const filas = $$('.fila', cinta).map((f, i) => ({ el: $('.pista', f), dir: i === 0 ? -1 : 1, x: 0, w: 0 }));
  let skew = 0;
  function medirCinta() {
    filas.forEach((f, i) => { f.w = f.el.scrollWidth / 2; if (i === 1 && !f.x) f.x = -f.w * 0.5; });
  }
  let velScroll = 0;
  if (!rm) {
    cinta.classList.add('manual');
    medirCinta();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirCinta);
    escena(rectDe(cinta), (r, dt) => {
      if (r.bottom < -50 || r.top > vh + 50) return;
      const v = Math.abs(velScroll);
      const objetivo = clamp(velScroll * 0.4, -8, 8);
      skew = lerp(skew, objetivo, 0.1);
      filas.forEach((f) => {
        if (!f.w) return;
        f.x += f.dir * (f.w / 40 + v * 5) * dt;
        if (f.dir < 0 && f.x <= -f.w) f.x += f.w;
        if (f.dir > 0 && f.x >= 0) f.x -= f.w;
        f.el.style.transform = 'translate3d(' + f.x.toFixed(1) + 'px,0,0) skewX(' + skew.toFixed(2) + 'deg)';
      });
    });
  }

  /* BIBLIOTECA (escena fijada) */
  const bib = $('#libros');
  const pasos = $$('.paso', bib), moods = $$('.mood', bib), puntos = $$('.riel b', bib), rielEl = $('.riel', bib), catN = $('#catN');
  if (!rm) {
    doc.classList.add('pin-on');
    escena(rectDe(bib), (r) => {
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const i = p * 3;
      pasos.forEach((el, k) => {
        let d = i - (k + 0.5);
        if (k === 0) d = Math.max(d, -0.3);
        if (k === 2) d = Math.min(d, 0.3);
        const a = clamp(1 - (Math.abs(d) - 0.3) / 0.4);
        const e = clamp(d * 2, -1, 1);
        const sp = clamp(d + 0.5);
        const ext = clamp((Math.abs(d) - 0.3) / 0.2) * (d > 0 ? 1 : -1);
        el.style.setProperty('--a', a.toFixed(3));
        el.style.setProperty('--ai', clamp(1 - (Math.abs(d) - 0.2) / 0.16).toFixed(3));
        el.style.setProperty('--e', e.toFixed(3));
        el.style.setProperty('--sp', sp.toFixed(3));
        el.style.setProperty('--rot', (-26 + sp * 52 + ext * 70).toFixed(2) + 'deg');
        el.style.setProperty('--tx', (-ext * vw * 0.16).toFixed(1) + 'px');
        el.classList.toggle('activo', a > 0.5);
        if (moods[k]) moods[k].style.opacity = k === 0 ? Math.max(a, 0.001).toFixed(3) : a.toFixed(3);
      });
      rielEl.style.setProperty('--sp', clamp(p).toFixed(3));
      puntos.forEach((b, k) => b.classList.toggle('on', i >= k + 0.05 || k === 0));
      catN.textContent = i >= 1 ? '02' : '01';
    });
  }

  /* POR QUÉ VOLTA: tarjetas apilables */
  const tarjetas = $$('.tarjeta');
  if (!rm && tarjetas.length) {
    escena(() => tarjetas.map((c) => c.getBoundingClientRect().top), (tops) => {
      tarjetas.forEach((c, i) => {
        if (i >= tarjetas.length - 1) return;
        const stick = vh * 0.1 + (i + 1) * 18;
        const p = clamp((vh - tops[i + 1]) / Math.max(1, vh - stick));
        c.style.setProperty('--sc', (1 - 0.06 * p).toFixed(4));
        c.style.setProperty('--br', (1 - 0.35 * p).toFixed(3));
      });
    });
  }

  /* ENCUENTRA TU LECTURA */
  (function lectura() {
    const esc = $('#lecEsc'), abanico = $('#abanico');
    if (!esc) return;
    const radios = $$('input[name="lec"]');
    const abs = $$('.ab', esc), ress = $$('.res', esc);
    const orden = ['ice', 'hanna', 'meme'];
    let tocado = false, hl = 0;
    const pintarHl = () => abs.forEach((a) => a.classList.toggle('hl', !tocado && a.dataset.k === orden[hl]));
    ress.forEach((r) => r.classList.toggle('on', r.dataset.res === ''));
    pintarHl();
    if (!rm) setInterval(() => { if (tocado || document.hidden) return; hl = (hl + 1) % 3; pintarHl(); }, 3200);
    radios.forEach((rd) => rd.addEventListener('change', () => {
      tocado = true;
      const sel = rd.value;
      esc.dataset.sel = sel;
      abs.forEach((a) => { a.classList.remove('hl'); a.classList.toggle('up', a.dataset.k === sel); a.classList.toggle('dim', a.dataset.k !== sel); });
      ress.forEach((r) => r.classList.toggle('on', r.dataset.res === sel));
    }));
    if (fino && !rm && abanico) {
      esc.addEventListener('pointermove', (e) => {
        const r = esc.getBoundingClientRect();
        abanico.style.setProperty('--tx', (((e.clientX - r.left) / r.width - 0.5) * 24).toFixed(1) + 'deg');
        abanico.style.setProperty('--ty', (-((e.clientY - r.top) / r.height - 0.5) * 24).toFixed(1) + 'deg');
      });
      esc.addEventListener('pointerleave', () => { abanico.style.setProperty('--tx', '0deg'); abanico.style.setProperty('--ty', '0deg'); });
    }
  })();

  /* EL CAMINO */
  const lista = $('#caminoLista'), nodos = $$('.nodo');
  if (lista) {
    if (rm) { lista.style.setProperty('--lp', '1'); nodos.forEach((n) => n.classList.add('on')); }
    else escena(
      () => ({ l: lista.getBoundingClientRect(), n: nodos.map((n) => n.getBoundingClientRect()) }),
      (d) => {
        const lp = clamp((vh * 0.6 - d.l.top) / Math.max(1, d.l.height));
        lista.style.setProperty('--lp', lp.toFixed(4));
        nodos.forEach((n, i) => {
          const r = d.n[i];
          const y = vw >= 900 ? r.top + r.height / 2 : r.top + 30;
          n.classList.toggle('on', y < vh * 0.6);
        });
      }
    );
  }

  /* Tilt 3D de miniaturas */
  if (fino && !rm) {
    $$('.nodo__img').forEach((fig) => {
      const t = $('.tilt', fig);
      fig.addEventListener('pointermove', (e) => {
        const r = fig.getBoundingClientRect();
        t.style.setProperty('--tx', (((e.clientX - r.left) / r.width - 0.5) * 22).toFixed(1) + 'deg');
        t.style.setProperty('--ty', (-((e.clientY - r.top) / r.height - 0.5) * 22).toFixed(1) + 'deg');
      });
      fig.addEventListener('pointerleave', () => { t.style.setProperty('--tx', '0deg'); t.style.setProperty('--ty', '0deg'); });
    });
  }

  /* LO QUE VIENE: de la foto al libro completo */
  const meme = $('#meme'), poster = $('#poster'), memeA = $('#memeA'), memeIzq = $('#memeIzq'), memeDer = $('#memeDer');
  if (!rm && meme) {
    escena(rectDe(meme), (r) => {
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const q = easeOut(clamp(p / 0.55));
      poster.style.transformOrigin = lerp(17, 50, q).toFixed(1) + '% ' + lerp(68, 50, q).toFixed(1) + '%';
      poster.style.transform = 'scale(' + lerp(2.5, 1, q).toFixed(3) + ') rotate(' + lerp(-4, 0, q).toFixed(2) + 'deg)';
      poster.style.filter = 'blur(' + lerp(3, 0, q).toFixed(2) + 'px)';
      const a = clamp(p / 0.3);
      memeA.style.opacity = (1 - a).toFixed(3);
      memeA.style.letterSpacing = lerp(0.9, 0.2, a).toFixed(3) + 'em';
      const b = easeOut(clamp((p - 0.45) / 0.2));
      memeDer.style.opacity = b.toFixed(3);
      memeDer.style.transform = 'translateY(' + ((1 - b) * 30).toFixed(1) + 'px)';
      memeDer.style.pointerEvents = b < 0.1 ? 'none' : 'auto';
      memeIzq.style.opacity = b.toFixed(3);
    });
  }

  /* PIE: wordmark que se rellena */
  const pieV = $('#pieV');
  if (rm) pieV.style.setProperty('--fill', '100%');
  else escena(rectDe(pieV), (r) => {
    const f = clamp((vh - r.top) / (r.height + vh * 0.35)) * 100;
    pieV.style.setProperty('--fill', f.toFixed(1) + '%');
  });

  /* ---------- Bucle principal ---------- */
  let ultimo = performance.now(), sPrev = scrollY;
  function bucle(now) {
    requestAnimationFrame(bucle);
    if (document.hidden) { ultimo = now; return; }
    const dt = Math.min((now - ultimo) / 1000, 0.05);
    ultimo = now;
    const sy = scrollY;
    velScroll = lerp(velScroll, sy - sPrev, 0.2); sPrev = sy;
    const lecturas = escenas.map((s) => s.leer());
    escenas.forEach((s, i) => s.escribir(lecturas[i], dt, now));
    if (cursorEl) pintarCursor();
    imanes.forEach(pintarIman);
  }

  /* ---------- Cursor y botones magnéticos (solo puntero fino) ---------- */
  const cursorEl = (fino && !rm) ? $('.cursor') : null;
  let cx = 0, cy = 0, cxT = 0, cyT = 0;
  function pintarCursor() {
    cx = lerp(cx, cxT, 0.2); cy = lerp(cy, cyT, 0.2);
    cursorEl.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
  }
  if (cursorEl) {
    addEventListener('pointermove', (e) => { cxT = e.clientX; cyT = e.clientY; cursorEl.classList.add('on'); }, { passive: true });
    document.addEventListener('mouseleave', () => cursorEl.classList.remove('on'));
    document.addEventListener('pointerover', (e) => {
      cursorEl.classList.toggle('grande', !!(e.target.closest && e.target.closest('a, button, .libro, [data-cursor], label, summary')));
    });
  }
  const imanes = [];
  function pintarIman(m) {
    m.x = lerp(m.x, m.tx, 0.15); m.y = lerp(m.y, m.ty, 0.15);
    if (Math.abs(m.x - m.px) > 0.05 || Math.abs(m.y - m.py) > 0.05) {
      m.el.style.setProperty('--mx', m.x.toFixed(2) + 'px'); m.el.style.setProperty('--my', m.y.toFixed(2) + 'px');
      m.px = m.x; m.py = m.y;
    }
  }
  if (fino && !rm) {
    $$('[data-mag]').forEach((el) => {
      const m = { el, x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0 };
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        m.tx = clamp((e.clientX - (r.left + r.width / 2)) * 0.2, -8, 8);
        m.ty = clamp((e.clientY - (r.top + r.height / 2)) * 0.3, -8, 8);
      });
      el.addEventListener('pointerleave', () => { m.tx = 0; m.ty = 0; });
      imanes.push(m);
    });
  }

  /* ---------- Rellenos decorativos ---------- */
  $$('[data-gen="ondas"]').forEach((c) => {
    for (let i = 0; i < 28; i++) { const b = document.createElement('i'); b.style.setProperty('--i', i); c.appendChild(b); }
  });

  /* ---------- FAQ: un solo detalle abierto aunque el navegador no soporte name ---------- */
  const detalles = $$('.faq details');
  detalles.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) detalles.forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $('#form');
  if (form) {
    const nombre = $('#f-nombre'), libro = $('#f-libro'), msg = $('#f-msg');
    const err = $('#e-nombre'), estado = $('#estado'), aviso = $('#aviso18');
    const validar = () => {
      const ok = nombre.value.trim().length >= 2;
      nombre.parentElement.classList.toggle('invalido', !ok);
      err.textContent = ok ? '' : 'Escribe tu nombre para saludarte.';
      nombre.setAttribute('aria-invalid', String(!ok));
      return ok;
    };
    nombre.addEventListener('blur', validar);
    nombre.addEventListener('input', () => { if (nombre.parentElement.classList.contains('invalido')) validar(); });
    libro.addEventListener('change', () => { aviso.hidden = !/Hanna/i.test(libro.value); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validar()) { nombre.focus(); return; }
      if (!WHATSAPP_NUMERO) { estado.textContent = 'Por ahora escríbenos por correo: joseprieto1949@gmail.com'; return; }
      const texto = ('Hola, soy ' + nombre.value.trim() + '. Me interesa: ' + libro.value + '. ' + msg.value.trim()).trim();
      estado.textContent = 'Abriendo WhatsApp…';
      const w = window.open('https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
      if (!w) estado.textContent = 'Tu navegador bloqueó la ventana: toca el botón verde de WhatsApp para escribirnos.';
    });
  }

  /* ---------- Insignia de horario (zona America/Mexico_City) ---------- */
  (function horario() {
    const el = $('#abierto');
    if (!el) return;
    const txt = $('span', el);
    function act() {
      let h = 0;
      try { h = parseInt(new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: 'numeric', hourCycle: 'h23' }).format(new Date()), 10) % 24; } catch (e) { h = new Date().getHours(); }
      const abierto = h >= 13;
      el.classList.toggle('cerrado', !abierto);
      txt.textContent = abierto ? 'Abierto ahora · hasta las 12:00 am' : 'Abrimos a la 1:00 pm';
    }
    act(); setInterval(act, 60000);
  })();

  /* ---------- Botón flotante: etiqueta temporal y volver arriba ---------- */
  const fab = $('#fab');
  if (fab && !rm) {
    setTimeout(() => fab.classList.add('hola'), 4000);
    setTimeout(() => fab.classList.remove('hola'), 9000);
  }
  const arriba = $('#arriba');
  if (arriba) arriba.addEventListener('click', () => scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' }));

  /* ---------- Resize ---------- */
  let rsT;
  addEventListener('resize', () => {
    clearTimeout(rsT);
    rsT = setTimeout(() => {
      vw = innerWidth; vh = innerHeight;
      iniciarPolvo(); medirCinta();
    }, 150);
  });

  requestAnimationFrame(bucle);
})();
