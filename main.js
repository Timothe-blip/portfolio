// Handy: die Seite scrollt in <body> statt im ganzen Fenster (CSS: @media (pointer: coarse)).
// Sonst klappt Safari bei jedem Richtungswechsel die Adressleiste auf/zu und meldet währenddessen
// die Scrollposition nur ~10× pro Sekunde → die Timeline ruckelt. Desktop: unverändert das Fenster.
const SCROLLER = window.matchMedia('(pointer: coarse)').matches ? document.body : null;
const SC = SCROLLER || window;                                   // hier kommen die Scroll-Ereignisse an
const SCROLL_ROOT = SCROLLER || document.documentElement;        // dieses Element scrollt
const getY = () => SCROLLER ? SCROLLER.scrollTop : window.scrollY;
const setY = y => SC.scrollTo({ top: y, behavior: 'instant' });

// Nach dem Neuladen immer oben starten (Browser merken sich sonst die Scrollposition)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!location.hash) window.scrollTo(0, 0);

// Handy: Sprungmarken (#contact usw.) selbst anfahren und nicht in die Adresse schreiben.
// Safari hält sonst bei <body> als Scroller die Sprungmarke fest und springt beim Hochscrollen
// immer wieder zum Footer zurück.
if (SCROLLER) {
  const topOf = el => el.id === 'top' ? 0 : el.getBoundingClientRect().top + getY();
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const el = document.getElementById(a.getAttribute('href').slice(1));
    if (!el) return;
    e.preventDefault();
    SC.scrollTo({ top: topOf(el), behavior: 'smooth' });
  });
  if (location.hash) {
    const el = document.getElementById(location.hash.slice(1));
    history.replaceState(null, '', location.pathname + location.search);
    if (el) window.addEventListener('load', () => setY(topOf(el)));
  }
}

// Jahr im Footer
document.getElementById('year').textContent = new Date().getFullYear();

// Header erst nach dem Video-Bereich einblenden
const topbar = document.querySelector('.topbar');
const heroEl = document.querySelector('.hero');
const toggleTopbar = () => topbar.classList.toggle('is-visible', getY() > heroEl.offsetHeight * 0.85);
SC.addEventListener('scroll', toggleTopbar, { passive: true });
toggleTopbar();

// ---------- Video-Lightbox ----------
const lightbox = document.getElementById('lightbox');
const frame = lightbox.querySelector('.lightbox-frame');
let lastFocus = null;

function embedUrl(spec) {
  const [platform, id, hash] = spec.split(':');
  if (platform === 'youtube') {
    // loop + playlist=ID: Film startet am Ende neu → kein Vorschlags-Bildschirm mit fremden Videos
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&loop=1&playlist=${id}`;
  }
  if (platform === 'vimeo') {
    return `https://player.vimeo.com/video/${id}?${hash ? `h=${hash}&` : ''}autoplay=1&loop=1&dnt=1&title=0&byline=0&portrait=0`;
  }
  return null;
}

// Infos unter dem Film: Titel, Auszeichnung und die Angaben aus data-meta
// („Rolle · … · Format · Kunde · Jahr“) als kleine Felder wie bei About
const info = lightbox.querySelector('.lightbox-info');
const ROLES = /^(editor|senior editor|junior editor|director|camera|colorist|sound design|vfx)$/i;
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const creditsBox = lightbox.querySelector('.lightbox-credits');
// Lorbeerzweig (links); rechts gespiegelt. Klassischer Festival-Kranz: breite Blattpaare am gebogenen Stiel
const LAUREL = (() => {
  const R = 34, CX = 40, CY = 42, A0 = 100, A1 = 238, rad = d => d * Math.PI / 180;
  const pt = d => [CX + R * Math.cos(rad(d)), CY + R * Math.sin(rad(d))];
  const leaf = ([x, y], len, w, deg) =>
    `<path d="M0 0C${(len * .25).toFixed(1)} ${-w} ${(len * .75).toFixed(1)} ${-w * .9} ${len} 0C${(len * .7).toFixed(1)} ${w * .55} ${(len * .25).toFixed(1)} ${w * .6} 0 0Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(0)})"/>`;
  let l = '';
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), d = A0 + 10 + t * (A1 - A0 - 22), tan = d + 90;
    const len = 17 - t * 5, w = 6.4 - t * 1.6;
    l += leaf(pt(d), len, w, tan - 38);            // außen
    l += leaf(pt(d + 6), len * .82, w * .8, tan + 30); // innen
  }
  l += leaf(pt(A1 - 4), 12, 4.6, A1 + 90 - 6);      // Spitze
  const [x0, y0] = pt(A0), [x1, y1] = pt(A1 - 4);
  return `<svg class="lb-laurel-b" viewBox="0 0 50 80" aria-hidden="true"><path d="M${x0.toFixed(1)} ${y0.toFixed(1)}A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>${l}</svg>`;
})();
function setCredits(open) {
  creditsBox.hidden = !open;
  lightbox.classList.toggle('credits-open', open);
  lightbox.scrollTop = 0;
}
function fillInfo(card, title) {
  const parts = (card.dataset.meta || '').split('·').map(t => t.trim()).filter(Boolean);
  const year = /^\d{4}$/.test(parts[parts.length - 1] || '') ? parts.pop() : '';
  const roles = [];
  while (parts.length && ROLES.test(parts[0])) roles.push(parts.shift());
  const [format, ...client] = parts;
  const cl = client.join(' · ');
  const facts = [['Role', roles.join(' · ')], ['Format', format], [/passion/i.test(cl) ? 'Project' : 'Client', cl], ['Year', year]].filter(f => f[1]);
  // Credits: „Rolle: Name, Name; Rolle: Name“ → aufklappbare Liste
  const credits = (card.dataset.credits || '').split(';').map(t => t.split(':')).filter(c => c.length > 1)
    .map(([k, ...v]) => `<div><dt>${esc(k.trim())}</dt><dd>${esc(v.join(':').trim())}</dd></div>`).join('');
  // Festival-Lorbeeren (data-laurels="Oben: Unten; …"), sonst die einfachen Kapseln aus data-award
  const award = card.dataset.laurels
    ? card.dataset.laurels.split(';').map(t => t.split(':').map(x => x.trim())).filter(([a]) => a)
        .map(([top, bot]) => `<span class="lb-laurel">${LAUREL}<span class="lb-laurel-t"><small>${esc(top)}</small><b>${esc(bot || '')}</b></span>${LAUREL.replace('<svg', '<svg style="transform:scaleX(-1)"')}</span>`).join('')
    : (card.dataset.award || '').split('·').map(t => t.trim()).filter(Boolean).map(a => `<span class="lb-award">${esc(a)}</span>`).join('');
  info.innerHTML = `<div class="lb-head"><h3 class="lb-title">${esc(title)}</h3>${award}</div>` +
    (facts.length ? `<ul class="lb-facts">${facts.map(([k, v]) => `<li><span>${k}</span>${esc(v)}</li>`).join('')}</ul>` : '');
  creditsBox.querySelector('dl').innerHTML = credits;
  // Credits immer sichtbar (kein Aufklappen); Fenster scrollt, wenn sie nicht mehr reinpassen
  setCredits(!!credits);
  info.hidden = false;
}

