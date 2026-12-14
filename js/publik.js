/* =========================================================
 * KIEM 2027 — halaman publik: Beranda (bento) & Direktori Keluarga.
 * Menimpa HALAMAN.beranda dan HALAMAN.keluarga dari app.js.
 * Semua angka diambil dari data silsilah yang sebenarnya.
 * ========================================================= */
(function () {
  'use strict';
  const K = window.KIEM, { Sesi } = API;
  const { esc, $, $$, avatar, bukaProfil, IKON } = K;
  const S = K.S;

  const simpan = {
    baca(k, d) { try { const v = localStorage.getItem('kiem_pub_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    tulis(k, v) { try { localStorage.setItem('kiem_pub_' + k, JSON.stringify(v)); } catch (e) { /* abaikan */ } }
  };
  const angka = (n) => Number(n || 0).toLocaleString('id-ID');
  const potong = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t; };

  /** Kalimat hubungan singkat: "Putra Alif & Siti", "Istri dari Ali Umar", "Leluhur". */
  function hubunganSingkat(p) {
    if (Sil.akar && p.id === Sil.akar.id) return 'Leluhur keluarga';
    const o = Sil.orangTua(p);
    if (o.length) return (p.jk === 'P' ? 'Putri ' : 'Putra ') + o.map((x) => x.nama.split(' ')[0]).join(' & ');
    const ps = Sil.pasanganDari(p);
    if (ps.length) return (p.jk === 'P' ? 'Istri dari ' : 'Suami dari ') + ps.map((x) => x.nama).join(', ');
    return 'Belum terhubung ke pohon';
  }
  function namaCabang(p) {
    if (!p.cabang) return '';
    const c = Sil.get(p.cabang); if (!c) return '';
    const i = Sil.cabangUtama().indexOf(c);
    return 'Cabang ' + (i + 1) + ' · ' + c.nama.split(' ')[0];
  }

  // ================= KARTU FOTO LELUHUR (hero) =================
  // Ganti gambar atau teks alternatif di sini bila kartu diperbarui.
  const KARTU_LELUHUR = {
    gambar: 'assets/kartu-leluhur.webp', lebar: 760, tinggi: 1115,
    alt: 'Warisan Keluarga, Generasi ke Generasi. Foto lama Almh. Tjia Siu Eng Nio dan Alm. Kiem Tek Heng, pangkal silsilah keluarga Kiem.'
  };
  function kartuLeluhur() {
    const k = KARTU_LELUHUR;
    return '<figure class="hero27-foto"><span class="hero27-foto-cahaya" aria-hidden="true"></span>' +
      '<img class="pk-gambar" src="' + esc(k.gambar) + '" width="' + k.lebar + '" height="' + k.tinggi + '" alt="' + esc(k.alt) + '" fetchpriority="high">' +
    '</figure>';
  }

  // ================= KUTIPAN BERGANTI (hero) =================
  // Ubah, tambah, atau hapus baris di sini. Format: [label, teks, sumber]
  const KUTIPAN = [
    ['Silaturahmi', 'Rahim (tali kekerabatan) itu bergantung di \'Arsy dan berkata: Barang siapa menyambungku, Allah akan menyambungnya; dan barang siapa memutusku, Allah akan memutusnya.', 'HR. Bukhari No. 5989 & Muslim No. 2555'],
    ['Rezeki & Usia', 'Barang siapa ingin dilapangkan rezekinya dan dipanjangkan umurnya, hendaklah ia menyambung tali silaturahmi.', 'HR. Bukhari No. 5986 & Muslim No. 2557'],
    ['Nasab', 'Pelajarilah nasab kalian agar kalian dapat menyambung tali kekerabatan, karena menyambung kekerabatan menumbuhkan kasih sayang dalam keluarga, melapangkan harta, dan memanjangkan umur.', 'HR. Tirmidzi No. 1979'],
    ['Ketulusan', 'Penyambung silaturahmi bukanlah orang yang sekadar membalas kebaikan, melainkan orang yang tetap menyambungnya ketika kerabatnya memutus hubungan.', 'HR. Bukhari No. 5991'],
    ['Asal-usul', 'Wahai manusia, Kami menciptakan kalian dari seorang laki-laki dan seorang perempuan, lalu menjadikan kalian berbangsa-bangsa dan bersuku-suku agar kalian saling mengenal.', 'QS. Al-Hujurat: 13'],
    ['Kekerabatan', 'Bertakwalah kepada Allah yang dengan nama-Nya kalian saling meminta, dan peliharalah hubungan kekeluargaan.', 'QS. An-Nisa: 1'],
    ['Peringatan', 'Tidak akan masuk surga orang yang memutus tali kekerabatan.', 'HR. Bukhari No. 5984 & Muslim No. 2556']
  ];
  const JEDA_KUTIPAN = 8000;   // milidetik sebelum kutipan berganti
  let kutipanKe = 0, kutipanTimer = 0;

  function isiKutipan(i) {
    const k = KUTIPAN[i];
    return '<p class="kt27-teks' + (i === kutipanKe ? ' aktif' : '') + '" data-kt="' + i + '"><q>' + esc(k[1]) + '</q> <span class="kt27-sumber">— ' + esc(k[2]) + '</span></p>';
  }
  function kutipanHero() {
    if (!KUTIPAN.length) return '';
    // Semua kutipan ditumpuk di tempat yang sama → tinggi kotak tetap (tidak membuat halaman bergeser)
    return '<div class="kt27" id="ktHero">' +
      '<span class="kt27-titik" aria-hidden="true"></span>' +
      '<div class="kt27-isi" id="ktIsi" aria-live="off">' + KUTIPAN.map((k, i) => isiKutipan(i)).join('') + '</div>' +
      '<div class="kt27-kanan"><span class="kt27-label" id="ktLabel">' + esc(KUTIPAN[kutipanKe][0]) + '</span>' +
      '<button class="kt27-tombol" type="button" id="ktGanti" aria-label="Tampilkan kutipan berikutnya" title="Kutipan berikutnya">' + IKON.putar + '</button></div>' +
    '</div>';
  }
  function pasangKutipan() {
    clearInterval(kutipanTimer);
    const kotak = document.getElementById('ktHero'); if (!kotak) return;
    const isi = document.getElementById('ktIsi'), label = document.getElementById('ktLabel'), tombol = document.getElementById('ktGanti');
    const hemat = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let jeda = false;
    function ganti(manual) {
      if (!document.body.contains(kotak)) return;
      kutipanKe = (kutipanKe + 1) % KUTIPAN.length;
      isi.setAttribute('aria-live', manual ? 'polite' : 'off');
      isi.querySelectorAll('[data-kt]').forEach((x) => x.classList.toggle('aktif', Number(x.dataset.kt) === kutipanKe));
      label.textContent = KUTIPAN[kutipanKe][0];
    }
    tombol.addEventListener('click', () => { ganti(true); tombol.classList.remove('kt27-putar'); void tombol.offsetWidth; tombol.classList.add('kt27-putar'); mulai(); });
    ['mouseenter', 'focusin'].forEach((ev) => kotak.addEventListener(ev, () => { jeda = true; }));
    ['mouseleave', 'focusout'].forEach((ev) => kotak.addEventListener(ev, () => { jeda = false; }));
    function mulai() {
      clearInterval(kutipanTimer);
      if (hemat || KUTIPAN.length < 2) return;   // gerak dikurangi → berganti hanya lewat tombol
      kutipanTimer = setInterval(() => {
        if (!document.body.contains(kotak)) { clearInterval(kutipanTimer); return; }
        if (!jeda && !document.hidden) ganti(false);
      }, JEDA_KUTIPAN);
    }
    mulai();
  }

  // ================= BERANDA =================
  K.HALAMAN.beranda = function (main) {
    const st = Sil.statistik(), peng = S.peng, akar = Sil.akar, cabang = Sil.cabangUtama();
    const arsip = (S.arsip || []).filter((a) => String(a.tampil || 'ya') !== 'tidak').sort((a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999));
    const tertutup = S.perluLogin;
    const ajakan = tertutup
      ? '<a class="tombol" href="#/masuk">' + IKON.masuk + 'Masuk untuk melihat silsilah</a><a class="tombol garis" href="#/daftar">Daftar sebagai keluarga</a>'
      : '<a class="tombol" href="#/pohon">' + IKON.pohon + 'Jelajahi pohon silsilah</a><a class="tombol garis" href="#/keluarga">' + IKON.orang + 'Direktori keluarga</a>';

    // 1–3. Hero: logo, identitas, deskripsi
    let h = '<section class="hero27"><div class="wadah hero27-isi">' +
      '<div class="hero27-teks">' +
        '<span class="eyebrow">' + IKON.kilau + 'Warisan digital keluarga</span>' +
        '<h1><span class="hero27-merek">' + esc(peng.nama_situs || 'KIEM') + '</span><span class="hero27-sub">' + esc(peng.subjudul || 'Silsilah Keluarga Besar') + '</span></h1>' +
        (peng.sambutan ? '<p class="hero27-sambutan">' + esc(peng.sambutan) + '</p>' : '') +
        '<div class="deret-tombol hero27-cta">' + ajakan + '</div>' +
        kutipanHero() +
      '</div>' +
      kartuLeluhur() +
    '</div></section>';

    if (tertutup) {
      main.innerHTML = h + '<section class="bagian"><div class="wadah"><div class="kartu ajakan27">' + IKON.kunci + '<div><h2>Silsilah khusus keluarga</h2><p>Pohon silsilah, direktori, dan arsip hanya dapat dilihat oleh keluarga yang sudah masuk dengan nomor HP.</p></div><div class="deret-tombol"><a class="tombol" href="#/masuk">Masuk</a><a class="tombol garis" href="#/daftar">Daftar</a></div></div></div></section>';
      pasangKutipan();
      return;
    }

    // 4. Statistik keluarga
    h += '<div class="wadah"><div class="stat27" role="list">' + [
      ['#/keluarga', 'orang', angka(st.total), 'Total anggota', st.hidup + ' masih hidup · ' + st.wafat + ' telah wafat'],
      ['#/pohon', 'generasi', angka(st.generasi), 'Generasi', 'dari leluhur sampai termuda'],
      ['#/pohon', 'cabang', angka(cabang.length), 'Cabang keluarga', 'dari anak-anak ' + (akar ? akar.nama.split(' ')[0] : 'leluhur')],
      ['#/arsip', 'arsip', angka(arsip.length), 'Arsip sejarah', 'kisah, tempat, dan catatan']
    ].map((x) => '<a class="stat27-ubin" role="listitem" href="' + x[0] + '"><span class="stat27-ikon">' + IKON[x[1]] + '</span><b>' + x[2] + '</b><span class="stat27-label">' + x[3] + '</span><small>' + esc(x[4]) + '</small>' + IKON.sudut + '</a>').join('') + '</div></div>';

    // 5. Akses cepat
    const pintas = [['#/pohon', 'pohon', 'Pohon Silsilah', 'Jelajahi dari leluhur hingga generasi termuda'],
      ['#/keluarga', 'orang', 'Direktori Keluarga', 'Cari anggota, saring per generasi dan cabang'],
      ['#/garis', 'garis', 'Garis Keturunan', 'Telusuri jalur dan hubungan kekerabatan'],
      ['#/arsip', 'arsip', 'Arsip Sejarah', 'Kisah, foto lama, dan catatan perjalanan'],
      Sesi.token ? ['#/usulan', 'usul', 'Usulkan Data', 'Tambah atau perbaiki data keluarga'] : ['#/masuk', 'masuk', 'Masuk Keluarga', 'Lihat data lengkap dengan nomor HP']];
    h += '<section class="bagian bagian27"><div class="wadah"><div class="judul27"><div><span class="label-kecil">' + IKON.kompas + 'Akses cepat</span><h2>Mulai menjelajah</h2></div></div>' +
      '<nav class="pintas27" aria-label="Akses cepat">' + pintas.map((x) => '<a href="' + x[0] + '"><span class="pintas27-ikon">' + IKON[x[1]] + '</span><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span>' + IKON.panahKanan + '</a>').join('') + '</nav></div></section>';

    // 6–7. Bento: ringkasan pohon, agenda, milad, kabar
    const KB = window.KartuBeranda;
    h += '<section class="bagian bagian27"><div class="wadah"><div class="judul27"><div><span class="label-kecil">' + IKON.pohon + 'Sekilas keluarga</span><h2>Keluarga hari ini</h2><p>Ringkasan silsilah, kabar, dan acara keluarga terdekat.</p></div></div>' +
      '<div class="bento27">' + ringkasanPohon(st, cabang) + KB.kartuAgenda() + KB.kartuMilad() + KB.kartuKabar() + '</div></div></section>';

    // 8. Kisah keluarga pilihan
    if (arsip.length) {
      const [utama, ...lain] = arsip;
      const kartuKisah = (a, besar) => '<a class="kisah27' + (besar ? ' utama' : '') + (a.gambar_url ? '' : ' tanpa-gbr') + '" href="#/arsip/' + encodeURIComponent(a.id) + '">' +
        '<span class="kisah27-gbr">' + (a.gambar_url ? '<img src="' + esc(a.gambar_url) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '<span class="kisah27-tanda">' + IKON.kisah + esc(a.kategori || 'Kisah') + '</span></span>' +
        '<span class="kisah27-isi"><small>' + esc([a.kategori, a.tahun].filter(Boolean).join(' · ')) + '</small><b>' + esc(a.judul) + '</b>' +
        (a.isi ? '<span class="kisah27-kutip">' + esc(potong(a.isi, besar ? 260 : 120)) + '</span>' : '') + '<span class="kisah27-baca">Baca kisah ' + IKON.panahKanan + '</span></span></a>';
      h += '<section class="bagian bagian27"><div class="wadah"><div class="judul27"><div><span class="label-kecil">' + IKON.kisah + 'Kisah keluarga</span><h2>Kisah &amp; jejak sejarah</h2><p>Cerita leluhur dan perjalanan keluarga yang dicatat bersama.</p></div><a class="tombol garis" href="#/arsip">Semua arsip ' + IKON.panahKanan + '</a></div>' +
        '<div class="kisah27-kisi' + (lain.length ? '' : ' tunggal') + '">' + kartuKisah(utama, true) + (lain.length ? '<div class="kisah27-samping">' + lain.slice(0, 2).map((a) => kartuKisah(a, false)).join('') + '</div>' : '') + '</div></div></section>';
    }

    // 8b. Dokumentasi (galeri) & makam
    h += KB.kartuGaleri();
    const makam = KB.kartuMakam();
    if (makam) h += '<section class="bagian bagian27" style="padding-top:0"><div class="wadah">' + makam + '</div></section>';

    // Ajakan masuk
    if (!Sesi.token) {
      h += '<section class="bagian bagian27" style="padding-top:0"><div class="wadah"><div class="kartu ajakan27">' + IKON.kunci +
        '<div><h2>Anda bagian dari keluarga Kiem?</h2><p>Masuk dengan nomor HP untuk melihat data lengkap, mengonfirmasi kehadiran acara, dan mengusulkan tambahan anggota.</p></div>' +
        '<div class="deret-tombol"><a class="tombol" href="#/masuk">Masuk</a><a class="tombol garis" href="#/daftar">Daftar</a></div></div></div></section>';
    }
    main.innerHTML = h;
    pasangKutipan();
    KB.ikatSemua(main);
    const rp = $('.rp-gen', main);
    if (rp) rp.addEventListener('click', (e) => { const b = e.target.closest('[data-gen]'); if (b) location.hash = '#/keluarga?gen=' + b.dataset.gen; });
  };

  function ringkasanPohon(st, cabang) {
    const akar = Sil.akar;
    if (!akar) return '<article class="kartu bento27-pohon"><div class="kosong-dalam">' + IKON.pohon + '<b>Belum ada data silsilah</b></div></article>';
    const ps = Sil.pasanganDari(akar);
    const maks = Math.max(1, ...cabang.map((c) => Sil.jumlahKeturunan(c)));
    const per = {};
    Sil.daftar.forEach((p) => { if (p.gen) per[p.gen] = (per[p.gen] || 0) + 1; });
    const gen = Object.keys(per).map(Number).sort((a, b) => a - b), mg = Math.max(1, ...gen.map((g) => per[g]));
    return '<article class="kartu bento27-pohon"><header class="bento27-kepala"><span class="ikon-ubin">' + IKON.pohon + '</span><div><h3>Ringkasan pohon silsilah</h3><small>' + st.generasi + ' generasi · ' + cabang.length + ' cabang keluarga</small></div><a class="tombol garis kecil" href="#/pohon">Buka pohon ' + IKON.panahKanan + '</a></header>' +
      '<div class="rp"><a class="rp-akar" href="#/pohon?id=' + encodeURIComponent(akar.id) + '">' + avatar(akar) + '<span><b>' + esc(Sil.sebutan(akar)) + '</b><small>Leluhur · Generasi 1' + (ps.length ? ' · bersama ' + esc(ps.map((x) => x.nama.split(' ')[0]).join(', ')) : '') + '</small></span></a>' +
      '<span class="rp-batang" aria-hidden="true"></span>' +
      '<div class="rp-cabang">' + cabang.map((c, i) => { const n = Sil.jumlahKeturunan(c); return '<a class="rp-anak" href="#/pohon?id=' + encodeURIComponent(c.id) + '">' + avatar(c) + '<span><small>Cabang ' + (i + 1) + '</small><b>' + esc(Sil.sebutan(c)) + '</b><i class="rp-jalur"><em style="width:' + Math.max(6, Math.round(n / maks * 100)) + '%"></em></i><small>' + n + ' keturunan · ' + c.anak.length + ' anak</small></span></a>'; }).join('') + '</div></div>' +
      '<div class="rp-gen" aria-label="Sebaran anggota per generasi"><small>Sebaran per generasi</small><div>' + gen.map((g) => '<button type="button" data-gen="' + g + '" title="Generasi ' + g + ': ' + per[g] + ' orang"><i style="height:' + Math.max(8, Math.round(per[g] / mg * 100)) + '%"></i><b>' + per[g] + '</b><span>G' + g + '</span></button>').join('') + '</div></div></article>';
  }

  // ================= DIREKTORI KELUARGA =================
  K.HALAMAN.keluarga = function (main, r) {
    const st = Sil.statistik(), cabang = Sil.cabangUtama();
    const q0 = (r && r.q) || {};
    let tampilan = simpan.baca('tampilan', 'kisi');
    let batas = 48;
    main.innerHTML = '<section class="bagian bagian27"><div class="wadah">' +
      '<div class="judul27 judul27-halaman"><div><span class="label-kecil">' + IKON.orang + 'Direktori</span><h1>Direktori Keluarga</h1><p>Seluruh anggota keluarga besar beserta pasangannya. Pilih kartu untuk membuka profil lengkap.</p></div>' +
        (Sesi.token ? '<a class="tombol" href="#/usulan?jenis=tambah">' + IKON.plus + 'Usulkan anggota baru</a>' : '') + '</div>' +
      '<div class="alat27" role="search">' +
        '<label class="cari27">' + IKON.cari + '<input class="input" id="dCari" type="search" placeholder="Cari nama atau panggilan…" aria-label="Cari anggota" value="' + esc(q0.q || '') + '"></label>' +
        '<select class="input" id="dGen" aria-label="Saring generasi"><option value="">Semua generasi</option>' + Array.from({ length: st.generasi }, (_, i) => '<option value="' + (i + 1) + '"' + (String(q0.gen) === String(i + 1) ? ' selected' : '') + '>Generasi ke-' + (i + 1) + '</option>').join('') + '</select>' +
        '<select class="input" id="dCabang" aria-label="Saring cabang"><option value="">Semua cabang</option>' + cabang.map((c, i) => '<option value="' + esc(c.id) + '"' + (q0.cabang === c.id ? ' selected' : '') + '>Cabang ' + (i + 1) + ' · ' + esc(c.nama) + '</option>').join('') + '</select>' +
        '<select class="input" id="dStatus" aria-label="Saring status kehidupan"><option value="">Semua status</option><option value="hidup">Masih hidup</option><option value="wafat">Telah wafat</option></select>' +
        '<select class="input" id="dHub" aria-label="Saring hubungan"><option value="">Semua hubungan</option><option value="darah">Keturunan langsung</option><option value="menantu">Pasangan (menantu)</option><option value="lepas">Belum terhubung</option></select>' +
        '<select class="input" id="dUrut" aria-label="Urutkan"><option value="gen">Urut generasi</option><option value="az">Nama A–Z</option><option value="za">Nama Z–A</option></select>' +
        '<div class="segmen" role="group" aria-label="Tampilan"><button type="button" data-tampil="kisi" aria-pressed="' + (tampilan === 'kisi') + '" title="Tampilan kisi">' + IKON.kisi + '<span>Kisi</span></button><button type="button" data-tampil="daftar" aria-pressed="' + (tampilan === 'daftar') + '" title="Tampilan daftar">' + IKON.daftarIk + '<span>Daftar</span></button></div>' +
      '</div>' +
      '<div class="info27"><span id="dInfo" aria-live="polite"></span><span id="dChip" class="chip27-deret"></span></div>' +
      '<div id="dHasil"></div><div class="lagi27"><button class="tombol garis" id="dLagi" hidden>Tampilkan lebih banyak</button></div>' +
      '</div></section>';

    const el = (id) => $('#' + id, main);
    function saring() {
      const q = el('dCari').value.toLowerCase().trim(), g = el('dGen').value, c = el('dCabang').value, s = el('dStatus').value, hb = el('dHub').value, u = el('dUrut').value;
      const l = Sil.daftar.filter((p) => {
        if (q && (p.nama + ' ' + (p.panggilan || '')).toLowerCase().indexOf(q) === -1) return false;
        if (g && String(p.gen) !== g) return false;
        if (c && p.cabang !== c) return false;
        if (s === 'hidup' && p.wafat) return false;
        if (s === 'wafat' && !p.wafat) return false;
        if (hb === 'darah' && !p.darah) return false;
        if (hb === 'menantu' && !p.menantu) return false;
        if (hb === 'lepas' && p.gen) return false;
        return true;
      });
      if (u === 'az') l.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
      else if (u === 'za') l.sort((a, b) => b.nama.localeCompare(a.nama, 'id'));
      else l.sort((a, b) => (a.gen || 99) - (b.gen || 99) || a.nama.localeCompare(b.nama, 'id'));
      return l;
    }
    function kartu(p) {
      const status = p.wafat ? '<span class="lencana abu">' + IKON.wafat + 'Wafat</span>' : '<span class="lencana hijau">' + IKON.hidup + 'Hidup</span>';
      const gen = p.gen ? '<span class="lencana emas">Gen ' + p.gen + '</span>' : '<span class="lencana abu">Belum terhubung</span>';
      const cb = namaCabang(p);
      if (tampilan === 'daftar') {
        return '<button class="baris27" data-id="' + esc(p.id) + '">' + avatar(p) + '<span class="baris27-nama"><b>' + esc(Sil.sebutan(p)) + '</b><small>' + (p.panggilan ? 'Panggilan ' + esc(p.panggilan) : '&nbsp;') + '</small></span>' +
          '<span class="baris27-hub">' + esc(hubunganSingkat(p)) + '</span><span class="baris27-cabang">' + esc(cb || '—') + '</span><span class="baris27-lencana">' + gen + status + '</span>' + IKON.panah + '</button>';
      }
      return '<button class="anggota27 ' + esc(p.jk || '') + '" data-id="' + esc(p.id) + '"><span class="anggota27-atas">' + avatar(p) + '<span class="anggota27-lencana">' + gen + status + '</span></span>' +
        '<b>' + esc(Sil.sebutan(p)) + '</b>' + (p.panggilan ? '<small class="anggota27-panggilan">“' + esc(p.panggilan) + '”</small>' : '') +
        '<span class="anggota27-hub">' + IKON.hubungan + esc(hubunganSingkat(p)) + '</span>' + (cb ? '<span class="anggota27-cabang">' + IKON.cabang + esc(cb) + '</span>' : '') +
        '<span class="anggota27-detail">Lihat profil ' + IKON.panahKanan + '</span></button>';
    }
    function chips() {
      const c = [];
      const lbl = (id) => { const s = el(id); return s.value ? s.options[s.selectedIndex].text : ''; };
      ['dGen', 'dCabang', 'dStatus', 'dHub'].forEach((id) => { const t = lbl(id); if (t) c.push('<button type="button" class="chip27" data-hapus="' + id + '">' + esc(t) + IKON.silang + '</button>'); });
      if (el('dCari').value.trim()) c.push('<button type="button" class="chip27" data-hapus="dCari">“' + esc(el('dCari').value.trim()) + '”' + IKON.silang + '</button>');
      el('dChip').innerHTML = c.length ? c.join('') + '<button type="button" class="chip27 reset" data-hapus="semua">Reset saringan</button>' : '';
    }
    function tampil() {
      const l = saring();
      el('dInfo').innerHTML = '<b>' + angka(l.length) + '</b> dari ' + angka(Sil.daftar.length) + ' anggota';
      chips();
      const w = el('dHasil');
      w.className = tampilan === 'daftar' ? 'daftar27' : 'kisi27';
      w.innerHTML = l.length ? (tampilan === 'daftar' ? '<div class="daftar27-kepala" aria-hidden="true"><span>Nama</span><span>Hubungan</span><span>Cabang</span><span>Status</span></div>' : '') + l.slice(0, batas).map(kartu).join('')
        : '<div class="kosong27">' + IKON.cari + '<b>Tidak ada anggota yang cocok</b><span>Coba kata kunci lain atau longgarkan saringan.</span><button class="tombol garis kecil" data-hapus="semua">Reset saringan</button></div>';
      el('dLagi').hidden = l.length <= batas;
      el('dLagi').textContent = 'Tampilkan lebih banyak (' + (l.length - batas) + ' lagi)';
      $$('[data-tampil]', main).forEach((b) => b.setAttribute('aria-pressed', b.dataset.tampil === tampilan));
    }
    let tunda;
    el('dCari').addEventListener('input', () => { clearTimeout(tunda); tunda = setTimeout(() => { batas = 48; tampil(); }, 120); });
    ['dGen', 'dCabang', 'dStatus', 'dHub', 'dUrut'].forEach((id) => el(id).addEventListener('change', () => { batas = 48; tampil(); }));
    el('dLagi').onclick = () => { batas += 48; tampil(); };
    main.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tampil]');
      if (t) { tampilan = t.dataset.tampil; simpan.tulis('tampilan', tampilan); tampil(); return; }
      const hp = e.target.closest('[data-hapus]');
      if (hp) {
        if (hp.dataset.hapus === 'semua') ['dCari', 'dGen', 'dCabang', 'dStatus', 'dHub'].forEach((id) => { el(id).value = ''; });
        else el(hp.dataset.hapus).value = '';
        batas = 48; tampil(); return;
      }
      const b = e.target.closest('[data-id]'); if (b) bukaProfil(b.dataset.id);
    });
    tampil();
  };

  // Tahun di kaki halaman
  const th = document.getElementById('kakiTahun'); if (th) th.textContent = new Date().getFullYear();
  K.Publik = { hubunganSingkat, namaCabang };
})();
