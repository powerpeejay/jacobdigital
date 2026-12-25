/* basis.js — was alle Seiten brauchen: Zählung, Menü, Kontaktformular */
window.JD = (function () {
  'use strict';

  const $ = id => document.getElementById(id);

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
     Menü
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

  return { count, menu };
})();
