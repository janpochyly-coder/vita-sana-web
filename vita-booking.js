/* Verejný rezervačný modul pre Vita Sana.
   Použitie:  VitaBooking.mount('booking')  (id kontajnera)
   Načíta nadchádzajúce hodiny z databázy a umožní objednať sa. */
window.VitaBooking = (function () {
  var TZ = 'Europe/Bratislava';
  var container;

  function esc(s) {
    return (s == null ? '' : String(s)).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDay(iso) {
    return new Date(iso).toLocaleDateString('sk-SK', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
  }
  function fmtTime(iso) {
    return new Date(iso).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
  }
  function dayKey(iso) {
    return new Date(iso).toLocaleDateString('sv-SE', { timeZone: TZ }); // YYYY-MM-DD
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  function spotsLabel(v) {
    if (v <= 0) return '<span class="text-terra-700 font-medium">Obsadené</span>';
    if (v <= 2) return '<span class="text-terra-600 font-medium">Posledné ' + v + ' ' + (v === 1 ? 'miesto' : 'miesta') + '</span>';
    return '<span class="text-sage-600">Voľných miest: ' + v + '</span>';
  }

  function cardHTML(r) {
    var full = r.volne <= 0;
    return '' +
      '<div class="rounded-2xl border border-sage-100 bg-white p-5" data-card="' + r.id + '">' +
        '<div class="flex items-start justify-between gap-3">' +
          '<div>' +
            '<p class="font-serif text-xl text-sage-800">' + esc(r.nazov) + '</p>' +
            '<p class="mt-1 text-sm text-sage-600"><i class="fa-regular fa-clock mr-1"></i>' + fmtTime(r.zaciatok) + ' · ' + r.trvanie_min + ' min</p>' +
          '</div>' +
          '<span class="text-xs whitespace-nowrap pt-1">' + spotsLabel(r.volne) + '</span>' +
        '</div>' +
        (r.poznamka ? '<p class="mt-3 text-sm text-sage-700 font-light">' + esc(r.poznamka) + '</p>' : '') +
        '<button data-book="' + r.id + '" ' + (full ? 'disabled' : '') + ' ' +
          'class="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full ' +
          (full ? 'bg-sage-100 text-sage-400 cursor-not-allowed' : 'bg-terra-600 hover:bg-terra-700 text-sand-50') +
          ' px-6 py-3 text-[12px] uppercase tracking-[.16em] transition">' +
          (full ? 'Obsadené' : '<i class="fa-regular fa-calendar-check"></i> Rezervovať') +
        '</button>' +
        '<div data-form="' + r.id + '" class="hidden mt-4 border-t border-sage-100 pt-4"></div>' +
      '</div>';
  }

  function formHTML(id) {
    return '' +
      '<form data-submit="' + id + '" class="grid gap-3">' +
        '<input name="meno" required placeholder="Meno a priezvisko*" autocomplete="name" ' +
          'class="rounded-xl border border-sage-200 bg-white px-4 py-3 text-sm text-sage-800 focus:border-terra-500 focus:outline-none">' +
        '<input name="email" type="email" placeholder="E-mail" autocomplete="email" ' +
          'class="rounded-xl border border-sage-200 bg-white px-4 py-3 text-sm text-sage-800 focus:border-terra-500 focus:outline-none">' +
        '<input name="telefon" placeholder="Telefón" autocomplete="tel" ' +
          'class="rounded-xl border border-sage-200 bg-white px-4 py-3 text-sm text-sage-800 focus:border-terra-500 focus:outline-none">' +
        '<p class="text-xs text-sage-500 -mt-1">Vyplňte e-mail alebo telefón, aby sme vás vedeli kontaktovať.</p>' +
        '<div class="flex gap-2">' +
          '<button type="submit" class="flex-1 rounded-full bg-terra-600 hover:bg-terra-700 text-sand-50 px-5 py-3 text-[12px] uppercase tracking-[.16em] transition">Potvrdiť rezerváciu</button>' +
          '<button type="button" data-cancel="' + id + '" class="rounded-full border border-sage-200 text-sage-600 px-5 py-3 text-[12px] uppercase tracking-[.14em] hover:bg-sage-50 transition">Späť</button>' +
        '</div>' +
        '<p data-msg="' + id + '" class="text-sm"></p>' +
      '</form>';
  }

  function render(rows) {
    if (!rows.length) { container.innerHTML = emptyHTML(); return; }
    var groups = {};
    rows.forEach(function (r) { (groups[dayKey(r.zaciatok)] = groups[dayKey(r.zaciatok)] || []).push(r); });
    var html = '';
    Object.keys(groups).sort().forEach(function (k) {
      var list = groups[k];
      html += '<div class="mb-9">' +
        '<h3 class="font-serif text-2xl text-sage-800 mb-4">' + cap(fmtDay(list[0].zaciatok)) + '</h3>' +
        '<div class="grid gap-4 sm:grid-cols-2">' + list.map(cardHTML).join('') + '</div>' +
      '</div>';
    });
    container.innerHTML = html;
  }

  async function load() {
    if (!window.sb) { container.innerHTML = errorHTML(); return; }
    container.innerHTML = loadingHTML();
    var res = await window.sb.rpc('verejne_hodiny');
    if (res.error) { console.error(res.error); container.innerHTML = errorHTML(); return; }
    render(res.data || []);
  }

  function openForm(id) {
    var box = container.querySelector('[data-form="' + id + '"]');
    if (!box) return;
    container.querySelectorAll('[data-form]').forEach(function (b) {
      if (b !== box) { b.classList.add('hidden'); b.innerHTML = ''; }
    });
    var btn = container.querySelector('[data-book="' + id + '"]');
    if (btn) btn.classList.add('hidden');
    box.innerHTML = formHTML(id);
    box.classList.remove('hidden');
    var mn = box.querySelector('input[name=meno]');
    if (mn) mn.focus();
  }
  function closeForm(id) {
    var box = container.querySelector('[data-form="' + id + '"]');
    if (box) { box.classList.add('hidden'); box.innerHTML = ''; }
    var btn = container.querySelector('[data-book="' + id + '"]');
    if (btn) btn.classList.remove('hidden');
  }

  function onClick(e) {
    var book = e.target.closest('[data-book]');
    if (book) { openForm(book.getAttribute('data-book')); return; }
    var cancel = e.target.closest('[data-cancel]');
    if (cancel) { closeForm(cancel.getAttribute('data-cancel')); return; }
  }

  async function onSubmit(e) {
    var form = e.target.closest('[data-submit]');
    if (!form) return;
    e.preventDefault();
    var id = form.getAttribute('data-submit');
    var msg = container.querySelector('[data-msg="' + id + '"]');
    var meno = (form.meno.value || '').trim();
    var email = (form.email.value || '').trim();
    var telefon = (form.telefon.value || '').trim();
    function err(t) { msg.className = 'text-sm text-terra-700'; msg.textContent = t; }
    if (!meno) { err('Zadajte, prosím, meno.'); return; }
    if (!email && !telefon) { err('Zadajte e-mail alebo telefón.'); return; }

    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Odosielam…';
    var res = await window.sb.rpc('objednaj', {
      p_hodina: id, p_meno: meno, p_email: email, p_telefon: telefon, p_poznamka: null
    });
    if (res.error) {
      console.error(res.error);
      err('Nastala chyba, skúste znova.');
      btn.disabled = false; btn.textContent = 'Potvrdiť rezerváciu';
      return;
    }
    var data = res.data || {};
    if (!data.ok) {
      err(data.chyba || 'Rezerváciu sa nepodarilo dokončiť.');
      btn.disabled = false; btn.textContent = 'Potvrdiť rezerváciu';
      if (data.chyba && /pln|zru|nie je mož/i.test(data.chyba)) { setTimeout(load, 900); }
      return;
    }
    var card = container.querySelector('[data-card="' + id + '"]');
    if (card) {
      card.innerHTML =
        '<div class="text-center py-5">' +
          '<span class="grid place-items-center w-12 h-12 mx-auto rounded-full bg-sage-600 text-sand-50 text-lg"><i class="fa-solid fa-check"></i></span>' +
          '<p class="mt-3 font-serif text-xl text-sage-800">Rezervácia potvrdená</p>' +
          '<p class="mt-1 text-sm text-sage-600 font-light">Ďakujeme, ' + esc(meno) + '. Tešíme sa na vás v štúdiu!</p>' +
        '</div>';
    }
  }

  function loadingHTML() {
    return '<div class="py-14 text-center text-sage-500"><i class="fa-solid fa-spinner fa-spin text-2xl"></i><p class="mt-3 text-sm">Načítavam termíny…</p></div>';
  }
  function emptyHTML() {
    return '<div class="py-14 text-center">' +
      '<span class="grid place-items-center w-14 h-14 mx-auto rounded-full bg-sage-100 text-sage-500 text-xl"><i class="fa-regular fa-calendar"></i></span>' +
      '<p class="mt-4 font-serif text-2xl text-sage-800">Momentálne nie sú vypísané žiadne termíny</p>' +
      '<p class="mt-2 text-sm text-sage-600 font-light">Ozvite sa nám telefonicky alebo na Instagrame a radi vám poradíme.</p>' +
    '</div>';
  }
  function errorHTML() {
    return '<div class="py-14 text-center text-terra-700"><i class="fa-solid fa-triangle-exclamation text-2xl"></i>' +
      '<p class="mt-3 text-sm">Termíny sa nepodarilo načítať. Skúste, prosím, obnoviť stránku.</p></div>';
  }

  function mount(el) {
    container = typeof el === 'string' ? document.getElementById(el) : el;
    if (!container) return;
    if (container.dataset.vbMounted) { load(); return; }
    container.dataset.vbMounted = '1';
    container.addEventListener('click', onClick);
    container.addEventListener('submit', onSubmit);
    load();
  }

  return { mount: mount, reload: load };
})();
