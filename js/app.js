/**
 * KIEM — aplikasi utama: rute, halaman publik, profil, masuk/daftar.
 * Halaman Usulan & Kelola ada di js/kelola.js.
 */
(function () {
  'use strict';
  const { Sesi } = API;

  // ============ Utilitas ============
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (q, r) => (r || document).querySelector(q);
  const $$ = (q, r) => Array.from((r || document).querySelectorAll(q));
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function tanggal(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
    return m ? Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1] : String(v || '');
  }
  function waLink(hp) { const s = String(hp || '').replace(/\D/g, ''); return 'https://wa.me/' + (s.indexOf('0') === 0 ? '62' + s.slice(1) : s); }
  function avatar(p, kelas) {
    if (!p) return '<span class="av ' + (kelas || '') + '">?</span>';
    const isi = p.foto_url ? '<img src="' + esc(p.foto_url) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : esc(Sil.inisial(p.nama));
    return '<span class="av ' + esc(p.jk || '') + ' ' + (kelas || '') + '">' + isi + '</span>';
  }
  const sv = (d) => '<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  // Ikon Lucide (js/ikon.js) — satu gaya ikon untuk seluruh situs
  const IKON = {};
  Object.keys(window.LUCIDE || {}).forEach((k) => { IKON[k] = sv(window.LUCIDE[k]); });

  function notif(pesan, galat) {
    const n = $('#notif');
    n.textContent = pesan; n.className = 'notif tampil' + (galat ? ' galat' : '');
    clearTimeout(notif._t); notif._t = setTimeout(() => n.classList.remove('tampil'), galat ? 4200 : 2800);
  }

  // ---------- Modal ----------
  function modal(html, opsi) {
    opsi = opsi || {};
    const m = $('#modal'), k = $('#modalKotak');
    k.className = 'modal-kotak' + (opsi.lebar ? ' lebar' : '');
    k.innerHTML = '<button type="button" class="modal-tutup" data-tutup-modal aria-label="Tutup" title="Tutup">' + IKON.silang + '</button>' + html;
    m.hidden = false; document.body.style.overflow = 'hidden';
    setTimeout(() => { const f = k.querySelector('input:not([type=hidden]),select,textarea'); if (f && !opsi.tanpaFokus) f.focus(); }, 60);
    return k;
  }
  function tutupModal() { $('#modal').hidden = true; if ($('#profil').hidden) document.body.style.overflow = ''; }
  function konfirmasi(judul, teks, label, bahaya) {
    return new Promise((res) => {
      const k = modal('<h3>' + esc(judul) + '</h3><p>' + esc(teks) + '</p><div class="modal-kaki"><button class="tombol garis" data-batal>Batal</button><button class="tombol ' + (bahaya ? 'bahaya' : '') + '" data-ya>' + esc(label || 'Ya, lanjutkan') + '</button></div>', { tanpaFokus: true });
      k.querySelector('[data-ya]').onclick = () => { tutupModal(); res(true); };
      k.querySelector('[data-batal]').onclick = () => { tutupModal(); res(false); };
    });
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-tutup-modal]')) tutupModal(); });

  async function sibuk(tombol, fn) {
    const teks = tombol ? tombol.innerHTML : '';
    if (tombol) { tombol.disabled = true; tombol.innerHTML = '<span class="pemutar" style="width:16px;height:16px;border-width:2px"></span> Memproses…'; }
    try { return await fn(); } finally { if (tombol) { tombol.disabled = false; tombol.innerHTML = teks; } }
  }

  // ============ State & data ============
  const S = { siap: false, peng: {}, arsip: [], galeri: [], agenda: [], kabar: [], jumlahGaleriKeluarga: 0, perluLogin: false, lencanaAdmin: 0, notifAdmin: {} };

  function terapkanData(d) {
    S.peng = d.pengaturan || {};
    S.arsip = d.arsip || [];
    S.galeri = d.galeri || [];
    S.agenda = d.agenda || [];
    S.kabar = d.kabar || [];
    S.jumlahGaleriKeluarga = d.jumlahGaleriKeluarga || 0;
    S.perluLogin = !!d.perluLogin;
    S.rumpun = d.rumpun && d.rumpun.aktif ? { puncak: d.rumpun.puncak_id, generasi: d.rumpun.generasi, ids: new Set(d.rumpun.ids || []) } : null;
    Sil.bangun(d.anggota || [], S.peng.leluhur_id);
    if (d.me) Sesi.perbarui(d.me);
    S.siap = true; S.gagal = '';
    $('#namaSitus').textContent = S.peng.nama_situs || 'KIEM';
    $('#subjudulSitus').textContent = S.peng.subjudul || '';
    document.title = (S.peng.nama_situs || 'KIEM') + ' — ' + (S.peng.subjudul || 'Silsilah Keluarga');
    const wa = $('#kakiWa');
    if (wa) {
      if (S.peng.kontak_admin) { wa.href = waLink(S.peng.kontak_admin); wa.target = '_blank'; wa.rel = 'noopener'; $('#kakiWaLabel').textContent = 'WhatsApp Admin Silsilah'; }
      else { wa.href = '#/usulan'; wa.removeAttribute('target'); $('#kakiWaLabel').textContent = 'Kirim usulan data'; }
    }
    const ab = $('#kakiAksesBuka');
    if (ab) ab.textContent = String(S.peng.pohon_publik || 'ya') === 'tidak' ? 'Akses terbuka: Beranda & profil keluarga' : 'Akses terbuka: Nama & garis keturunan';
  }

  let jejakData = '';
  /** Muat data dari server. paksaGambar=true → selalu gambar ulang halaman. */
  async function muatData(diam, paksaGambar, tahanRender) {
    if (!S.siap) {
      const c = API.cacheData.ambil();
      if (c && !!c.me === !!Sesi.token) { terapkanData(c); jejakData = JSON.stringify(c); render(); }
    }
    const r = await API.panggil('data.muat');
    if (!r.success) { if (!diam) notif(r.message, true); if (!S.siap) { S.siap = true; S.gagal = r.message; render(); } return false; }
    const baru = JSON.stringify(r.data);
    API.cacheData.taruh(r.data);
    if (baru !== jejakData || paksaGambar) { jejakData = baru; terapkanData(r.data); if (!tahanRender) render(); }
    if (Sesi.admin) hitungLencanaAdmin();
    return true;
  }

  async function hitungLencanaAdmin() {
    const [u, a] = await Promise.all([API.panggil('usulan.daftar', { status: 'menunggu' }), API.panggil('akun.daftar')]);
    S.notifAdmin = { usulan: u.success ? u.data.usulan : [], akun: a.success ? a.data.akun.filter((x) => x.status === 'menunggu') : [] };
    S.lencanaAdmin = S.notifAdmin.usulan.length + S.notifAdmin.akun.length; gambarKepala();
    if (window.KIEM && KIEM.Admin) KIEM.Admin.perbaruiLencana();
  }

  // ============ Rute ============
  function rute() {
    const h = location.hash.replace(/^#\/?/, '');
    const [jalur, qs] = h.split('?');
    const bagian = (jalur || '').split('/').filter(Boolean);
    const q = {};
    new URLSearchParams(qs || '').forEach((v, k) => { q[k] = v; });
    return { nama: bagian[0] || 'beranda', sub: bagian[1] || '', q: q };
  }

  const MENU = [
    { r: 'beranda', h: '#/', t: 'Beranda', ik: 'beranda', bawah: 1 },
    { r: 'pohon', h: '#/pohon', t: 'Pohon Silsilah', pendek: 'Pohon', ik: 'pohon', bawah: 1 },
    { r: 'keluarga', h: '#/keluarga', t: 'Daftar Keluarga', pendek: 'Keluarga', ik: 'orang', bawah: 1 },
    { r: 'garis', h: '#/garis', t: 'Garis Keturunan', pendek: 'Garis', ik: 'garis', bawah: 1 },
    { r: 'arsip', h: '#/arsip', t: 'Arsip Sejarah', pendek: 'Arsip', ik: 'arsip', bawah: 1 }
  ];
  // Usulan Data ada di menu Akun; pengelolaan ada di Panel Administrasi (#/admin) yang terpisah.

  function gambarKepala() {
    const r = rute().nama;
    const item = MENU.filter((m) => (!m.login || Sesi.token) && (!m.admin || Sesi.admin));
    $('#menu').classList.toggle('padat', item.length > 5);
    $('#menu').innerHTML = item.map((m) => '<a href="' + m.h + '" class="' + (m.r === r ? 'aktif' : '') + '"' + (m.r === r ? ' aria-current="page"' : '') + ' title="' + esc(m.t) + '" aria-label="' + esc(m.t) + '">' + IKON[m.ik] + '<span class="lbl-penuh">' + esc(m.t) + '</span><span class="lbl-pendek">' + esc(m.pendek || m.t) + '</span>' +
      (m.admin && S.lencanaAdmin ? '<span class="lencana emas">' + S.lencanaAdmin + '</span>' : '') + '</a>').join('');
    $('#navBawah').innerHTML = MENU.filter((m) => m.bawah).map((m) => '<a href="' + m.h + '" class="' + (m.r === r ? 'aktif' : '') + '"' + (m.r === r ? ' aria-current="page"' : '') + '>' + IKON[m.ik] + '<span>' + esc(m.pendek || m.t) + '</span></a>').join('');
    $('#kepalaKanan').innerHTML = (Sesi.admin ? '<a href="#/admin" class="tombol garis tombol-panel" title="Panel Administrasi" aria-label="Panel Administrasi' + (S.lencanaAdmin ? ', ' + S.lencanaAdmin + ' perlu ditinjau' : '') + '">' + IKON.kelola + '<span>Panel Admin</span>' + (S.lencanaAdmin ? '<span class="lencana emas">' + S.lencanaAdmin + '</span>' : '') + '</a>' : '') + (Sesi.me
      ? '<a href="#/akun" class="chip-pengguna" title="Akun saya" aria-label="Akun saya' + (S.lencanaAdmin ? ', ' + S.lencanaAdmin + ' perlu ditinjau' : '') + '">' + avatar({ nama: Sesi.me.nama, jk: '' }) + '<span class="nama-chip">' + esc(Sesi.me.nama.split(' ')[0]) + '</span>' + '</a>'
      : '<a href="#/masuk" class="tombol tombol-masuk">' + IKON.masuk + 'Masuk</a>');
    $('#pitaDemo').hidden = !API.DEMO;
    const pita = $('#pitaDemo');
    document.documentElement.style.setProperty('--tinggi-pita', (API.DEMO ? pita.offsetHeight + 10 : 0) + 'px');
  }

  const HALAMAN = {};
  function render() {
    const r = rute();
    const keAdmin = r.nama === 'admin' || r.nama === 'kelola';
    document.body.classList.toggle('mode-admin', keAdmin && Sesi.admin);
    if (!keAdmin) document.body.classList.remove('adm-laci-buka');
    gambarKepala();
    document.body.classList.toggle('mode-pohon', r.nama === 'pohon');
    const main = $('#halaman');
    if (!S.siap) { main.innerHTML = '<div class="memuat"><div class="pemutar"></div>Memuat silsilah keluarga…</div>'; return; }
    if (S.gagal && !Sil.daftar.length && ['masuk', 'daftar'].indexOf(r.nama) === -1) {
      main.innerHTML = '<div class="wadah bagian"><div class="kartu kosong"><h3>Data belum dapat dimuat</h3><p>' + esc(S.gagal) + '</p><button class="tombol" onclick="location.reload()">Coba lagi</button></div></div>'; return;
    }
    if (keAdmin) { HALAMAN.admin(main, r); return; }
    const fn = HALAMAN[r.nama] || HALAMAN.beranda;
    const terbuka = ['beranda', 'masuk', 'daftar', 'privasi'];
    if (S.perluLogin && terbuka.indexOf(r.nama) === -1) { HALAMAN.masuk(main, r, true); return; }
    fn(main, r);
  }
  let ruteTerakhir = '';
  window.addEventListener('hashchange', () => {
    const r = rute().nama;
    if (r !== ruteTerakhir) window.scrollTo(0, 0);
    ruteTerakhir = r;
    $('#profil').hidden = true; $('#modal').hidden = true; document.body.style.overflow = '';
    render();
  });
  window.addEventListener('kiem:sesi-habis', () => { notif('Sesi Anda berakhir. Silakan masuk kembali.', true); muatData(true); });
  window.addEventListener('kiem:pin-lemah', () => { if (rute().nama !== 'akun') { notif('PIN admin harus minimal 8 angka. Ganti PIN Anda terlebih dahulu.', true); location.hash = '#/akun?ganti=pin'; } });

  // ============ Komponen pemilih orang ============
  /**
   * Kolom pencarian nama dengan daftar saran.
   * opsi: { nilai, placeholder, saring(p) => bool, onUbah(id) }
   */
  function pemilih(wadah, opsi) {
    opsi = opsi || {};
    let nilai = opsi.nilai || '';
    function gambar() {
      const p = Sil.get(nilai);
      if (p) {
        wadah.innerHTML = '<div class="pemilih-terpilih">' + avatar(p) + '<div><b>' + esc(Sil.sebutan(p)) + '</b><small>' + esc(Sil.keteranganSingkat(p)) + '</small></div>' +
          '<button type="button" class="tombol hantu kecil" data-hapus aria-label="Hapus pilihan">×</button></div>';
        wadah.querySelector('[data-hapus]').onclick = () => { nilai = ''; gambar(); opsi.onUbah && opsi.onUbah(''); setTimeout(() => wadah.querySelector('input').focus(), 0); };
        return;
      }
      wadah.innerHTML = '<div class="pemilih"><input class="input" type="search" autocomplete="off" placeholder="' + esc(opsi.placeholder || 'Ketik nama…') + '"><div class="pemilih-daftar" hidden></div></div>';
      const inp = wadah.querySelector('input'), dl = wadah.querySelector('.pemilih-daftar');
      let fokus = -1, hasil = [];
      function tampil() {
        hasil = Sil.cari(inp.value, 40).filter((p) => !opsi.saring || opsi.saring(p)).slice(0, 12);
        fokus = -1;
        if (!inp.value.trim()) { dl.hidden = true; return; }
        dl.innerHTML = hasil.length ? hasil.map((p, i) => '<button type="button" data-i="' + i + '">' + avatar(p) + '<span><b>' + esc(Sil.sebutan(p)) + '</b><small>' + esc(Sil.keteranganSingkat(p)) + jejakSingkat(p) + '</small></span></button>').join('') : '<div style="padding:12px;color:var(--redup)">Tidak ditemukan.</div>';
        dl.hidden = false;
      }
      function pilih(i) { const p = hasil[i]; if (!p) return; nilai = p.id; gambar(); opsi.onUbah && opsi.onUbah(p.id); }
      inp.addEventListener('input', tampil);
      inp.addEventListener('focus', tampil);
      inp.addEventListener('blur', () => setTimeout(() => { dl.hidden = true; }, 180));
      inp.addEventListener('keydown', (e) => {
        const b = $$('button', dl);
        if (e.key === 'ArrowDown') { e.preventDefault(); fokus = Math.min(b.length - 1, fokus + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); fokus = Math.max(0, fokus - 1); }
        else if (e.key === 'Enter') { e.preventDefault(); pilih(fokus > -1 ? fokus : 0); return; }
        else return;
        b.forEach((x, i) => x.classList.toggle('fokus', i === fokus));
        if (b[fokus]) b[fokus].scrollIntoView({ block: 'nearest' });
      });
      dl.addEventListener('mousedown', (e) => { const b = e.target.closest('[data-i]'); if (b) { e.preventDefault(); pilih(Number(b.dataset.i)); } });
    }
    gambar();
    return { get: () => nilai, set: (v) => { nilai = v || ''; gambar(); } };
  }
  function jejakSingkat(p) {
    const o = Sil.orangTua(p);
    if (o.length) return ' · anak ' + o.map((x) => x.nama.split(' ')[0]).join(' & ');
    if (p.menantu && p.pasanganDarah) return ' · pasangan ' + Sil.get(p.pasanganDarah).nama.split(' ')[0];
    return '';
  }

  // ============ Panel profil ============
  function bukaProfil(id) {
    const p = Sil.get(id);
    if (!p) return;
    const pr = $('#profil'), pn = $('#profilPanel');
    const login = !!Sesi.token;
    const kerabat = (judul, daftar) => daftar.length ? '<div><h4>' + judul + '</h4><div class="daftar-kerabat">' +
      daftar.map((x) => '<button class="kerabat" data-buka="' + esc(x.id) + '">' + avatar(x) + esc(Sil.sebutan(x)) + '</button>').join('') + '</div></div>' : '';
    const baris = [];
    const lahir = [p.tempat_lahir, tanggal(p.tgl_lahir)].filter(Boolean).join(', ');
    if (lahir) baris.push(['Lahir', esc(lahir)]);
    if (p.wafat) baris.push(['Wafat', esc(tanggal(p.tgl_wafat) || '—')]);
    if (p.anak_ke) baris.push(['Anak ke-', esc(p.anak_ke)]);
    if (p.no_hp) baris.push(['Nomor HP', esc(p.no_hp) + ' · <a href="' + waLink(p.no_hp) + '" target="_blank" rel="noopener">WhatsApp</a>']);
    if (p.alamat) baris.push(['Alamat', esc(p.alamat)]);
    const garis = Sil.garis(p);
    const lencana = [];
    if (p.gen) lencana.push('<span class="lencana emas">Generasi ke-' + p.gen + '</span>');
    if (p === Sil.akar) lencana.push('<span class="lencana">Leluhur</span>');
    else if (p.darah) lencana.push('<span class="lencana">Keturunan langsung</span>');
    else if (p.menantu) lencana.push('<span class="lencana">' + (p.jk === 'P' ? 'Istri' : 'Suami') + ' dari keturunan</span>');
    else lencana.push('<span class="lencana abu">Belum terhubung</span>');
    if (p.wafat) lencana.push('<span class="lencana abu">Telah wafat</span>');

    pn.innerHTML =
      '<div class="profil-kepala"><button type="button" class="profil-tutup" data-tutup aria-label="Tutup" title="Tutup">' + IKON.silang + '</button>' + avatar(p) +
      '<h2 id="profilNama">' + esc(Sil.sebutan(p)) + '</h2>' + (p.panggilan ? '<div style="color:var(--redup);margin-bottom:8px">“' + esc(p.panggilan) + '”</div>' : '') +
      '<div class="deret-tombol" style="justify-content:center">' + lencana.join('') + '</div></div>' +
      '<div class="profil-badan">' +
      (baris.length ? '<div><h4>Data diri</h4><dl class="data-baris">' + baris.map((b) => '<dt>' + b[0] + '</dt><dd>' + b[1] + '</dd>').join('') + '</dl></div>' : '') +
      (!login ? '<div class="terkunci">Tanggal lahir, nomor HP, alamat, dan foto hanya terlihat oleh keluarga yang sudah masuk.<div style="margin-top:10px"><a class="tombol kecil" href="#/masuk">Masuk dengan nomor HP</a></div></div>' : '') +
      (p.catatan ? '<div><h4>Catatan</h4><p style="margin:0;white-space:pre-line">' + esc(p.catatan) + '</p></div>' : '') +
      kerabat('Orang tua', Sil.orangTua(p)) + kerabat('Pasangan', Sil.pasanganDari(p)) + kerabat('Saudara', Sil.saudaraDari(p)) + kerabat('Anak', Sil.anakDari(p)) +
      (garis.length > 1 ? '<div><h4>Garis keturunan</h4><div class="jejak">' + garis.map((g) => '<button data-buka="' + esc(g.id) + '">' + esc(g.nama) + '</button>').join(' → ') + '</div></div>' : '') +
      '<div class="deret-tombol">' +
      (p.gen ? '<a class="tombol kecil" href="#/pohon?id=' + encodeURIComponent(p.id) + '" data-tutup>Lihat di pohon</a>' : '') +
      '<a class="tombol garis kecil" href="#/garis?id=' + encodeURIComponent(p.id) + '" data-tutup>Garis & hubungan</a>' +
      (login ? '<a class="tombol garis kecil" href="#/usulan?jenis=' + (Sesi.admin ? 'ubah' : 'ubah') + '&id=' + encodeURIComponent(p.id) + '" data-tutup>' + (Sesi.admin || dalamRumpun(p.id) ? 'Perbaiki data' : 'Usulkan perbaikan') + '</a>' : '') +
      (login ? '<a class="tombol garis kecil" href="#/usulan?jenis=tambah&ortu=' + encodeURIComponent(p.id) + '" data-tutup>+ Tambah anak</a>' : '') +
      '</div></div>';
    pr.hidden = false; document.body.style.overflow = 'hidden';
    pn.scrollTop = 0;
  }
  function tutupProfil() { $('#profil').hidden = true; if ($('#modal').hidden) document.body.style.overflow = ''; }
  $('#profil').addEventListener('click', (e) => {
    const b = e.target.closest('[data-buka]');
    if (b) { bukaProfil(b.dataset.buka); return; }
    if (e.target.closest('[data-tutup]')) tutupProfil();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#modal').hidden) tutupModal(); else if (!$('#profil').hidden) tutupProfil();
  });

  // ============ Halaman: Beranda ============
  HALAMAN.beranda = function (main) {
    const st = Sil.statistik();
    const peng = S.peng;
    const ajakan = S.perluLogin
      ? '<a class="tombol" href="#/masuk">' + IKON.masuk + 'Masuk untuk melihat silsilah</a><a class="tombol garis" href="#/daftar">Daftar sebagai keluarga</a>'
      : '<a class="tombol" href="#/pohon">' + IKON.pohon + 'Jelajahi pohon silsilah</a><a class="tombol garis" href="#/keluarga">' + IKON.orang + 'Cari anggota keluarga</a>';
    let html = '<section class="pahlawan"><div class="wadah pahlawan-isi">' +
      '<img class="pahlawan-logo" src="assets/logo.png" alt="Lambang KIEM" width="168" height="168">' +
      '<h1>' + esc(peng.nama_situs || 'KIEM') + '</h1><div class="sub">' + esc(peng.subjudul || '') + '</div>' +
      '<p class="sambutan">' + esc(peng.sambutan || '') + '</p><div class="deret-tombol" style="justify-content:center">' + ajakan + '</div></div></section>';
    if (!S.perluLogin) {
      const jmlCabang = Sil.cabangUtama().length;
      const panah = '<svg class="ik statk-panah" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
      const kartuStat = [
        ['#/keluarga', IKON.orang, st.total, '', 'Anggota Keluarga', 'Tercatat di silsilah, termasuk pasangan'],
        ['#/pohon', IKON.pohon, st.generasi, 'Generasi', 'Rantai Nasab Tersambung', 'Dari leluhur sampai generasi termuda'],
        ['#/pohon', IKON.garis, jmlCabang, 'Cabang', 'Cabang Keluarga', 'Garis keturunan dari anak-anak ' + (Sil.akar ? Sil.akar.nama : 'leluhur')],
        ['#/keluarga', IKON.centang, st.hidup, '', 'Masih Hidup', st.wafat + ' anggota keluarga telah wafat']
      ];
      html += '<div class="wadah"><div class="statistik">' + kartuStat.map((k) => '<a class="kartu statk" href="' + k[0] + '"><div class="statk-atas"><span class="statk-ikon">' + k[1] + '</span>' + panah + '</div>' +
        '<b class="statk-angka">' + k[2] + (k[3] ? ' <span>' + k[3] + '</span>' : '') + '</b><span class="statk-label">' + k[4] + '</span><small>' + esc(k[5]) + '</small></a>').join('') + '</div></div><div id="slotKartu"></div>';
      const cabang = Sil.cabangUtama();
      if (cabang.length) {
        const maks = Math.max.apply(null, cabang.map((c) => Sil.jumlahKeturunan(c)).concat([1]));
        html += '<section class="bagian"><div class="wadah"><div class="judul-bagian"><div><span class="label-kecil">' + IKON.pohon + 'Cabang keluarga</span><h2>Anak-anak ' + esc(Sil.sebutan(Sil.akar)) + '</h2>' +
          '<p>Setiap cabang berawal dari satu anak leluhur. Pilih salah satu untuk melihatnya di pohon.</p></div><a class="tombol garis" href="#/pohon">Buka pohon lengkap ' + IKON.panah + '</a></div><div class="kisi-cabang">' +
          cabang.map((c, i) => { const n = Sil.jumlahKeturunan(c); return '<a class="kartu cabang" href="#/pohon?id=' + encodeURIComponent(c.id) + '">' + avatar(c) + '<div style="flex:1"><small>Cabang ' + (i + 1) + '</small><h3>' + esc(Sil.sebutan(c)) + '</h3><small>' +
            n + ' keturunan · ' + c.anak.length + ' anak</small><div class="jalur"><i style="width:' + Math.max(4, Math.round(n / maks * 100)) + '%"></i></div></div></a>'; }).join('') + '</div></div></section>';
      }
      html += '<section class="bagian" style="padding-top:0"><div class="wadah"><div class="kisi-pintas">' +
        [['#/pohon', IKON.pohon, 'Pohon Silsilah', 'Bagan interaktif dari leluhur di atas hingga generasi termuda di bawah.'],
          ['#/keluarga', IKON.orang, 'Daftar Keluarga', 'Cari nama, saring per generasi dan per cabang.'],
          ['#/garis', IKON.garis, 'Garis Keturunan', 'Telusuri asal-usul seseorang dan cek hubungan kekerabatan.'],
          ['#/arsip', IKON.arsip, 'Arsip Sejarah', 'Kisah, foto lama, dan catatan perjalanan keluarga.']]
          .map((x) => '<a class="kartu pintas" href="' + x[0] + '"><div class="ikon-besar">' + x[1] + '</div><h3>' + x[2] + '</h3><p>' + x[3] + '</p></a>').join('') +
        '</div><div id="slotMakam"></div>' + (!Sesi.token ? '<div class="kartu" style="margin-top:16px;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap"><div style="display:flex;gap:14px;align-items:center"><div class="ikon-besar" style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:rgba(217, 184, 76, .12);color:var(--emas-muda);flex-shrink:0">' + IKON.kunci + '</div><div><h3 style="margin:0">Anda bagian dari keluarga Kiem?</h3><p style="margin:0;color:var(--redup)">Masuk dengan nomor HP untuk melihat data lengkap dan mengusulkan tambahan anggota.</p></div></div><div class="deret-tombol"><a class="tombol" href="#/masuk">Masuk</a><a class="tombol garis" href="#/daftar">Daftar</a></div></div>' : '') +
        '</div></section>';
    }
    main.innerHTML = html;
    if (window.KartuBeranda && !S.perluLogin) { KartuBeranda.pasang($('#slotKartu')); KartuBeranda.pasangMakam($('#slotMakam')); }
  };

  // ============ Halaman: Pohon ============
  HALAMAN.pohon = function (main, r) {
    if (!Sil.akar) { main.innerHTML = '<div class="wadah bagian kosong">Belum ada data silsilah.</div>'; return; }
    const mode = Sesi.me
      ? '<span class="pil-mode masuk">' + IKON.centang + 'Masuk · ' + esc(Sesi.me.nama.split(' ')[0]) + (Sesi.admin ? ' (admin)' : '') + '</span>'
      : '<span class="pil-mode">' + IKON.mata + 'Mode tamu · hanya baca</span>';
    main.innerHTML = '<div class="halaman-pohon"><div id="pohonWadah" style="position:absolute;inset:0"></div>' +
      '<div class="pohon-atas"><button class="tombol-bantuan" id="pBantu" aria-label="Petunjuk membaca pohon">?</button>' + mode + '<div class="pohon-cari" id="pohonCari"></div></div>' +
      '<div class="pohon-dock" role="toolbar" aria-label="Kendali pohon">' +
      [['leluhur', 'Kembali ke leluhur'], ['plus', 'Perbesar'], ['minus', 'Perkecil'], ['pas', 'Tampilkan seluruh pohon'], ['bukaSemua', 'Buka semua cabang'], ['ringkas', 'Ringkas ke 3 generasi'], ['unduh', 'Unduh atau cetak pohon']]
        .map((x) => '<button data-z="' + x[0] + '" title="' + x[1] + '" aria-label="' + x[1] + '">' + IKON[x[0]] + '</button>').join('') + '</div></div>';
    pemilih($('#pohonCari'), { placeholder: 'Cari nama di pohon…', onUbah: (id) => { if (id && !Pohon.fokus(id)) notif('Orang ini belum terhubung ke pohon.', true); } });
    Pohon.pasang($('#pohonWadah'), bukaProfil);
    $$('[data-z]', main).forEach((b) => b.addEventListener('click', () => {
      const z = b.dataset.z;
      if (z === 'plus') Pohon.zoom(1.25); else if (z === 'minus') Pohon.zoom(0.8);
      else if (z === 'pas') Pohon.pasPandang(); else if (z === 'bukaSemua') Pohon.bukaSemua(); else if (z === 'ringkas') Pohon.tutupSemua();
      else if (z === 'unduh') { if (window.Ekspor) Ekspor.buka(); }
      else { Pohon.animasi(); Pohon.pandangAwal(); }
    }));
    $('#pBantu').onclick = () => modal('<h3>Cara membaca pohon</h3><ul class="legenda">' +
      '<li><span class="contoh"><i style="background:var(--L)"></i></span>Garis biru di atas kartu: laki-laki</li>' +
      '<li><span class="contoh"><i style="background:var(--P)"></i></span>Garis merah muda: perempuan</li>' +
      '<li><span class="contoh" style="border-radius:50%;width:30px;margin:0 7px;border-color:var(--emas);color:var(--emas-muda)"><svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg></span>Ikon hati: pasangan suami-istri, berdampingan</li>' +
      '<li><span class="contoh" style="font-size:.7rem;color:var(--emas-muda)">3 anak</span>Tombol di bawah kartu: buka atau tutup anak-anaknya</li>' +
      '<li><span class="contoh"><svg viewBox="0 0 40 10" width="34"><path d="M2 5h36" stroke="#EBA6AE" stroke-dasharray="5 4" stroke-width="1.6"/></svg></span>Garis putus-putus: anak dari istri/suami kedua</li>' +
      '</ul><p style="margin-top:16px;color:var(--redup)">Geser dengan jari atau tetikus, cubit atau gulir untuk memperbesar, dan ketuk kartu untuk membuka profil.</p><div class="modal-kaki"><button class="tombol" data-tutup-modal>Mengerti</button></div>', { tanpaFokus: true });
    if (r.q.id) setTimeout(() => Pohon.fokus(r.q.id), 80);
  };

  // ============ Halaman: Daftar Keluarga ============
  HALAMAN.keluarga = function (main) {
    const st = Sil.statistik();
    const cabang = Sil.cabangUtama();
    main.innerHTML = '<section class="bagian"><div class="wadah"><div class="judul-bagian"><div><span class="label-kecil">Direktori</span><h2>Daftar Keluarga</h2><p>Seluruh anggota keluarga dan pasangannya. Ketuk kartu untuk melihat profil.</p></div>' +
      (Sesi.token ? '<a class="tombol" href="#/usulan?jenis=tambah">+ Usulkan anggota baru</a>' : '') + '</div>' +
      '<div class="saringan"><input class="input" id="sCari" type="search" placeholder="Cari nama atau panggilan…">' +
      '<select class="input" id="sGen"><option value="">Semua generasi</option>' + Array.from({ length: st.generasi }, (_, i) => '<option value="' + (i + 1) + '">Generasi ke-' + (i + 1) + '</option>').join('') + '</select>' +
      '<select class="input" id="sCabang"><option value="">Semua cabang</option>' + cabang.map((c, i) => '<option value="' + esc(c.id) + '">Cabang ' + (i + 1) + ' · ' + esc(c.nama) + '</option>').join('') + '</select>' +
      '<select class="input" id="sStatus"><option value="">Semua status</option><option value="darah">Keturunan langsung</option><option value="menantu">Pasangan (menantu)</option><option value="hidup">Masih hidup</option><option value="wafat">Telah wafat</option><option value="lepas">Belum terhubung</option></select></div>' +
      '<div class="info-jumlah" id="sInfo"></div><div class="kisi-orang" id="sHasil"></div><div style="text-align:center;margin-top:18px"><button class="tombol garis" id="sLagi" hidden>Tampilkan lebih banyak</button></div></div></section>';
    let batas = 60;
    function saring() {
      const q = $('#sCari').value.toLowerCase().trim(), g = $('#sGen').value, c = $('#sCabang').value, s = $('#sStatus').value;
      return Sil.daftar.filter((p) => {
        if (q && (p.nama + ' ' + (p.panggilan || '')).toLowerCase().indexOf(q) === -1) return false;
        if (g && String(p.gen) !== g) return false;
        if (c && p.cabang !== c) return false;
        if (s === 'darah' && !p.darah) return false;
        if (s === 'menantu' && !p.menantu) return false;
        if (s === 'hidup' && p.wafat) return false;
        if (s === 'wafat' && !p.wafat) return false;
        if (s === 'lepas' && p.gen) return false;
        return true;
      }).sort((a, b) => (a.gen || 99) - (b.gen || 99) || a.nama.localeCompare(b.nama));
    }
    function tampil() {
      const h = saring();
      $('#sInfo').textContent = h.length + ' orang ditemukan';
      $('#sHasil').innerHTML = h.length ? h.slice(0, batas).map((p) =>
        '<button class="kartu orang" data-id="' + esc(p.id) + '">' + avatar(p) + '<div><b>' + esc(Sil.sebutan(p)) + '</b><small>' + esc(Sil.keteranganSingkat(p)) + '</small><small>' + esc(jejakSingkat(p).replace(/^ · /, '')) + '</small></div></button>').join('')
        : '<div class="kosong" style="grid-column:1/-1">Tidak ada yang cocok dengan pencarian.</div>';
      $('#sLagi').hidden = h.length <= batas;
    }
    ['sCari', 'sGen', 'sCabang', 'sStatus'].forEach((id) => $('#' + id).addEventListener('input', () => { batas = 60; tampil(); }));
    $('#sLagi').onclick = () => { batas += 60; tampil(); };
    $('#sHasil').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) bukaProfil(b.dataset.id); });
    tampil();
  };

  // ============ Halaman: Garis Keturunan ============
  HALAMAN.garis = function (main, r) {
    const awal = r.q.id || (Sesi.me && Sesi.me.anggota_id) || '';
    main.innerHTML = '<section class="bagian"><div class="wadah"><div class="judul-bagian"><div><span class="label-kecil">Asal-usul</span><h2>Garis Keturunan</h2><p>Telusuri jalur seseorang sampai ke leluhur, atau cek hubungan kekerabatan antara dua orang.</p></div></div>' +
      '<div class="kisi-2"><div class="kartu"><h3>Garis keturunan seseorang</h3><div id="gOrang"></div><div id="gRantai"></div></div>' +
      '<div class="kartu"><h3>Cek hubungan kekerabatan</h3><div class="form"><label class="isian"><span>Orang pertama</span><div id="hA"></div></label><label class="isian"><span>Orang kedua</span><div id="hB"></div></label></div><div id="hHasil"></div></div></div></div></section>';
    function rantai(id) {
      const p = Sil.get(id), w = $('#gRantai');
      if (!p) { w.innerHTML = '<p style="color:var(--redup);margin-top:14px">Pilih nama untuk melihat jalurnya sampai ke leluhur.</p>'; return; }
      const g = Sil.garis(p);
      w.innerHTML = '<ol class="rantai">' + g.map((x, i) => '<li class="' + (x === p ? 'ujung' : '') + '"><span class="gen">' + (x.gen || '—') + '</span><button data-id="' + esc(x.id) + '"><b>' + esc(Sil.sebutan(x)) + '</b><small>' +
        (i === 0 ? 'Leluhur' : (x.menantu ? (x.jk === 'P' ? 'istri dari ' : 'suami dari ') + esc(g[i - 1].nama) : (x.jk === 'P' ? 'putri' : 'putra') + ' dari ' + esc(Sil.orangTua(x).map((o) => o.nama).join(' & ')))) + '</small></button></li>').join('') + '</ol>' +
        (p.gen ? '<a class="tombol garis kecil" href="#/pohon?id=' + encodeURIComponent(p.id) + '">Lihat di pohon</a>' : '');
    }
    $('#gRantai').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) bukaProfil(b.dataset.id); });
    pemilih($('#gOrang'), { nilai: awal, placeholder: 'Ketik nama…', onUbah: rantai });
    rantai(awal);
    let a = awal, b = '';
    function hitung() {
      const w = $('#hHasil');
      if (!a || !b) { w.innerHTML = '<p style="color:var(--redup);margin-top:14px">Pilih dua nama untuk melihat hubungan keduanya.</p>'; return; }
      const h = Sil.hubungan(Sil.get(a), Sil.get(b));
      w.innerHTML = '<div class="hasil-hubungan"><div class="label-kecil">Hasil</div><div class="besar">' + esc(h.kalimat) + '</div><p style="margin:8px 0 0;color:var(--redup)">' + esc(h.jelas || '') + '</p></div>';
    }
    pemilih($('#hA'), { nilai: a, onUbah: (v) => { a = v; hitung(); } });
    pemilih($('#hB'), { onUbah: (v) => { b = v; hitung(); } });
    hitung();
  };

  // ============ Halaman: Arsip ============
  const arsipTampil = () => S.arsip.filter((a) => String(a.tampil || 'ya') !== 'tidak');
  HALAMAN.arsip = function (main, r) {
    if (r.sub) {
      const a = S.arsip.find((x) => x.id === r.sub);
      if (!a) { main.innerHTML = '<div class="wadah bagian kosong">Arsip tidak ditemukan. <a href="#/arsip">Kembali</a></div>'; return; }
      main.innerHTML = '<section class="bagian"><div class="wadah bacaan"><a href="#/arsip" class="tombol hantu kecil">← Semua arsip</a><div style="margin-top:14px"><span class="label-kecil">' + esc([a.kategori, a.tahun].filter(Boolean).join(' · ')) + '</span><h1 style="font-size:clamp(2rem,4vw,2.8rem)">' + esc(a.judul) + '</h1></div>' +
        (a.gambar_url ? '<img class="sampul" src="' + esc(a.gambar_url) + '" alt="" referrerpolicy="no-referrer">' : '<div class="ornamen-pita" style="margin:10px 0 22px"></div>') +
        '<div class="isi-teks">' + esc(a.isi) + '</div></div></section>';
      return;
    }
    main.innerHTML = '<section class="bagian"><div class="wadah"><div class="judul-bagian"><div><span class="label-kecil">Kenangan</span><h2>Arsip Sejarah</h2><p>Kisah leluhur, foto lama, dan catatan peristiwa penting keluarga.</p></div>' +
      (Sesi.admin ? '<a class="tombol" href="#/admin/arsip">Kelola arsip</a>' : '') + '</div>' +
      (window.KartuBeranda ? KartuBeranda.galeriArsip() : '') +
      (arsipTampil().length ? '<div class="kisi-arsip">' + arsipTampil().map((a) => '<a class="kartu arsip" href="#/arsip/' + encodeURIComponent(a.id) + '"><div class="arsip-gbr">' + (a.gambar_url ? '<img src="' + esc(a.gambar_url) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') + '</div><div class="arsip-isi"><span class="label-kecil">' + esc([a.kategori, a.tahun].filter(Boolean).join(' · ')) + '</span><h3>' + esc(a.judul) + '</h3><p>' + esc(a.isi) + '</p></div></a>').join('') + '</div>'
        : '<div class="kartu kosong">Belum ada arsip.</div>') + '</div></section>';
  };


  // ============ Tombol lihat/sembunyikan PIN ============
  function pasangMata(root) {
    $$('input.input-pin[type=password], input.input-rahasia[type=password]', root).forEach((inp) => {
      if (inp.parentElement.classList.contains('pin-bungkus')) return;
      const w = document.createElement('span'); w.className = 'pin-bungkus';
      inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
      const b = document.createElement('button');
      const label = inp.classList.contains('input-rahasia') ? 'token' : 'PIN';
      b.type = 'button'; b.className = 'mata-pin'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Tampilkan ' + label); b.title = 'Tampilkan ' + label;
      b.innerHTML = IKON.mata; w.appendChild(b);
      b.addEventListener('click', () => {
        const lihat = inp.type === 'password';
        inp.type = lihat ? 'text' : 'password';
        b.innerHTML = lihat ? IKON.mataTutup : IKON.mata;
        b.setAttribute('aria-pressed', String(lihat));
        b.setAttribute('aria-label', (lihat ? 'Sembunyikan ' : 'Tampilkan ') + label); b.title = b.getAttribute('aria-label');
        inp.focus({ preventScroll: true });
      });
    });
  }

  // ============ Captcha pendaftaran ============
  // Soal dibuat & diperiksa server (captcha.baru → auth.daftar). Gambar hanya tampilan.
  const KATA_ANGKA = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function sebutAngka(n) { n = Number(n); return n < 12 ? KATA_ANGKA[n] : n < 20 ? KATA_ANGKA[n - 10] + ' belas' : String(n); }
  function gambarCaptcha(kanvas, soal) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = 200, H = 60;
    kanvas.width = W * dpr; kanvas.height = H * dpr;
    const c = kanvas.getContext('2d'); c.scale(dpr, dpr);
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0D493A'); g.addColorStop(1, '#07352B');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(217,184,76,' + (0.08 + Math.random() * 0.18) + ')'; c.beginPath(); c.arc(Math.random() * W, Math.random() * H, Math.random() * 1.8, 0, 7); c.fill(); }
    for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(235,210,126,' + (0.15 + Math.random() * 0.2) + ')'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, Math.random() * H); c.bezierCurveTo(W / 3, Math.random() * H, W * 2 / 3, Math.random() * H, W, Math.random() * H); c.stroke(); }
    const teks = (soal + ' = ?').split('');
    let x = 16;
    c.textBaseline = 'middle';
    teks.forEach((ch) => {
      if (ch === ' ') { x += 8; return; }
      c.save(); c.translate(x, H / 2 + (Math.random() * 8 - 4)); c.rotate((Math.random() - 0.5) * 0.45);
      c.font = '700 ' + (24 + Math.floor(Math.random() * 6)) + 'px "Playfair Display", Georgia, serif';
      c.fillStyle = Math.random() > 0.5 ? '#EBD27E' : '#F4F5F0'; c.fillText(ch, 0, 0);
      x += c.measureText(ch).width + 4; c.restore();
    });
  }
  function pasangCaptcha(kotak) {
    const kanvas = kotak.querySelector('canvas'), inp = kotak.querySelector('input'), baru = kotak.querySelector('[data-captcha-baru]'), pesan = kotak.querySelector('[data-captcha-pesan]');
    const st = { token: '' };
    async function muat() {
      st.token = ''; inp.value = ''; pesan.textContent = 'Memuat soal…'; baru.disabled = true;
      const r = await API.panggil('captcha.baru');
      baru.disabled = false;
      if (!r.success) { pesan.textContent = 'Soal verifikasi belum bisa dimuat. Muat ulang halaman, atau hubungi admin keluarga.'; return; }
      st.token = r.data.token; pesan.textContent = 'Hitung soal pada gambar, lalu tulis jawabannya dalam angka.';
      gambarCaptcha(kanvas, r.data.soal);
      const [a, op, b] = r.data.soal.split(' ');
      kanvas.setAttribute('aria-label', 'Soal verifikasi: ' + sebutAngka(a) + ' ' + ({ '+': 'tambah', '−': 'kurang', '×': 'kali' }[op] || op) + ' ' + sebutAngka(b));
    }
    baru.addEventListener('click', () => { muat(); inp.focus({ preventScroll: true }); });
    muat();
    return { data: () => ({ captcha_token: st.token, captcha_jawaban: inp.value.trim() }), muat, inp };
  }

  function htmlCaptcha(pref, tersembunyi) {
    return '<div class="isian" id="' + pref + 'Cap"' + (tersembunyi ? ' hidden' : '') + '><span id="' + pref + 'CapJudul">Verifikasi keamanan</span><div class="captcha27"><canvas width="200" height="60" role="img" aria-label="Soal verifikasi"></canvas>' +
      '<button type="button" class="tombol garis captcha27-baru" data-captcha-baru aria-label="Ganti soal" title="Ganti soal">' + IKON.putar + '</button>' +
      '<input class="input captcha27-jawab" name="captcha" inputmode="numeric" pattern="\\d{1,3}" maxlength="3" autocomplete="off" placeholder="Jawaban" aria-labelledby="' + pref + 'CapJudul" aria-describedby="' + pref + 'CapPesan"></div>' +
      '<small id="' + pref + 'CapPesan" data-captcha-pesan aria-live="polite"></small></div>';
  }
  function cekJawabCaptcha(cap) {
    if (!cap) return true;
    if (/^\d{1,3}$/.test(cap.inp.value.trim())) return true;
    notif('Tulis jawaban soal verifikasi dalam angka.', true); cap.inp.focus(); return false;
  }

  // ============ Langkah verifikasi WhatsApp (OTP) ============
  // opsi: { tujuan, hp, token, ke, kirim(kode, token) → hasil API, selesai(hasil), kembali() }
  function langkahOtp(wadah, opsi) {
    const st = { token: opsi.token, jeda: 60, t: 0 };
    wadah.innerHTML = '<form class="form" id="fOtp" novalidate><div class="otp-info">' + IKON.wa + '<p>Kode 6 angka sudah dikirim ke WhatsApp <b>' + esc(opsi.ke || '') + '</b>. Kode berlaku 5 menit. Jangan berikan kode ini kepada siapa pun, termasuk admin.</p></div>' +
      '<label class="isian"><span>Kode verifikasi</span><input class="input input-otp" name="kode" inputmode="numeric" autocomplete="one-time-code" pattern="\\d{6}" maxlength="6" placeholder="••••••" required></label>' +
      '<button class="tombol" type="submit">Verifikasi</button>' +
      '<div class="otp-aksi"><button type="button" class="tombol hantu kecil" data-ulang disabled></button><button type="button" class="tombol hantu kecil" data-kembali>' + IKON.kiri + 'Ubah data</button></div></form>';
    const f = $('#fOtp', wadah), ulang = $('[data-ulang]', wadah);
    const hitung = () => {
      clearInterval(st.t); st.jeda = 60; ulang.disabled = true;
      const tik = () => { if (!document.body.contains(ulang)) return clearInterval(st.t); if (st.jeda <= 0) { clearInterval(st.t); ulang.disabled = false; ulang.textContent = 'Kirim ulang kode'; } else ulang.textContent = 'Kirim ulang (' + st.jeda-- + ')'; };
      tik(); st.t = setInterval(tik, 1000);
    };
    hitung();
    f.kode.focus();
    ulang.onclick = () => sibuk(ulang, async () => {
      const r = await API.panggil('otp.ulang', { hp: opsi.hp, tujuan: opsi.tujuan, otp_token: st.token });
      notif(r.message, !r.success);
      if (r.success) { st.token = r.data.otp_token; f.kode.value = ''; hitung(); } else ulang.disabled = false;
    });
    $('[data-kembali]', wadah).onclick = () => { clearInterval(st.t); opsi.kembali(); };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const kode = f.kode.value.replace(/\D/g, '');
      if (kode.length !== 6) { notif('Kode verifikasi terdiri dari 6 angka.', true); f.kode.focus(); return; }
      await sibuk(f.querySelector('button[type=submit]'), async () => {
        const r = await opsi.kirim(kode, st.token);
        if (!r.success) { notif(r.message, true); f.kode.select(); return; }
        clearInterval(st.t); await opsi.selesai(r);
      });
    });
  }

  // ============ Halaman: Masuk / Daftar / Akun ============
  HALAMAN.masuk = function (main, r, wajib) {
    if (Sesi.token && !wajib) { location.hash = '#/akun'; return; }
    main.innerHTML = '<div class="halaman-masuk"><div class="kartu kartu-masuk"><div class="kepala-kartu"><img src="assets/logo.png" alt=""><h2>Masuk</h2><p>' +
      (wajib ? 'Silsilah ini hanya untuk keluarga. Masuk dengan nomor HP yang sudah terdaftar.' : 'Gunakan nomor HP yang terdaftar dan PIN Anda (6–12 angka).') + '</p></div>' +
      '<form class="form" id="fMasuk"><label class="isian"><span>Nomor HP</span><input class="input input-hp" name="hp" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xx xxxx xxxx" required></label>' +
      '<label class="isian"><span>PIN</span><input class="input input-pin" name="pin" type="password" inputmode="numeric" pattern="\\d{6,12}" minlength="6" maxlength="12" autocomplete="current-password" placeholder="••••••" required></label>' +
      htmlCaptcha('m', true) +
      '<button class="tombol" type="submit">Masuk</button></form>' +
      '<p class="tautan-kecil">Belum punya akun? <a href="#/daftar">Daftar sebagai keluarga</a><br>Lupa PIN? Hubungi admin keluarga untuk dibuatkan PIN baru.</p>' +
      (API.DEMO ? '<div class="petunjuk-demo">Akun contoh:<br>' + DemoServer.akunContoh.map((a) => '<b>' + a.peran + '</b> — HP ' + a.hp + ', PIN ' + a.pin + ' <button type="button" class="tombol hantu kecil" data-isi="' + a.hp + '|' + a.pin + '">Isi</button>').join('<br>') + '</div>' : '') +
      '</div></div>';
    pasangMata(main);
    $$('[data-isi]', main).forEach((b) => b.onclick = () => { const [h, p] = b.dataset.isi.split('|'); $('#fMasuk').hp.value = h; $('#fMasuk').pin.value = p; });
    let cap = null;
    const tampilCaptcha = () => { if (cap) { cap.muat(); return; } const k = $('#mCap'); k.hidden = false; cap = pasangCaptcha(k); };
    const selesai = async (res) => {
      Sesi.masuk(res.data.token, res.data.me);
      API.cacheData.hapus();
      S.siap = false;
      if (res.data.me && res.data.me.wajib_ganti_pin) {
        notif('Aturan baru: PIN admin minimal 8 angka. Silakan ganti PIN Anda sekarang.', true);
        location.hash = '#/akun?ganti=pin';
      } else {
        notif(res.message || 'Berhasil masuk.');
        location.hash = r.q.ke ? decodeURIComponent(r.q.ke) : '#/';
      }
      await muatData();
    };
    $('#fMasuk').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target, hp = f.hp.value, pin = f.pin.value;
      if (!/^\d{6,12}$/.test(pin)) { notif('PIN berupa 6–12 angka.', true); f.pin.focus(); return; }
      if (!cekJawabCaptcha(cap)) return;
      await sibuk(f.querySelector('button[type=submit]'), async () => {
        const res = await API.panggil('auth.masuk', Object.assign({ hp: hp, pin: pin }, cap ? cap.data() : {}));
        if (!res.success) {
          notif(res.message, true);
          if (res.perlu_captcha || res.kode === 'CAPTCHA') tampilCaptcha(); else if (cap) cap.muat();
          return;
        }
        if (res.data.otp) {
          notif(res.message);
          const w = document.createElement('div'); f.replaceWith(w);
          langkahOtp(w, {
            tujuan: 'masuk', hp: hp, token: res.data.otp_token, ke: res.data.ke,
            kirim: (kode, token) => API.panggil('auth.masuk', { hp: hp, pin: pin, otp_token: token, otp_kode: kode }),
            selesai: selesai, kembali: () => HALAMAN.masuk(main, r, wajib)
          });
          return;
        }
        await selesai(res);
      });
    });
  };

  HALAMAN.daftar = function (main) {
    if (Sesi.token) { location.hash = '#/akun'; return; }
    main.innerHTML = '<div class="halaman-masuk"><div class="kartu kartu-masuk" style="width:min(520px,100%)"><div class="kepala-kartu"><img src="assets/logo.png" alt=""><h2>Daftar sebagai keluarga</h2><p>Admin keluarga akan memeriksa pendaftaran Anda sebelum akun bisa dipakai.</p></div>' +
      '<form class="form" id="fDaftar"><label class="isian"><span>Nama lengkap</span><input class="input" name="nama" required maxlength="80"></label>' +
      '<label class="isian"><span>Nomor HP (WhatsApp)</span><input class="input input-hp" name="hp" type="tel" inputmode="tel" placeholder="08xx xxxx xxxx" required></label>' +
      '<div class="form-2"><label class="isian"><span>Buat PIN (6–12 angka)</span><input class="input input-pin" name="pin" type="password" inputmode="numeric" minlength="6" maxlength="12" pattern="\\d{6,12}" autocomplete="new-password" aria-describedby="dPinInfo" required></label>' +
      '<label class="isian"><span>Ulangi PIN</span><input class="input input-pin" name="pin2" type="password" inputmode="numeric" minlength="6" maxlength="12" pattern="\\d{6,12}" autocomplete="new-password" required></label></div>' +
      '<small class="info-pin" id="dPinInfo">' + IKON.perisai + 'Jangan pakai tanggal lahir, nomor HP, atau angka berurutan/berulang seperti 123456 atau 121212.</small>' +
      (Sil.daftar.length ? '<div class="isian"><span>Nama Anda di silsilah (jika sudah ada)</span><div id="dSaya"></div><small>Lewati bila nama Anda belum tercatat.</small></div>' : '') +
      '<label class="isian"><span>Hubungan Anda dengan keluarga Kiem</span><textarea class="input" name="ket" maxlength="300" placeholder="Contoh: anak kedua dari Bapak Hasan, cucu dari Ibu Aminah"></textarea></label>' +
      '<label class="centang"><input type="checkbox" name="setuju" required><span>Saya telah membaca <a href="#/privasi" target="_blank">Kebijakan Privasi</a> dan setuju data saya disimpan untuk keperluan silsilah keluarga.</span></label>' +
      htmlCaptcha('d') +
      '<button class="tombol" type="submit">Kirim pendaftaran</button></form><p class="tautan-kecil">Sudah punya akun? <a href="#/masuk">Masuk</a></p></div></div>';
    const saya = Sil.daftar.length ? pemilih($('#dSaya'), { placeholder: 'Cari nama Anda…' }) : null;
    pasangMata(main);
    const cap = pasangCaptcha($('#dCap'));
    $('#fDaftar').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      if (f.pin.value !== f.pin2.value) { notif('PIN dan ulangan PIN tidak sama.', true); return; }
      await sibuk(f.querySelector('button[type=submit]'), async () => {
        if (!f.setuju.checked) { notif('Mohon setujui Kebijakan Privasi terlebih dahulu.', true); return; }
        if (!cekJawabCaptcha(cap)) return;
        const data = { nama: f.nama.value, hp: f.hp.value, pin: f.pin.value, anggota_id: saya ? saya.get() : '', keterangan: f.ket.value, setuju: f.setuju.checked };
        const res = await API.panggil('auth.daftar', Object.assign({}, data, cap.data()));
        if (!res.success) { notif(res.message, true); cap.muat(); if (res.kode === 'CAPTCHA') cap.inp.focus(); else if (res.kode === 'PIN') f.pin.focus(); return; }
        const berhasil = (hasil) => { main.innerHTML = '<div class="halaman-masuk"><div class="kartu kartu-masuk" style="text-align:center"><img src="assets/logo.png" alt="" style="width:84px;height:84px;margin:0 auto 12px"><h2>Pendaftaran terkirim</h2><p style="color:var(--redup)">' + esc(hasil.message) + '</p><a class="tombol" href="#/">Kembali ke Beranda</a></div></div>'; };
        if (res.data.otp) {
          notif(res.message);
          const w = document.createElement('div'); f.replaceWith(w);
          langkahOtp(w, {
            tujuan: 'daftar', hp: data.hp, token: res.data.otp_token, ke: res.data.ke,
            kirim: (kode, token) => API.panggil('auth.daftar', Object.assign({}, data, { otp_token: token, otp_kode: kode })),
            selesai: async (hasil) => berhasil(hasil),
            kembali: () => { w.replaceWith(f); cap.muat(); }
          });
          return;
        }
        main.innerHTML = '<div class="halaman-masuk"><div class="kartu kartu-masuk" style="text-align:center"><img src="assets/logo.png" alt="" style="width:84px;height:84px;margin:0 auto 12px"><h2>Pendaftaran terkirim</h2><p style="color:var(--redup)">' + esc(res.message) + '</p><a class="tombol" href="#/">Kembali ke Beranda</a></div></div>';
      });
    });
  };

  HALAMAN.akun = function (main, r) {
    if (!Sesi.me) { location.hash = '#/masuk'; return; }
    const me = Sesi.me, p = Sil.get(me.anggota_id);
    const wajibGanti = !!me.wajib_ganti_pin, minPin = me.peran === 'admin' ? 8 : 6;
    main.innerHTML = '<section class="bagian"><div class="wadah" style="max-width:760px"><div class="judul-bagian"><div><span class="label-kecil">Akun saya</span><h2>' + esc(me.nama) + '</h2><p>' + esc(me.no_hp) + ' · ' + (me.peran === 'admin' ? 'Admin keluarga' : 'Anggota keluarga') + '</p></div><button class="tombol bahaya" id="bKeluar">' + IKON.keluar + 'Keluar</button></div>' +
      '<div class="daftar-tumpuk"><nav class="menu-akun" aria-label="Menu akun"><a href="#/usulan">' + IKON.usul + '<span>Usulan Data</span>' + IKON.panah + '</a>' +
      (me.peran === 'admin' ? '<a href="#/admin">' + IKON.kelola + '<span>Panel Administrasi</span>' + (S.lencanaAdmin ? '<span class="lencana emas" style="flex:none">' + S.lencanaAdmin + ' perlu ditinjau</span>' : '') + IKON.panah + '</a>' : '') + '</nav>' +
      '<div class="kartu"><h3>Data saya di silsilah</h3>' +
      (p ? '<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">' + avatar(p) + '<div><b>' + esc(Sil.sebutan(p)) + '</b><div style="color:var(--redup);font-size:.85rem">' + esc(Sil.keteranganSingkat(p)) + '</div></div></div><div class="deret-tombol"><button class="tombol kecil" data-profil="' + esc(p.id) + '">Lihat profil</button><a class="tombol garis kecil" href="#/usulan?jenis=ubah&id=' + encodeURIComponent(p.id) + '">Perbarui data saya</a><a class="tombol garis kecil" href="#/garis?id=' + encodeURIComponent(p.id) + '">Garis keturunan saya</a></div>'
        : '<p style="color:var(--redup)">Akun Anda belum dihubungkan ke nama di silsilah. Admin dapat menghubungkannya, atau usulkan data Anda lewat menu Usulan Data.</p><a class="tombol garis kecil" href="#/usulan?jenis=tambah">Usulkan data saya</a>') + '</div>' +
      '<div class="kartu' + (wajibGanti ? ' kartu-wajib' : '') + '" id="kartuPin"><h3>Ganti PIN</h3>' +
        (wajibGanti ? '<p class="peringatan-pin" role="alert">' + IKON.galat + '<span><b>PIN admin Anda harus diganti.</b> Aturan keamanan baru mewajibkan PIN admin minimal 8 angka. Panel Administrasi terbuka lagi setelah PIN diganti.</span></p>' : '') +
        '<form class="form" id="fPin"><div class="form-2"><label class="isian"><span>PIN lama</span><input class="input input-pin" name="lama" type="password" inputmode="numeric" maxlength="12" required autocomplete="current-password"></label>' +
      '<label class="isian"><span>PIN baru (' + minPin + '–12 angka)</span><input class="input input-pin" name="baru" type="password" inputmode="numeric" minlength="' + minPin + '" maxlength="12" pattern="\\d{' + minPin + ',12}" required autocomplete="new-password" aria-describedby="pinInfo"></label></div>' +
      '<small class="info-pin" id="pinInfo">' + IKON.perisai + 'Jangan pakai tanggal lahir, nomor HP, atau angka berurutan/berulang. Setelah PIN diganti, perangkat lain yang memakai akun ini otomatis dikeluarkan.</small>' +
      '<div><button class="tombol" type="submit">Simpan PIN baru</button></div></form></div></div></div></section>';
    const bp = $('[data-profil]', main); if (bp) bp.onclick = () => bukaProfil(bp.dataset.profil);
    $('#bKeluar').onclick = () => { Sesi.keluar(); S.siap = false; S.lencanaAdmin = 0; notif('Anda sudah keluar.'); location.hash = '#/'; muatData(); };
    pasangMata(main);
    if (wajibGanti || (r && r.q && r.q.ganti === 'pin')) { const kp = $('#kartuPin'); kp.scrollIntoView({ block: 'center' }); setTimeout(() => { const fp = $('#fPin'); if (fp) fp.lama.focus({ preventScroll: true }); }, 300); }
    $('#fPin').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      await sibuk(f.querySelector('button'), async () => {
        if (!new RegExp('^\\d{' + minPin + ',12}$').test(f.baru.value)) { notif('PIN baru harus ' + minPin + '–12 angka.', true); f.baru.focus(); return; }
        const res = await API.panggil('auth.gantiPin', { pinLama: f.lama.value, pinBaru: f.baru.value });
        notif(res.message, !res.success);
        if (!res.success) return;
        f.reset();
        if (res.data && res.data.token) Sesi.masuk(res.data.token, res.data.me);
        if (wajibGanti) { await muatData(true); location.hash = '#/admin'; }
      });
    });
  };

  // ============ Halaman: Kabar ============
  HALAMAN.kabar = function (main) { if (window.KartuBeranda) KartuBeranda.halamanKabar(main); };

  // ============ Halaman: Kebijakan Privasi ============
  HALAMAN.privasi = function (main) {
    const p = S.peng, nama = p.nama_situs || 'KIEM', publik = String(p.pohon_publik) !== 'tidak';
    const wa = p.kontak_admin ? '<a href="' + waLink(p.kontak_admin) + '" target="_blank" rel="noopener">WhatsApp admin keluarga (' + esc(p.kontak_admin) + ')</a>' : 'admin keluarga';
    const bag = (ik, judul, isi) => '<div class="kartu privasi-bagian"><h3>' + IKON[ik] + judul + '</h3>' + isi + '</div>';
    main.innerHTML = '<section class="bagian"><div class="wadah" style="max-width:860px"><div class="judul-bagian"><div><span class="label-kecil">' + IKON.perisai + 'Perlindungan data keluarga</span><h2>Kebijakan Privasi</h2>' +
      '<p>Situs ' + esc(nama) + ' dibuat dan dikelola oleh keluarga untuk mencatat silsilah, bukan untuk tujuan komersial. Halaman ini menjelaskan data apa yang disimpan, siapa yang dapat melihatnya, dan hak Anda atas data tersebut.</p></div></div>' +
      '<div class="daftar-tumpuk">' +
      bag('arsip', 'Data yang disimpan', '<ul><li><b>Data silsilah:</b> nama, nama panggilan, jenis kelamin, hubungan keluarga (orang tua, pasangan, anak), status hidup/wafat, dan tanggal wafat.</li>' +
        '<li><b>Data pribadi (boleh dikosongkan):</b> tempat dan tanggal lahir, nomor HP, alamat, foto, dan catatan.</li>' +
        '<li><b>Data akun:</b> nama dan nomor HP untuk masuk. PIN disimpan dalam bentuk tersandi sehingga admin pun tidak dapat melihatnya.</li>' +
        '<li><b>Catatan kegiatan:</b> waktu masuk, usulan, perubahan data oleh admin, konfirmasi kehadiran agenda, serta foto dan kabar yang diterbitkan.</li></ul>') +
      bag('mata', 'Siapa yang dapat melihat', '<div class="tabel-wadah"><table class="tabel" style="min-width:0"><thead><tr><th>Pengguna</th><th>Yang dapat dilihat</th></tr></thead><tbody>' +
        '<tr><td><b>Pengunjung tanpa masuk</b></td><td>' + (publik ? 'Nama dan hubungan di pohon silsilah, tanggal wafat, arsip sejarah, serta foto, agenda, dan kabar yang ditandai untuk umum.' : 'Hanya halaman depan. Pohon silsilah dan isi lainnya dikunci untuk keluarga.') + ' Tidak termasuk nomor HP, alamat, tanggal lahir, dan foto pribadi.</td></tr>' +
        '<tr><td><b>Keluarga yang sudah masuk</b></td><td>Seluruh data silsilah termasuk data pribadi anggota, galeri khusus keluarga, serta nama kerabat yang hadir di agenda.</td></tr>' +
        '<tr><td><b>Admin keluarga</b></td><td>Semua data di atas, daftar akun, usulan, dan riwayat perubahan.</td></tr></tbody></table></div>') +
      bag('orang', 'Data anak-anak', '<p style="margin:0">Data anggota keluarga yang belum berusia 18 tahun dicatat atas sepengetahuan orang tua atau walinya. Kami menyarankan agar nomor HP dan alamat anak tidak diisi, dan foto anak hanya diunggah ke galeri khusus keluarga.</p>') +
      bag('kunci', 'Tempat penyimpanan & keamanan', '<ul><li>Data disimpan di Google Sheets dan Google Drive milik pengelola situs keluarga, dan tidak dijual atau dibagikan kepada pihak lain.</li>' +
        '<li>Foto yang diunggah disimpan di Google Drive dengan tautan khusus. Siapa pun yang memegang tautan itu dapat membukanya, jadi jangan unggah foto yang sangat pribadi.</li>' +
        '<li>Masuk memakai nomor HP dan PIN (6–12 angka; admin minimal 8 angka). Setelah 2 kali salah muncul soal verifikasi, dan setelah 5 kali salah nomor tersebut dikunci sementara. Sesi masuk berlaku 30 hari (admin 7 hari).</li>' +
        '<li>Bila admin mengaktifkan verifikasi WhatsApp, nomor HP Anda dikirim ke layanan pengirim pesan (Fonnte) hanya untuk mengirim kode verifikasi.</li></ul>') +
      bag('usul', 'Hak Anda', '<ul><li><b>Melihat dan memperbaiki</b> data Anda kapan saja lewat menu Usulan Data.</li>' +
        '<li><b>Meminta data pribadi dikosongkan</b> (misalnya nomor HP atau alamat) atau <b>meminta data Anda dihapus</b> dari silsilah.</li>' +
        '<li><b>Menarik persetujuan</b> dengan meminta akun Anda dinonaktifkan.</li></ul><p style="margin:10px 0 0">Untuk semua permintaan di atas, hubungi ' + wa + '.</p>') +
      '</div><p class="info-jumlah" style="margin-top:16px">Dengan mendaftar akun, Anda menyetujui penyimpanan data sesuai kebijakan ini. Kebijakan dapat diperbarui sewaktu-waktu oleh pengelola keluarga.</p></div></section>';
  };

  // ============ Ekspor untuk kelola.js ============
  const dalamRumpun = (id) => !!(S.rumpun && id && S.rumpun.ids.has(id));
  window.KIEM = { waLink, S, dalamRumpun, esc, $, $$, tanggal, avatar, notif, modal, tutupModal, konfirmasi, sibuk, pemilih, bukaProfil, tutupProfil, muatData, render, rute, HALAMAN, IKON, hitungLencanaAdmin, jejakSingkat, pasangMata };

  function pasangVersi() {
    const v = window.KIEM_VERSI || {};
    const el = $('#kakiVersi'); if (!el || !v.versi) return;
    el.innerHTML = '<span>Versi ' + esc(v.versi) + '</span>' +
      (v.pencipta ? '<span class="kaki-pemisah" aria-hidden="true">·</span><span>Dibuat oleh <b>' + esc(v.pencipta) + '</b></span>' : '');
  }

  document.addEventListener('DOMContentLoaded', () => { ruteTerakhir = rute().nama; pasangVersi(); $$('#kaki [data-ikon]').forEach((x) => { x.innerHTML = IKON[x.dataset.ikon] || ''; }); render(); muatData(); });
})();
