/**
 * KIEM — daftar pilihan (dropdown) bergaya situs, pengganti daftar bawaan Windows.
 * Elemen <select> asli tetap dipakai (nilai, event "change", tata letak, aksesibilitas);
 * yang diganti hanya daftar yang muncul saat diklik. Di layar sentuh, pemilih bawaan ponsel tetap dipakai.
 */
(function () {
  'use strict';
  const K = window.KIEM || {};
  const esc = K.esc || ((s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const CENTANG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  let jenisPointer = 'mouse', buka = null, idSeri = 0, ketik = '', ketikT = 0;

  const layak = (sel) => sel && sel.tagName === 'SELECT' && !sel.multiple && !(sel.size > 1) && !sel.disabled && !sel.hasAttribute('data-asli');

  function tutup(kembaliFokus) {
    if (!buka) return;
    const { sel, pop } = buka;
    pop.remove(); sel.setAttribute('aria-expanded', 'false'); sel.removeAttribute('aria-activedescendant'); sel.classList.remove('pilihan-buka');
    buka = null;
    if (kembaliFokus) sel.focus({ preventScroll: true });
  }
  function aktifkan(i, gulir) {
    if (!buka) return;
    const opsi = buka.opsi;
    if (!opsi.length) return;
    i = Math.max(0, Math.min(opsi.length - 1, i));
    buka.aktif = i;
    opsi.forEach((o, k) => o.classList.toggle('aktif', k === i));
    buka.sel.setAttribute('aria-activedescendant', opsi[i].id);
    if (gulir) opsi[i].scrollIntoView({ block: 'nearest' });
  }
  function pilih(i) {
    if (!buka) return;
    const { sel, opsi } = buka, o = opsi[i];
    if (!o) return;
    const lama = sel.value;
    sel.value = o.dataset.nilai;
    tutup(true);
    if (sel.value !== lama) { sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function posisikan() {
    if (!buka) return;
    const { sel, pop } = buka, r = sel.getBoundingClientRect();
    if (!r.width && !r.height) return tutup();
    const lebar = Math.min(Math.max(r.width, 220), innerWidth - 16), tinggiMaks = 300;
    const bawah = innerHeight - r.bottom - 8, atas = r.top - 8;
    const keAtas = bawah < Math.min(tinggiMaks, pop.scrollHeight) && atas > bawah;
    pop.style.width = lebar + 'px';
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - lebar - 8)) + 'px';
    pop.style.maxHeight = Math.max(140, Math.min(tinggiMaks, keAtas ? atas : bawah)) + 'px';
    if (keAtas) { pop.style.top = ''; pop.style.bottom = (innerHeight - r.top + 6) + 'px'; pop.classList.add('ke-atas'); }
    else { pop.style.bottom = ''; pop.style.top = (r.bottom + 6) + 'px'; pop.classList.remove('ke-atas'); }
  }
  function bukaDaftar(sel) {
    if (buka && buka.sel === sel) return tutup(true);
    tutup();
    const id = 'pilihan-' + (++idSeri);
    const pop = document.createElement('div');
    pop.className = 'pilihan-daftar' + (document.body.classList.contains('mode-admin') ? ' terang' : '');
    pop.id = id; pop.setAttribute('role', 'listbox');
    const label = sel.getAttribute('aria-label') || (sel.labels && sel.labels[0] ? sel.labels[0].textContent.trim() : '');
    if (label) pop.setAttribute('aria-label', label);
    let html = '', n = 0;
    Array.from(sel.children).forEach((el) => {
      const satu = (o) => { if (o.hidden) return; const p = o.selected, d = o.disabled;
        html += '<div class="pilihan-opsi' + (p ? ' terpilih' : '') + (d ? ' mati' : '') + '" role="option" id="' + id + '-' + (n++) + '" data-nilai="' + esc(o.value) + '" aria-selected="' + p + '"' + (d ? ' aria-disabled="true"' : '') + '><span>' + esc(o.textContent) + '</span>' + (p ? CENTANG : '') + '</div>'; };
      if (el.tagName === 'OPTGROUP') { html += '<div class="pilihan-grup" role="presentation">' + esc(el.label) + '</div>'; Array.from(el.children).forEach(satu); }
      else satu(el);
    });
    pop.innerHTML = html || '<div class="pilihan-kosong">Tidak ada pilihan</div>';
    document.body.appendChild(pop);
    const opsi = Array.from(pop.querySelectorAll('.pilihan-opsi:not(.mati)'));
    buka = { sel, pop, opsi, aktif: 0 };
    sel.setAttribute('aria-expanded', 'true'); sel.setAttribute('aria-controls', id); sel.classList.add('pilihan-buka');
    posisikan();
    const terpilih = opsi.findIndex((o) => o.classList.contains('terpilih'));
    aktifkan(terpilih > -1 ? terpilih : 0, true);
    pop.addEventListener('mousedown', (e) => e.preventDefault());
    pop.addEventListener('click', (e) => { const o = e.target.closest('.pilihan-opsi:not(.mati)'); if (o) pilih(opsi.indexOf(o)); });
    pop.addEventListener('mousemove', (e) => { const o = e.target.closest('.pilihan-opsi:not(.mati)'); if (o && opsi.indexOf(o) !== buka.aktif) aktifkan(opsi.indexOf(o)); });
  }

  // ---- Delegasi peristiwa: berlaku untuk semua <select>, termasuk yang dibuat belakangan ----
  document.addEventListener('pointerdown', (e) => { jenisPointer = e.pointerType || 'mouse'; }, true);
  document.addEventListener('mousedown', (e) => {
    const sel = e.target.closest && e.target.closest('select');
    if (sel && layak(sel) && jenisPointer !== 'touch' && e.button === 0) { e.preventDefault(); sel.focus({ preventScroll: true }); bukaDaftar(sel); return; }
    if (buka && !buka.pop.contains(e.target)) tutup();
  }, true);
  document.addEventListener('keydown', (e) => {
    const sel = e.target;
    if (buka && sel === buka.sel) {
      const n = buka.opsi.length;
      if (e.key === 'ArrowDown') { e.preventDefault(); aktifkan(buka.aktif + 1, true); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); aktifkan(buka.aktif - 1, true); }
      else if (e.key === 'Home' || e.key === 'PageUp') { e.preventDefault(); aktifkan(0, true); }
      else if (e.key === 'End' || e.key === 'PageDown') { e.preventDefault(); aktifkan(n - 1, true); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pilih(buka.aktif); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tutup(true); }
      else if (e.key === 'Tab') { tutup(); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        clearTimeout(ketikT); ketik += e.key.toLowerCase(); ketikT = setTimeout(() => { ketik = ''; }, 700);
        const i = buka.opsi.findIndex((o) => o.textContent.trim().toLowerCase().indexOf(ketik) === 0);
        if (i > -1) aktifkan(i, true);
      }
      return;
    }
    if (sel && sel.tagName === 'SELECT' && layak(sel) && (e.key === ' ' || e.key === 'Enter' || e.key === 'F4' || (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')))) {
      e.preventDefault(); bukaDaftar(sel);
    }
  }, true);
  window.addEventListener('scroll', (e) => { if (buka && !buka.pop.contains(e.target)) posisikan(); }, true);
  window.addEventListener('resize', () => tutup());
  window.addEventListener('hashchange', () => tutup());
  document.addEventListener('focusout', (e) => { if (buka && e.target === buka.sel) setTimeout(() => { if (buka && document.activeElement !== buka.sel) tutup(); }, 0); });

  window.KIEMPilihan = { tutup };
})();