// Vor/zurück zwischen den Filmen der Timeline, ohne das Fenster zu schließen (Pfeile oder ←/→-Tasten)
const FILMS = [...document.querySelectorAll('.clip[data-video]')];
let curIdx = -1;
function stepFilm(d) {
  if (lightbox.hidden || !FILMS.length) return;
  openVideo(FILMS[((curIdx < 0 ? 0 : curIdx) + d + FILMS.length) % FILMS.length]);
}
lightbox.querySelector('.lb-prev').addEventListener('click', () => stepFilm(-1));
lightbox.querySelector('.lb-next').addEventListener('click', () => stepFilm(1));
document.addEventListener('keydown', e => {
  if (lightbox.hidden) return;
  if (e.key === 'ArrowLeft') { e.preventDefault(); stepFilm(-1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); stepFilm(1); }
});

function openVideo(card) {
  const url = embedUrl(card.dataset.video || '');
  if (!url) return;
  lastFocus = card;
  curIdx = FILMS.indexOf(card); if (curIdx < 0) curIdx = FILMS.findIndex(f => f.dataset.video === card.dataset.video);
  const title = card.dataset.title || card.querySelector('h3')?.textContent || 'Video';
  frame.innerHTML = `<iframe src="${url}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${title}"></iframe>`;
  fillInfo(card, title);
  lightbox.hidden = false;
  // Banner und Vorschau anhalten, solange der Film mit Ton läuft
  document.querySelectorAll('video').forEach(v => {
    if (!v.paused) { v.dataset.resume = '1'; v.pause(); }
  });
  lightbox.querySelector('.lightbox-close').focus({ preventScroll: true });
}

function closeVideo() {
  lightbox.hidden = true;
  frame.innerHTML = '';
  info.hidden = true; info.innerHTML = ''; setCredits(false);
  // Angehaltene Videos wieder starten
  document.querySelectorAll('video[data-resume]').forEach(v => {
    delete v.dataset.resume; v.play().catch(() => {});
  });
  // Fokus zurück, aber ohne dass der Browser dafür etwas verschiebt
  // Fokus nur bei Tastaturbedienung zurückgeben. Auf Touch-Geräten den Fokus entfernen,
  // sonst schiebt Safari die Seite später seitlich zu einem Clip außerhalb des Bildes.
  if (window.matchMedia('(pointer: coarse)').matches) { if (document.activeElement) document.activeElement.blur(); }
  else if (lastFocus) lastFocus.focus({ preventScroll: true });
  document.documentElement.style.overflowY = '';
  if (window.scrollX) window.scrollTo(0, window.scrollY);
  window.dispatchEvent(new Event('lightbox:closed'));
}

document.querySelectorAll('[data-video]').forEach(card => {
  // Handy: Clips in der Timeline öffnen keinen Film (nur Wischen/Scrollen)
  if (card.classList.contains('clip') && window.matchMedia('(pointer: coarse)').matches) { card.tabIndex = -1; return; }
  card.addEventListener('click', () => openVideo(card));
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openVideo(card); }
  });
});
lightbox.addEventListener('click', e => { if (e.target === lightbox) closeVideo(); });
// Hintergrund nicht mitscrollen, solange der Film offen ist – ohne die Seite selbst zu sperren
// (das Sperren der Seite bringt Safari am iPhone dazu, den Viewer-Bereich nicht mehr festzuhalten).
['touchmove', 'wheel'].forEach(type => lightbox.addEventListener(type, e => { if (!lightbox.classList.contains('credits-open')) e.preventDefault(); }, { passive: false }));
lightbox.querySelector('.lightbox-close').addEventListener('click', closeVideo);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !lightbox.hidden) closeVideo(); });

// ---------- Hintergrund-Video im Startbereich ----------
// Querformat-Fenster → 16:9-Loop, Hochformat (Handy) → 9:16-Loop (falls vorhanden).
// Der Browser nimmt automatisch die beste Datei, die er abspielen kann: AV1 → HEVC → H.264.
const bg = document.querySelector('.hero-media');
const bgVideo = bg && bg.querySelector('video');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (bgVideo) {
  const portraitMQ = window.matchMedia('(orientation: portrait)');
  const loadBanner = () => {
    const base = (portraitMQ.matches && bg.dataset.portrait) ? bg.dataset.portrait : bg.dataset.landscape;
    if (bgVideo.dataset.current === base) return;
    bgVideo.dataset.current = base;
    bgVideo.poster = `${base}-poster.jpg`;
    bgVideo.innerHTML = `
      <source src="${base}-av1.mp4" type='video/mp4; codecs="av01.0.08M.08"'>
      <source src="${base}-hevc.mp4" type='video/mp4; codecs="hvc1.1.6.L120.90"'>
      <source src="${base}-h264.mp4" type="video/mp4">`;
    bgVideo.muted = true;
    bgVideo.load();
    if (!reduceMotion) bgVideo.play().catch(() => {});
  };
  loadBanner();
  portraitMQ.addEventListener('change', loadBanner);

  // Handy: Blockiert das iPhone das automatische Abspielen (z. B. im Stromsparmodus),
  // startet das Video bei der ersten Berührung der Seite.
  if (SCROLLER && !reduceMotion) {
    const kick = () => {
      if (!bgVideo.paused || !lightbox.hidden || getY() > heroEl.offsetHeight) return;
      bgVideo.play().catch(() => {});
    };
    ['touchstart', 'touchend'].forEach(t => document.addEventListener(t, kick, { passive: true }));
  }

  // Nur abspielen, solange der Startbereich sichtbar ist (spart Akku)
  new IntersectionObserver(([entry]) => {
    if (reduceMotion) return;
    if (!lightbox.hidden) return;
    entry.isIntersecting ? bgVideo.play().catch(() => {}) : bgVideo.pause();
  }).observe(document.querySelector('.hero'));
}

