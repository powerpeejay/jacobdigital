/* entwurf.js — fünf Beispiel-Websites, live mit dem Firmennamen des Besuchers.
   Läuft komplett im Browser. Der Name wird nur als Text eingesetzt, nie als HTML. */
window.JDEntwurf = (function () {
  'use strict';

  const B = {
    handwerk: {
      label: 'Handwerk', name: 'Tischlerei Brandt', font: 'Bricolage Grotesque',
      farben: [
        { n: 'Signalgelb', bg: '#FFC21A', ink: '#1A1408', on: '#FFC21A' },
        { n: 'Tannengrün', bg: '#17432F', ink: '#E6F2D8', on: '#17432F' },
        { n: 'Ziegelrot',  bg: '#D2452B', ink: '#FFF1EA', on: '#A32E18' }
      ],
      html: `
        <div class="s-top"><b>Meisterbetrieb</b><span>Arbeiten</span><span>Werkstatt</span><em>Angebot anfragen</em></div>
        <div class="s-name" data-name></div>
        <div class="s-main">
          <div class="s-photo"><img src="img/handwerk.webp" srcset="img/handwerk-klein.webp 1000w, img/handwerk.webp 1500w" sizes="(max-width: 900px) 75vw, 60vw" alt="" /></div>
          <div class="s-side"><p class="s-claim">Nach Maß gebaut. Für Jahrzehnte gemacht.</p><p class="s-small">Küchen, Treppen und Möbel aus massivem Holz. Aufmaß und Entwurf sind bei uns inklusive.</p><em>Aufmaß vereinbaren</em></div>
        </div>`
    },
    gastro: {
      label: 'Gastronomie', name: 'Lokal Linde', font: 'Fraunces',
      farben: [
        { n: 'Nachtblau', bg: '#1C2440', ink: '#FFE9D2', on: '#1C2440' },
        { n: 'Aubergine', bg: '#43172F', ink: '#FFDDE4', on: '#43172F' },
        { n: 'Moos',      bg: '#26351B', ink: '#EEF3C8', on: '#26351B' }
      ],
      html: `
        <div class="s-photo"><img src="img/gastro.webp" srcset="img/gastro-klein.webp 1000w, img/gastro.webp 1600w" sizes="(max-width: 900px) 75vw, 60vw" alt="" /></div>
        <div class="s-top"><span>Karte</span><span>Abende</span><span>Anfahrt</span><em>Tisch reservieren</em></div>
        <div class="s-hero"><div class="s-name" data-name></div><p class="s-claim">Abendküche mit dem, was die Region gerade hergibt.</p></div>
        <div class="s-menu">
          <div><b>Heute Abend</b><p>Mittwoch bis Sonntag ab 18 Uhr</p></div>
          <div><b>Bohnen, Mais, Brühe</b><p>14 Euro</p></div>
          <div><b>Saibling, Dill, Gurke</b><p>26 Euro</p></div>
          <div><b>Birne, Haselnuss</b><p>11 Euro</p></div>
        </div>`
    },
    praxis: {
      label: 'Praxis', name: 'Praxis am Park', font: 'Figtree',
      farben: [
        { n: 'Salbei',   bg: '#D5E6D3', ink: '#123524', on: '#FFFFFF' },
        { n: 'Himmel',   bg: '#CFE3F7', ink: '#0F2C4D', on: '#FFFFFF' },
        { n: 'Aprikose', bg: '#FFD9BF', ink: '#4A1F0B', on: '#FFFFFF' }
      ],
      html: `
        <div class="s-left">
          <div class="s-top"><span>Leistungen</span><span>Team</span><span>Sprechzeiten</span></div>
          <div><div class="s-name" data-name></div><p class="s-claim">Hier nimmt sich jemand Zeit für Sie.</p></div>
          <div class="s-book"><b>Nächste freie Termine</b><div><i>Di 9:40</i><i class="on">Mi 14:20</i><i>Do 8:00</i></div><em>Termin buchen</em></div>
        </div>
        <div class="s-photo"><img src="img/praxis.webp" srcset="img/praxis-klein.webp 700w, img/praxis.webp 1000w" sizes="(max-width: 900px) 75vw, 60vw" alt="" /></div>`
    },
    beratung: {
      label: 'Beratung', name: 'Nord & Partner', font: 'Newsreader',
      farben: [
        { n: 'Orange',   bg: '#FF6A2B', ink: '#1C0A02', on: '#FF6A2B' },
        { n: 'Eisblau',  bg: '#B9D3E4', ink: '#0B1F2D', on: '#B9D3E4' },
        { n: 'Flieder',  bg: '#C9B8F2', ink: '#1C1038', on: '#C9B8F2' }
      ],
      html: `
        <div class="s-photo"><img src="img/beratung.webp" alt="" /></div>
        <div class="s-top"><span>Mandate</span><span>Partner</span><span>Standpunkte</span><span>Kontakt</span></div>
        <div class="s-name" data-name></div>
        <p class="s-claim">Klare Entscheidungen in unklaren Lagen.</p>
        <div class="s-cols"><div><b>Nachfolge</b><p>Übergaben, die in der Familie und in den Zahlen aufgehen.</p></div><div><b>Finanzierung</b><p>Gespräche mit Banken, vorbereitet bis zur letzten Seite.</p></div><div><b>Wachstum</b><p>Was Sie als Nächstes tun und was Sie lassen.</p></div></div>`
    },
    handel: {
      label: 'Handel', name: 'Blütezeit', font: 'Syne',
      farben: [
        { n: 'Pink',   bg: '#0B0508', ink: '#FF8FBF', on: '#0B0508' },
        { n: 'Koralle', bg: '#0B0505', ink: '#FF7A5C', on: '#0B0505' },
        { n: 'Flieder', bg: '#08060D', ink: '#CDB4FF', on: '#08060D' }
      ],
      html: `
        <div class="s-photo"><img src="img/handel.webp" srcset="img/handel-klein.webp 1000w, img/handel.webp 1500w" sizes="(max-width: 900px) 75vw, 60vw" alt="" /></div>
        <div class="s-top"><span>Laden</span><span>Abo</span><span>Hochzeiten</span><em>Warenkorb (2)</em></div>
        <div class="s-name" data-name></div>
        <div class="s-shop"><p class="s-claim">Heute früh vom Großmarkt, heute Abend auf Ihrem Tisch.</p>
          <div class="s-item"><b>Strauß der Woche</b><p>34 Euro</p><em>In den Warenkorb</em></div></div>`
    }
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* Name so groß wie möglich setzen: eine Zeile, wenn das groß genug bleibt, sonst Umbruch */
  function fit(site) {
    const el = site.querySelector('.s-name');
    if (!el || !el.clientWidth) return;
    const cs = getComputedStyle(el);
    const max = parseFloat(cs.getPropertyValue('--max')) * site.clientWidth / 100;
    const min = parseFloat(cs.getPropertyValue('--min')) * site.clientWidth / 100;
    const span = el.firstElementChild;
    span.style.whiteSpace = 'nowrap';
    el.style.fontSize = '100px';
    const w = span.getBoundingClientRect().width / (el.getBoundingClientRect().width / el.clientWidth || 1);
    let size = Math.min(max, 100 * el.clientWidth / w * 0.985);
    if (size < min) {
      span.style.whiteSpace = 'normal';
      const longest = Math.max(...span.textContent.split(/[\s-]+/).map(x => x.length));
      const perChar = w / span.textContent.length;
      size = Math.min(min * 1.25, 100 * el.clientWidth / (longest * perChar) * 0.9);
    }
    el.style.fontSize = size + 'px';
  }

  function build(state) {
    const b = B[state.branche], f = b.farben[state.farbe];
    const site = document.createElement('div');
    site.className = 'site site--' + state.branche;
    site.style.cssText = `--bg:${f.bg};--ink:${f.ink};--on:${f.on}`;
    const inner = document.createElement('div');
    inner.className = 'site__in';
    inner.innerHTML = b.html;
    const span = document.createElement('span');
    span.textContent = state.name || b.name;
    inner.querySelector('[data-name]').append(span);
    site.append(inner);
    return site;
  }

  function show(screen, state, wipe) {
    const site = build(state);
    const old = [...screen.children];
    screen.append(site);
    fit(site);
    document.fonts.load(`700 20px "${B[state.branche].font}"`).then(() => fit(site));
    if (wipe && old.length && !reduced.matches) {
      const a = site.animate(
        [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }],
        { duration: 750, easing: 'cubic-bezier(.65,0,.2,1)' });
      a.onfinish = () => old.forEach(o => o.remove());
    } else old.forEach(o => o.remove());
  }

  function rename(screen, state) {
    const site = screen.lastElementChild;
    site.querySelector('[data-name] span').textContent = state.name || B[state.branche].name;
    fit(site);
  }

  return { B, show, rename, fit };
})();
