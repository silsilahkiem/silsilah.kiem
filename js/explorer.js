/* =========================================================
 * KIEM 2027 — Genealogy Explorer (#/pohon) & Relationship Explorer (#/garis)
 * Menimpa HALAMAN.pohon dan HALAMAN.garis dari app.js. Semua hubungan
 * dihitung dari data silsilah; bila data tidak cukup, hasil tidak ditebak.
 * ========================================================= */
(function () {
  'use strict';
  const K = window.KIEM, { Sesi } = API;
  const { esc, $, $$, avatar, bukaProfil, notif, modal, pemilih, IKON } = K;
  const hp = () => window.innerWidth < 760;

  /** Rantai garis darah dari (tidak termasuk) `atas` turun sampai `p`. */
  function rantaiTurun(atas, p) {
    const r = []; let n = p;
    while (n && n !== atas) { r.unshift(n); n = n.ortuDarah ? Sil.get(n.ortuDarah) : null; }
    return n === atas ? r : null;
  }
  const wakil = (p) => (!p.darah && p.pasanganDarah) ? Sil.get(p.pasanganDarah) : p;
  function lencanaStatus(p) { return p.wafat ? '<span class="ex-lb abu">' + IKON.wafat + (p.jk === 'P' ? 'Almh.' : 'Alm.') + '</span>' : '<span class="ex-lb hijau">' + IKON.hidup + 'Hidup</span>'; }
  function lencanaPeran(p) {
    if (Sil.akar && p.id === Sil.akar.id) return '<span class="ex-lb emas">' + IKON.leluhur + 'Leluhur</span>';
    if (p.menantu) return '<span class="ex-lb">' + IKON.hubungan + 'Pasangan (menantu)</span>';
    if (p.darah) return '<span class="ex-lb emas">' + IKON.generasi + 'Keturunan langsung</span>';
    return '<span class="ex-lb abu">Belum terhubung</span>';
  }

  // ================= GENEALOGY EXPLORER =================
  K.HALAMAN.pohon = function (main, r) {
    if (!Sil.akar) { main.innerHTML = '<div class="wadah bagian"><div class="kosong27">' + IKON.pohon + '<b>Belum ada data silsilah</b><span>Admin dapat menambahkan leluhur dan anggota keluarga dari panel administrasi.</span></div></div>'; return; }
    const st = Sil.statistik(), cabang = Sil.cabangUtama();
    const mode = Sesi.me
      ? '<span class="pil-mode masuk">' + IKON.centang + '<span>' + esc(Sesi.me.nama.split(' ')[0]) + (Sesi.admin ? ' · admin' : ' · keluarga') + '</span></span>'
      : '<span class="pil-mode">' + IKON.mata + '<span>Mode tamu</span></span>';
    const tombolDock = [['leluhur', 'Ke leluhur'], ['plus', 'Perbesar'], ['minus', 'Perkecil'], ['pas', 'Pas layar'], ['bukaSemua', 'Buka semua cabang'], ['ringkas', 'Ringkas ke 3 generasi'], ['unduh', 'Unduh atau cetak']];
    main.innerHTML = '<div class="halaman-pohon ex">' +
      '<div id="pohonWadah" class="ex-kanvas"></div>' +
      '<div class="pohon-atas ex-atas">' +
        '<button class="tombol-bantuan" id="pBantu" aria-label="Petunjuk membaca pohon" title="Petunjuk">' + IKON.info + '</button>' + mode +
        '<div class="pohon-cari" id="pohonCari"></div>' +
        '<button class="ex-saring-tombol" id="exSaringBuka" aria-expanded="false" aria-controls="exSaring">' + IKON.saring + '<span>Saring</span><i id="exSaringN" hidden></i></button>' +
        '<div class="ex-saring" id="exSaring">' +
          '<label><span>' + IKON.cabang + 'Cabang</span><select class="input" id="exCabang"><option value="">Semua cabang</option>' + cabang.map((c, i) => '<option value="' + esc(c.id) + '">Cabang ' + (i + 1) + ' · ' + esc(c.nama) + '</option>').join('') + '</select></label>' +
          '<label><span>' + IKON.generasi + 'Tampilkan</span><select class="input" id="exGen">' + Array.from({ length: Math.max(1, st.generasi - 1) }, (_, i) => '<option value="' + (i + 2) + '">Sampai generasi ' + (i + 2) + '</option>').join('') + '<option value="semua">Semua generasi</option></select></label>' +
        '</div>' +
      '</div>' +
      '<div class="pohon-dock" role="toolbar" aria-label="Kendali pohon">' + tombolDock.map((x) => '<button data-z="' + x[0] + '" title="' + x[1] + '" aria-label="' + x[1] + '">' + IKON[x[0]] + '<span>' + x[1] + '</span></button>').join('') + '</div>' +
      '<div class="ex-legenda" aria-label="Keterangan garis"><span><i class="lg-darah"></i>Orang tua–anak</span><span><i class="lg-ps"></i>Pasangan</span><span><i class="lg-ibu2"></i>Dari pasangan kedua</span><span><i class="lg-jalur"></i>Jalur terpilih</span></div>' +
      '<aside class="ex-panel" id="exPanel" hidden aria-labelledby="exPanelNama"></aside>' +
    '</div>';

    const panel = $('#exPanel', main);
    const selGen = $('#exGen', main), selCab = $('#exCabang', main);
    selGen.value = 'x';
    function sinkronSaring() {
      selCab.value = Pohon.cabang || '';
      const n = (Pohon.cabang ? 1 : 0);
      const b = $('#exSaringN', main); b.hidden = !n; b.textContent = n;
    }
    // Nilai awal kedalaman: perkiraan dari kartu yang tertutup
    function perkiraanGen() {
      if (!Pohon.tutup.size) return 'semua';
      let min = 99; Pohon.tutup.forEach((id) => { const p = Sil.get(id); if (p && p.gen) min = Math.min(min, p.gen); });
      return min < 99 ? String(min) : 'semua';
    }

    pemilih($('#pohonCari', main), { placeholder: 'Cari anggota di pohon…', onUbah: (id) => { if (!id) return; const k = Pohon.fokus(id); if (!k) notif('Orang ini belum terhubung ke pohon.', true); else tampilPanel(id); } });
    Pohon.onUbah = sinkronSaring;
    Pohon.pasang($('#pohonWadah', main), (id, kunci) => {
      if (Pohon.terpilih === kunci && !panel.hidden) { tutupPanel(); return; }
      Pohon.pilih(kunci); tampilPanel(id);
    });
    selGen.value = perkiraanGen(); sinkronSaring();

    selCab.addEventListener('change', () => { tutupPanel(true); Pohon.saringCabang(selCab.value); sinkronSaring(); });
    selGen.addEventListener('change', () => {
      if (selGen.value === 'semua') Pohon.tutup.clear(); else Pohon.ringkas(Number(selGen.value));
      Pohon.gambar(); Pohon.pasPandang();
    });
    $('#exSaringBuka', main).onclick = (e) => { const t = main.querySelector('.ex-atas'); const b = !t.classList.contains('saring-buka'); t.classList.toggle('saring-buka', b); e.currentTarget.setAttribute('aria-expanded', b); };

    $$('[data-z]', main).forEach((b) => b.addEventListener('click', () => {
      const z = b.dataset.z;
      if (z === 'plus') Pohon.zoom(1.25); else if (z === 'minus') Pohon.zoom(0.8);
      else if (z === 'pas') Pohon.pasPandang();
      else if (z === 'bukaSemua') { Pohon.bukaSemua(); selGen.value = 'semua'; }
      else if (z === 'ringkas') { Pohon.tutupSemua(); selGen.value = '3'; }
      else if (z === 'unduh') { if (window.Ekspor) Ekspor.buka(); }
      else { Pohon.fokus(Sil.akar.id); tampilPanel(Sil.akar.id); }
    }));
    $('#pBantu', main).onclick = bantuan;

    // ---------- Panel detail ----------
    function chip(p, ket) { return '<button class="ex-chip" data-ke="' + esc(p.id) + '">' + avatar(p) + '<span><b>' + esc(Sil.sebutan(p)) + '</b>' + (ket ? '<small>' + esc(ket) + '</small>' : '') + '</span></button>'; }
    let panelId = null;
    function tampilPanel(id) {
      const p = Sil.get(id); if (!p) return;
      panelId = id;
      const ortu = Sil.orangTua(p), ps = Sil.pasanganDari(p), anak = Sil.anakDari(p);
      const induk = p.darah ? (p.ortuDarah ? Sil.get(p.ortuDarah) : null) : (p.pasanganDarah ? Sil.get(p.pasanganDarah) : null);
      const nKet = Sil.jumlahKeturunan(p.darah ? p : wakil(p));
      const cb = K.Publik ? K.Publik.namaCabang(p) : '';
      const pribadi = [['Lahir', [p.tempat_lahir, p.tgl_lahir].filter(Boolean).join(', ')], ['Wafat', p.tgl_wafat], ['Alamat', p.alamat]].filter((x) => x[1]);
      panel.innerHTML = '<div class="ex-panel-kepala"><button class="ex-tutup" data-tutup-panel aria-label="Tutup detail">' + IKON.silang + '</button>' +
          '<span class="ex-panel-av">' + avatar(p) + '</span><div><span class="ex-panel-label">' + (p.gen ? 'Generasi ke-' + p.gen : 'Belum terhubung') + (cb ? ' · ' + esc(cb) : '') + '</span>' +
          '<h2 id="exPanelNama">' + esc(Sil.sebutan(p)) + '</h2>' + (p.panggilan ? '<small class="ex-panggilan">“' + esc(p.panggilan) + '”</small>' : '') +
          '<div class="ex-lencana">' + lencanaPeran(p) + lencanaStatus(p) + '</div></div></div>' +
        '<div class="ex-panel-isi">' +
          '<div class="ex-nav" role="group" aria-label="Navigasi silsilah">' +
            '<button class="ex-nav-b" data-ke="' + (induk ? esc(induk.id) : '') + '"' + (induk ? '' : ' disabled') + '>' + IKON.atas + '<span>' + (p.darah ? 'Ke orang tua' : 'Ke pasangan') + '</span></button>' +
            '<button class="ex-nav-b" data-ke="' + esc(Sil.akar.id) + '"' + (p === Sil.akar ? ' disabled' : '') + '>' + IKON.leluhur + '<span>Ke leluhur</span></button>' +
            '<button class="ex-nav-b" data-keturunan="' + esc(p.darah ? p.id : (wakil(p) || p).id) + '"' + (nKet ? '' : ' disabled') + '>' + IKON.bawah + '<span>Keturunan (' + nKet + ')</span></button>' +
          '</div>' +
          (pribadi.length ? '<dl class="ex-data">' + pribadi.map((x) => '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>').join('') + '</dl>' : (!Sesi.token ? '<p class="ex-kunci">' + IKON.kunci + 'Tanggal lahir, alamat, dan foto hanya terlihat oleh keluarga yang sudah masuk.</p>' : '')) +
          (ortu.length ? '<h3>Orang tua</h3><div class="ex-chip-deret">' + ortu.map((o) => chip(o, o.jk === 'P' ? 'Ibu' : 'Ayah')).join('') + '</div>' : '') +
          (ps.length ? '<h3>Pasangan</h3><div class="ex-chip-deret">' + ps.map((o) => chip(o, o.jk === 'P' ? 'Istri' : 'Suami')).join('') + '</div>' : '') +
          (anak.length ? '<h3>Anak (' + anak.length + ')</h3><div class="ex-chip-deret">' + anak.slice(0, 12).map((o) => chip(o, o.jk === 'P' ? 'Putri' : 'Putra')).join('') + (anak.length > 12 ? '<span class="ex-lagi">+' + (anak.length - 12) + ' lainnya</span>' : '') + '</div>' : '') +
        '</div>' +
        '<div class="ex-panel-kaki"><button class="tombol" data-profil>' + IKON.pengguna2 + 'Profil lengkap</button><a class="tombol garis" href="#/garis?id=' + encodeURIComponent(p.id) + '">' + IKON.garis + 'Garis & hubungan</a></div>';
      panel.hidden = false;
      main.querySelector('.halaman-pohon').classList.add('ada-panel');
    }
    function tutupPanel(diam) {
      panel.hidden = true; main.querySelector('.halaman-pohon').classList.remove('ada-panel');
      if (!diam) Pohon.pilih(null); else { Pohon.terpilih = null; Pohon.jalurSet = new Set(); }
    }
    panel.addEventListener('click', (e) => {
      if (e.target.closest('[data-tutup-panel]')) return tutupPanel();
      if (e.target.closest('[data-profil]')) { if (panelId) bukaProfil(panelId); return; }
      const k = e.target.closest('[data-ke]');
      if (k && k.dataset.ke) { const kunci = Pohon.fokus(k.dataset.ke); if (kunci) tampilPanel(k.dataset.ke); else notif('Orang ini belum terhubung ke pohon.', true); return; }
      const kt = e.target.closest('[data-keturunan]');
      if (kt) {
        const id = kt.dataset.keturunan, pilihLama = Pohon.terpilih;
        Pohon.bukaKeturunan(id); selGen.value = perkiraanGen();
        if (pilihLama) Pohon.pilih(pilihLama);
        Pohon.fokus(pilihLama ? pilihLama.split('|').pop() : id);
      }
    });
    main.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { tutupPanel(); } });

    if (r.q.id) setTimeout(() => { if (Pohon.fokus(r.q.id)) tampilPanel(r.q.id); }, 80);
  };

  function bantuan() {
    modal('<h3>Cara menjelajah pohon</h3><ul class="legenda">' +
      '<li><span class="contoh"><i style="background:var(--L)"></i></span>Garis biru di atas kartu: laki-laki</li>' +
      '<li><span class="contoh"><i style="background:var(--P)"></i></span>Garis merah muda: perempuan</li>' +
      '<li><span class="contoh" style="border-radius:50%;width:30px;margin:0 7px;border-color:var(--emas);color:var(--emas-muda)"><svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg></span>Ikon hati: pasangan suami-istri, berdampingan</li>' +
      '<li><span class="contoh"><svg viewBox="0 0 40 10" width="34"><path d="M2 5h36" stroke="#EBA6AE" stroke-dasharray="5 4" stroke-width="1.6"/></svg></span>Garis putus-putus: anak dari istri/suami kedua</li>' +
      '<li><span class="contoh"><svg viewBox="0 0 40 10" width="34"><path d="M2 5h36" stroke="#EBD27E" stroke-width="3"/></svg></span>Garis emas tebal: jalur dari leluhur ke anggota terpilih</li>' +
      '<li><span class="contoh" style="font-size:.7rem;color:var(--emas-muda)">3 anak</span>Tombol di bawah kartu: buka atau tutup anak-anaknya</li>' +
      '</ul><p style="margin-top:16px;color:var(--redup)">Geser dengan jari atau tetikus, cubit atau gulir untuk memperbesar. Ketuk kartu untuk melihat detail dan menyorot jalurnya. Dengan papan ketik: Tab ke kartu, lalu panah ↑ ke orang tua, ↓ ke anak, ← → ke kartu sebelah, Enter untuk detail.</p><div class="modal-kaki"><button class="tombol" data-tutup-modal>Mengerti</button></div>', { tanpaFokus: true });
  }

  // ================= RELATIONSHIP EXPLORER =================
  K.HALAMAN.garis = function (main, r) {
    const saya = Sesi.me && Sesi.me.anggota_id && Sil.get(Sesi.me.anggota_id) ? Sesi.me.anggota_id : '';
    let mode = r.q.mode === 'jalur' || (r.q.id && r.q.mode !== 'hubungan' && !r.q.b) ? 'jalur' : 'hubungan';
    let idA = r.q.id || r.q.a || saya || '', idB = r.q.b || '';
    main.innerHTML = '<section class="bagian bagian27"><div class="wadah">' +
      '<div class="judul27 judul27-halaman"><div><span class="label-kecil">' + IKON.garis + 'Garis keturunan</span><h1>Penjelajah Hubungan Keluarga</h1><p>Lihat bagaimana dua anggota keluarga saling terhubung, atau telusuri jalur leluhur dan keturunan seseorang.</p></div></div>' +
      '<div class="segmen gk-mode" role="tablist" aria-label="Mode penjelajah"><button role="tab" data-mode="hubungan">' + IKON.hubungan + '<span>Hubungan dua orang</span></button><button role="tab" data-mode="jalur">' + IKON.garis + '<span>Jalur seseorang</span></button></div>' +
      '<div id="gkIsi"></div></div></section>';
    const isi = $('#gkIsi', main);

    function gambarMode() {
      $$('[data-mode]', main).forEach((b) => { b.setAttribute('aria-selected', b.dataset.mode === mode); });
      if (mode === 'hubungan') {
        isi.innerHTML = '<div class="kartu gk-pilih"><div class="gk-kolom"><span class="gk-label">Orang pertama</span><div id="gkA"></div></div>' +
          '<button class="gk-tukar" id="gkTukar" aria-label="Tukar posisi" title="Tukar">' + IKON.tukar + '</button>' +
          '<div class="gk-kolom"><span class="gk-label">Orang kedua</span><div id="gkB"></div></div>' +
          (saya ? '<div class="gk-cepat"><span>Isi cepat:</span><button class="chip27" data-isi-saya>Saya sendiri</button><button class="chip27" data-isi-leluhur>Leluhur</button></div>' : '<div class="gk-cepat"><span>Isi cepat:</span><button class="chip27" data-isi-leluhur>Leluhur</button></div>') +
          '</div><div id="gkHasil" aria-live="polite"></div>';
        pemilih($('#gkA', main), { nilai: idA, placeholder: 'Ketik nama…', onUbah: (id) => { idA = id; hasilHubungan(); } });
        pemilih($('#gkB', main), { nilai: idB, placeholder: 'Ketik nama…', onUbah: (id) => { idB = id; hasilHubungan(); } });
        $('#gkTukar', main).onclick = () => { [idA, idB] = [idB, idA]; gambarMode(); };
        const qs = $('[data-isi-saya]', main); if (qs) qs.onclick = () => { if (!idA) idA = saya; else idB = saya; gambarMode(); };
        $('[data-isi-leluhur]', main).onclick = () => { if (!idA) idA = Sil.akar.id; else idB = Sil.akar.id; gambarMode(); };
        hasilHubungan();
      } else {
        isi.innerHTML = '<div class="kartu gk-pilih tunggal"><div class="gk-kolom"><span class="gk-label">Anggota keluarga</span><div id="gkA"></div></div></div><div id="gkHasil" aria-live="polite"></div>';
        pemilih($('#gkA', main), { nilai: idA, placeholder: 'Ketik nama…', onUbah: (id) => { idA = id; hasilJalur(); } });
        hasilJalur();
      }
    }
    main.querySelector('.gk-mode').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b && b.dataset.mode !== mode) { mode = b.dataset.mode; gambarMode(); } });

    // ---------- Simpul diagram ----------
    function simpul(p, kelas, ket) {
      return '<button class="dg-simpul ' + (kelas || '') + ' ' + esc(p.jk || '') + '" data-buka="' + esc(p.id) + '">' + avatar(p) + '<span><b>' + esc(Sil.sebutan(p)) + '</b><small>' + esc(ket || (p.gen ? 'Generasi ' + p.gen : '')) + '</small></span></button>';
    }
    function kolom(rantai, ujung, pasangan) {
      let h = '<ol class="dg-kolom">' + rantai.map((p) => '<li>' + simpul(p, p === ujung ? 'ujung' : '') + '</li>').join('');
      if (pasangan) h += '<li class="dg-pasangan"><span class="dg-hati" aria-hidden="true">' + IKON.hatiPenuh + '</span>' + simpul(pasangan, 'ujung', pasangan.jk === 'P' ? 'Istri' : 'Suami') + '</li>';
      return h + '</ol>';
    }

    function hasilHubungan() {
      const w = $('#gkHasil', main);
      const a = Sil.get(idA), b = Sil.get(idB);
      if (!a || !b) {
        w.innerHTML = '<div class="kosong27 gk-kosong">' + IKON.hubungan + '<b>Pilih dua anggota keluarga</b><span>Diagram hubungan dan sebutan kekerabatannya akan tampil di sini.</span></div>';
        return;
      }
      const h = Sil.hubungan(a, b);
      let diagram = '';
      const A = wakil(a), B = wakil(b);
      if (a.id === b.id) diagram = '';
      else if (a.pasangan.indexOf(b.id) > -1) {
        diagram = '<div class="dg dg-datar">' + simpul(a, 'ujung') + '<span class="dg-hati besar" aria-hidden="true">' + IKON.hatiPenuh + '</span>' + simpul(b, 'ujung') + '</div>';
      } else if (h && h.lca) {
        const lca = h.lca;
        const kiri = rantaiTurun(lca, A), kanan = rantaiTurun(lca, B);
        const psA = a !== A ? a : null, psB = b !== B ? b : null;
        if (kiri && kanan) {
          if (!kiri.length || !kanan.length) {
            // satu orang adalah leluhur dari yang lain: satu kolom
            const bawah = kiri.length ? kiri : kanan, ujungBawah = kiri.length ? A : B, psAtas = kiri.length ? psB : psA, psBawah = kiri.length ? psA : psB;
            diagram = '<div class="dg">' + '<div class="dg-puncak">' + simpul(lca, 'puncak ujung', 'Generasi ' + lca.gen + ' · leluhur bersama') + (psAtas ? '<span class="dg-hati" aria-hidden="true">' + IKON.hatiPenuh + '</span>' + simpul(psAtas, 'ujung', psAtas.jk === 'P' ? 'Istri' : 'Suami') : '') + '</div>' +
              '<div class="dg-cabang satu">' + kolom(bawah, ujungBawah, psBawah) + '</div><p class="dg-jarak">' + bawah.length + ' generasi di bawah</p></div>';
          } else {
            diagram = '<div class="dg"><div class="dg-puncak">' + simpul(lca, 'puncak', 'Generasi ' + lca.gen + ' · leluhur bersama') + '</div>' +
              '<div class="dg-cabang dua">' + kolom(kiri, A, psA) + kolom(kanan, B, psB) + '</div>' +
              '<div class="dg-jarak dua"><span>' + esc(a.nama.split(' ')[0]) + ': ' + kiri.length + ' generasi dari leluhur bersama</span><span>' + esc(b.nama.split(' ')[0]) + ': ' + kanan.length + ' generasi dari leluhur bersama</span></div></div>';
          }
        }
      }
      const pasti = h && h.label && h.label !== 'belum dapat ditentukan';
      w.innerHTML = '<div class="kartu gk-hasil' + (pasti ? '' : ' ragu') + '">' +
        '<div class="gk-sebutan"><span class="label-kecil">' + esc(b.nama) + ' adalah</span><b>' + esc(pasti ? h.label : 'Belum dapat ditentukan') + '</b><span class="gk-dari">dari ' + esc(a.nama) + '</span></div>' +
        '<p class="gk-kalimat">' + esc(h ? h.kalimat : '') + (h && h.rinci ? ' <span class="gk-rinci">' + esc(h.rinci) + '</span>' : '') + '</p>' +
        (h && h.balik ? '<p class="gk-balik">' + IKON.tukar + '<span>Sebaliknya, ' + esc(h.balik) + '</span></p>' : '') +
        (h && h.jelas ? '<p class="gk-jelas">' + IKON.info + esc(h.jelas) + '</p>' : '') +
        (!pasti ? '<p class="gk-jelas">' + IKON.galat + 'Diagram tidak ditampilkan karena data belum cukup untuk memastikan hubungannya. Lengkapi data orang tua lewat Usulan Data.</p>' : '') +
        '</div>' + (diagram ? '<div class="kartu gk-diagram"><div class="gk-diagram-kepala"><h3>' + IKON.pohon + 'Diagram hubungan</h3><small>Ketuk nama untuk melihat profil</small></div>' + diagram + '</div>' : '');
    }

    function hasilJalur() {
      const w = $('#gkHasil', main), p = Sil.get(idA);
      if (!p) { w.innerHTML = '<div class="kosong27 gk-kosong">' + IKON.garis + '<b>Pilih satu anggota keluarga</b><span>Jalur dari leluhur sampai orang ini, serta seluruh keturunannya, akan tampil di sini.</span></div>'; return; }
      const g = Sil.garis(p);
      const basis = wakil(p);
      // Keturunan per generasi
      const tingkat = []; let lapis = basis && basis.darah ? Sil.anakDari(basis).filter((c) => c.ortuDarah === basis.id) : [];
      while (lapis.length) { tingkat.push(lapis); lapis = [].concat.apply([], lapis.map((c) => Sil.anakDari(c).filter((x) => x.ortuDarah === c.id))); }
      const nama = ['Anak', 'Cucu', 'Cicit', 'Piut', 'Anggas', 'Gantung siwur'];
      const leluhurHtml = g.length && g[0].darah ? '<ol class="dg-garis">' + g.map((x, i) => '<li class="' + (x === p ? 'ujung' : '') + '"><span class="dg-gen">' + (x.gen || '—') + '</span>' + simpul(x, x === p ? 'ujung' : (i === 0 ? 'puncak' : ''), i === 0 ? 'Leluhur' : (x.menantu ? (x.jk === 'P' ? 'Istri dari ' : 'Suami dari ') + g[i - 1].nama : (x.jk === 'P' ? 'Putri' : 'Putra') + ' dari ' + Sil.orangTua(x).map((o) => o.nama.split(' ')[0]).join(' & '))) + '</li>').join('') + '</ol>'
        : '<p class="gk-jelas">' + IKON.galat + 'Orang ini belum terhubung ke garis leluhur dalam data.</p>';
      const keturunanHtml = tingkat.length ? '<div class="gk-ringkas">' + tingkat.map((l, i) => '<span class="chip27">' + (nama[i] || 'Keturunan ke-' + (i + 1)) + ' · ' + l.length + '</span>').join('') + '</div>' +
        tingkat.map((l, i) => '<details class="gk-tingkat"' + (i < 1 ? ' open' : '') + '><summary><b>' + (nama[i] || 'Keturunan ke-' + (i + 1)) + '</b><span>' + l.length + ' orang · generasi ' + (basis.gen + i + 1) + '</span>' + IKON.turun + '</summary><div class="gk-orang">' +
          l.map((c) => simpul(c, '', (c.jk === 'P' ? 'Putri ' : 'Putra ') + Sil.orangTua(c).map((o) => o.nama.split(' ')[0]).join(' & '))).join('') + '</div></details>').join('')
        : '<div class="kosong-dalam">' + IKON.bawah + '<b>Belum ada keturunan tercatat</b></div>';
      w.innerHTML = '<div class="gk-jalur-kisi"><div class="kartu"><div class="gk-diagram-kepala"><h3>' + IKON.atas + 'Jalur leluhur</h3><small>' + (g.length ? g.length + ' generasi' : '') + '</small></div>' + leluhurHtml + '</div>' +
        '<div class="kartu"><div class="gk-diagram-kepala"><h3>' + IKON.bawah + 'Keturunan ' + esc((basis || p).nama.split(' ')[0]) + '</h3><small>' + tingkat.reduce((n, l) => n + l.length, 0) + ' orang</small></div>' + keturunanHtml + '</div></div>' +
        '<div class="deret-tombol gk-aksi"><a class="tombol" href="#/pohon?id=' + encodeURIComponent(p.id) + '">' + IKON.pohon + 'Lihat di pohon</a><button class="tombol garis" data-cek>' + IKON.hubungan + 'Cek hubungan dengan anggota lain</button></div>';
      const cek = $('[data-cek]', w); if (cek) cek.onclick = () => { mode = 'hubungan'; idB = ''; gambarMode(); };
    }

    isi.addEventListener('click', (e) => { const b = e.target.closest('[data-buka]'); if (b) bukaProfil(b.dataset.buka); });
    gambarMode();
  };
})();