// ---------- Viewer + Timeline (Selected work) ----------
// Scrollen bewegt die Timeline unter dem Abspielkopf. Jedes Projekt bekommt gleich viel
// Scrollweg und der Abspielkopf "hält" kurz in der Clipmitte. Der Viewer oben zeigt das
// Projekt unter dem Abspielkopf (Vorschau-Loop, falls vorhanden, sonst Standbild).
const work = document.getElementById('work');
if (work) {
  const sticky = work.querySelector('.tl-sticky');
  const viewport = work.querySelector('.tl-viewport');
  const track = work.querySelector('.tl-track');
  const ruler = work.querySelector('.tl-ruler');
  const clips = [...work.querySelectorAll('.clip')];
  const viewer = work.querySelector('.tl-viewer');
  const still = viewer.querySelector('.vw-still');
  const vVideo = viewer.querySelector('.vw-video');
  const tcEl = work.querySelector('.vw-tc');
  const countEl = work.querySelector('.tl-count');
  const awardEl = work.querySelector('.tl-award');
  const titleEl = work.querySelector('.tl-title');
  const metaEl = work.querySelector('.tl-meta');
  const FPS = 25, TC_START = 3600;      // Timelines beginnen wie in Resolve bei 01:00:00:00
  const SCROLL_PER_CLIP = 0.6;          // Scrollweg pro Projekt in Bildschirmhöhen

  const p2 = n => String(n).padStart(2, '0');
  const fmt = (sec, frames = true) => {
    const t = Math.floor(sec), hms = `${p2(Math.floor(t / 3600))}:${p2(Math.floor(t / 60) % 60)}:${p2(t % 60)}`;
    return frames ? `${hms}:${p2(Math.floor((sec % 1) * FPS))}` : hms;
  };
  const dur = c => Number(c.dataset.duration) || 60;
  const short = sec => `${p2(Math.floor(sec / 60))}:${p2(Math.floor(sec % 60))}`;
  // langsam in der Mitte, schnell an den Rändern → Abspielkopf "hält" auf jedem Projekt
  // Halten in der Clipmitte: am Handy deutlich (2.6), am Desktop kaum (das Weiterspringen macht dort der schnelle Wisch),
  // damit die Timeline beim langsamen Scrollen fast direkt dem Mausrad folgt.
  const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches;
  // "Scrub" (Desktop und Handy): kein Einrasten, Timeline folgt gleichmäßig und weich dem Scrollen
  const SCRUB = true;
  const HOLD_EXP = IS_TOUCH ? 2.6 : (SCRUB ? 1 : 1.15);
  const hold = t => 0.5 + 0.5 * Math.sign(t - 0.5) * Math.pow(Math.abs(2 * t - 1), HOLD_EXP);

  let acc = 0;
  clips.forEach(c => {
    c.tcStart = acc; acc += dur(c);
    c.style.setProperty('--thumb', `url("${c.dataset.thumb}")`);
    const name = c.dataset.title.toUpperCase().replace(/[^A-Z0-9ÄÖÜ]+/g, '_').replace(/^_|_$/g, '');
    const right = c.dataset.status === 'in-post' ? 'IN POST' : short(dur(c));
    c.innerHTML = `<span class="clip-frames"></span><span class="clip-label"><span>${name}</span><span>${right}</span></span>`;
    c.setAttribute('aria-label', `${c.dataset.title} – ${c.dataset.meta}`);
    if (c.dataset.status === 'in-post') c.setAttribute('aria-disabled', 'true');
  });

  // Footer: zeigt das Ende dieser Timeline – letzter Clip mit passendem Timecode, daneben der freie Platz.
  // Der letzte Clip nimmt 34 % der Breite ein; daraus ergibt sich der Maßstab für die Zeitleiste.
  {
    const last = clips.at(-1), ct = document.querySelector('.ct-track');
    if (ct && last) {
      const img = ct.querySelector('.ct-last img'), label = ct.querySelector('.ct-last span');
      if (last.dataset.thumb) img.src = last.dataset.thumb;
      label.textContent = last.dataset.title;
      const t0 = TC_START + last.tcStart, perPct = dur(last) / 34;
      const marks = [[0, 'left:0'], [35, 'left:calc(35% + 12px)'], [67.5, 'left:67.5%'], [100, 'right:0']];
      ct.querySelector('.ct-ruler').innerHTML = marks.map(([pct, pos]) => `<span style="${pos}">${fmt(t0 + pct * perPct, false)}</span>`).join('');
    }
  }

  let geo = [], active = null, segH = 0;

  function layout() {
    const h = clips[0].getBoundingClientRect().height;
    clips.forEach(c => { c.style.width = Math.round(h * (1.2 + 0.16 * Math.sqrt(dur(c)))) + 'px'; });
    geo = clips.map(c => {
      const [nameEl, durEl] = c.querySelectorAll('.clip-label span');
      return { c, x: c.offsetLeft, w: c.offsetWidth, nameEl, nameW: nameEl.scrollWidth, durW: durEl.offsetWidth, shift: 0 };
    });
    ruler.innerHTML = geo.map(g => `<span style="left:${g.x}px">${fmt(TC_START + g.c.tcStart, false)}</span>`).join('');
    segH = window.innerHeight * SCROLL_PER_CLIP;
    work.style.height = `${sticky.offsetHeight + segH * clips.length}px`;
    placeSnaps();
    curPos = null;
    update();
  }

  // Erst das Thumbnail zeigen, nach THUMB_HOLD ms weich in den Vorschau-Loop überblenden
  const THUMB_HOLD = 1500;
  // Übergang zwischen Projekten: weiche Kreuzblende (Standard) oder kurzes Abdunkeln (?cut=dip, zum Vergleich).
  // Beim schnellen Scrubben über mehrere Clips wartet das Bild, bis man kurz auf einem Clip steht,
  // und blendet dann direkt vom aktuell sichtbaren Bild (Thumbnail oder Vorschau-Loop) zum Ziel.
  // Standard: harter Schnitt (wie der Playhead in Resolve). Zum Vergleich: ?cut=dissolve (weiche Blende), ?cut=dip (kurz abdunkeln)
  const CUT_MODE = new URLSearchParams(location.search).get('cut');
  const DISSOLVE = CUT_MODE !== 'dip';
  viewer.dataset.cut = DISSOLVE ? 'cut' : 'dip';
  const SETTLE = 80, XFADE = CUT_MODE === 'dissolve' ? 250 : 0;
  // Tempo der Timeline (px pro ms), wird in render() gemessen: das Bild wechselt erst, wenn sie fast steht
  let tlVel = 0, tlLastPos = null, tlLastT = 0;
  const still2 = still.cloneNode(); still2.removeAttribute('src'); still.after(still2);
  let front = still, back = still2, xf = null, shownFor = null;
  front.classList.add('is-front');
  // Harter Schnitt: jedes Projekt hat eine eigene, schon geladene Bildebene – beim Schnitt wird nur
  // umgeschaltet, welche sichtbar ist (kein Neuladen, keine Neuberechnung → Scrubben bleibt flüssig).
  const layers = new Map();
  if (DISSOLVE && !XFADE) {
    clips.forEach(c => {
      const im = still.cloneNode(); im.classList.remove('is-front');
      im.src = c.dataset.thumb || ''; im.alt = c.dataset.title; im.decoding = 'async';
      // Schlägt das Laden fehl (kurzer Netz-Aussetzer), bis zu 3× neu versuchen statt ein kaputtes Bild zu zeigen
      let tries = 0;
      im.addEventListener('error', () => {
        if (!c.dataset.thumb || ++tries > 3) return;
        setTimeout(() => { im.src = c.dataset.thumb + (c.dataset.thumb.includes('?') ? '&' : '?') + 'r=' + tries; }, 250 * tries);
      });
      still2.before(im); layers.set(c, im);
    });
    still.remove(); still2.remove();
  }
  let cutFront = null, vidT = null;
  function hardCut(c) {
    const im = layers.get(c);
    if (cutFront !== im) { cutFront?.classList.remove('is-front'); im.classList.add('is-front'); cutFront = im; }
    if (viewer.classList.contains('has-video')) {
      // Loop sofort weg, ohne erzwungene Neuberechnung
      vVideo.style.transition = 'none';
      viewer.classList.remove('has-video'); vVideo.pause();
      clearTimeout(vidT); vidT = setTimeout(() => { vVideo.style.transition = ''; }, 60);
    }
    afterSwitch(c);
  }
  function afterSwitch(c) {
    viewer.classList.toggle('is-offline', c.dataset.status === 'in-post');
    if (!c.dataset.preview) return;
    // Handy: Vorschau-Video erst laden, wenn man auf dem Clip stehen bleibt (in scheduleVideo) –
    // nicht bei jedem Clip, über den man nur hinwegscrollt (das kostet sonst Leistung → Ruckeln)
    if (!IS_TOUCH && vVideo.getAttribute('src') !== c.dataset.preview) { vVideo.src = c.dataset.preview; vVideo.load(); }
    scheduleVideo();
  }
  function showInViewer(c) {
    clearTimeout(viewer._t); clearTimeout(viewer._v);
    if (layers.size) { hardCut(c); return; }
    const id = (viewer._id = (viewer._id || 0) + 1), src = c.dataset.thumb || '';
    const pre = new Image(); pre.src = src;
    const ready = pre.decode ? pre.decode().catch(() => {}) : Promise.resolve();
    if (!DISSOLVE) {
      // Kurz abdunkeln. Lief der Vorschau-Loop, das alte Thumbnail gar nicht erst wieder zeigen.
      if (viewer.classList.contains('has-video')) {
        front.style.transition = 'none'; front.style.opacity = '0';
        front.offsetWidth; front.style.transition = ''; front.style.opacity = '';
      }
      viewer.classList.add('is-switching');
      viewer.classList.remove('has-video');
      vVideo.pause();
      viewer._t = setTimeout(() => ready.then(() => {
        if (viewer._id !== id) return;
        front.src = src; front.alt = c.dataset.title;
        viewer.classList.remove('is-switching');
        afterSwitch(c);
      }), 90);
      return;
    }
    // Harter Schnitt: sofort, sobald der Playhead die Clipgrenze überfährt (wie in Resolve)
    if (!XFADE) { crossTo(c, id, src); return; }
    // Blende: erst wenn der Clip kurz stehen bleibt und die Timeline fast steht (max. 600 ms warten)
    const t0 = performance.now();
    const go = () => {
      if (viewer._id !== id) return;
      if (shownFor !== null && performance.now() - tlLastT < 120 && tlVel > 0.25 && performance.now() - t0 < 600) {
        viewer._t = setTimeout(go, 40); return;
      }
      ready.then(() => crossTo(c, id, src));
    };
    viewer._t = setTimeout(go, shownFor === null ? 0 : SETTLE);
  }
  function crossTo(c, id, src) {
    {
      if (viewer._id !== id) return;
      // Läuft noch eine Blende: zu mehr als der Hälfte durch → fertig machen, sonst zurück
      if (xf) {
        const done = (xf.currentTime || 0) / XFADE > 0.5;
        xf.cancel(); xf = null;
        back.classList.remove('is-in');
        if (done) { [front, back] = [back, front]; front.classList.add('is-front'); back.classList.remove('is-front'); }
      }
      if (shownFor === c && !viewer.classList.contains('has-video')) { afterSwitch(c); return; }
      back.src = src; back.alt = c.dataset.title;
      back.classList.add('is-in');                 // liegt über Thumbnail und Vorschau-Loop
      const done = () => {
        xf = null;
        [front, back] = [back, front];
        front.classList.add('is-front'); front.classList.remove('is-in');
        back.classList.remove('is-front');
        // Loop sofort (ohne Ausblenden) wegnehmen – sonst läge er kurz über dem neuen Bild
        vVideo.style.transition = 'none';
        viewer.classList.remove('has-video'); vVideo.pause();
        vVideo.offsetWidth; vVideo.style.transition = '';
        shownFor = c;
        afterSwitch(c);
      };
      if (!XFADE) { done(); return; }               // harter Schnitt
      xf = back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: XFADE, easing: 'ease-in-out' });
      xf.onfinish = done;
    }
  }
  // Der Countdown fürs Thumbnail läuft nur, solange der Viewer wirklich im Bild ist.
  // Ist er nicht sichtbar, bleibt das Thumbnail stehen und der Loop wird zurückgesetzt.
  let viewerVisible = false;
  function scheduleVideo() {
    clearTimeout(viewer._v);
    if (!viewerVisible || !active?.dataset.preview) return;
    const c = active;
    // Handy: erst nach kurzem Stehenbleiben laden, dann wie gewohnt nach THUMB_HOLD abspielen
    if (IS_TOUCH) viewer._v = setTimeout(() => {
      if (active !== c || !viewerVisible) return;
      if (vVideo.getAttribute('src') !== c.dataset.preview) { vVideo.src = c.dataset.preview; vVideo.load(); }
      viewer._v = setTimeout(play, THUMB_HOLD - 250);
    }, 250);
    else viewer._v = setTimeout(play, THUMB_HOLD);
    function play() {
      if (active !== c || !viewerVisible || !lightbox.hidden) return;
      vVideo.currentTime = 0;
      vVideo.play().then(() => viewer.classList.add('has-video')).catch(() => {});
    }
  }
  new IntersectionObserver(([en]) => {
    viewerVisible = en.intersectionRatio >= 0.75;
    if (viewerVisible) { if (!viewer.classList.contains('has-video')) scheduleVideo(); }
    else { clearTimeout(viewer._v); vVideo.pause(); viewer.classList.remove('has-video'); }
  }, { threshold: [0, 0.75, 1] }).observe(viewer);

  function setActive(g, within) {
    tcEl.textContent = fmt(TC_START + g.c.tcStart + within * dur(g.c));
    if (active === g.c) return;
    active?.classList.remove('is-active');
    active = g.c; active.classList.add('is-active');
    titleEl.textContent = active.dataset.title;
    metaEl.textContent = active.dataset.meta;
    awardEl.hidden = !active.dataset.award;
    // Handy: wenig Platz → nur die letzte (wichtigste) Auszeichnung; das Film-Fenster zeigt alle
    const awards = (active.dataset.award || '').split('·').map(t => t.trim()).filter(Boolean);
    awardEl.textContent = awards.length ? `★ ${matchMedia('(max-width: 760px)').matches ? awards[awards.length - 1] : awards.join(' · ')}` : '';
    countEl.textContent = `${p2(clips.indexOf(active) + 1)} / ${p2(clips.length)}`;
    showInViewer(active);
  }

  // Scrollen gibt nur das Ziel vor; die Timeline gleitet weich dorthin (gleich weich mit Maus, Trackpad und Finger)
  // Glättung: Handy 0.14 (weich), Desktop 0.6 (fast direkt)
  const LERP = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : (IS_TOUCH ? 0.3 : (SCRUB ? 0.35 : 0.6));
  let curPos = null, tgtPos = 0, anim = null, gliding = false;
  // Scrub-Variante: Scrollweg und Timeline gleichmäßig verknüpft (lange Clips = mehr Scrollweg),
  // damit sich das Tempo beim Übergang zwischen kurzen und langen Clips nicht ändert.
  const scrubSpan = () => ({ x0: geo[0].x, w: geo.at(-1).x + geo.at(-1).w - geo[0].x, h: segH * clips.length });
  const scrubScrollFor = p => { const s = scrubSpan(); return work.offsetTop + (p - s.x0) / s.w * s.h; };
  function targetFromScroll() {
    if (SCRUB) {
      const s = scrubSpan(), y = Math.min(Math.max(getY() - work.offsetTop, 0), s.h);
      return s.x0 + y / s.h * s.w;
    }
    const y = Math.min(Math.max(getY() - work.offsetTop, 0), segH * clips.length - 0.001);
    const i = Math.min(Math.max(Math.floor(y / segH), 0), geo.length - 1), t = Math.min(Math.max((y - i * segH) / segH, 0), 1);
    return geo[i].x + hold(t) * geo[i].w;
  }
  function render(pos) {
    const now = performance.now();
    if (tlLastPos !== null) tlVel = 0.7 * tlVel + 0.3 * Math.abs(pos - tlLastPos) / Math.max(now - tlLastT, 8);
    tlLastPos = pos; tlLastT = now;
    // Sicherheitsnetz: falls ein Browser den Bereich doch verschoben hat, zurücksetzen
    if (sticky.scrollLeft || sticky.scrollTop) { sticky.scrollLeft = 0; sticky.scrollTop = 0; }
    const tx = viewport.clientWidth / 2 - pos;
    track.style.transform = `translate3d(${tx.toFixed(2)}px,0,0)`;
    // Clipname bleibt am linken Bildrand sichtbar, solange der Clip im Bild ist (wie in Resolve)
    geo.forEach(g => {
      const left = g.x + tx, max = Math.max(0, g.w - (g.nameW || 0) - (g.durW || 0) - 28);
      const shift = left < 0 ? Math.min(-left, max) : 0;
      if (g.shift !== shift) { g.shift = shift; g.nameEl.style.transform = shift ? `translateX(${shift.toFixed(1)}px)` : ''; }
    });
    const g = geo.find(g => pos >= g.x && pos < g.x + g.w + 3) || (pos < geo[0].x ? geo[0] : geo.at(-1));
    setActive(g, Math.min(Math.max((pos - g.x) / g.w, 0), 1));
  }
  function step() {
    const d = tgtPos - curPos;
    curPos += Math.abs(d) < 0.5 ? d : d * LERP;
    render(curPos);
    anim = Math.abs(tgtPos - curPos) > 0.5 ? requestAnimationFrame(step) : null;
  }
  let fingerScrub = false;   // Handy: beim seitlichen Wischen folgt die Timeline 1:1 dem Finger (ohne Glättung)
  function update() {
    if (!geo.length || !segH || gliding) return;
    tgtPos = targetFromScroll();
    if (fingerScrub) { cancelAnimationFrame(anim); anim = null; curPos = tgtPos; render(curPos); return; }
    if (curPos === null) { curPos = tgtPos; render(curPos); return; }
    if (IS_TOUCH) { touchIdle = 0; if (!anim) anim = requestAnimationFrame(touchStep); return; }
    if (!anim) anim = requestAnimationFrame(step);
  }
  // Handy: kein Nachziehen über Scroll-Ereignisse (die kommen beim schnellen Wischen unregelmäßig → Mikrosprünge),
  // sondern in jedem Bild direkt die aktuelle Scrollposition lesen. Läuft weiter, solange sich etwas bewegt.
  let touchIdle = 0;
  function touchStep() {
    if (gliding) { anim = null; return; }
    const t = targetFromScroll();
    if (Math.abs(t - curPos) > 0.05) { curPos = tgtPos = t; render(curPos); touchIdle = 0; } else touchIdle++;
    anim = touchIdle < 30 ? requestAnimationFrame(touchStep) : null;
  }

  // Klick auf einen anderen Clip → dorthin scrollen; Klick auf den aktiven → Film öffnen
  // Handy: Tippen auf die Timeline macht nichts (kein Film, kein Springen) – nur Scrollen und Wischen
  clips.forEach((c, i) => c.addEventListener('click', e => {
    if (IS_TOUCH) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (c === active) return;
    e.stopImmediatePropagation();
    const top = SCRUB ? scrubScrollFor(geo[i].x + geo[i].w / 2) : work.offsetTop + segH * (i + 0.5);
    window.scrollTo({ top, behavior: 'smooth' });
  }, true));
  const openActive = () => active?.dataset.video && openVideo(active);
  viewer.addEventListener('click', openActive);


  // ---------- Handy: zügiger Wisch = nächstes Projekt, langsames Wischen = frei ----------
  // Das iPhone scrollt ganz normal. Erst beim Loslassen wird die Fingergeschwindigkeit geprüft:
  // schnell genug → weich zur Mitte des nächsten/vorigen Projekts gleiten; langsam → bleibt, wo man loslässt.
  const placeSnaps = () => {};

  // ---------- Desktop (nur ohne Touch): Mausrad / Trackpad ----------
  // Langsam scrollen = Timeline folgt frei. Schnell scrollen = genau ein Projekt weiter;
  // der restliche Schwung dieser Bewegung (Trackpad-Nachlauf, weitere Raddrehungen) wird ignoriert.
  // Eigener Block – die Handy-Logik weiter unten bleibt davon unberührt.
  if (!window.matchMedia('(pointer: coarse)').matches) {
    const FAST = 0.9;      // px/ms – ab hier gilt die Bewegung als "schnell"
    const GAP = 180;       // ms Pause = neue Bewegung
    const zoneEnd = () => work.offsetTop + segH * clips.length - 1;
    const inZone = y => y >= work.offsetTop - 1 && y <= zoneEnd() + 1;
    const idxAt = y => Math.min(Math.max(Math.floor((y - work.offsetTop) / segH), 0), clips.length - 1);
    const centerOf = i => work.offsetTop + segH * (i + 0.5);
    // Während des Gleitens das weiche CSS-Scrollen kurz aus, sonst bremst es jeden Schritt (v. a. Safari)
    const root = document.documentElement;
    const jump = y => { root.style.scrollBehavior = 'auto'; window.scrollTo(0, y); };
    const jumpDone = () => { root.style.scrollBehavior = ''; };
    // Während des Nachschwungs das Scrollen der Seite sperren: Browser verschicken den Trackpad-Nachschwung
    // oft als "nicht abbrechbar", preventDefault allein hilft dann nicht. overflow:hidden stoppt ihn sicher;
    // das Gleiten per Skript funktioniert trotzdem. Freigabe, sobald der Schwung vorbei ist oder neuer Input kommt.
    let unlockT = null;
    const unlockScroll = () => { clearTimeout(unlockT); unlockT = null; root.style.overflowY = ''; };
    const lockScroll = () => {
      root.style.overflowY = 'hidden';
      clearTimeout(unlockT); unlockT = setTimeout(unlockScroll, GAP + 80);
    };
    const holdInv = h => 0.5 + 0.5 * Math.sign(h - 0.5) * Math.pow(Math.abs(2 * h - 1), 1 / HOLD_EXP);
    const scrollForPos = p => {
      if (SCRUB) return scrubScrollFor(p);
      let i = geo.findIndex(g => p < g.x + g.w);
      if (i < 0) i = geo.length - 1;
      const g = geo[i], h = Math.min(Math.max((p - g.x) / g.w, 0), 1);
      return work.offsetTop + segH * (i + holdInv(h));
    };
    let dGlide = null, dSettle = null, wg = null;
    const stopDeskGlide = () => { cancelAnimationFrame(dGlide); dGlide = null; clearTimeout(dSettle); gliding = false; jumpDone(); };
    const deskGlideToClip = i => {
      stopDeskGlide();
      cancelAnimationFrame(anim); anim = null;
      const from = curPos ?? targetFromScroll(), to = geo[i].x + geo[i].w / 2;
      const t0 = performance.now(), dur = 460;
      const ease = k => 1 - Math.pow(1 - k, 3);      // schnell los, sanft auslaufen
      gliding = true;
      const tick = now => {
        const k = Math.min((now - t0) / dur, 1);
        const p = from + (to - from) * ease(k);
        curPos = tgtPos = p; render(p);
        jump(scrollForPos(p));
        if (k < 1) { dGlide = requestAnimationFrame(tick); return; }
        const finalY = scrollForPos(to);
        dGlide = null; jump(finalY);
        curPos = tgtPos = to; render(to);
        dSettle = setTimeout(() => { gliding = false; jump(finalY); jumpDone(); }, 250);
      };
      dGlide = requestAnimationFrame(tick);
    };

    // Langsam: der Browser scrollt ganz normal (flüssig, nichts wird abgefangen).
    // Schnell: ab dem Moment, in dem die Bewegung als schnell erkannt wird, übernimmt die Seite,
    // gleitet genau ein Projekt weiter und schluckt den Rest der Bewegung.
    // Weiches Gleiten zu einer Scrollposition außerhalb der Timeline (zu About bzw. zum Banner)
    const deskGlideToY = (target, dur = 750, ease = k => 1 - Math.pow(1 - k, 3)) => {  // zügig los, sanft abbremsen
      stopDeskGlide();
      const from = window.scrollY, dist = target - from, t0 = performance.now();
      const tick = now => {
        const k = Math.min((now - t0) / dur, 1);
        jump(from + dist * ease(k));
        if (k < 1) dGlide = requestAnimationFrame(tick); else { dGlide = null; jumpDone(); }
      };
      dGlide = requestAnimationFrame(tick);
    };

    // Seitlich wischen (Trackpad) über der Timeline: verschiebt die Timeline 1:1 wie ein Scrubben.
    // Die Seite scrollt dafür passend mit; am Anfang und Ende der Timeline ist Schluss.
    // preventDefault verhindert dabei die "Zurück"-Geste des Browsers.
    const scrubSide = e => {
      const dx = e.deltaX * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerWidth : 1);
      if (Math.abs(dx) <= Math.abs(e.deltaY) || !e.target.closest('.tl-sticky')) return false;
      if (!inZone(window.scrollY)) return false;
      e.preventDefault();
      if (dGlide || gliding) stopDeskGlide();
      const first = geo[0].x, last = geo.at(-1).x + geo.at(-1).w;
      const p = Math.min(Math.max(targetFromScroll() + dx, first), last - 0.5);
      jump(Math.min(Math.max(scrollForPos(p), work.offsetTop), zoneEnd())); jumpDone();
      return true;
    };

    window.addEventListener('wheel', e => {
      if (!lightbox.hidden || e.ctrlKey) return;                 // Film offen / Zoom-Geste
      if (scrubSide(e)) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (!dy) return;
      const y = window.scrollY, now = e.timeStamp, dir = Math.sign(dy);
      if (!wg || now - wg.last > GAP || (wg.dir !== dir && !wg.locked)) {
        if (dGlide || gliding) stopDeskGlide();
        wg = { startIdx: idxAt(y), startInZone: inZone(y), last: now, vel: 0, peakVel: 0, count: 0, locked: false, dir, lastAbs: 0 };
      }
      const dt = Math.max(now - wg.last, 8);
      wg.last = now; wg.count++;
      wg.vel = wg.count === 1 ? 0 : 0.6 * wg.vel + 0.4 * (Math.abs(dy) / dt);

      if (wg.locked) {
        // Nachschwung schlucken – aber nur, solange er abklingt. Wird die Bewegung wieder stärker
        // (neuer Wisch) oder dauert das Schlucken über 1 s, ist es eine neue Bewegung.
        // Nur eindeutig neuer Input gibt frei (sonst bis zur Pause schlucken – auch wenn der Nachschwung lange läuft):
        //  - deutlicher Sprung (mind. 8 px und doppelt so stark wie zuvor), oder
        //  - zweimal hintereinander klar stärker werdend (ab 10 px)
        const a = Math.abs(dy);
        wg.rise = a > wg.lastAbs ? (wg.rise || 0) + 1 : 0;
        const reaccel = !dGlide && !gliding && ((a >= 8 && a >= wg.lastAbs * 2) || (wg.rise >= 2 && a >= 10));
        if (reaccel) {
          unlockScroll();
          wg = { startIdx: idxAt(y), startInZone: inZone(y), last: now, vel: 0, peakVel: 0, count: 1, locked: false, dir, lastAbs: a };
        } else { wg.lastAbs = a; e.preventDefault(); lockScroll(); return; }
      }
      wg.lastAbs = Math.abs(dy);
      wg.peakVel = Math.max(wg.peakVel || 0, wg.vel);

      if (SCRUB) {
        // Scrub-Variante: vom Banner mit Schwung hinein → in einem weichen Zug auf dem ersten Projekt landen.
        // Innerhalb der Timeline wird nichts abgefangen (freies Scrubben, Trackpad-Nachlauf läuft natürlich aus).
        // Nur bei einem richtig schnellen Wisch (langsames Scrollen und einzelne Mausrad-Rasten bleiben ganz normal)
        if (!wg.startInZone && dir > 0 && wg.count >= 3 && wg.peakVel > 1.6 && y < work.offsetTop && y + dy > work.offsetTop - window.innerHeight * 0.25) {
          e.preventDefault(); lockScroll();
          Object.assign(wg, { locked: true, lockedAt: now });
          deskGlideToY(scrollForPos(geo[0].x + geo[0].w / 2), 1100, k => 1 - Math.pow(1 - k, 4));
        }
        return;
      }
      // Mit Schwung von außen hinein: am ersten (bzw. von unten: am letzten) Projekt abfangen
      if (!wg.startInZone && wg.peakVel > FAST) {
        const enterFromTop = dir > 0 && y < centerOf(0) && y + dy > work.offsetTop;
        const enterFromBottom = dir < 0 && y > centerOf(clips.length - 1) && y + dy < zoneEnd();
        if (enterFromTop || enterFromBottom) {
          e.preventDefault(); lockScroll();
          Object.assign(wg, { locked: true, lockedAt: now });
          deskGlideToClip(enterFromTop ? 0 : clips.length - 1);
          return;
        }
      }
      if (!wg.startInZone || !inZone(y)) return;                  // außerhalb der Timeline: normal
      if (wg.count >= 2 && wg.vel > FAST) {
        const next = wg.startIdx + dir;
        e.preventDefault(); lockScroll(); wg.locked = true; wg.lockedAt = now;
        if (next >= 0 && next < clips.length) deskGlideToClip(next);
        // Aus dem letzten Clip heraus: weich bis zum Anfang von About gleiten und dort sanft abbremsen;
        // aus dem ersten Clip zurück: weich zum Banner.
        else deskGlideToY(next < 0 ? 0 : document.getElementById('about').offsetTop);
      }
    }, { passive: false });
  }

  // ---------- Handy ----------
  // Wie am Desktop: die Timeline folgt frei dem Scrollen (kein Einrasten pro Projekt).
  // Nur einmal wird abgefangen: rollt man mit Schwung vom Banner hinein, hält die Timeline am ersten Projekt
  // Von unten (Footer/About) hoch gibt es keine Bremse – dort scrollt es frei. Zusätzlich lässt sich die Timeline seitlich wischen.
  if (IS_TOUCH) {
    const FLICK_VEL = 0.22;            // px/ms Fingergeschwindigkeit beim Loslassen
    const zoneTop = () => work.offsetTop, zoneEnd = () => work.offsetTop + scrubSpan().h;
    const inZone = y => y >= zoneTop() - 1 && y <= zoneEnd() + 1;
    const centerY = i => scrubScrollFor(geo[i].x + geo[i].w / 2);
    let touch = null, glide = null, catchDir = 0, catchUntil = 0, lastY = getY();

    // Den eingebauten Schwung des iPhones stoppen, damit die Timeline am Projekt stehen bleibt
    const root = SCROLL_ROOT;
    const lockMomentum = () => { root.style.overflowY = 'hidden'; };
    const unlockMomentum = () => { root.style.overflowY = ''; };

    const glideTo = (y, dur = 520) => {
      cancelAnimationFrame(glide);
      lockMomentum();
      const from = getY(), dist = y - from, t0 = performance.now();
      const ease = k => 1 - Math.pow(1 - k, 3);
      const tick = now => {
        const k = Math.min((now - t0) / dur, 1);
        setY(from + dist * ease(k));
        if (k < 1) glide = requestAnimationFrame(tick);
        else { glide = null; unlockMomentum(); }
      };
      glide = requestAnimationFrame(tick);
    };

    window.addEventListener('touchstart', e => {
      cancelAnimationFrame(glide); glide = null; catchDir = 0; unlockMomentum();
      // Läuft noch der Nachlauf vom Wischen auf der Timeline, stoppt jede neue Berührung ihn –
      // auch außerhalb der Timeline. Sonst ziehen Nachlauf und Finger gegeneinander (Zittern nach Enliven).
      cancelAnimationFrame(inertia); inertia = null; fingerScrub = false;
      const y = e.touches[0].clientY;
      touch = { samples: [[e.timeStamp, y]], startInZone: inZone(getY()) };
    }, { passive: true });
    window.addEventListener('touchmove', e => {
      if (!touch) return;
      touch.samples.push([e.timeStamp, e.touches[0].clientY]);
      if (touch.samples.length > 6) touch.samples.shift();
    }, { passive: true });
    window.addEventListener('touchend', () => {
      if (!touch || !lightbox.hidden) { touch = null; return; }
      const sm = touch.samples, [tA, yA] = sm[0], [tB, yB] = sm[sm.length - 1];
      const vel = (yA - yB) / Math.max(tB - tA, 1);           // >0 = Finger nach oben = vorwärts
      const { startInZone } = touch;
      touch = null;
      // Nur ein Schwung von außerhalb wird abgefangen; innerhalb der Timeline scrollt das iPhone ganz normal
      if (!startInZone && vel > FLICK_VEL) { catchDir = 1; catchUntil = performance.now() + 2500; }
    }, { passive: true });

    SC.addEventListener('scroll', () => {
      const y = getY(), now = performance.now();
      if (catchDir && !touch && !glide && now < catchUntil && geo.length) {
        const first = centerY(0);
        if (lastY < first && y >= first - segH * 0.35) { catchDir = 0; glideTo(first); }
      }
      lastY = y;
    }, { passive: true });

    // Wischen auf der Timeline: waagerecht verschiebt sie wie ein Scrubben, senkrecht scrollt die Seite – beides mit Nachlauf.
    // touch-action: none (CSS): das iPhone scrollt hier nicht selbst. Sonst startet es bei der kleinsten senkrechten
    // Abweichung des Fingers sein eigenes Scrollen, liefert kaum noch Fingerbewegungen (Ruckeln) und zieht
    // die Seite gegen das Wischen (wirkt spiegelverkehrt). Deshalb übernimmt das Skript hier beide Richtungen.
    let hz = null, inertia = null;
    const ratio = () => { const sp = scrubSpan(); return sp.h / sp.w; };   // Scrollweg pro Timeline-Pixel
    const maxY = () => SCROLL_ROOT.scrollHeight - SCROLL_ROOT.clientHeight;
    const moveBy = (axis, d) => {
      const y = axis === 'x'
        ? Math.min(Math.max(getY() - d * ratio(), zoneTop()), zoneEnd())
        : Math.min(Math.max(getY() - d, 0), maxY());
      setY(y);   // ohne weiches CSS-Scrollen, sonst bremst jeder Schritt den vorigen aus
      fingerScrub = true; update();
    };
    viewport.addEventListener('touchstart', e => {
      cancelAnimationFrame(inertia); inertia = null; fingerScrub = false;
      const t = e.touches[0];
      hz = { x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, t: e.timeStamp, v: 0, axis: null };
    }, { passive: true });
    viewport.addEventListener('touchmove', e => {
      if (!hz) return;
      const t = e.touches[0];
      if (!hz.axis) {
        const ax = Math.abs(t.clientX - hz.x0), ay = Math.abs(t.clientY - hz.y0);
        if (ax < 6 && ay < 6) return;
        hz.axis = ax > ay ? 'x' : 'y';
      }
      const p = hz.axis === 'x' ? t.clientX : t.clientY, d = p - hz[hz.axis], dt = Math.max(e.timeStamp - hz.t, 8);
      hz.v = 0.6 * hz.v + 0.4 * d / dt; hz[hz.axis] = p; hz.t = e.timeStamp;
      moveBy(hz.axis, d);
    }, { passive: true });
    const endTouch = e => {
      if (!hz) return;
      const axis = hz.axis;
      // Nachlauf nur bei echtem Schwung: hat der Finger vor dem Loslassen stillgehalten, bleibt alles stehen
      let v = axis && e.timeStamp - hz.t < 80 ? hz.v : 0; hz = null;
      if (Math.abs(v) < 0.05) { fingerScrub = false; return; }
      const decay = axis === 'x' ? 0.94 : 0.965;   // senkrecht etwas länger, wie das normale iPhone-Scrollen
      let last = performance.now();
      const tick = now => {
        const dt = now - last; last = now;
        moveBy(axis, v * dt); v *= Math.pow(decay, dt / 16);
        inertia = Math.abs(v) > 0.02 ? requestAnimationFrame(tick) : null;
        if (!inertia) fingerScrub = false;
      };
      inertia = requestAnimationFrame(tick);
    };
    viewport.addEventListener('touchend', endTouch, { passive: true });
    viewport.addEventListener('touchcancel', endTouch, { passive: true });
  }

  // Nach dem Schließen eines Films: Timeline-Bereich zurücksetzen und neu berechnen
  window.addEventListener('lightbox:closed', () => {
    sticky.scrollLeft = 0; sticky.scrollTop = 0;
    requestAnimationFrame(() => { sticky.scrollLeft = 0; sticky.scrollTop = 0; layout(); });
  });

  // Sicherheitsnetz: die Seite darf nie seitlich verschoben sein
  window.addEventListener('scroll', () => { if (window.scrollX) window.scrollTo(0, window.scrollY); }, { passive: true });

  SC.addEventListener('scroll', update, { passive: true });
  // Nur bei echter Größenänderung neu berechnen (nicht wenn am Handy die Adressleiste ein-/ausfährt)
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== lastW || !segH) { lastW = window.innerWidth; layout(); } });
  layout();
  window.addEventListener('load', layout);
}

