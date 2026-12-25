/* preise.js — Preisseite: Paketwahl landet als erster Satz in der Nachricht */
(function () {
  'use strict';
  const text = document.getElementById('message');
  let vorschlag = '';
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#kontakt"]');
    if (!a) return;
    window.JD.menu(false);
    /* Eigenen Text nie überschreiben, nur den letzten Vorschlag */
    if (a.dataset.paket && (text.value.trim() === '' || text.value === vorschlag)) {
      vorschlag = `Ich interessiere mich für das Paket ${a.dataset.paket}.\n`;
      text.value = vorschlag;
    }
  });
})();
