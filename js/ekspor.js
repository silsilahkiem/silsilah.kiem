/**
 * KIEM — unduh pohon silsilah sebagai gambar PNG atau cetak / simpan sebagai PDF.
 * Gambar dibangun ulang sebagai SVG mandiri (tanpa huruf web) agar tajam dan bisa dicetak.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TEMA = {
    gelap: { latar: '#07352B', kartu: '#173F33', kartu2: '#12342A', garisKartu: '#3C5E4A', teks: '#F4F5F0', redup: '#A3BBB0', garis: '#B58E1D', ps: '#E0B42A', ibu2: '#C9878F', judul: '#EBD27E', av: '#10261F', akar: '#D9B84C' },
    terang: { latar: '#FFFFFF', kartu: '#FFFFFF', kartu2: '#FAF7EE', garisKartu: '#C9C2A8', teks: '#1C2A22', redup: '#5F6F66', garis: '#A07C14', ps: '#A07C14', ibu2: '#C27A84', judul: '#0F3B2C', av: '#1C2A22', akar: '#A07C14' }
  };
  const WARNA_L = '#84C7DA', WARNA_P = '#EBA6AE';

  function potong(teks, maks) { teks = String(teks || ''); return teks.length > maks ? teks.slice(0, maks - 1) + '…' : teks; }
  function bagiNama(nama, maks) {
    const k = String(nama).split(/\s+/); const b = ['', ''];
    k.forEach((w) => { if (!b[1] && (b[0] + ' ' + w).trim().length <= maks) b[0] = (b[0] + ' ' + w).trim(); else b[1] = (b[1] + ' ' + w).trim(); });
    return [b[0] || potong(nama, maks), b[1] ? potong(b[1], maks) : ''];
  }

  /** Bangun SVG dari tata letak pohon. semua=true → buka semua cabang sementara. */
  function bangunSVG(semua, namaTema) {
    const T = TEMA[namaTema] || TEMA.gelap;
    const simpan = new Set(Pohon.tutup);
    if (semua) Pohon.tutup.clear();
    Pohon.hitung();
    const U = Pohon.U, pos = Pohon.pos, unit = Pohon.unit, b = Pohon.batas, j = Pohon.jalur();
    const tepi = 60, atas = 150, W = Math.ceil(b.w + tepi * 2), H = Math.ceil(b.h + atas + tepi + 40);
    const peng = (window.KIEM && KIEM.S.peng) || {}, st = Sil.statistik();
    const kini = new Date(), bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const sans = "Arial, Helvetica, 'Liberation Sans', sans-serif", serif = "Georgia, 'Times New Roman', serif";
    let o = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="' + sans + '">';
    o += '<rect width="100%" height="100%" fill="' + T.latar + '"/>';
    o += '<text x="' + W / 2 + '" y="64" text-anchor="middle" font-family="' + serif + '" font-size="40" font-weight="700" letter-spacing="6" fill="' + T.judul + '">' + esc(String(peng.nama_situs || 'KIEM').toUpperCase()) + '</text>';
    o += '<text x="' + W / 2 + '" y="98" text-anchor="middle" font-family="' + serif + '" font-size="22" font-style="italic" fill="' + T.teks + '">' + esc(peng.subjudul || 'Silsilah Keluarga') + '</text>';
    o += '<text x="' + W / 2 + '" y="124" text-anchor="middle" font-size="14" fill="' + T.redup + '">' + esc(st.total + ' anggota · ' + st.generasi + ' generasi · diunduh ' + kini.getDate() + ' ' + bln[kini.getMonth()] + ' ' + kini.getFullYear() + (semua ? '' : ' · sebagian cabang diringkas')) + '</text>';
    o += '<g transform="translate(' + tepi + ',' + atas + ')">';
    j.garis.forEach((g) => {
      const warna = g.k === 'g-ps' ? T.ps : g.k === 'g-ibu2' ? T.ibu2 : T.garis;
      o += '<path d="' + g.d + '" fill="none" stroke="' + warna + '" stroke-width="' + (g.k === 'g-ps' ? 2 : 1.6) + '"' + (g.k === 'g-ibu2' ? ' stroke-dasharray="5 4"' : '') + '/>';
    });
    function kartu(p, x, y, pasangan) {
      const akar = p === Sil.akar, warna = p.jk === 'P' ? WARNA_P : WARNA_L;
      const nm = bagiNama((p.wafat ? (p.jk === 'P' ? 'Almh. ' : 'Alm. ') : '') + p.nama, Math.floor((U.CW - 58) / 6.6));
      const th = p.tgl_lahir ? String(p.tgl_lahir).slice(0, 4) : '';
      const ket = (pasangan ? (p.jk === 'P' ? 'Istri' : 'Suami') : 'Generasi ' + p.gen) + (th ? ' · ' + th : '');
      let s = '<g transform="translate(' + x + ',' + y + ')">';
      s += '<rect width="' + U.CW + '" height="' + U.CH + '" rx="14" fill="' + (pasangan ? T.kartu2 : T.kartu) + '" stroke="' + (akar ? T.akar : T.garisKartu) + '" stroke-width="' + (akar ? 2 : 1) + '"/>';
      s += '<rect x="14" y="0" width="' + (U.CW - 28) + '" height="3" rx="1.5" fill="' + warna + '"/>';
      s += '<circle cx="28" cy="30" r="16" fill="' + warna + '"/><text x="28" y="35" text-anchor="middle" font-size="12" font-weight="700" fill="' + T.av + '">' + esc(Sil.inisial(p.nama)) + '</text>';
      s += '<text x="52" y="' + (nm[1] ? 26 : 32) + '" font-size="13" font-weight="700" fill="' + T.teks + '">' + esc(nm[0]) + '</text>';
      if (nm[1]) s += '<text x="52" y="42" font-size="13" font-weight="700" fill="' + T.teks + '">' + esc(nm[1]) + '</text>';
      s += '<text x="14" y="' + (U.CH - 16) + '" font-size="11.5" fill="' + T.redup + '">' + esc(potong(ket, 30)) + '</text>';
      if (akar) s += '<text x="' + (U.CW - 12) + '" y="' + (U.CH - 16) + '" text-anchor="end" font-size="11" font-weight="700" fill="' + T.akar + '">Leluhur</text>';
      return s + '</g>';
    }
    j.hati.forEach((h) => { o += '<circle cx="' + h.x + '" cy="' + h.y + '" r="10" fill="' + T.latar + '" stroke="' + T.ps + '" stroke-width="1.5"/><path transform="translate(' + (h.x - 6) + ',' + (h.y - 6) + ') scale(.5)" fill="' + T.ps + '" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/>'; });
    Object.keys(unit).forEach((id) => {
      const p = Sil.byId[id], u = unit[id];
      o += kartu(p, pos[id].x, pos[id].y, false);
      u.ps.forEach((sid) => { const q = pos[id + '|' + sid]; o += kartu(Sil.byId[sid], q.x, q.y, true); });
      if (!semua && Pohon.tutup.has(id) && p.anak.length) {
        o += '<text x="' + (pos[id].x + U.CW / 2) + '" y="' + (pos[id].y + U.CH + 16) + '" text-anchor="middle" font-size="11" fill="' + T.redup + '">+' + p.anak.length + ' anak (diringkas)</text>';
      }
    });
    o += '</g><text x="' + W / 2 + '" y="' + (H - 22) + '" text-anchor="middle" font-size="12" fill="' + T.redup + '">' + esc((peng.nama_situs || 'KIEM') + ' · ' + location.host) + '</text></svg>';
    // kembalikan keadaan pohon di layar
    Pohon.tutup = simpan;
    if (Pohon.vp && document.body.contains(Pohon.vp)) Pohon.gambar(); else Pohon.hitung();
    return { svg: o, w: W, h: H };
  }

  function unduhPNG(hasil) {
    return new Promise((res, rej) => {
      const skala = Math.max(0.25, Math.min(2, 16000 / hasil.w, 16000 / hasil.h, Math.sqrt(100e6 / (hasil.w * hasil.h))));
      const img = new Image();
      const url = URL.createObjectURL(new Blob([hasil.svg], { type: 'image/svg+xml;charset=utf-8' }));
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = Math.round(hasil.w * skala); c.height = Math.round(hasil.h * skala);
        const ctx = c.getContext('2d'); ctx.scale(skala, skala); ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        c.toBlob((blob) => {
          if (!blob) return rej(new Error('Gambar terlalu besar untuk perangkat ini. Coba pilih "seperti yang tampil".'));
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = 'silsilah-' + String((KIEM.S.peng.nama_situs || 'keluarga')).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
          res();
        }, 'image/png');
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Gagal membuat gambar.')); };
      img.src = url;
    });
  }

  function cetak(hasil) {
    let area = document.getElementById('areaCetak');
    if (!area) { area = document.createElement('div'); area.id = 'areaCetak'; document.body.appendChild(area); }
    area.innerHTML = hasil.svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMin meet" ');
    const s = area.querySelector('svg'); s.removeAttribute('width'); s.removeAttribute('height');
    const gaya = document.createElement('style');
    gaya.id = 'gayaHalamanCetak';
    gaya.textContent = '@page { size: ' + (hasil.w >= hasil.h ? 'landscape' : 'portrait') + '; margin: 8mm; }';
    document.head.appendChild(gaya);
    document.body.classList.add('mencetak');
    const selesai = () => { document.body.classList.remove('mencetak'); area.innerHTML = ''; gaya.remove(); window.removeEventListener('afterprint', selesai); };
    window.addEventListener('afterprint', selesai);
    setTimeout(() => { try { window.print(); } catch (e) { KIEM.notif('Peramban ini tidak mengizinkan cetak dari halaman ini.', true); } setTimeout(selesai, 1500); }, 60);
  }

  function buka() {
    const K = window.KIEM;
    const k = K.modal('<h3>Unduh atau cetak pohon</h3><div class="form">' +
      '<div class="isian"><span>Bagian pohon</span><div class="pilihan-radio"><label><input type="radio" name="eCak" value="tampil" checked> Seperti yang tampil sekarang</label><label><input type="radio" name="eCak" value="semua"> Semua cabang dibuka</label></div>' +
      '<small>Untuk satu cabang saja: ringkas pohon, buka cabang yang diinginkan, lalu pilih "seperti yang tampil".</small></div>' +
      '<div class="isian"><span>Warna</span><div class="pilihan-radio"><label><input type="radio" name="eTema" value="gelap" checked> Hijau tua (seperti layar)</label><label><input type="radio" name="eTema" value="terang"> Putih (hemat tinta)</label></div></div>' +
      '<p class="info-jumlah" style="margin:0">Pohon yang sangat besar akan tampil kecil bila dicetak di satu kertas. Untuk dipajang, unduh gambar PNG lalu cetak di kertas besar (A3/A2) di percetakan.</p></div>' +
      '<div class="modal-kaki"><button class="tombol garis" id="eCetak">' + '<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>Cetak / simpan PDF</button>' +
      '<button class="tombol" id="ePng"><svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5"/><path d="M4 19h16"/></svg>Unduh gambar PNG</button></div>', { tanpaFokus: true });
    const pilihan = () => ({ semua: k.querySelector('input[name=eCak]:checked').value === 'semua', tema: k.querySelector('input[name=eTema]:checked').value });
    k.querySelector('#ePng').onclick = (e) => K.sibuk(e.currentTarget, async () => {
      const o = pilihan();
      try { await unduhPNG(bangunSVG(o.semua, o.tema)); K.notif('Gambar pohon diunduh.'); K.tutupModal(); } catch (x) { K.notif(x.message, true); }
    });
    k.querySelector('#eCetak').onclick = () => {
      const o = pilihan();
      K.tutupModal();
      cetak(bangunSVG(o.semua, o.tema));
    };
  }

  window.Ekspor = { buka: buka, bangunSVG: bangunSVG };
})();