// ---------- Eigener Cursor über dem Viewer ----------
const cursor = document.querySelector('.cursor');
if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const label = cursor.querySelector('.cursor-label');
  let tx = -200, ty = -200, cx = -200, cy = -200, raf = null;
  const ease = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.22;
  const loop = () => {
    cx += (tx - cx) * ease; cy += (ty - cy) * ease;
    cursor.style.setProperty('--x', cx + 'px'); cursor.style.setProperty('--y', cy + 'px');
    raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? requestAnimationFrame(loop) : null;
  };
  // Was zeigt der Cursor über welchem Element? Nur über dem Video – über der Timeline bleibt der normale Mauszeiger.
  const describe = el => {
    const v = el.closest('.tl-viewer');
    if (v) return v.classList.contains('is-offline') ? ['offline', 'In post'] : ['play', 'Play'];
    return null;
  };
  let lastEl = null;
  const refresh = () => {
    const d = lastEl && describe(lastEl);
    cursor.classList.toggle('is-on', !!d);
    if (d) { cursor.dataset.kind = d[0]; label.textContent = d[1]; }
  };
  document.addEventListener('mousemove', e => {
    tx = e.clientX; ty = e.clientY;
    if (!cursor.classList.contains('is-on')) { cx = tx; cy = ty; }
    lastEl = e.target; refresh();
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  document.addEventListener('mouseleave', () => cursor.classList.remove('is-on'));
  // Beim Scrollen ändert sich, was unter der Maus liegt (z. B. aktiver Clip)
  window.addEventListener('scroll', () => {
    lastEl = document.elementFromPoint(tx, ty); refresh();
  }, { passive: true });
}

// ---------- Einblenden beim Scrollen ----------
const revealEls = document.querySelectorAll('.about-body, .about .section-title, .portrait');
revealEls.forEach(el => el.classList.add('reveal'));
const io = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
  });
}, { threshold: 0.12 });
revealEls.forEach(el => io.observe(el));

