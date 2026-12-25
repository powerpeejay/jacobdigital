/* start.js — Bühne, Entwurf, Automatisierung, Vorgehen, Kontakt */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const span = (p, a, b) => clamp((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  /* Annäherung pro Zeit statt pro Bild: gleich schnell bei 30, 60 und 120 Hz */
  let dt = 16.7;
  const ease = rate => 1 - Math.pow(1 - rate, dt / 16.7);
  const coarse = matchMedia('(pointer: coarse)');
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* Zählt nur, dass etwas passiert ist. Eingaben werden nie mitgeschickt. */
  const counted = new Set();
  function count(name, once) {
    if (once && counted.has(name)) return;
    counted.add(name);
    try { window.umami && window.umami.track(name); } catch (err) { /* Zählen darf nie stören */ }
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="tel:"], a[href^="mailto:"]');
    if (a) count(a.protocol === 'tel:' ? 'Telefon geklickt' : 'E-Mail geklickt');
  });

  /* ==========================================================
     Navigation
     ========================================================== */
  const header = $('header'), burger = $('burger');
  function menu(open) {
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.firstElementChild.textContent = open ? 'Schließen' : 'Menü';
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', () => menu(!header.classList.contains('is-open')));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('is-open')) { menu(false); burger.focus(); }
  });
  /* iOS zeigt :active nur, wenn irgendwo ein Touch-Listener sitzt */
  document.addEventListener('touchstart', () => {}, { passive: true });
  matchMedia('(min-width: 901px)').addEventListener('change', () => menu(false));

  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    header.classList.toggle('is-solid', y > 40);
    if (Math.abs(y - lastY) < 6) return;
    header.classList.toggle('is-hidden', y > lastY && y > 80);
    lastY = y;
  }, { passive: true });

  function go(target) {
    target.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const t = $(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault();
    menu(false);
    if (a.id === 'probe-cta') attach();
    go(t);
    history.replaceState(null, '', a.getAttribute('href'));
    /* Fokus mitnehmen, damit Tastatur und Screenreader am Ziel weitermachen */
    /* Am Handy nicht ins Feld: die Tastatur würde den Entwurf verdecken */
    const f = t.id === 'probe' ? $(coarse.matches ? 'probe-title' : 'firma') : t.querySelector('h1, h2');
    if (f) { if (f.id !== 'firma') f.tabIndex = -1; f.focus({ preventScroll: true }); }
  });

  const links = [...document.querySelectorAll('.nav a:not(.btn)')];
  const seen = new IntersectionObserver(es => es.forEach(e => {
    const l = links.find(x => x.hash === '#' + e.target.id);
    if (l) e.isIntersecting ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['leistungen', 'vorgehen', 'ueber-mich', 'fragen'].forEach(id => seen.observe($(id)));

  /* ==========================================================
     Bühne: der Ring öffnet sich und gibt den Entwurf frei
     ========================================================== */
  const stage = $('stage'), hero = $('hero'), probe = $('probe-section'), probeIn = $('probe-inner');
  const heroRing = window.JDRing($('ring-hero'));
  let actionsEnd = 0, lastW = 0, roomy = false, pinned = false, pos = 0, tx = 0, ty = 0, mx = 0, my = 0;
  const born = performance.now();

  function layout() {
    /* Am Handy ändern Tastatur und Browserleiste nur die Höhe: dann nichts umbauen */
    if (innerWidth !== lastW || !coarse.matches) roomy = innerHeight >= 600;
    lastW = innerWidth;
    pinned = !!heroRing && !reduced.matches && roomy;
    root.classList.toggle('pin', pinned);
    if (!pinned) {
      probe.style.clipPath = ''; probeIn.style.transform = '';
      hero.style.cssText = ''; probe.style.pointerEvents = '';
    }
    /* Sprungziel: angeheftet per CSS, sonst der echte Anfang des Entwurfs */
    $('probe').style.cssText = pinned ? '' : `top:${probe.offsetTop}px;bottom:auto`;
    const act = hero.querySelector('.hero__actions');
    actionsEnd = act.offsetTop + act.offsetHeight;
    if (heroRing) heroRing.resize();
    dirty = true;
  }
  let dirty = true;

  const progress = () => clamp((scrollY - stage.offsetTop) / Math.max(1, stage.offsetHeight - $('stage-inner').offsetHeight));

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX / innerWidth * 2 - 1;
    my = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });

  /* Wer per Tastatur in den Entwurf springt, soll ihn auch sehen */
  probe.addEventListener('focusin', () => {
    if (pinned && progress() < 0.62) go($('probe'));
  });

  function drawHero(now) {
    if (!heroRing) return;
    const w = heroRing.w, h = heroRing.h, vh = Math.min(h, hero.offsetHeight), narrow = w <= 900 && vh > w * 0.6, flat = w <= 960 && vh < 480;
    const target = pinned ? progress() : 0;
    pos += (target - pos) * ease(0.16);
    if (Math.abs(target - pos) < 0.0004) pos = target;
    tx += (mx - tx) * ease(0.05); ty += (my - ty) * ease(0.05);

    const zoom = smooth(span(pos, 0.04, 0.56));
    const r0 = narrow ? Math.min(w * 0.36, vh * 0.2) : Math.min(w * 0.255, vh * (flat ? 0.33 : 0.4));
    const r1 = Math.hypot(w / 2, h - vh / 2) / 0.68;
    const r = r0 * Math.pow(r1 / r0, zoom);
    const move = smooth(span(pos, 0.02, 0.34));
    const cx = lerp(narrow ? w * 0.6 : w * (flat ? 0.9 : 0.79), w / 2, move);
    const cy = lerp(narrow ? Math.max(vh * 0.79, actionsEnd + r0 * 1.27 + 14) : vh * 0.52, vh / 2, move);
    const tilt = 1 - smooth(span(pos, 0.03, 0.32));
    const t = reduced.matches ? 0 : (now - born) / 1000;
    const ax = (-0.42 + ty * 0.22) * tilt, ay = (0.5 + tx * 0.35) * tilt;
    const intro = reduced.matches ? 1 : clamp(t / 1.7);
    const fill = intro >= 1 ? 1 : 1 - Math.pow(1 - intro, 3);

    if (pinned) {
      const open = smooth(span(pos, 0.08, 0.3));
      const done = zoom >= 1;
      probe.style.clipPath = done ? 'none' : `circle(${(r * open * Math.cos(ax) * Math.cos(ay)).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
      probe.style.pointerEvents = zoom > 0.9 ? '' : 'none';
      const s = lerp(0.42, 1, smooth(span(pos, 0.08, 0.58)));
      probeIn.style.transform = done ? 'none' : `translate(${((cx - w / 2)).toFixed(1)}px, ${((cy - vh / 2)).toFixed(1)}px) scale(${s.toFixed(4)})`;
      const out = span(pos, 0.03, 0.2);
      hero.style.opacity = 1 - out;
      hero.style.transform = `translateX(${(-out * w * 0.07).toFixed(1)}px)`;
      hero.style.visibility = out >= 1 ? 'hidden' : '';
      $('ring-hero').style.visibility = done ? 'hidden' : '';
      if (done) return;
    } else $('ring-hero').style.visibility = '';

    heroRing.draw({ cx, cy, r, ax, ay, az: 0, flow: 0.6 + t * 0.22 + pos * 3.2, fill });
  }

  /* ==========================================================
     Entwurf
     ========================================================== */
  const E = window.JDEntwurf, screen = $('screen'), frame = $('frame'), firma = $('firma');
  const state = { branche: 'handwerk', farbe: 0, name: '' };
  const shownName = () => state.name || E.B[state.branche].name;

  function describe() {
    const b = E.B[state.branche];
    screen.setAttribute('aria-label', `Vorschau: Website für ${shownName()}, ${b.label}, Farbwelt ${b.farben[state.farbe].n}`);
    const slug = state.name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    $('frame-url').textContent = (slug || 'ihr-betrieb') + '.de';
  }
  function swatches() {
    const row = document.querySelector('.swatches__row');
    row.replaceChildren(...E.B[state.branche].farben.map((f, i) => {
      const l = document.createElement('label');
      const inp = Object.assign(document.createElement('input'), { type: 'radio', name: 'farbe', value: i, checked: i === state.farbe });
      inp.setAttribute('aria-label', f.n);
      const s = document.createElement('span');
      s.style.cssText = `--a:${f.bg};--b:${f.ink}`;
      l.title = f.n;
      l.append(inp, s);
      return l;
    }));
  }
  $('branchen').addEventListener('change', e => {
    state.branche = e.target.value; state.farbe = 0;
    swatches(); E.show(screen, state, true); describe();
    const chip = e.target.parentElement, row = chip.parentElement;
    row.scrollTo({ left: chip.offsetLeft - row.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: reduced.matches ? 'auto' : 'smooth' });
  });
  $('farben').addEventListener('change', e => { state.farbe = +e.target.value; E.show(screen, state, true); describe(); });
  firma.addEventListener('input', () => { state.name = firma.value.trim().replace(/\s+/g, ' '); E.rename(screen, state); describe(); });
  probe.addEventListener('change', () => count('Entwurf ausprobiert', true));
  firma.addEventListener('keydown', e => { if (e.key === 'Enter') firma.blur(); });
  document.querySelector('.choice--device').addEventListener('change', e => {
    const from = frame.getBoundingClientRect().width;
    frame.classList.toggle('is-phone', e.target.value === 'handy');
    E.show(screen, state, false);
    const to = frame.getBoundingClientRect().width;
    if (!reduced.matches) frame.animate([{ transform: `scaleX(${from / to})`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
  new ResizeObserver(() => { [...screen.children].forEach(E.fit); }).observe(screen);
  swatches(); E.show(screen, state, false); describe();

  /* Entwurf an die Anfrage hängen */
  function attach() {
    const b = E.B[state.branche], c = b.farben[state.farbe];
    $('attach').hidden = false;
    $('attach-title').textContent = shownName();
    $('attach-meta').textContent = `${b.label}, Farbwelt ${c.n}`;
    $('entwurf').disabled = false;
    $('entwurf').value = `${state.name || 'ohne Namen'} / ${b.label} / ${c.n}`;
    E.show($('attach-thumb'), state, false);
  }
  $('attach-remove').addEventListener('click', () => {
    $('attach').hidden = true; $('entwurf').disabled = true; $('entwurf').value = '';
    if (coarse.matches) { $('kontakt-title').tabIndex = -1; $('kontakt-title').focus({ preventScroll: true }); } else $('name').focus();
  });

  /* ==========================================================
     Automatisierung: Mail rein, Vorgang raus
     ========================================================== */
  const mails = [
    {
      from: 'Familie Albers', subject: 'Neues Badezimmer', kind: 'Neue Anfrage',
      text: ['Guten Tag, wir möchten unser ', ['Leistung', 'Bad komplett erneuern'], ', es hat ungefähr ', ['Größe', '9 Quadratmeter'], '. Schön wäre ein Start ', ['Zeitraum', 'im März'], '. Am besten erreichen Sie mich unter ', ['Telefon', '040 66969 123'], '. Viele Grüße, Karin Albers'],
      steps: ['In der Kundenliste angelegt', 'Zwei Termine für die Besichtigung reserviert'],
      draft: 'Guten Tag Frau Albers, danke für Ihre Anfrage. Passt Ihnen Dienstag um 10 Uhr oder Donnerstag um 16 Uhr für eine Besichtigung?'
    },
    {
      from: 'Hotel Seeblick', subject: 'Heizung ausgefallen!', kind: 'Dringend: Störung',
      text: ['Hallo, bei uns ist seit heute früh ', ['Problem', 'die Heizung kalt'], ', betroffen ist ', ['Ort', 'der ganze Westflügel'], '. Wir haben ', ['Dringlichkeit', 'heute Abend Gäste'], '. Bitte sofort melden: ', ['Telefon', '040 66969 456'], '. Danke, M. Petersen, Hotel Seeblick'],
      steps: ['Als Notfall erkannt und nach oben sortiert', 'Bereitschaft per SMS benachrichtigt'],
      draft: 'Hallo, Ihre Störung ist bei uns angekommen. Unser Bereitschaftsdienst ruft Sie in den nächsten Minuten an.'
    },
    {
      from: 'Jonas Meier', subject: 'Kurze Frage', kind: 'Standardfrage',
      text: ['Moin, ich wollte fragen, ', ['Thema', 'ob Sie samstags geöffnet haben'], ' und ob man ', ['Zusatzfrage', 'vor der Tür parken'], ' kann. Ich käme ', ['Zeitraum', 'dieses Wochenende'], ' vorbei, ', ['Anlass', 'nur zum Gucken'], '. Gruß, Jonas'],
      steps: ['Passende Antwort in Ihren Unterlagen gefunden', 'Kein weiterer Vorgang nötig'],
      draft: 'Moin Herr Meier, samstags sind wir von 9 bis 13 Uhr da. Parkplätze finden Sie direkt vor dem Haus. Bis dann!'
    }
  ];
  const flowStage = $('flow-stage'), record = $('record'), tabs = $('inbox-tabs');
  let run = 0;

  mails.forEach((m, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<b></b><span></span>';
    b.firstChild.textContent = m.from; b.lastChild.textContent = m.subject;
    b.addEventListener('click', () => play(i));
    tabs.append(b);
  });

  function setMail(i) {
    const m = mails[i];
    [...tabs.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    const h = document.createElement('h3'); h.textContent = m.subject;
    const f = document.createElement('p'); f.className = 'mail__from'; f.textContent = 'Von ' + m.from;
    const p = document.createElement('p');
    m.text.forEach(t => {
      if (typeof t === 'string') return p.append(t);
      const k = document.createElement('mark'); k.textContent = t[1]; p.append(k);
    });
    $('mail').replaceChildren(h, f, p);
    $('record-kind').textContent = m.kind;
    $('record-kind').classList.add('is-off');
    $('record-fields').replaceChildren(...m.text.filter(Array.isArray).map(([k, v]) => {
      const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'), s = document.createElement('span');
      dt.textContent = k; s.textContent = v; s.className = 'is-off'; dd.append(s); d.append(dt, dd);
      return d;
    }));
    $('record-steps').replaceChildren(...m.steps.map(s => {
      const li = document.createElement('li'); li.textContent = s; li.className = 'is-off'; return li;
    }));
    $('draft-text').textContent = m.draft;
    $('record-draft').classList.add('is-off');
    const ok = $('draft-ok'); ok.disabled = false; ok.textContent = 'Antwort freigeben';
  }

  function reveal(el, from = 'translateY(10px)') {
    el.classList.remove('is-off');
    if (!reduced.matches) el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  async function play(i) {
    const me = ++run;
    flowStage.querySelectorAll('.flyer').forEach(f => f.remove());
    setMail(i);
    const marks = [...$('mail').querySelectorAll('mark')];
    const slots = [...$('record-fields').querySelectorAll('dd span')];
    const quick = reduced.matches;
    if (!quick) await wait(550);
    if (me !== run) return;
    reveal($('record-kind'));
    for (let k = 0; k < marks.length; k++) {
      if (!quick) await wait(380);
      if (me !== run) return;
      marks[k].classList.add('on');
      if (quick) { slots[k].classList.remove('is-off'); continue; }
      /* Der markierte Satzteil fliegt aus der Mail in sein Feld */
      const base = flowStage.getBoundingClientRect(), a = marks[k].getClientRects()[0], b = slots[k].getBoundingClientRect();
      const fly = document.createElement('span');
      fly.className = 'flyer'; fly.textContent = marks[k].textContent;
      flowStage.append(fly);
      /* umbrochene Stellen beginnen am rechten Rand: im Bild halten */
      const x0 = Math.min(a.left - base.left, base.width - fly.offsetWidth), y0 = a.top - base.top, x1 = Math.min(b.left - base.left, base.width - fly.offsetWidth), y1 = b.top - base.top;
      const lift = Math.min(70, Math.abs(x1 - x0) * 0.12 + 14);
      fly.animate([
        { transform: `translate(${x0}px, ${y0}px)`, color: '#0A0A0A' },
        { transform: `translate(${(x0 + x1) / 2}px, ${(y0 + y1) / 2 - lift}px) scale(1.06)`, color: '#0A0A0A', offset: .5 },
        { transform: `translate(${x1}px, ${y1}px)`, color: '#0A0A0A' }
      ], { duration: 620, easing: 'cubic-bezier(.6,0,.25,1)', fill: 'forwards' }).finished.then(() => {
        fly.remove();
        if (me === run) slots[k].classList.remove('is-off');
      }).catch(() => {});
    }
    if (!quick) await wait(850);
    for (const li of $('record-steps').children) {
      if (me !== run) return;
      reveal(li);
      if (!quick) await wait(420);
    }
    if (me !== run) return;
    reveal($('record-draft'));
    $('flow-live').textContent = `${mails[i].kind}. ${mails[i].steps.join('. ')}. Antwortentwurf wartet auf Freigabe.`;
  }
  $('draft-ok').addEventListener('click', e => {
    e.currentTarget.textContent = 'Antwort verschickt';
    e.currentTarget.disabled = true;
    $('flow-live').textContent = 'Antwort verschickt.';
  });
  setMail(0);
  const flowSeen = new IntersectionObserver(es => {
    if (es[0].isIntersecting) { flowSeen.disconnect(); if (!run) play(0); }
  }, { threshold: 0.35 });
  /* Untereinander: erst starten, wenn auch das Ziel der Daten im Bild ist */
  flowSeen.observe(innerWidth <= 900 ? record : flowStage);

  /* ==========================================================
     Vorgehen: der Ring schließt sich über vier Phasen
     ========================================================== */
  const procCanvas = $('ring-process'), steps = $('process-steps'), nowEl = $('process-now');
  const names = [...steps.children].map(li => li.firstElementChild.textContent);
  const procRing = window.JDRing(procCanvas);
  let fill = 0, phase = 0;
  function drawProcess(now) {
    const b = steps.getBoundingClientRect(), first = steps.firstElementChild.getBoundingClientRect(), last = steps.lastElementChild.getBoundingClientRect();
    const mid = innerWidth <= 900 ? innerHeight * 0.68 : innerHeight * 0.5;
    if (b.bottom < -innerHeight || b.top > innerHeight * 2) return;
    const goal = clamp((mid - first.top) / Math.max(1, last.top + last.height * 0.62 - first.top));
    fill += (goal - fill) * (reduced.matches ? 1 : ease(0.12));
    const n = clamp(Math.floor((mid - first.top) / first.height), 0, names.length - 1);
    if (n !== phase) {
      phase = n; nowEl.textContent = names[n];
      if (!reduced.matches) nowEl.animate([{ opacity: 0, transform: 'translateY(.5em)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    if (!procRing) return;
    const w = procRing.w, h = procRing.h, t = reduced.matches ? 0 : now / 1000;
    procRing.draw({ cx: w / 2, cy: h / 2, r: Math.min(w, h) * (innerWidth <= 900 ? 0.335 : 0.375), ax: -0.12, ay: 0.16, flow: 0.4 + t * 0.12, fill: fill > 0.997 ? 1 : Math.max(0.012, fill), ghost: 1 });
  }

  /* ==========================================================
     Kontakt: der geschlossene Ring
     ========================================================== */
  const contactCanvas = $('ring-contact');
  const contactRing = window.JDRing(contactCanvas);
  function drawContact(now) {
    if (!contactRing) return;
    const w = contactRing.w, h = contactRing.h, narrow = w <= 900, t = reduced.matches ? 0 : now / 1000;
    contactRing.draw({
      cx: narrow ? w * 0.3 : w * 0.2, cy: narrow ? h - w * 0.02 : h * 1.0, r: narrow ? w * 0.42 : Math.min(w * 0.27, h * 0.5),
      ax: -0.5 + ty * 0.1, ay: 0.35 + tx * 0.15, flow: t * 0.15, tone: 1
    });
  }

  /* ==========================================================
     Eine Schleife für alles, gezeichnet wird nur Sichtbares
     ========================================================== */
  const visible = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
  [stage, $('vorgehen'), $('kontakt')].forEach(x => io.observe(x));
  let last = 0;
  function frameLoop(now) {
    dt = Math.min(100, now - last); last = now;
    if (visible.has('stage') || dirty) drawHero(now);
    if (visible.has('vorgehen')) drawProcess(now);
    if (visible.has('kontakt')) drawContact(now);
    dirty = false;
    requestAnimationFrame(frameLoop);
  }
  function sizeAll() {
    layout();
    [procRing, contactRing].forEach(r => r && r.resize());
  }
  addEventListener('resize', sizeAll);
  new ResizeObserver(() => contactRing && contactRing.resize()).observe($('kontakt'));
  reduced.addEventListener('change', sizeAll);
  sizeAll();
  pos = pinned ? progress() : 0;
  requestAnimationFrame(frameLoop);
  document.fonts.ready.then(sizeAll);
  if (location.hash.length > 1 && $(location.hash.slice(1))) requestAnimationFrame(() => $(location.hash.slice(1)).scrollIntoView());

  /* ==========================================================
     Formular
     ========================================================== */
  const form = $('kontakt-form'), status = $('form-status'), submit = $('submit');
  const problems = {
    contact_format: 'Bitte prüfen Sie E-Mail-Adresse oder Telefonnummer.',
    missing_fields: 'Bitte füllen Sie alle Felder aus.',
    too_long: 'Der Text ist zu lang. Bitte kürzen Sie ihn etwas.'
  };
  /* Ausweg, falls der Server nicht antwortet: dieselbe Nachricht als fertige E-Mail */
  function mailLink(text) {
    const a = document.createElement('a');
    a.className = 'link';
    a.textContent = 'Als E\u2011Mail senden';
    a.href = 'mailto:peter@jacobdigital.de?subject=' + encodeURIComponent('Anfrage über jacobdigital.de') + '&body=' + encodeURIComponent(text.slice(0, 1500));
    return a;
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (submit.disabled) return;
    const d = Object.fromEntries(new FormData(form));
    const nachricht = d.nachricht + (d.entwurf ? '\n\nAngehängter Entwurf: ' + d.entwurf : '');
    const kontakt = $('kontakt-weg');
    submit.disabled = true; submit.textContent = 'Wird gesendet';
    status.textContent = ''; kontakt.removeAttribute('aria-invalid');
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
    let error = '';
    try {
      const res = await fetch(form.action, {
        method: 'POST', signal: stop.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: d.name, kontakt: d.kontakt, nachricht, seite: location.pathname, website: d.website })
      });
      /* Angekommen ist die Anfrage nur bei {"ok":true}: n8n antwortet auch bei Fehlern mit 200 */
      const answer = await res.json().catch(() => null) || {};
      if (res.ok && answer.ok === true) {
        form.classList.add('is-sent');
        count('Anfrage gesendet');
        status.textContent = 'Ihre Nachricht ist angekommen. Ich melde mich in der Regel innerhalb von 24 Stunden.';
        return;
      }
      error = answer.error || '';
    } catch (err) { /* Netz weg oder Zeit abgelaufen: Meldung folgt unten */ }
    finally { clearTimeout(timer); }

    submit.disabled = false; submit.textContent = 'Nachricht senden';
    if (problems[error]) {
      status.textContent = problems[error];
      if (error === 'contact_format') { kontakt.setAttribute('aria-invalid', 'true'); kontakt.focus(); }
      return;
    }
    status.append(error === 'rate_limit'
      ? 'Von Ihrem Anschluss kamen gerade mehrere Anfragen. Versuchen Sie es in einer Stunde noch einmal oder schreiben Sie mir direkt: '
      : 'Das Senden hat nicht geklappt. Ihr Text ist noch da. Schicken Sie ihn mir direkt an peter@jacobdigital.de: ',
      mailLink(`${nachricht}\n\n${d.name}\n${d.kontakt}`));
  });
})();
