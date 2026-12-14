/* =========================================================
 * KIEM — Panel Administrasi (AdminLayout)
 * Tata letak terpisah dari situs publik: kepala panel, bilah sisi
 * berkelompok (bisa diciutkan / laci di ponsel), remah roti, lonceng
 * notifikasi, profil admin, dan area kerja terang.
 * Semua rute admin: #/admin/<halaman>. Rute lama #/kelola/* dialihkan.
 * ========================================================= */
(function () {
  'use strict';
  const K = window.KIEM, { Sesi } = API;
  const { esc, $, $$, notif, modal, tutupModal, konfirmasi, sibuk, pemilih, avatar } = K;

  // ---------- Ikon khusus panel ----------
  const IK = K.IKON;   // ikon Lucide bersama (js/ikon.js)

  // ---------- Peta menu ----------
  const GRUP = [
    { id: 'dasbor', t: 'Dashboard', item: [{ r: '', t: 'Dashboard Utama', ik: 'dasbor' }] },
    { id: 'data', t: 'Manajemen Keluarga', item: [
      { r: 'anggota', t: 'Data Anggota', ik: 'orang', sub: [{ r: 'anggota', t: 'Daftar anggota' }, { r: 'data', t: 'Tambah & perbaiki data' }] },
      { r: 'silsilah', t: 'Pohon Silsilah', ik: 'pohon' },
      { r: 'garis', t: 'Hubungan Keluarga', ik: 'garis' }] },
    { id: 'konten', t: 'Manajemen Konten', item: [
      { r: 'galeri', t: 'Galeri', ik: 'galeri' }, { r: 'agenda', t: 'Agenda', ik: 'agenda' },
      { r: 'kabar', t: 'Kabar', ik: 'kabar' }, { r: 'arsip', t: 'Arsip Sejarah', ik: 'arsip' }] },
    { id: 'setuju', t: 'Persetujuan', item: [
      { r: 'usulan', t: 'Usulan Masuk', ik: 'kotakMasuk', lencana: 'usulan' },
      { r: 'disetujui', t: 'Disetujui', ik: 'sukses' },
      { r: 'ditolak', t: 'Ditolak', ik: 'silang' },
      { r: 'riwayat', t: 'Riwayat Persetujuan', ik: 'riwayat' }] },
    { id: 'sistem', t: 'Sistem', item: [
      { r: 'akun', t: 'Akun & Pengguna', ik: 'pengguna', lencana: 'akun' }, { r: 'hak-akses', t: 'Hak Akses', ik: 'perisai' },
      { r: 'pengaturan', t: 'Pengaturan Website', ik: 'gerigi' }, { r: 'log', t: 'Log Aktivitas', ik: 'log' }] }
  ];
  /** Rute lama #/kelola/<tab> → rute admin. */
  const ALIH = { '': 'usulan', usulan: 'usulan', anggota: 'anggota', akun: 'akun', galeri: 'galeri', agenda: 'agenda', kabar: 'kabar', arsip: 'arsip', riwayat: 'log', pengaturan: 'pengaturan' };

  // ---------- Simpan preferensi tampilan ----------
  const pref = {
    baca(k, d) { try { const v = localStorage.getItem('kiem_adm_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    tulis(k, v) { try { localStorage.setItem('kiem_adm_' + k, JSON.stringify(v)); } catch (e) { /* abaikan */ } }
  };

  const tab = () => K.Kelola.TAB_FN;
  const jumlah = (k) => { const n = K.S.notifAdmin || {}; return (n[k] || []).length; };

  // ================= Definisi halaman =================
  const HAL = {
    '': { judul: 'Dashboard Utama', grup: 'Dashboard', desk: 'Ringkasan keadaan silsilah dan hal yang perlu ditindaklanjuti.', isi: dasbor },
    anggota: { judul: 'Data Anggota', grup: 'Manajemen Keluarga', induk: 'Data Anggota', desk: 'Seluruh orang di silsilah beserta pasangannya. Cari, saring, ubah, atau hapus data.',
      aksi: [['Tambah anggota', '#kTambah', 'plus']], statistik: statAnggota, isi: (w) => tab().anggota(w) },
    data: { judul: 'Tambah & Perbaiki Data', grup: 'Manajemen Keluarga', induk: 'Data Anggota', desk: 'Formulir lengkap untuk menambah orang, memperbaiki data, atau menghapus data ganda. Perubahan admin langsung diterapkan.',
      isi: (w, r) => sematan(w, (m) => K.HALAMAN.usulan(m, r)) },
    akun: { judul: 'Akun & Pengguna', grup: 'Sistem', desk: 'Satu tempat untuk pendaftaran baru, seluruh akun keluarga, dan peran admin. Ubah peran lewat tombol Ubah pada akun.',
      aksi: [['Buat akun', '#aTambah', 'plus']], cari: true, isi: halAkun },
    silsilah: { judul: 'Pohon Silsilah', grup: 'Manajemen Keluarga', desk: 'Pohon silsilah lengkap. Ketuk kartu untuk membuka profil, mengubah data, atau menambah anak.',
      aksi: [['Tambah anggota', tambahAnggota, 'plus'], ['Unduh / cetak', () => window.Ekspor && Ekspor.buka(), 'unduh', 'garis']], isi: silsilah },
    garis: { judul: 'Hubungan Keluarga', grup: 'Manajemen Keluarga', desk: 'Telusuri jalur seseorang sampai leluhur dan periksa hubungan kekerabatan dua orang.',
      isi: (w, r) => sematan(w, (m) => K.HALAMAN.garis(m, r)) },
    galeri: { judul: 'Galeri', grup: 'Manajemen Konten', desk: 'Foto kegiatan keluarga untuk Beranda dan halaman Arsip.', aksi: [['Tambah foto', '#fTambah', 'plus']], cari: true,
      statistik: () => statKonten(K.S.galeri, 'foto'), isi: (w) => tab().galeri(w) },
    agenda: { judul: 'Agenda', grup: 'Manajemen Konten', desk: 'Haul, pertemuan, dan acara keluarga beserta konfirmasi kehadiran.', aksi: [['Tambah agenda', '#aTambahAg', 'plus']], cari: true,
      statistik: statAgenda, isi: (w) => tab().agenda(w) },
    kabar: { judul: 'Kabar', grup: 'Manajemen Konten', desk: 'Kabar kelahiran, pernikahan, berita duka, dan pengumuman.', aksi: [['Tulis kabar', '#kbTambah', 'plus']], cari: true,
      statistik: () => statKonten(K.S.kabar, 'kabar'), isi: (w) => tab().kabar(w) },
    arsip: { judul: 'Arsip Sejarah', grup: 'Manajemen Konten', desk: 'Kisah, foto lama, dan catatan sejarah keluarga.', aksi: [['Tambah arsip', '#rTambah', 'plus']], cari: true,
      statistik: () => statKonten(K.S.arsip, 'arsip'), isi: (w) => tab().arsip(w) },
    usulan: { judul: 'Usulan Masuk', grup: 'Persetujuan', desk: 'Usulan tambah, perbaiki, dan hapus data dari anggota keluarga yang menunggu keputusan Anda.', cari: true,
      isi: (w, r) => tab().usulan(w, { q: { status: 'menunggu' } }, { pilihan: [] }) },
    disetujui: { judul: 'Usulan Disetujui', grup: 'Persetujuan', desk: 'Usulan yang sudah diterapkan ke silsilah atau arsip.', cari: true,
      ekspor: () => eksporUsulan('disetujui'), isi: (w) => tab().usulan(w, { q: { status: 'disetujui' } }, { pilihan: [] }) },
    ditolak: { judul: 'Usulan Ditolak', grup: 'Persetujuan', desk: 'Usulan yang tidak diterapkan, beserta alasannya.', cari: true,
      ekspor: () => eksporUsulan('ditolak'), isi: (w) => tab().usulan(w, { q: { status: 'ditolak' } }, { pilihan: [] }) },
    riwayat: { judul: 'Riwayat Persetujuan', grup: 'Persetujuan', desk: 'Semua usulan dari awal: menunggu, perlu perbaikan, disetujui, dan ditolak.', cari: true,
      ekspor: (r) => eksporUsulan('semua'),
      isi: (w, r) => tab().usulan(w, { q: { status: ['semua', 'menunggu', 'perbaikan', 'disetujui', 'ditolak'].indexOf(r.q.status) > -1 ? r.q.status : 'semua' } }, { dasar: '#/admin/riwayat', pilihan: ['semua', 'menunggu', 'perbaikan', 'disetujui', 'ditolak'] }) },
    'hak-akses': { judul: 'Hak Akses', grup: 'Sistem', desk: 'Apa saja yang bisa dilakukan tamu, anggota keluarga, dan admin.', isi: hakAkses },
    log: { judul: 'Log Aktivitas', grup: 'Sistem', desk: 'Jejak setiap perubahan data: siapa, kapan, dan apa yang diubah.', isi: (w) => tab().riwayat(w) },
    pengaturan: { judul: 'Pengaturan Website', grup: 'Sistem', desk: 'Identitas situs, leluhur pangkal pohon, akses tamu, kontak, dan kartu makam.', isi: (w) => tab().pengaturan(w) },
    profil: { judul: 'Akun Saya', grup: 'Akun', desk: 'Data akun Anda dan penggantian PIN.', isi: (w) => sematan(w, (m) => K.HALAMAN.akun(m)) }
  };

  // ================= Kerangka (shell) =================
  function itemAktif(sub) {
    for (const g of GRUP) for (const it of g.item) {
      if (it.r === sub) return { g, it };
      if (it.sub && it.sub.some((s) => s.r === sub)) return { g, it };
    }
    return null;
  }

  function navHtml(sub) {
    const tutupGrup = pref.baca('grup', {});
    const aktif = itemAktif(sub);
    return GRUP.map((g) => {
      const tertutup = tutupGrup[g.id] && !(aktif && aktif.g === g);
      const isiItem = g.item.map((it) => {
        const kini = aktif && aktif.it === it;
        const n = it.lencana ? jumlah(it.lencana) : 0;
        const lc = n ? '<span class="adm-lencana" data-lencana="' + it.lencana + '">' + n + '</span>' : '<span class="adm-lencana" data-lencana="' + (it.lencana || '') + '" hidden></span>';
        if (!it.sub) {
          return '<li><a href="#/admin' + (it.r ? '/' + it.r : '') + '" class="adm-tautan' + (kini ? ' aktif' : '') + '"' + (kini ? ' aria-current="page"' : '') + ' title="' + esc(it.t) + '">' + IK[it.ik] + '<span class="adm-teks">' + esc(it.t) + '</span>' + (it.lencana ? lc : '') + '</a></li>';
        }
        const buka = kini || pref.baca('sub_' + it.r, false);
        return '<li class="adm-induk' + (buka ? ' buka' : '') + '"><div class="adm-induk-baris"><a href="#/admin/' + it.sub[0].r + '" class="adm-tautan' + (kini ? ' aktif' : '') + '" title="' + esc(it.t) + '">' + IK[it.ik] + '<span class="adm-teks">' + esc(it.t) + '</span></a>' +
          '<button class="adm-buka-sub" data-sub="' + it.r + '" aria-expanded="' + buka + '" aria-label="Submenu ' + esc(it.t) + '">' + IK.turun + '</button></div>' +
          '<ul class="adm-sub">' + it.sub.map((s) => '<li><a href="#/admin/' + s.r + '" class="' + (s.r === sub ? 'aktif' : '') + '"' + (s.r === sub ? ' aria-current="page"' : '') + '>' + esc(s.t) + '</a></li>').join('') + '</ul></li>';
      }).join('');
      if (g.id === 'dasbor') return '<ul class="adm-grup-isi adm-grup-tunggal">' + isiItem + '</ul>';
      return '<div class="adm-grup' + (tertutup ? ' tutup' : '') + '"><button class="adm-grup-judul" data-grup="' + g.id + '" aria-expanded="' + !tertutup + '"><span>' + esc(g.t) + '</span>' + IK.turun + '</button><ul class="adm-grup-isi">' + isiItem + '</ul></div>';
    }).join('');
  }

  function remah(h) {
    const b = ['<a href="#/admin">Admin</a>'];
    if (h.grup && h.grup !== 'Dashboard') b.push('<span>' + esc(h.grup) + '</span>');
    if (h.induk) b.push('<span>' + esc(h.induk) + '</span>');
    if (h.judul !== 'Dashboard') b.push('<span aria-current="page">' + esc(h.judul) + '</span>');
    else b.push('<span aria-current="page">Dashboard</span>');
    return b.join('<i aria-hidden="true">/</i>');
  }

  function kepalaKananHtml() {
    const me = Sesi.me || {};
    const n = jumlah('usulan') + jumlah('akun');
    return '<a class="adm-ikon-tombol" href="#/" title="Lihat situs publik" aria-label="Lihat situs publik">' + IK.luar + '<span class="adm-teks-lebar">Lihat situs</span></a>' +
      '<div class="adm-tarik"><button class="adm-ikon-tombol adm-lonceng" id="admLonceng" aria-haspopup="true" aria-expanded="false" aria-label="Notifikasi' + (n ? ', ' + n + ' perlu ditinjau' : '') + '">' + IK.lonceng + '<span class="adm-titik" ' + (n ? '' : 'hidden') + '>' + n + '</span></button><div class="adm-menu-tarik" id="admNotif" hidden></div></div>' +
      '<div class="adm-tarik"><button class="adm-profil" id="admProfil" aria-haspopup="true" aria-expanded="false">' + avatar({ nama: me.nama || 'Admin', jk: '' }) + '<span class="adm-profil-teks"><b>' + esc((me.nama || 'Admin').split(' ').slice(0, 2).join(' ')) + '</b><small>Administrator</small></span>' + IK.turun + '</button>' +
      '<div class="adm-menu-tarik" id="admProfilMenu" hidden><div class="adm-menu-kepala">' + avatar({ nama: me.nama || 'Admin', jk: '' }) + '<div><b>' + esc(me.nama || '') + '</b><small>' + esc(me.no_hp || '') + '</small></div></div>' +
      '<a href="#/admin/profil">' + IK.kunci + 'Akun saya & ganti PIN</a><a href="#/">' + IK.luar + 'Lihat situs publik</a><button data-keluar>' + IK.keluar + 'Keluar</button></div></div>' +
      '<button class="adm-keluar" data-keluar title="Keluar">' + IK.keluar + '<span class="adm-teks-lebar">Keluar</span></button>';
  }

  function notifHtml() {
    const nU = (K.S.notifAdmin || {}).usulan || [], nA = (K.S.notifAdmin || {}).akun || [];
    if (!nU.length && !nA.length) return '<div class="adm-menu-kepala"><div><b>Notifikasi</b><small>Semua sudah ditinjau</small></div></div><p class="adm-kosong-kecil">' + IK.centang + 'Tidak ada yang menunggu keputusan Anda.</p>';
    return '<div class="adm-menu-kepala"><div><b>Notifikasi</b><small>' + (nU.length + nA.length) + ' perlu ditinjau</small></div></div>' +
      (nU.length ? '<a href="#/admin/usulan">' + IK.kotakMasuk + '<span><b>' + nU.length + ' usulan data</b><small>' + esc(nU.slice(0, 2).map((u) => u.nama_pengusul).join(', ')) + (nU.length > 2 ? ', …' : '') + '</small></span></a>' : '') +
      (nA.length ? '<a href="#/admin/akun">' + IK.akun + '<span><b>' + nA.length + ' pendaftaran akun</b><small>' + esc(nA.slice(0, 2).map((a) => a.nama).join(', ')) + (nA.length > 2 ? ', …' : '') + '</small></span></a>' : '');
  }

  /** Perbarui lencana & lonceng tanpa menggambar ulang halaman. */
  function perbaruiLencana() {
    if (!document.body.classList.contains('mode-admin')) return;
    $$('[data-lencana]').forEach((el) => { const k = el.dataset.lencana; const n = k ? jumlah(k) : 0; el.textContent = n; el.hidden = !n; });
    const n = jumlah('usulan') + jumlah('akun'), t = $('.adm-lonceng .adm-titik');
    if (t) { t.textContent = n; t.hidden = !n; }
    const m = $('#admNotif'); if (m) m.innerHTML = notifHtml();
  }

  function tampil(main, r) {
    // Rute lama /kelola → /admin
    if (r.nama === 'kelola') { location.replace('#/admin/' + (ALIH[r.sub] || '')); return; }
    if (r.sub === 'pengguna') { location.replace('#/admin/akun'); return; }   // menu lama digabung ke Akun & Pengguna
    if (!Sesi.token) { location.replace('#/masuk?ke=' + encodeURIComponent(location.hash)); return; }
    if (!Sesi.admin) {
      document.body.classList.remove('mode-admin');
      main.innerHTML = '<div class="wadah bagian"><div class="kartu kosong" style="max-width:560px;margin:0 auto">' + IK.perisai + '<h3>Akses ditolak</h3><p>Panel administrasi hanya untuk admin keluarga. Bila Anda perlu mengubah data, kirim usulan lewat menu Akun.</p><a class="tombol" href="#/">Kembali ke Beranda</a></div></div>';
      return;
    }
    if (Sesi.me && Sesi.me.wajib_ganti_pin) {
      document.body.classList.remove('mode-admin');
      main.innerHTML = '<div class="wadah bagian"><div class="kartu kosong" style="max-width:600px;margin:0 auto">' + IK.kunci + '<h3>Ganti PIN admin terlebih dahulu</h3><p>Aturan keamanan baru mewajibkan PIN admin minimal 8 angka. Setelah PIN diganti, Panel Administrasi langsung bisa dibuka lagi.</p><a class="tombol" href="#/akun?ganti=pin">Ganti PIN sekarang</a></div></div>';
      return;
    }
    const sub = HAL[r.sub] ? r.sub : '';
    const h = HAL[sub];
    const ciut = pref.baca('ciut', false);
    document.body.classList.toggle('adm-ciut', !!ciut);
    document.title = h.judul + ' · Panel Administrasi KIEM';
    const navLama = $('.adm-nav'), gulirNav = navLama ? navLama.scrollTop : null;
    main.innerHTML = '<div class="adm">' +
      '<header class="adm-kepala">' +
        '<button class="adm-ikon-tombol adm-hamburger" id="admLaci" aria-label="Buka menu" aria-controls="admSisi" aria-expanded="false">' + IK.garisTiga + '</button>' +
        '<a class="adm-merek" href="#/admin"><img src="assets/logo.png" alt="" width="36" height="36"><span><strong>KIEM</strong><small>Panel Administrasi</small></span></a>' +
        '<nav class="adm-remah adm-remah-kepala" aria-label="Lokasi halaman">' + remah(h) + '</nav>' +
        (API.DEMO ? '<span class="adm-demo" title="Data contoh, belum terhubung ke Google Sheets">Mode contoh</span>' : '') +
        '<div class="adm-kepala-kanan">' + kepalaKananHtml() + '</div>' +
      '</header>' +
      '<aside class="adm-sisi" id="admSisi" aria-label="Menu administrasi"><nav class="adm-nav">' + navHtml(sub) + '</nav>' +
        '<div class="adm-sisi-kaki"><button class="adm-ciutkan" id="admCiut" aria-pressed="' + !!ciut + '">' + (ciut ? IK.lebar : IK.ciut) + '<span class="adm-teks">Ciutkan menu</span></button>' +
        '<small class="adm-teks">KIEM v' + esc((window.KIEM_VERSI || {}).versi || '') + '</small></div></aside>' +
      '<div class="adm-tirai" id="admTirai" hidden></div>' +
      '<div class="adm-utama"><div class="adm-isi">' +
        '<div class="adm-judul"><div><nav class="adm-remah adm-remah-isi" aria-label="Lokasi halaman">' + remah(h) + '</nav><h1>' + esc(h.judul) + '</h1><p>' + esc(h.desk) + '</p></div>' +
        '<div class="adm-aksi">' + ((h.ekspor || EKSPOR[sub]) ? '<button class="tombol garis" data-ekspor title="Unduh data halaman ini sebagai CSV (bisa dibuka di Excel/Google Sheets)">' + IK.ekspor + 'Ekspor CSV</button>' : '') + (h.aksi || []).map((a, i) => '<button class="tombol ' + (a[3] === 'garis' ? 'garis' : '') + '" data-aksi-hal="' + i + '">' + (IK[a[2]] || '') + esc(a[0]) + '</button>').join('') + '</div></div>' +
        (h.statistik ? '<div class="adm-stat" id="admStat">' + h.statistik().map(kartuStat).join('') + '</div>' : '') +
        (h.cari ? '<div class="adm-alat"><label class="adm-cari">' + IK.cari + '<input type="search" class="input" id="admCari" placeholder="Cari di halaman ini…" aria-label="Cari di halaman ini"></label><span class="adm-info" id="admInfo"></span></div>' : '') +
        '<div id="admHal" class="adm-hal adm-hal-' + (sub || 'dasbor') + '"><div class="adm-kerangka"><div class="kerangka" style="height:110px"></div><div class="kerangka" style="height:220px"></div></div></div>' +
      '</div></div></div>';

    // Pertahankan posisi gulir menu samping agar menu tidak melompat ke atas saat berpindah halaman
    const nav = $('.adm-nav');
    if (nav) {
      if (gulirNav !== null) nav.scrollTop = gulirNav;
      const ak = $('.adm-nav .aktif');
      if (ak) {
        const atas = ak.getBoundingClientRect().top - nav.getBoundingClientRect().top;
        if (atas < 0 || atas + ak.offsetHeight > nav.clientHeight) nav.scrollTop += atas - nav.clientHeight / 2 + ak.offsetHeight / 2;
      }
    }
    ikatShell(h);
    const eb = $('[data-ekspor]'); if (eb) eb.onclick = () => sibuk(eb, () => unduhCsv(sub || 'dasbor', h.ekspor || EKSPOR[sub], r));
    const w = $('#admHal');
    Promise.resolve(h.isi(w, r)).catch((e) => { w.innerHTML = '<div class="kartu kosong">Terjadi kesalahan: ' + esc(e.message) + '</div>'; });
    pasangDaftar(w, h);
  }

  function ikatShell(h) {
    // Aksi kontekstual di judul halaman
    $$('[data-aksi-hal]').forEach((b) => b.addEventListener('click', () => {
      const a = h.aksi[Number(b.dataset.aksiHal)];
      if (typeof a[1] === 'function') return a[1]();
      const t = $('#admHal ' + a[1]); if (t) t.click(); else notif('Tunggu sebentar, halaman masih dimuat.');
    }));
    // Ciutkan bilah sisi (desktop/tablet)
    $('#admCiut').onclick = () => { const c = !document.body.classList.contains('adm-ciut'); pref.tulis('ciut', c); document.body.classList.toggle('adm-ciut', c); $('#admCiut').innerHTML = (c ? IK.lebar : IK.ciut) + '<span class="adm-teks">Ciutkan menu</span>'; $('#admCiut').setAttribute('aria-pressed', c); };
    // Laci ponsel
    const laci = (buka) => { document.body.classList.toggle('adm-laci-buka', buka); $('#admTirai').hidden = !buka; $('#admLaci').setAttribute('aria-expanded', buka); if (buka) { const a = $('.adm-sisi a'); if (a) a.focus(); } };
    $('#admLaci').onclick = () => laci(!document.body.classList.contains('adm-laci-buka'));
    $('#admTirai').onclick = () => laci(false);
    $('#admSisi').addEventListener('click', (e) => { if (e.target.closest('a')) laci(false); });
    // Kelompok & submenu
    $('#admSisi').addEventListener('click', (e) => {
      const g = e.target.closest('[data-grup]');
      if (g) { const box = g.parentElement, t = !box.classList.contains('tutup'); box.classList.toggle('tutup', t); g.setAttribute('aria-expanded', !t); const s = pref.baca('grup', {}); s[g.dataset.grup] = t; pref.tulis('grup', s); }
      const sb = e.target.closest('[data-sub]');
      if (sb) { const li = sb.closest('.adm-induk'), b = !li.classList.contains('buka'); li.classList.toggle('buka', b); sb.setAttribute('aria-expanded', b); pref.tulis('sub_' + sb.dataset.sub, b); }
    });
    // Menu tarik (lonceng & profil)
    const tarik = (tombol, menu, isi) => {
      tombol.onclick = (e) => {
        e.stopPropagation();
        const buka = menu.hidden;
        $$('.adm-menu-tarik').forEach((m) => { m.hidden = true; }); $$('.adm-tarik > button').forEach((b) => b.setAttribute('aria-expanded', 'false'));
        if (buka) { if (isi) menu.innerHTML = isi(); menu.hidden = false; tombol.setAttribute('aria-expanded', 'true'); }
      };
    };
    tarik($('#admLonceng'), $('#admNotif'), notifHtml);
    tarik($('#admProfil'), $('#admProfilMenu'));
    $$('[data-keluar]').forEach((b) => b.addEventListener('click', keluar));
  }

  async function keluar() {
    if (!(await konfirmasi('Keluar dari panel?', 'Anda akan keluar dari akun admin di perangkat ini.', 'Keluar'))) return;
    Sesi.keluar(); K.S.siap = false; K.S.lencanaAdmin = 0; K.S.notifAdmin = {};
    document.body.classList.remove('mode-admin', 'adm-laci-buka');
    notif('Anda sudah keluar.'); location.hash = '#/'; K.muatData();
  }

  // Tutup menu tarik & laci: klik di luar, Esc, pindah halaman
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.adm-tarik')) { $$('.adm-menu-tarik').forEach((m) => { m.hidden = true; }); $$('.adm-tarik > button').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !document.body.classList.contains('mode-admin')) return;
    $$('.adm-menu-tarik').forEach((m) => { m.hidden = true; });
    if (document.body.classList.contains('adm-laci-buka')) { document.body.classList.remove('adm-laci-buka'); const t = $('#admTirai'); if (t) t.hidden = true; }
  });
  window.addEventListener('hashchange', () => document.body.classList.remove('adm-laci-buka'));

  /** Di dalam panel, tautan ke halaman publik dialihkan ke padanannya di panel. */
  const PADANAN = { pohon: 'silsilah', garis: 'garis', usulan: 'data', keluarga: 'anggota', kelola: '', akun: 'profil' };
  document.addEventListener('click', (e) => {
    if (!document.body.classList.contains('mode-admin')) return;
    const a = e.target.closest('a[href^="#/"]'); if (!a || a.closest('.adm-kepala')) return;
    const m = /^#\/([a-z]+)(\/[^?]*)?(\?.*)?$/.exec(a.getAttribute('href')); if (!m || !(m[1] in PADANAN)) return;
    let tujuan = PADANAN[m[1]];
    if (m[1] === 'kelola') tujuan = ALIH[(m[2] || '').replace('/', '')] || '';
    a.setAttribute('href', '#/admin' + (tujuan ? '/' + tujuan : '') + (m[3] || ''));
  }, true);

  // ================= Daftar: pencarian + paginasi otomatis =================
  /** Memasang paginasi pada setiap tabel/daftar kartu di area kerja, dan pencarian bila diaktifkan. */
  function pasangDaftar(akar, h) {
    const cariEl = $('#admCari');
    const daftar = new Map();
    function kandidat() {
      return $$('table.tabel > tbody, .daftar-tumpuk, .kisi-foto', akar).filter((el) => !el.closest('.modal') && !el.closest('#uSaya') && !el.closest('.adm-tanpa-hal') && !el.closest('.adm-sematan'));
    }
    function terapkan(el) {
      let st = daftar.get(el);
      if (!st) {
        st = { hal: 1 }; daftar.set(el, st);
        new MutationObserver(() => { if (st.mengurut) { st.mengurut = false; return; } st.hal = 1; if (st.urut) urutkan(el, st); terapkan(el); }).observe(el, { childList: true });
        if (el.tagName === 'TBODY') pasangUrut(el, st);
      }
      const per = el.tagName === 'TBODY' ? 20 : el.classList.contains('kisi-foto') ? 12 : 8;
      const semua = Array.from(el.children).filter((x) => !x.classList.contains('kosong'));
      const q = cariEl ? cariEl.value.toLowerCase().trim() : '';
      const cocok = semua.filter((x) => !q || x.textContent.toLowerCase().indexOf(q) > -1);
      const jmlHal = Math.max(1, Math.ceil(cocok.length / per));
      st.hal = Math.min(st.hal, jmlHal);
      semua.forEach((x) => { x.hidden = true; });
      cocok.slice((st.hal - 1) * per, st.hal * per).forEach((x) => { x.hidden = false; });
      // posisi bilah halaman: setelah tabel-wadah untuk tabel
      const jangkar = el.tagName === 'TBODY' ? el.closest('.tabel-wadah') || el.closest('table') : el;
      let bilah = jangkar.nextElementSibling && jangkar.nextElementSibling.classList.contains('adm-halaman') ? jangkar.nextElementSibling : null;
      if (!bilah) { bilah = document.createElement('nav'); bilah.className = 'adm-halaman'; bilah.setAttribute('aria-label', 'Halaman daftar'); jangkar.after(bilah); }
      if (q && !cocok.length && semua.length) {
        bilah.innerHTML = '<div class="adm-kosong-cari">' + IK.cari + 'Tidak ada yang cocok dengan “' + esc(q) + '”.</div>';
        if (el.tagName === 'TBODY') jangkar.hidden = true;
        return;
      }
      if (el.tagName === 'TBODY') jangkar.hidden = false;
      if (cocok.length <= per) { bilah.innerHTML = cocok.length > 3 ? '<span class="adm-hal-info">' + cocok.length + ' data</span>' : ''; return; }
      const awal = (st.hal - 1) * per + 1, akhir = Math.min(st.hal * per, cocok.length);
      const nomor = [];
      for (let i = 1; i <= jmlHal; i++) if (i === 1 || i === jmlHal || Math.abs(i - st.hal) <= 1) nomor.push(i); else if (nomor[nomor.length - 1] !== '…') nomor.push('…');
      bilah.innerHTML = '<span class="adm-hal-info">Menampilkan ' + awal + '–' + akhir + ' dari ' + cocok.length + '</span><div class="adm-hal-tombol">' +
        '<button data-hal="' + (st.hal - 1) + '"' + (st.hal === 1 ? ' disabled' : '') + ' aria-label="Halaman sebelumnya">‹</button>' +
        nomor.map((n) => n === '…' ? '<span>…</span>' : '<button data-hal="' + n + '"' + (n === st.hal ? ' class="aktif" aria-current="page"' : '') + '>' + n + '</button>').join('') +
        '<button data-hal="' + (st.hal + 1) + '"' + (st.hal === jmlHal ? ' disabled' : '') + ' aria-label="Halaman berikutnya">›</button></div>';
      bilah.onclick = (e) => { const b = e.target.closest('[data-hal]'); if (!b || b.disabled) return; st.hal = Number(b.dataset.hal); terapkan(el); jangkar.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    }
    function pindai() { kandidat().forEach((el) => terapkan(el)); }
    /** Pengurutan kolom: klik judul kolom (atau Enter) untuk urut naik/turun. */
    function urutkan(el, st) {
      const i = st.urut.i, arah = st.urut.arah, teks = (tr) => { const td = tr.children[i]; return td ? td.textContent.trim() : ''; };
      const rows = Array.from(el.children).sort((a, b) => arah * teks(a).localeCompare(teks(b), 'id', { numeric: true, sensitivity: 'base' }));
      st.mengurut = true; rows.forEach((r) => el.appendChild(r));
    }
    function pasangUrut(el, st) {
      const tabel = el.closest('table'); if (!tabel) return;
      $$('thead th', tabel).forEach((th, i) => {
        if (!th.textContent.trim() || th.classList.contains('sel-aksi')) return;
        th.classList.add('adm-urut'); th.tabIndex = 0; th.setAttribute('aria-sort', 'none'); th.title = 'Urutkan menurut ' + th.textContent.trim();
        th.insertAdjacentHTML('beforeend', '<span class="adm-urut-ik" aria-hidden="true"></span>');
        const jalan = () => {
          st.urut = { i: i, arah: st.urut && st.urut.i === i ? -st.urut.arah : 1 };
          $$('thead th', tabel).forEach((x) => { if (x.classList.contains('adm-urut')) x.setAttribute('aria-sort', 'none'); });
          th.setAttribute('aria-sort', st.urut.arah > 0 ? 'ascending' : 'descending');
          urutkan(el, st); st.hal = 1; terapkan(el);
        };
        th.addEventListener('click', jalan);
        th.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jalan(); } });
      });
    }
    new MutationObserver(() => { kandidat().forEach((el) => { if (!daftar.has(el)) terapkan(el); }); }).observe(akar, { childList: true, subtree: true });
    if (cariEl) cariEl.addEventListener('input', () => { daftar.forEach((st) => { st.hal = 1; }); pindai(); });
    pindai();
  }

  // ================= Ekspor CSV =================
  const tglFile = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()); };
  function csv(kolom, baris) {
    const sel = (v) => { v = v === undefined || v === null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\ufeff' + [kolom].concat(baris).map((r) => r.map(sel).join(',')).join('\r\n');
  }
  async function unduhCsv(nama, fn, r) {
    const hasil = await fn(r || {});
    if (!hasil) return;
    if (!hasil.baris.length) { notif('Tidak ada data untuk diekspor.', true); return; }
    const blob = new Blob([csv(hasil.kolom, hasil.baris)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kiem-' + nama + '-' + tglFile() + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    notif(hasil.baris.length + ' baris diekspor ke ' + a.download + '.');
  }
  const nm = (id) => { const p = Sil.get(id); return p ? p.nama : (id || ''); };
  async function eksporUsulan(status) {
    const res = await API.panggil('usulan.daftar', { status: status });
    if (!res.success) { notif(res.message, true); return null; }
    const J = K.Kelola.JENIS, ST = { menunggu: 'Menunggu', perbaikan: 'Perlu perbaikan', disetujui: 'Disetujui', ditolak: 'Ditolak' };
    return { kolom: ['ID', 'Tanggal', 'Pengusul', 'Nomor HP', 'Jenis', 'Untuk', 'Status', 'Keterangan', 'Catatan admin', 'Diproses oleh', 'Tanggal proses'],
      baris: res.data.usulan.map((u) => [u.id, u.tanggal, u.nama_pengusul, u.no_hp, J[u.jenis] || u.jenis, u.jenis === 'tambah' ? (u.data.nama || '') : u.jenis === 'sejarah' ? (((K.S.arsip || []).find((a) => a.id === u.target_id) || {}).judul || u.target_id) : nm(u.target_id), ST[u.status] || u.status, u.keterangan, u.catatan_admin, u.diproses_oleh, u.diproses_tgl]) };
  }
  async function eksporAkun(hanyaAdmin) {
    const res = await API.panggil('akun.daftar');
    if (!res.success) { notif(res.message, true); return null; }
    return { kolom: ['Nama', 'Nomor HP', 'Peran', 'Status', 'Nama di silsilah', 'Terdaftar', 'Masuk terakhir'],
      baris: res.data.akun.filter((a) => !hanyaAdmin || a.peran === 'admin').map((a) => [a.nama, a.no_hp, a.peran, a.status, nm(a.anggota_id), a.dibuat, a.login_terakhir]) };
  }
  const EKSPOR = {
    anggota: () => ({ kolom: ['ID', 'Nama', 'Panggilan', 'Jenis kelamin', 'Generasi', 'Status', 'Hubungan', 'Ayah', 'Ibu', 'Pasangan', 'Cabang', 'Anak ke-', 'Tempat lahir', 'Tanggal lahir', 'Tanggal wafat', 'Nomor HP', 'Alamat'],
      baris: Sil.daftar.slice().sort((a, b) => (a.gen || 99) - (b.gen || 99) || a.id.localeCompare(b.id)).map((p) => [p.id, p.nama, p.panggilan, p.jk === 'P' ? 'Perempuan' : 'Laki-laki', p.gen || '', p.wafat ? 'Wafat' : 'Hidup',
        p.akar === p || (Sil.akar && Sil.akar.id === p.id) ? 'Leluhur' : p.menantu ? 'Pasangan' : p.darah ? 'Keturunan' : 'Belum terhubung', nm(p.ayah_id), nm(p.ibu_id), Sil.pasanganDari(p).map((x) => x.nama).join('; '), p.cabang ? nm(p.cabang) : '', p.anak_ke, p.tempat_lahir, p.tgl_lahir, p.tgl_wafat, p.no_hp, p.alamat]) }),
    akun: () => eksporAkun(false),
    galeri: () => ({ kolom: ['Judul', 'Lokasi', 'Tanggal', 'Akses', 'Tampil', 'Pilihan utama', 'Urutan', 'URL gambar', 'Keterangan'], baris: (K.S.galeri || []).map((x) => [x.judul, x.lokasi, x.tanggal, x.akses, x.tampil, x.unggulan, x.urutan, x.gambar_url, x.keterangan]) }),
    agenda: () => ({ kolom: ['Jenis', 'Judul', 'Tanggal', 'Jam', 'Lokasi', 'Akses', 'Tampil', 'Jumlah hadir', 'Daftar hadir'], baris: (K.S.agenda || []).map((x) => [x.jenis, x.judul, x.tanggal, x.jam, x.lokasi, x.akses, x.tampil, x.hadir || 0, (x.daftar_hadir || []).join('; ')]) }),
    kabar: () => ({ kolom: ['Jenis', 'Judul', 'Tanggal', 'Akses', 'Tampil', 'Anggota terkait', 'Ditulis oleh', 'Isi'], baris: (K.S.kabar || []).map((x) => [x.jenis, x.judul, x.tanggal, x.akses, x.tampil, String(x.anggota_id || '').split(',').filter(Boolean).map(nm).join('; '), x.dibuat_oleh, x.isi]) }),
    arsip: () => ({ kolom: ['ID', 'Judul', 'Tahun', 'Kategori', 'Tampil', 'Urutan', 'Isi'], baris: (K.S.arsip || []).map((x) => [x.id, x.judul, x.tahun, x.kategori, x.tampil, x.urutan, x.isi]) }),
    usulan: () => eksporUsulan('menunggu'),
    log: async () => {
      const res = await API.panggil('log.daftar', { batas: 1000 });
      if (!res.success) { notif(res.message, true); return null; }
      const A = K.Kelola.AKSI;
      return { kolom: ['Waktu', 'Nama', 'Nomor HP', 'Aksi', 'Keterangan'], baris: res.data.log.map((x) => [x.waktu, x.nama, x.no_hp, (A[x.aksi] || [x.aksi])[0], x.detail]) };
    }
  };

  // ================= Halaman: Dashboard =================
  function kartuStat(s) {
    return '<a class="adm-statk' + (s.nada ? ' ' + s.nada : '') + '"' + (s.h ? ' href="' + s.h + '"' : '') + '><span class="adm-statk-ikon">' + (IK[s.ik] || '') + '</span><span class="adm-statk-teks"><small>' + esc(s.label) + '</small><b>' + esc(String(s.nilai)) + '</b>' + (s.ket ? '<em>' + esc(s.ket) + '</em>' : '') + '</span></a>';
  }
  function statAnggota() {
    const st = Sil.statistik();
    return [{ ik: 'orang', label: 'Total tercatat', nilai: st.total, ket: st.keturunan + ' keturunan langsung' }, { ik: 'centang', label: 'Masih hidup', nilai: st.hidup, ket: 'dari ' + st.total + ' orang' },
      { ik: 'riwayat', label: 'Telah wafat', nilai: st.wafat, ket: 'Alm. / Almh.' }, { ik: 'pohon', label: 'Generasi', nilai: st.generasi, ket: 'dari leluhur' }];
  }
  function statKonten(l, satuan) {
    l = l || [];
    const tersembunyi = l.filter((x) => x.tampil === 'tidak').length, keluarga = l.filter((x) => x.akses === 'keluarga').length;
    return [{ ik: satuan === 'foto' ? 'galeri' : satuan === 'kabar' ? 'kabar' : 'arsip', label: 'Total ' + satuan, nilai: l.length },
      { ik: 'mata', label: 'Tampil', nilai: l.length - tersembunyi, ket: tersembunyi ? tersembunyi + ' disembunyikan' : 'semua tampil' },
      { ik: 'kunci', label: 'Khusus keluarga', nilai: keluarga, ket: 'perlu masuk untuk melihat' }];
  }
  function hariIni() { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function statAgenda() {
    const l = K.S.agenda || [], kini = hariIni();
    const datang = l.filter((a) => String(a.tanggal) >= kini).sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)));
    return [{ ik: 'agenda', label: 'Total agenda', nilai: l.length }, { ik: 'riwayat', label: 'Akan datang', nilai: datang.length, ket: datang[0] ? 'terdekat ' + KartuBeranda.tglPanjang(datang[0].tanggal) : 'belum ada' },
      { ik: 'orang', label: 'Konfirmasi hadir', nilai: l.reduce((n, a) => n + (Number(a.hadir) || 0), 0), ket: 'seluruh agenda' }];
  }

  async function dasbor(w) {
    const me = Sesi.me || {}, st = Sil.statistik(), kini = hariIni();
    const datang = (K.S.agenda || []).filter((a) => String(a.tanggal) >= kini).sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)));
    const jam = new Date().getHours(), salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
    // Keluarga inti = pasangan suami-istri yang tercatat (unik)
    const pasang = new Set();
    Sil.daftar.forEach((p) => (p.pasangan || []).forEach((q) => pasang.add([p.id, q].sort().join('|'))));
    const kk = pasang.size;
    w.innerHTML = '<div class="adm-sapa"><div><b>' + salam + ', ' + esc((me.nama || '').split(' ')[0]) + '.</b><span>' + esc(KartuBeranda.tglPanjang(kini)) + '</span></div><a class="tombol garis kecil" href="#/">' + IK.luar + 'Buka situs publik</a></div>' +
      '<div class="adm-stat adm-stat-6" id="dStat">' + [
        { ik: 'orang', label: 'Total anggota', nilai: st.total, ket: st.hidup + ' hidup · ' + st.wafat + ' wafat', h: '#/admin/anggota' },
        { ik: 'hatiPenuh', label: 'Total keluarga', nilai: kk, ket: 'pasangan suami-istri tercatat', h: '#/admin/silsilah' },
        { ik: 'generasi', label: 'Total generasi', nilai: st.generasi, ket: 'dari leluhur sampai termuda', h: '#/admin/silsilah' },
        { ik: 'riwayat', label: 'Total usulan', nilai: '…', ket: 'memuat', h: '#/admin/riwayat' },
        { ik: 'kotakMasuk', label: 'Menunggu persetujuan', nilai: '…', ket: 'memuat', h: '#/admin/usulan' },
        { ik: 'akun', label: 'Pendaftaran akun', nilai: '…', ket: 'memuat', h: '#/admin/akun' }].map(kartuStat).join('') + '</div>' +
      '<div class="adm-kisi-2">' +
        '<section class="kartu adm-panel"><div class="adm-panel-kepala"><h2>' + IK.kotakMasuk + 'Perlu tindakan</h2><a href="#/admin/usulan">Lihat semua</a></div><div id="dTindak"><div class="kerangka" style="height:150px"></div></div></section>' +
        '<section class="kartu adm-panel"><div class="adm-panel-kepala"><h2>' + IK.orang + 'Statistik penambahan anggota</h2><small class="adm-redup">6 bulan terakhir</small></div><div id="dTambah"><div class="kerangka" style="height:150px"></div></div></section>' +
      '</div>' +
      '<div class="adm-kisi-3">' +
        '<section class="kartu adm-panel"><div class="adm-panel-kepala"><h2>' + IK.pohon + 'Sebaran per generasi</h2><a href="#/admin/silsilah">Pohon</a></div>' + sebaranGenerasi() + '</section>' +
        '<section class="kartu adm-panel"><div class="adm-panel-kepala"><h2>' + IK.galeri + 'Konten situs</h2></div><ul class="adm-ringkas">' +
          [['galeri', 'Foto galeri', (K.S.galeri || []).length, '#/admin/galeri'], ['kabar', 'Kabar keluarga', (K.S.kabar || []).length, '#/admin/kabar'], ['arsip', 'Arsip sejarah', (K.S.arsip || []).length, '#/admin/arsip'], ['agenda', 'Agenda', (K.S.agenda || []).length, '#/admin/agenda']]
            .map((x) => '<li><a href="' + x[3] + '">' + IK[x[0]] + '<span>' + x[1] + '</span><b>' + x[2] + '</b></a></li>').join('') + '</ul>' +
          (datang[0] ? '<p class="adm-redup" style="margin:12px 0 0">' + IK.agenda + ' Agenda terdekat: <b>' + esc(datang[0].judul) + '</b>, ' + esc(KartuBeranda.tglPanjang(datang[0].tanggal).split(' · ')[0]) + '</p>' : '') + '</section>' +
        '<section class="kartu adm-panel"><div class="adm-panel-kepala"><h2>' + IK.plus + 'Pintasan</h2></div><div class="adm-pintasan">' +
          [['orang', 'Tambah anggota', '#/admin/anggota', 'tambah'], ['kabar', 'Tulis kabar', '#/admin/kabar'], ['agenda', 'Buat agenda', '#/admin/agenda'], ['galeri', 'Unggah foto', '#/admin/galeri'], ['akun', 'Buat akun', '#/admin/akun'], ['gerigi', 'Pengaturan', '#/admin/pengaturan']]
            .map((x) => '<a href="' + x[2] + '"' + (x[3] ? ' data-pintas="tambah"' : '') + '>' + IK[x[0]] + '<span>' + x[1] + '</span></a>').join('') + '</div></section>' +
      '</div>';
    const pt = $('[data-pintas]', w); if (pt) pt.addEventListener('click', (e) => { e.preventDefault(); tambahAnggota(); });

    const [u, a, lg] = await Promise.all([API.panggil('usulan.daftar', { status: 'semua' }), API.panggil('akun.daftar'), API.panggil('log.daftar', { batas: 500 })]);
    if (!$('#dStat')) return;
    const semuaU = u.success ? u.data.usulan : [];
    const lu = semuaU.filter((x) => x.status === 'menunggu'), la = a.success ? a.data.akun.filter((x) => x.status === 'menunggu') : [];
    K.S.notifAdmin = { usulan: lu, akun: la }; K.S.lencanaAdmin = lu.length + la.length; perbaruiLencana();
    const kartu = $$('.adm-statk', $('#dStat'));
    const nP = semuaU.filter((x) => x.status === 'perbaikan').length;
    kartu[3].outerHTML = kartuStat({ ik: 'riwayat', label: 'Total usulan', nilai: semuaU.length, ket: semuaU.filter((x) => x.status === 'disetujui').length + ' disetujui · ' + semuaU.filter((x) => x.status === 'ditolak').length + ' ditolak', h: '#/admin/riwayat' });
    kartu[4].outerHTML = kartuStat({ ik: 'kotakMasuk', label: 'Menunggu persetujuan', nilai: lu.length, ket: lu.length ? 'perlu keputusan Anda' + (nP ? ' · ' + nP + ' perlu perbaikan' : '') : (nP ? nP + ' menunggu perbaikan pengusul' : 'semua sudah diproses'), h: '#/admin/usulan', nada: lu.length ? 'emas' : '' });
    kartu[5].outerHTML = kartuStat({ ik: 'akun', label: 'Pendaftaran akun', nilai: la.length, ket: a.success ? a.data.akun.filter((x) => x.status === 'aktif').length + ' akun aktif' : '', h: '#/admin/akun', nada: la.length ? 'emas' : '' });

    const J = K.Kelola.JENIS;
    const tindak = lu.slice(0, 4).map((x) => { const t = Sil.get(x.target_id); const judul = x.jenis === 'tambah' ? (x.data.nama || '—') : x.jenis === 'sejarah' ? (((K.S.arsip || []).find((r) => r.id === x.target_id) || {}).judul || x.target_id) : (t ? t.nama : x.target_id); return '<li><span class="adm-tanda ' + (x.jenis === 'hapus' ? 'merah' : 'emas') + '">' + IK.kotakMasuk + '</span><div><b>' + esc((J[x.jenis] || x.jenis) + ': ' + judul) + '</b><small>oleh ' + esc(x.nama_pengusul) + ' · ' + esc(x.tanggal) + '</small></div><a class="tombol kecil" href="#/admin/usulan">Tinjau</a></li>'; })
      .concat(la.slice(0, 3).map((x) => '<li><span class="adm-tanda">' + IK.akun + '</span><div><b>' + esc(x.nama) + ' mendaftar</b><small>' + esc(x.no_hp) + ' · ' + esc(x.dibuat) + '</small></div><a class="tombol garis kecil" href="#/admin/akun">Periksa</a></li>'));
    $('#dTindak').innerHTML = tindak.length ? '<ul class="adm-daftar-ringkas">' + tindak.join('') + '</ul>' : '<div class="adm-kosong">' + IK.centang + '<b>Semua beres</b><span>Tidak ada usulan atau pendaftaran yang menunggu.</span></div>';

    // Penambahan anggota per bulan: usulan "tambah" yang disetujui + penambahan langsung oleh admin (log)
    const log = lg.success ? lg.data.log : [];
    const bulan = [];
    const d0 = new Date(); d0.setDate(1);
    for (let i = 5; i >= 0; i--) { const d = new Date(d0.getFullYear(), d0.getMonth() - i, 1); bulan.push({ k: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), t: d.toLocaleDateString('id-ID', { month: 'short' }), n: 0 }); }
    const tambahKe = (waktu) => { const b = bulan.find((x) => String(waktu || '').slice(0, 7) === x.k); if (b) b.n++; };
    semuaU.filter((x) => x.jenis === 'tambah' && x.status === 'disetujui').forEach((x) => tambahKe(x.diproses_tgl));
    log.filter((x) => x.aksi === 'ANGGOTA_TAMBAH').forEach((x) => tambahKe(x.waktu));
    const total = bulan.reduce((n, b) => n + b.n, 0), maks = Math.max(1, ...bulan.map((b) => b.n));
    $('#dTambah').innerHTML = '<div class="adm-grafik" role="img" aria-label="Penambahan anggota per bulan: ' + bulan.map((b) => b.t + ' ' + b.n).join(', ') + '">' +
      bulan.map((b) => '<div class="adm-grafik-kol" title="' + b.t + ': ' + b.n + ' anggota"><b>' + b.n + '</b><i style="height:' + Math.max(4, Math.round(b.n / maks * 100)) + '%"></i><span>' + b.t + '</span></div>').join('') + '</div>' +
      '<p class="adm-redup" style="margin:10px 0 0">' + (total ? '<b>' + total + ' anggota</b> ditambahkan dalam 6 bulan terakhir (lewat usulan yang disetujui dan input admin).' : 'Belum ada penambahan anggota tercatat dalam 6 bulan terakhir.') + '</p>';

  }
  function sebaranGenerasi() {
    const per = {};
    Sil.daftar.forEach((p) => { if (p.gen) per[p.gen] = (per[p.gen] || 0) + 1; });
    const g = Object.keys(per).map(Number).sort((a, b) => a - b), maks = Math.max(1, ...g.map((x) => per[x]));
    if (!g.length) return '<div class="adm-kosong">' + IK.pohon + '<b>Belum ada data</b></div>';
    return '<ul class="adm-batang">' + g.map((x) => '<li><span>Gen ' + x + '</span><i><em style="width:' + Math.round(per[x] / maks * 100) + '%"></em></i><b>' + per[x] + '</b></li>').join('') + '</ul>';
  }

  // ================= Halaman: Silsilah (pohon di dalam panel) =================
  function silsilah(w, r) {
    w.innerHTML = '<div class="adm-pohon"></div>';
    K.HALAMAN.pohon($('.adm-pohon', w), r);
  }
  function tambahAnggota() {
    K.Kelola.modalAnggota('Tambah anggota', {}, '', async (d) => {
      if (!d.ayah_id && !d.ibu_id && !d.pasangan_id && Sil.daftar.length) { notif('Pilih minimal ayah, ibu, atau pasangan.', true); return false; }
      const res = await API.panggil('anggota.simpan', { data: d });
      if (!res.success) { notif(res.message, true); return false; }
      notif(res.message); await K.muatData(true); return true;
    });
  }
  /** Menyematkan halaman publik (garis, formulir data, akun) di area kerja panel tanpa judul ganda. */
  function sematan(w, fn) { w.innerHTML = '<div class="adm-sematan"></div>'; fn($('.adm-sematan', w)); }

  // ================= Halaman: Manajemen Pengguna =================
  // ================= Halaman: Akun & Pengguna (gabungan) =================
  function halAkun(w) {
    w.innerHTML = '<div class="adm-stat" id="akStat">' + ['Administrator', 'Total akun', 'Menunggu persetujuan', 'Nonaktif'].map((l) => kartuStat({ ik: 'akun', label: l, nilai: '…', ket: 'memuat' })).join('') + '</div><div id="akIsi"></div>';
    return tab().akun($('#akIsi', w), {
      setelah(l) {
        const st = $('#akStat'); if (!st) return;
        const admin = l.filter((a) => a.peran === 'admin');
        const tunggu = l.filter((a) => a.status === 'menunggu').length;
        st.innerHTML = [
          { ik: 'perisai', label: 'Administrator', nilai: admin.length, ket: admin.filter((a) => a.status === 'aktif').length + ' aktif' },
          { ik: 'akun', label: 'Total akun', nilai: l.length, ket: l.filter((a) => a.status === 'aktif').length + ' aktif' },
          { ik: 'kotakMasuk', label: 'Menunggu persetujuan', nilai: tunggu, ket: tunggu ? 'perlu diperiksa' : 'tidak ada', nada: tunggu ? 'emas' : '' },
          { ik: 'kunci', label: 'Nonaktif', nilai: l.filter((a) => a.status === 'nonaktif').length, ket: 'tidak bisa masuk' }].map(kartuStat).join('');
      }
    });
  }

  // ================= Halaman: Hak Akses =================
  function hakAkses(w) {
    const pub = K.S.peng.pohon_publik !== 'tidak';
    const ww = ['2', '3', '4'].indexOf(String(K.S.peng.wewenang_anggota || '3')) > -1 ? String(K.S.peng.wewenang_anggota || '3') : 'tidak';
    const wwTeks = ww === 'tidak' ? '<span class="lencana emas">Perlu persetujuan</span>' : '<span class="lencana hijau">Langsung di rumpunnya</span><small class="adm-sel-ket">di luar rumpun: perlu persetujuan</small>';
    const Y = '<span class="adm-ya" aria-label="Boleh">' + IK.centang + '</span>', N = '<span class="adm-tidak" aria-label="Tidak">—</span>';
    const baris = [
      ['Melihat pohon & nama anggota', pub ? Y : '<span class="lencana abu">Dimatikan</span>', Y, Y],
      ['Data pribadi: tanggal lahir, nomor HP, alamat, foto', N, Y, Y],
      ['Galeri, agenda, kabar, arsip berlabel publik', Y, Y, Y],
      ['Konten berlabel "Khusus keluarga"', N, Y, Y],
      ['Konfirmasi kehadiran agenda', N, Y, Y],
      ['Tambah / perbaiki / hapus data anggota', N, wwTeks, '<span class="lencana hijau">Langsung</span>'],
      ['Perbaikan arsip sejarah', N, '<span class="lencana emas">Perlu persetujuan</span>', '<span class="lencana hijau">Langsung</span>'],
      ['Menyetujui atau menolak usulan', N, N, Y],
      ['Mengelola anggota, akun, dan konten', N, N, Y],
      ['Mengubah pengaturan situs', N, N, Y],
      ['Melihat log aktivitas', N, N, Y]
    ];
    w.innerHTML = '<section class="kartu adm-panel adm-tanpa-hal"><div class="adm-panel-kepala"><h2>' + IK.perisai + 'Matriks hak akses</h2></div>' +
      '<div class="tabel-wadah"><table class="tabel adm-matriks"><thead><tr><th>Kemampuan</th><th>Tamu</th><th>Anggota keluarga</th><th>Admin</th></tr></thead><tbody>' +
      baris.map((b) => '<tr><td>' + esc(b[0]) + '</td><td>' + b[1] + '</td><td>' + b[2] + '</td><td>' + b[3] + '</td></tr>').join('') + '</tbody></table></div></section>' +
      '<section class="kartu adm-panel adm-rumpun"><div class="adm-panel-kepala"><h2>' + IK.cabang + 'Wewenang rumpun keluarga</h2></div>' +
        '<p class="adm-redup">Anggota boleh langsung menambah, memperbaiki, atau menghapus data di <b>rumpun keluarganya sendiri</b> tanpa menunggu admin. Rumpun dihitung dari leluhur beberapa generasi di atasnya, lalu seluruh keturunan leluhur itu beserta pasangan mereka. Perubahan di luar rumpun tetap menjadi usulan yang perlu Anda setujui.</p>' +
        '<div class="pilihan-radio adm-ww" id="hWw">' + [
          ['tidak', 'Tidak aktif', 'Semua perubahan anggota menunggu persetujuan admin.'],
          ['2', '2 generasi', 'Mulai dari orang tua: orang tua, saudara kandung, keponakan, dan keturunannya.'],
          ['3', '3 generasi (disarankan)', 'Mulai dari kakek/nenek: paman/bibi, sepupu, dan seluruh keturunannya.'],
          ['4', '4 generasi', 'Mulai dari buyut: rumpun lebih luas, termasuk sepupu dua kali.']
        ].map((x) => '<label><input type="radio" name="hWw" value="' + x[0] + '"' + (ww === x[0] ? ' checked' : '') + '><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></label>').join('') + '</div>' +
        '<ul class="adm-poin adm-ww-aturan"><li><b>Contoh 3 generasi:</b> Ifrah Hamim boleh langsung mengubah data neneknya (Kiem Lian Nio) beserta suami-suaminya, ibunya, saudara, sepupu, dan seluruh keturunan Kiem Lian Nio. Data cabang lain menjadi usulan.</li>' +
          '<li><b>Selalu lewat admin:</b> leluhur pangkal, cabang keluarga lain, menghapus data diri sendiri atau orang yang punya akun, mengubah orang tua leluhur rumpun, memindahkan anggota keluar rumpun, dan perbaikan arsip sejarah.</li>' +
          '<li><b>Rumpun tidak pernah lebih luas dari satu cabang utama</b> (anak leluhur pangkal). Setiap perubahan langsung tetap tercatat di <a href="#/admin/riwayat">Riwayat Persetujuan</a> dan <a href="#/admin/log">Log Aktivitas</a>.</li></ul>' +
        '<div style="margin-top:14px"><button class="tombol" id="hWwSimpan">Simpan wewenang</button></div></section>' +
      '<div class="adm-kisi-2">' +
        '<section class="kartu adm-panel"><div class="adm-panel-kepala"><h2>' + IK.mata + 'Akses tamu ke pohon</h2></div><p class="adm-redup">Tamu adalah pengunjung yang belum masuk dengan nomor HP.</p>' +
        '<div class="pilihan-radio" id="hPub"><label><input type="radio" name="hPub" value="ya"' + (pub ? ' checked' : '') + '> Tamu boleh melihat (nama saja)</label><label><input type="radio" name="hPub" value="tidak"' + (pub ? '' : ' checked') + '> Hanya keluarga yang masuk</label></div>' +
        '<div style="margin-top:14px"><button class="tombol" id="hSimpan">Simpan akses tamu</button></div></section>' +
        '<section class="kartu adm-panel"><div class="adm-panel-kepala"><h2>' + IK.pengguna + 'Peran & penjagaan</h2></div><ul class="adm-poin">' +
          '<li><b>Peran ditetapkan per akun</b> di menu <a href="#/admin/akun">Akun & Pengguna</a> (tombol Ubah → Peran).</li>' +
          '<li><b>Server memeriksa ulang</b> setiap permintaan. Menyembunyikan tombol saja tidak cukup, jadi anggota biasa tetap ditolak walau mencoba memanggil fungsi admin.</li>' +
          '<li><b>Sesi anggota 30 hari, sesi admin 7 hari</b>, dan langsung dicabut bila PIN diganti/direset, peran diubah, atau akun dinonaktifkan.</li>' +
          '<li><b>Salah PIN 5 kali</b> mengunci nomor tersebut selama 15 menit.</li></ul></section>' +
      '</div>' +
      '<div class="adm-kisi-2 adm-keamanan">' +
        '<section class="kartu adm-panel"><div class="adm-panel-kepala"><h2>' + IK.wa + 'Verifikasi WhatsApp (OTP)</h2><span class="lencana abu" id="kStatus">memuat…</span></div>' +
          '<p class="adm-redup">Kode 6 angka dikirim lewat WhatsApp untuk membuktikan nomor benar-benar milik orang yang mendaftar atau masuk. Memakai layanan <b>Fonnte</b> (fonnte.com, umumnya berbayar). Token disimpan di Script Properties dan tidak pernah ditampilkan utuh.</p>' +
          '<div class="form">' +
            '<label class="isian"><span>Token Fonnte</span><input class="input input-rahasia" id="kToken" type="password" autocomplete="off" spellcheck="false" placeholder="Tempel token dari dashboard Fonnte"><small id="kTokenInfo">Kosongkan bila tidak ingin mengubah token yang tersimpan.</small></label>' +
            '<div class="isian"><span>Kapan kode diminta?</span><div class="pilihan-radio pilihan-3" id="kMode">' +
              [['tidak', 'Tidak dipakai'], ['daftar', 'Saat mendaftar'], ['semua', 'Saat mendaftar & setiap masuk']].map((x) => '<label><input type="radio" name="kMode" value="' + x[0] + '"> ' + x[1] + '</label>').join('') +
            '</div><small>Pilihan "setiap masuk" paling aman, tetapi setiap login memakai kuota pesan Fonnte.</small></div>' +
            '<div class="deret-tombol"><button class="tombol" id="kSimpan">Simpan pengaturan OTP</button><button class="tombol garis" id="kUji">Kirim pesan uji ke nomor saya</button><button class="tombol hantu bahaya-teks" id="kHapus" hidden>Hapus token</button></div>' +
          '</div></section>' +
        '<section class="kartu adm-panel"><div class="adm-panel-kepala"><h2>' + IK.kunci + 'Aturan keamanan masuk</h2></div><ul class="adm-poin">' +
          '<li><b>PIN anggota 6–12 angka, PIN admin 8–12 angka.</b> Admin yang masih memakai PIN 6 angka diminta menggantinya sebelum membuka panel.</li>' +
          '<li><b>PIN ditolak</b> bila memakai tanggal lahir yang tercatat di silsilah, potongan nomor HP, angka berurutan (123456), atau berulang (121212).</li>' +
          '<li><b>Captcha di halaman Masuk</b> muncul setelah 2 kali salah PIN pada satu nomor, dan untuk semua nomor bila ada 20 percobaan gagal dalam 10 menit (menahan penebakan PIN ke banyak nomor).</li>' +
          '<li><b>Ganti PIN</b> otomatis mengeluarkan perangkat lain yang memakai akun tersebut.</li></ul>' +
          '<div class="adm-pantau" id="kPantau"></div></section>' +
      '</div>';
    K.pasangMata(w);
    const tampilStatus = (d) => {
      const st = $('#kStatus'); if (!st) return;
      st.className = 'lencana ' + (d.otpAktif ? 'hijau' : d.tokenAda ? 'emas' : 'abu');
      st.textContent = d.otpAktif ? 'Aktif' : d.tokenAda ? 'Token tersimpan · belum aktif' : 'Belum diatur';
      $('#kToken').value = '';
      $('#kToken').placeholder = d.tokenAda ? 'Tersimpan: ' + d.tokenSamar + ' (ketik untuk mengganti)' : 'Tempel token dari dashboard Fonnte';
      $('#kHapus').hidden = !d.tokenAda; $('#kUji').disabled = !d.tokenAda;
      const pilih = $('input[name=kMode][value="' + (d.otp_wa || 'tidak') + '"]'); if (pilih) pilih.checked = true;
      $('#kPantau').innerHTML = '<div><b>' + d.gagalGlobal + '</b><span>percobaan masuk gagal (10 menit terakhir)</span></div>' +
        '<div><b>' + (d.captchaGlobal ? 'Aktif' : 'Normal') + '</b><span>' + (d.captchaGlobal ? 'captcha diwajibkan untuk semua nomor' : 'captcha hanya untuk nomor yang salah PIN') + '</span></div>' +
        '<div><b>' + d.otpTerkirimJam + '</b><span>kode OTP terkirim (1 jam terakhir)</span></div>';
    };
    API.panggil('keamanan.status').then((res) => { if (res.success) tampilStatus(res.data); else { const st = $('#kStatus'); if (st) st.textContent = 'Gagal memuat'; } });
    $('#kSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
      const data = { otp_wa: ($('input[name=kMode]:checked') || {}).value || 'tidak' };
      const t = $('#kToken').value.trim(); if (t) data.token = t;
      const res = await API.panggil('keamanan.simpan', data);
      if (!res.success) return notif(res.message, true);
      tampilStatus(res.data); notif('Pengaturan OTP tersimpan.');
    });
    $('#kUji').onclick = (e) => sibuk(e.currentTarget, async () => { const res = await API.panggil('keamanan.uji'); notif(res.message, !res.success); });
    $('#kHapus').onclick = async () => {
      if (!(await konfirmasi('Hapus token Fonnte?', 'Verifikasi WhatsApp otomatis berhenti sampai token baru disimpan.', 'Hapus token', true))) return;
      const res = await API.panggil('keamanan.simpan', { token: '__HAPUS__', otp_wa: 'tidak' });
      if (!res.success) return notif(res.message, true);
      tampilStatus(res.data); notif('Token dihapus.');
    };
    $('#hWwSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
      const v = ($('input[name=hWw]:checked') || {}).value || 'tidak';
      const res = await API.panggil('pengaturan.simpan', { wewenang_anggota: v });
      if (!res.success) return notif(res.message, true);
      notif(v === 'tidak' ? 'Wewenang rumpun dimatikan. Semua perubahan anggota menunggu persetujuan.' : 'Wewenang rumpun disimpan: ' + v + ' generasi.');
      await K.muatData(true); K.render();
    });
    $('#hSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
      const v = ($('input[name=hPub]:checked') || {}).value;
      const r = await API.panggil('pengaturan.simpan', { pohon_publik: v });
      notif(r.message, !r.success); if (r.success) await K.muatData(true, true);
    });
  }

  // ---------- Daftarkan ----------
  K.HALAMAN.admin = tampil;
  K.HALAMAN.kelola = tampil;
  K.Admin = { perbaruiLencana, GRUP, HAL };
})();