// ---------- About: kleiner Clip über "mountain bikes" ----------
document.querySelectorAll('.hover-clip').forEach(el => {
  const v = el.querySelector('video');
  // Clip im Bildschirm halten (am Handy steht das Wort oft am Rand)
  const fit = () => {
    const r = el.getBoundingClientRect(), w = v.offsetWidth, m = 16, mid = r.left + r.width / 2;
    const dx = Math.min(0, window.innerWidth - m - (mid + w / 2)) + Math.max(0, m - (mid - w / 2));
    el.style.setProperty('--dx', dx + 'px');
  };
  const show = () => { fit(); v.preload = 'auto'; v.play().catch(() => {}); };
  const hide = () => { if (!el.matches(':hover') && !el.classList.contains('is-open')) v.pause(); };
  el.addEventListener('mouseenter', show);
  el.addEventListener('mouseleave', () => setTimeout(hide, 300));
  el.addEventListener('focus', show);
  el.addEventListener('blur', () => { el.classList.remove('is-open'); setTimeout(hide, 300); });
  // Handy: antippen zeigt den Clip, nochmal tippen (oder woanders) blendet ihn aus
  el.addEventListener('click', () => { if (!matchMedia('(pointer: coarse)').matches) return; el.classList.toggle('is-open'); el.classList.contains('is-open') ? show() : setTimeout(hide, 300); });
  document.addEventListener('click', e => { if (!el.contains(e.target) && el.classList.contains('is-open')) { el.classList.remove('is-open'); setTimeout(hide, 300); } });
});

