/**
 * Pohon silsilah interaktif — tata letak dari ATAS ke BAWAH.
 * Leluhur di atas; tiap orang tampil berdampingan dengan pasangannya (dihubungkan ikon hati),
 * anak-anak turun di bawahnya. Mendukung geser, zoom (roda/cubit), buka-tutup cabang, dan fokus.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MAKS_PS = 3;
  const HATI = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>';

  function ukuran() {
    const hp = window.innerWidth < 760;
    return { CW: hp ? 150 : 178, CH: 92, GP: 30, GX: hp ? 18 : 26, GY: 78 };
  }
  function inisial(n) { return Sil.inisial(n); }

  const Pohon = {
    tutup: new Set(), s: 1, tx: 0, ty: 0, pos: {}, unit: {}, onPilih: null, siap: false,

    pasang(wadah, onPilih) {
      this.onPilih = onPilih;
      wadah.innerHTML = '<div class="pohon-viewport" id="pohonVp"><div class="pohon-panggung" id="pohonPg"><svg id="pohonSvg"></svg><div id="pohonSimpul"></div></div></div>';
      this.vp = wadah.querySelector('#pohonVp');
      this.pg = wadah.querySelector('#pohonPg');
      this.svg = wadah.querySelector('#pohonSvg');
      this.lapis = wadah.querySelector('#pohonSimpul');
      this.ikatPeristiwa();
      if (!this.siap) { this.ringkas(3); this.siap = true; }
      this.gambar();
      this.pandangAwal();
    },

    pasanganTampil(p) { return Sil.pasanganDari(p).slice(0, MAKS_PS); },

    /** Urutkan anak: dikelompokkan per pasangan (ibu/ayah), lalu urutan lahir. */
    anakTerurut(p) {
      const ps = this.pasanganTampil(p).map((x) => x.id);
      const idx = (c) => { const o = c.ayah_id === p.id ? c.ibu_id : c.ayah_id; const i = ps.indexOf(o); return i === -1 ? 99 : i; };
      return p.anak.map((id) => Sil.byId[id]).sort((a, b) => idx(a) - idx(b) || Sil.urutkan(a, b));
    },

    // ---------- Tata letak ----------
    hitung() {
      const U = ukuran(), self = this, lebar = {}, pos = {}, unit = {};
      const lebarUnit = (p) => { const n = 1 + this.pasanganTampil(p).length; return n * U.CW + (n - 1) * U.GP; };
      function ukur(p) {
        const anak = self.tutup.has(p.id) ? [] : self.anakTerurut(p);
        let w = 0;
        anak.forEach((c, i) => { w += ukur(c) + (i ? U.GX : 0); });
        lebar[p.id] = Math.max(lebarUnit(p), w);
        return lebar[p.id];
      }
      function tata(p, kiri, kedalaman) {
        const w = lebar[p.id], y = kedalaman * (U.CH + U.GY);
        const anak = self.tutup.has(p.id) ? [] : self.anakTerurut(p);
        let lebarAnak = 0;
        anak.forEach((c, i) => { lebarAnak += lebar[c.id] + (i ? U.GX : 0); });
        let x = kiri + (w - lebarAnak) / 2;
        anak.forEach((c) => { tata(c, x, kedalaman + 1); x += lebar[c.id] + U.GX; });
        const uw = lebarUnit(p), ux = kiri + (w - uw) / 2;
        const ps = self.pasanganTampil(p);
        unit[p.id] = { x: ux, y: y, w: uw, ps: ps.map((s) => s.id), anak: anak.map((c) => c.id) };
        pos[p.id] = { x: ux, y: y };
        ps.forEach((s, i) => { pos[p.id + '|' + s.id] = { x: ux + (i + 1) * (U.CW + U.GP), y: y, id: s.id }; });
      }
      if (Sil.akar) { ukur(Sil.akar); tata(Sil.akar, 0, 0); }
      this.pos = pos; this.unit = unit; this.U = U;
      this.batas = { w: Sil.akar ? lebar[Sil.akar.id] : 400, h: Object.values(pos).reduce((m, q) => Math.max(m, q.y + U.CH), 0) };
    },

    kartu(p, x, y, kunci, opsi) {
      const U = this.U;
      const foto = p.foto_url ? '<img src="' + esc(p.foto_url) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : esc(inisial(p.nama));
      const tahun = p.tgl_lahir ? String(p.tgl_lahir).slice(0, 4) : '';
      const ket = opsi.pasangan
        ? (p.jk === 'P' ? 'Istri' : 'Suami') + (tahun ? ' · ' + tahun : '')
        : 'Generasi ' + p.gen + (tahun ? ' · ' + tahun : '');
      const bawah = [];
      if (p.wafat) bawah.push('<span class="lb wafat">' + (p.jk === 'P' ? 'Almh.' : 'Alm.') + '</span>');
      if (opsi.pasangan && p.darah) bawah.push('<span class="lb">juga keturunan</span>');
      if (p === Sil.akar) bawah.push('<span class="lb emas">Leluhur</span>');
      return '<div class="ko ' + esc(p.jk || '') + (p === Sil.akar ? ' akar' : '') + (opsi.pasangan ? ' ps' : '') + '" data-id="' + esc(p.id) + '" data-kunci="' + esc(kunci) + '" style="left:' + x + 'px;top:' + y + 'px;width:' + U.CW + 'px;height:' + U.CH + 'px" tabindex="0" role="button" aria-label="' + esc(Sil.sebutan(p)) + '">' +
        '<div class="ko-atas"><span class="av ' + esc(p.jk || '') + '">' + foto + '</span><div class="ko-teks"><b>' + esc(p.nama) + '</b><small>' + esc(ket) + '</small></div></div>' +
        '<div class="ko-bawah">' + bawah.join('') + '</div>' + (opsi.tog || '') + '</div>';
    },

    /** Hitung garis penghubung & posisi ikon hati dari tata letak terakhir. */
    jalur() {
      const U = this.U, pos = this.pos, unit = this.unit, byId = Sil.byId, r = 10;
      const garis = [], hati = [];
      Object.keys(unit).forEach(function (id) {
        const u = unit[id];
        u.ps.forEach(function (sid, i) {
          const x1 = u.x + i * (U.CW + U.GP) + U.CW, x2 = x1 + U.GP, ym = u.y + U.CH / 2;
          garis.push({ d: 'M' + x1 + ' ' + ym + ' H' + x2, k: 'g-ps' });
          hati.push({ x: x1 + U.GP / 2, y: ym });
        });
        const bawahUnit = u.y + U.CH;
        u.anak.forEach(function (cid) {
          const c = byId[cid], cq = pos[cid];
          const lain = c.ayah_id === id ? c.ibu_id : c.ayah_id;
          const i = u.ps.indexOf(lain);
          let sx, sy;
          if (i === 0) { sx = u.x + U.CW + U.GP / 2; sy = u.y + U.CH / 2 + 12; }
          else if (i > 0) { sx = u.x + (i + 1) * (U.CW + U.GP) + U.CW / 2; sy = bawahUnit; }
          else { sx = u.x + U.CW / 2; sy = bawahUnit; }
          const bus = bawahUnit + U.GY / 2 + (i > 0 ? i * 7 : 0);
          const cx = cq.x + U.CW / 2, cy = cq.y;
          if (Math.abs(cx - sx) < 1) { garis.push({ d: 'M' + sx + ' ' + sy + ' V' + cy, k: '' }); return; }
          const arah = cx > sx ? 1 : -1, rr = Math.min(r, Math.abs(cx - sx) / 2);
          garis.push({ k: i > 0 ? 'g-ibu2' : '', d: 'M' + sx + ' ' + sy + ' V' + (bus - rr) + ' Q' + sx + ' ' + bus + ' ' + (sx + arah * rr) + ' ' + bus +
            ' H' + (cx - arah * rr) + ' Q' + cx + ' ' + bus + ' ' + cx + ' ' + (bus + rr) + ' V' + cy });
        });
      });
      return { garis: garis, hati: hati };
    },

    gambar() {
      this.hitung();
      const pos = this.pos, unit = this.unit, byId = Sil.byId, self = this;
      const j = this.jalur();
      let simpul = j.hati.map(function (h) { return '<span class="hati" style="left:' + h.x + 'px;top:' + h.y + 'px">' + HATI + '</span>'; }).join('');
      Object.keys(unit).forEach(function (id) {
        const p = byId[id], u = unit[id], tertutup = self.tutup.has(id);
        const tog = p.anak.length ? '<button class="tog" data-tog="' + esc(id) + '" aria-label="' + (tertutup ? 'Buka' : 'Tutup') + ' ' + p.anak.length + ' anak">' +
          (tertutup ? '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' + p.anak.length + ' anak' : '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>') + '</button>' : '';
        simpul += self.kartu(p, pos[id].x, pos[id].y, id, { tog: tog });
        u.ps.forEach(function (sid) { const q = pos[id + '|' + sid]; simpul += self.kartu(byId[sid], q.x, q.y, id + '|' + sid, { pasangan: true }); });
      });
      this.svg.setAttribute('width', this.batas.w + 40); this.svg.setAttribute('height', this.batas.h + 40);
      this.svg.innerHTML = j.garis.map(function (g) { return '<path' + (g.k ? ' class="' + g.k + '"' : '') + ' d="' + g.d + '"/>'; }).join('');
      this.lapis.innerHTML = simpul;
      this.transform();
    },

    transform() { this.pg.style.transform = 'translate(' + this.tx + 'px,' + this.ty + 'px) scale(' + this.s + ')'; },

    // ---------- Kendali ----------
    zoomDi(f, cx, cy) {
      const s2 = Math.min(2, Math.max(0.15, this.s * f));
      this.tx = cx - (cx - this.tx) * (s2 / this.s);
      this.ty = cy - (cy - this.ty) * (s2 / this.s);
      this.s = s2; this.transform();
    },
    zoom(f) { const r = this.vp.getBoundingClientRect(); this.animasi(); this.zoomDi(f, r.width / 2, r.height / 2); },
    animasi() { this.pg.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)'; clearTimeout(this._an); this._an = setTimeout(() => { this.pg.style.transition = ''; }, 300); },
    /** Jarak aman di atas (di bawah kepala & bilah pencarian). */
    atas() { const el = document.querySelector('.pohon-atas'); return el ? el.getBoundingClientRect().bottom - (this.vp ? this.vp.getBoundingClientRect().top : 0) + 30 : 110; },
    bawah() { const el = document.querySelector('.navbawah'); return el && getComputedStyle(el).display !== 'none' ? el.offsetHeight : 0; },
    pasPandang() {
      const r = this.vp.getBoundingClientRect(), b = this.batas, atas = this.atas(), pad = 24;
      const tinggi = r.height - atas - pad - this.bawah();
      const s = Math.max(0.15, Math.min(1, (r.width - pad * 2 - 70) / b.w, tinggi / b.h));
      this.s = s;
      this.tx = (r.width - b.w * s) / 2;
      this.ty = atas + Math.max(0, (tinggi - b.h * s) / 2);
      this.animasi(); this.transform();
    },
    /** Tampilan awal: ukuran nyaman dibaca, leluhur di tengah atas. */
    pandangAwal() {
      const r = this.vp.getBoundingClientRect(), b = this.batas, atas = this.atas();
      const pas = (r.width - 90) / b.w;
      this.s = Math.max(r.width < 760 ? 0.72 : 0.9, Math.min(1, pas));
      const u = this.unit[Sil.akar.id];
      this.tx = r.width / 2 - (u.x + u.w / 2) * this.s;
      if (b.w * this.s <= r.width - 90) this.tx = (r.width - b.w * this.s) / 2;
      this.ty = atas;
      this.transform();
    },
    ringkas(sampaiGen) {
      this.tutup.clear();
      Sil.daftar.forEach((p) => { if (p.darah && p.anak.length && p.gen >= sampaiGen) this.tutup.add(p.id); });
    },
    bukaSemua() { this.tutup.clear(); this.gambar(); this.pasPandang(); },
    tutupSemua() { this.ringkas(3); this.gambar(); this.pandangAwal(); },
    alih(id) {
      const q = this.pos[id], sebelum = q ? { x: q.x, y: q.y } : null;
      if (this.tutup.has(id)) this.tutup.delete(id); else this.tutup.add(id);
      this.gambar();
      // jaga agar kartu yang diklik tetap di tempat yang sama di layar
      const sesudah = this.pos[id];
      if (sebelum && sesudah) { this.tx -= (sesudah.x - sebelum.x) * this.s; this.ty -= (sesudah.y - sebelum.y) * this.s; this.transform(); }
    },

    fokus(id) {
      let p = Sil.get(id); if (!p) return false;
      let kunci = id;
      if (!p.darah && p.pasanganDarah) { kunci = p.pasanganDarah + '|' + p.id; p = Sil.get(p.pasanganDarah); }
      if (!p.darah) return false;
      let n = p.ortuDarah ? Sil.get(p.ortuDarah) : null;
      while (n) { this.tutup.delete(n.id); n = n.ortuDarah ? Sil.get(n.ortuDarah) : null; }
      this.gambar();
      const q = this.pos[kunci] || this.pos[p.id], r = this.vp.getBoundingClientRect();
      if (!q) return false;
      this.s = Math.max(this.s, 0.9);
      this.tx = r.width / 2 - (q.x + this.U.CW / 2) * this.s;
      this.ty = r.height / 2 - (q.y + this.U.CH / 2) * this.s;
      this.animasi(); this.transform();
      const el = this.lapis.querySelector('[data-kunci="' + CSS.escape(q === this.pos[kunci] ? kunci : p.id) + '"]');
      if (el) { el.classList.remove('sorot'); void el.offsetWidth; el.classList.add('sorot'); }
      return true;
    },

    ikatPeristiwa() {
      const vp = this.vp, self = this;
      const jari = new Map();
      let awal = null, cubit = null, gerak = 0;
      vp.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.tog')) return;
        jari.set(e.pointerId, { x: e.clientX, y: e.clientY });
        gerak = 0;
        if (jari.size === 1) awal = { x: e.clientX, y: e.clientY, tx: self.tx, ty: self.ty };
        if (jari.size === 2) { const [a, b] = [...jari.values()]; cubit = { d: Math.hypot(a.x - b.x, a.y - b.y), s: self.s }; }
      });
      vp.addEventListener('pointermove', function (e) {
        if (!jari.has(e.pointerId)) return;
        jari.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (jari.size === 2 && cubit) {
          const [a, b] = [...jari.values()], r = vp.getBoundingClientRect();
          self.zoomDi((cubit.s * Math.hypot(a.x - b.x, a.y - b.y) / cubit.d) / self.s, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
          gerak = 99;
          try { vp.setPointerCapture(e.pointerId); } catch (x) {}
        } else if (awal) {
          const dx = e.clientX - awal.x, dy = e.clientY - awal.y;
          gerak = Math.max(gerak, Math.abs(dx) + Math.abs(dy));
          if (gerak > 4) {
            if (!vp.classList.contains('geser')) { vp.classList.add('geser'); try { vp.setPointerCapture(e.pointerId); } catch (x) {} }
            self.tx = awal.tx + dx; self.ty = awal.ty + dy; self.transform();
          }
        }
      });
      const lepas = function (e) {
        jari.delete(e.pointerId);
        if (jari.size < 2) cubit = null;
        if (jari.size === 1) { const [a] = [...jari.values()]; awal = { x: a.x, y: a.y, tx: self.tx, ty: self.ty }; }
        if (!jari.size) { awal = null; vp.classList.remove('geser'); }
      };
      vp.addEventListener('pointerup', lepas);
      vp.addEventListener('pointercancel', lepas);
      vp.addEventListener('wheel', function (e) {
        e.preventDefault();
        const r = vp.getBoundingClientRect();
        if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 40 && !e.shiftKey && e.deltaMode === 0 && Math.abs(e.deltaX) < 1) {
          self.zoomDi(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX - r.left, e.clientY - r.top);
        } else { self.tx -= e.deltaX; self.ty -= e.deltaY; self.transform(); }
      }, { passive: false });
      vp.addEventListener('click', function (e) {
        const t = e.target.closest('[data-tog]');
        if (t) { e.stopPropagation(); self.alih(t.getAttribute('data-tog')); return; }
        if (gerak > 4) return;
        const s = e.target.closest('[data-id]');
        if (s && self.onPilih) self.onPilih(s.getAttribute('data-id'));
      });
      vp.addEventListener('keydown', function (e) {
        const s = e.target.closest('[data-id]');
        if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); self.onPilih && self.onPilih(s.getAttribute('data-id')); }
      });
    }
  };

  window.Pohon = Pohon;
})();