// Kontakt: Datei auf „+ Drop your footage“ ziehen → Feld landet als Clip in der Timeline, dann öffnet sich die Mail.
// Die Datei selbst wird nicht hochgeladen (mailto kann keine Anhänge); der Browser öffnet sie auch nicht in einem neuen Tab.
(() => {
  const slot = document.querySelector('.ct-next');
  if (!slot) return;
  const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  let depth = 0;
  // Daneben fallen gelassen: nichts passiert (statt dass der Browser die Datei öffnet)
  window.addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = slot.contains(e.target) ? 'copy' : 'none'; } });
  window.addEventListener('drop', e => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener('dragenter', e => { if (hasFiles(e) && depth++ === 0) document.body.classList.add('is-dragging'); });
  window.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; document.body.classList.remove('is-dragging'); } });
  slot.addEventListener('dragenter', e => { if (hasFiles(e)) slot.classList.add('is-over'); });
  slot.addEventListener('dragleave', e => { if (!slot.contains(e.relatedTarget)) slot.classList.remove('is-over'); });
  slot.addEventListener('drop', e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0; document.body.classList.remove('is-dragging'); slot.classList.remove('is-over');
    const files = [...e.dataTransfer.files];
    const name = files.length === 1 ? files[0].name : files.length + ' files';
    const [a, b] = slot.querySelectorAll('span');
    a.textContent = name; b.textContent = 'Opening mail …';
    slot.classList.add('is-dropped');
    setTimeout(() => { location.href = slot.href; }, 900);
    setTimeout(() => { a.textContent = '+ Drop your footage'; b.textContent = slot.href.replace('mailto:', ''); slot.classList.remove('is-dropped'); }, 6000);
  });
})();
