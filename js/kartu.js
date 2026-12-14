/**
 * KIEM — kartu Beranda: Galeri Foto Kegiatan, Milad Bulan Ini (Masehi/Hijriah/Jawa),
 * Agenda Keluarga (dengan konfirmasi hadir), dan Makam Leluhur (panduan ziarah).
 */
(function () {
  'use strict';
  const K = () => window.KIEM;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sv = (d, uk) => '<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (uk ? ' style="width:' + uk + 'px;height:' + uk + 'px"' : '') + '>' + d + '</svg>';
  const IK = {
    kue: (u) => sv('<path d="M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7"/><path d="M5 16c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 5 0"/><path d="M12 12V8"/><path d="M12 5.5c.8-.8.8-1.7 0-2.5-.8.8-.8 1.7 0 2.5z"/>', u),
    kalender: (u) => sv('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>', u),
    pin: (u) => sv('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', u),
    kunci: (u) => sv('<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>', u),
    panah: (u) => sv('<path d="M5 12h14M13 6l6 6-6 6"/>', u),
    kiri: (u) => sv('<path d="M15 6l-6 6 6 6"/>', u),
    kanan: (u) => sv('<path d="M9 6l6 6-6 6"/>', u),
    makam: (u) => sv('<path d="M3 21h18"/><path d="M6 21V11l6-5 6 5v10"/><path d="M4 12.5 12 6l8 6.5"/><path d="M12 10v6M9.5 13h5"/>', u),
    rute: (u) => sv('<path d="M12 2.8 21.2 12 12 21.2 2.8 12z"/><path d="M9.5 13.5v-2a1.5 1.5 0 0 1 1.5-1.5h3.5"/><path d="M13 8l1.8 2-1.8 2"/>', u),
    peta: (u) => sv('<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>', u),
    arah: (u) => sv('<path d="M12 3v7"/><path d="M12 10 6 16v5M12 10l6 6v5"/><path d="M9.5 5.5 12 3l2.5 2.5"/>', u),
    hati: (u) => sv('<path d="M7 21v-6H4.5a1 1 0 0 1-.8-1.6l2.8-3.4"/><path d="M11 21h6a3 3 0 0 0 3-3v-1.5L15 15h-4"/><path d="M15.5 4.5c-1-1-2.6-1-3.5 0-1-1-2.5-1-3.5 0s-1 2.6 0 3.6L12 11.5l3.5-3.4c1-1 1-2.6 0-3.6z"/>', u),
    centang: (u) => sv('<path d="M20 6 9 17l-5-5"/>', u),
    orang: (u) => sv('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.8-3.5 3.2-5.3 6-5.3s5.2 1.8 6 5.3"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.3c2.3.2 3.9 1.9 4.5 4.7"/>', u),
    foto: (u) => sv('<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>', u),
    bulan: (u) => sv('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/><path d="M17 3.5l.6 1.4 1.4.6-1.4.6L17 7.5l-.6-1.4L15 5.5l1.4-.6z"/>', u),
    bintang: (u) => sv('<path d="M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z"/>', u),
    cincin: (u) => sv('<circle cx="9" cy="14" r="5.5"/><circle cx="15" cy="14" r="5.5"/><path d="M10 4.5h4l-2 3z"/>', u),
    bunga: (u) => sv('<circle cx="12" cy="9" r="2.4"/><path d="M12 6.6c0-2 1.2-3.6 0-3.6s0 1.6 0 3.6zM14.3 8.2c1.6-1.1 3.6-1 3-2-.6-1-1.4.8-3 2zM9.7 8.2c-1.6-1.1-3.6-1-3-2 .6-1 1.4.8 3 2z"/><path d="M12 11.5V21M12 17c-2.5 0-4-1.5-4.5-3.5M12 15.5c2.2 0 3.6-1.2 4-3"/>', u),
    kilau: (u) => sv('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>', u),
    toa: (u) => sv('<path d="M3 10v4a1 1 0 0 0 1 1h2l5 4V5L6 9H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>', u),
    buku: (u) => sv('<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/>', u)
  };

  // ---------- Kalender ----------
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const BULAN_H = ['Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];
  const BULAN_J = ['Sura', 'Sapar', 'Mulud', 'Bakda Mulud', 'Jumadilawal', 'Jumadilakir', 'Rejeb', 'Ruwah', 'Pasa', 'Sawal', 'Sela', 'Besar'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'];
  let fmtH = null;
  try { fmtH = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }); } catch (e) {
    try { fmtH = new Intl.DateTimeFormat('en-u-ca-islamic-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }); } catch (x) { fmtH = null; }
  }
  function hijri(d) {
    if (!fmtH) return null;
    const p = {}; fmtH.formatToParts(d).forEach((x) => { p[x.type] = x.value; });
    const h = { hari: parseInt(p.day, 10), bulan: parseInt(p.month, 10), tahun: parseInt(p.year, 10) };
    return h.bulan >= 1 && h.bulan <= 12 ? h : null;
  }
  function pasaran(d) {   // acuan: 17 Agustus 1945 = Jumat Legi
    const n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1945, 7, 17)) / 864e5);
    return PASARAN[((n % 5) + 5) % 5];
  }
  function keTanggal(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function hariIniStr() { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function tglPendek(s) { const d = keTanggal(s); return d ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear() : esc(s); }
  function tglPanjang(s) {
    const d = keTanggal(s); if (!d) return esc(s);
    const h = hijri(d);
    return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() + (h ? ' · ' + h.hari + ' ' + BULAN_H[h.bulan - 1] + ' ' + h.tahun + ' H' : '');
  }
  function linkMaps(nilai, alamat) {
    const v = String(nilai || '').trim();
    if (/^https:\/\//.test(v)) return v;
    const tujuan = /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(v) ? v.replace(/\s/g, '') : (alamat || v);
    return tujuan ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(tujuan) : '';
  }

  // ================= Galeri =================
  let galeriAktif = [];
  function urutGaleri() {
    const g = K().S.galeri.filter((x) => String(x.tampil || 'ya') !== 'tidak');
    return g.slice().sort((a, b) => (b.unggulan === 'ya') - (a.unggulan === 'ya') || (Number(a.urutan) || 999) - (Number(b.urutan) || 999));
  }
  function contoh(x) { return !x.gambar_url; }
  /** Kartu foto kosong bergaya hijau tua (dipakai bila foto belum ada atau gagal dimuat). */
  function fotoKosong(judul) {
    return '<div class="foto-kosong" aria-hidden="true"><span class="fk-cincin">' + IK.foto(30) + '</span><span class="fk-teks">' + esc(judul || 'Foto kegiatan keluarga') + '</span></div>';
  }
  function gambar(x, i) {
    return x.gambar_url ? '<img src="' + esc(x.gambar_url) + '" alt="' + esc(x.judul) + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" referrerpolicy="no-referrer" onerror="this.outerHTML=window.KartuBeranda.fotoKosong()">' : fotoKosong('Foto kegiatan akan tampil di sini');
  }
  function kartuGaleri() {
    const S = K().S, list = urutGaleri().slice(0, 12), login = !!API.Sesi.token;
    galeriAktif = list;
    if (!list.length) {
      if (!login && S.jumlahGaleriKeluarga) return '<section class="bagian kartu-bagian"><div class="wadah"><div class="judul-bagian"><div><span class="label-kecil">Dokumentasi & kenangan bersama</span><h2>Galeri Foto Kegiatan</h2></div></div>' +
        '<div class="kartu kosong-terkunci">' + IK.kunci(30) + '<h3>' + S.jumlahGaleriKeluarga + ' foto kegiatan khusus keluarga</h3><p>Masuk dengan nomor HP untuk melihat foto-foto kegiatan keluarga besar.</p><a class="tombol" href="#/masuk">Masuk</a></div></div></section>';
      if (API.Sesi.admin) return '<section class="bagian kartu-bagian"><div class="wadah"><div class="kartu kosong-terkunci">' + IK.foto(30) + '<h3>Galeri masih kosong</h3><p>Tambahkan foto kegiatan keluarga agar tampil di Beranda.</p><a class="tombol" href="#/kelola/galeri">Tambah foto</a></div></div></section>';
      return '';
    }
    return '<section class="bagian kartu-bagian"><div class="wadah"><div class="judul-bagian"><div><span class="label-kecil">Dokumentasi & kenangan bersama</span><h2>Galeri Foto Kegiatan & Arsip Keluarga</h2></div>' +
      '<a class="tombol garis" href="#/arsip">Lihat semua ' + IK.panah() + '</a></div>' +
      '<div class="kartu galeri-bingkai"><div class="galeri" tabindex="0" aria-roledescription="carousel" aria-label="Galeri foto kegiatan">' +
      list.map((x, i) => '<figure class="slide" data-i="' + i + '" aria-label="' + (i + 1) + ' dari ' + list.length + '">' +
        gambar(x, i) +
        '<div class="slide-atas">' + (x.unggulan === 'ya' ? '<span class="pil-kaca emas">Pilihan utama</span>' : '') + '<span class="pil-kaca">' + (i + 1) + ' / ' + list.length + '</span>' + (contoh(x) && API.DEMO ? '<span class="pil-kaca">Contoh</span>' : '') + '</div>' +
        '<figcaption><b>' + esc(x.judul) + '</b>' + (x.lokasi ? '<span class="pil-kaca lokasi">' + IK.pin(16) + esc(x.lokasi) + '</span>' : '') + '</figcaption></figure>').join('') +
      '</div>' + (list.length > 1 ? '<button class="galeri-nav kiri" data-geser="-1" aria-label="Foto sebelumnya">' + IK.kiri(22) + '</button><button class="galeri-nav kanan" data-geser="1" aria-label="Foto berikutnya">' + IK.kanan(22) + '</button>' : '') +
      '</div></div></section>';
  }
  function ikatGaleri(wadah) {
    const g = wadah.querySelector('.galeri'); if (!g) return;
    const lebar = () => g.clientWidth;
    const ke = (i) => { const n = galeriAktif.length; i = (i + n) % n; g.scrollTo({ left: i * lebar(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    const kini = () => Math.round(g.scrollLeft / Math.max(1, lebar()));
    wadah.querySelectorAll('[data-geser]').forEach((b) => b.addEventListener('click', () => ke(kini() + Number(b.dataset.geser))));
    g.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); ke(kini() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); ke(kini() - 1); } });
    g.addEventListener('click', (e) => { const s = e.target.closest('[data-i]'); if (s) lihatFoto(galeriAktif[Number(s.dataset.i)]); });
  }
  function lihatFoto(x) {
    if (!x) return;
    K().modal('<div class="foto-besar">' + (x.gambar_url ? '<img src="' + esc(x.gambar_url) + '" alt="' + esc(x.judul) + '" referrerpolicy="no-referrer">' : fotoKosong('Foto belum diunggah')) + '</div><h3 style="margin-top:16px">' + esc(x.judul) + '</h3>' +
      '<div class="deret-tombol" style="margin-bottom:10px">' + (x.tanggal ? '<span class="lencana emas">' + IK.kalender(14) + esc(tglPanjang(x.tanggal).split(' · ')[0]) + '</span>' : '') + (x.lokasi ? '<span class="lencana">' + IK.pin(14) + esc(x.lokasi) + '</span>' : '') + '</div>' +
      (x.keterangan ? '<p style="color:var(--redup);white-space:pre-line">' + esc(x.keterangan) + '</p>' : ''), { lebar: true, tanpaFokus: true });
  }
  /** Bagian galeri di halaman Arsip Sejarah. */
  function galeriArsip() {
    const list = urutGaleri();
    setTimeout(() => {
      document.querySelectorAll('[data-foto]').forEach((b) => { b.onclick = () => lihatFoto(list[Number(b.dataset.foto)]); });
    }, 0);
    let h = '';
    if (list.length) {
      h += '<h3 class="sub-judul">' + IK.foto(22) + 'Galeri foto kegiatan</h3><div class="kisi-arsip" style="margin-bottom:34px">' + list.map((x, i) => {
        const d = keTanggal(x.tanggal);
        const label = [x.lokasi ? 'Galeri · ' + x.lokasi : 'Galeri', d ? d.getFullYear() : ''].filter(Boolean).join(' · ');
        return '<button class="kartu arsip" data-foto="' + i + '"><div class="arsip-gbr">' + (x.gambar_url ? '<img src="' + esc(x.gambar_url) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
          '<span class="arsip-tanda">' + IK.foto(16) + 'Album</span></div><div class="arsip-isi"><span class="label-kecil">' + esc(label) + '</span><h3>' + esc(x.judul) + '</h3>' + (x.keterangan ? '<p>' + esc(x.keterangan) + '</p>' : '') + '</div></button>';
      }).join('') + '</div>';
    } else if (!API.Sesi.token && K().S.jumlahGaleriKeluarga) {
      h += '<div class="kartu kosong-terkunci" style="margin-bottom:26px">' + IK.kunci(26) + '<h3>' + K().S.jumlahGaleriKeluarga + ' foto kegiatan khusus keluarga</h3><p>Masuk untuk melihat galeri foto keluarga.</p><a class="tombol" href="#/masuk">Masuk</a></div>';
    }
    return h + (h ? '<h3 class="sub-judul">' + sv('<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/>', 22) + 'Kisah & catatan sejarah</h3>' : '');
  }

  // ================= Milad bulan ini =================
  let modeMilad = 'masehi';
  function kartuMilad() {
    return '<div class="kartu kartu-fitur" id="kMilad"><div class="fitur-kepala"><span class="ikon-ubin">' + IK.kue(24) + '</span><div><h3>Milad Bulan Ini</h3><small id="miladBulan"></small></div>' +
      '<div class="segmen" role="tablist" aria-label="Kalender">' + [['masehi', 'Masehi'], ['hijriah', 'Hijriah'], ['jawa', 'Jawa']].map((m) =>
        '<button role="tab" data-mode="' + m[0] + '" aria-selected="' + (modeMilad === m[0]) + '">' + m[1] + '</button>').join('') + '</div></div><div id="miladIsi" class="isi-fitur"></div></div>';
  }
  function isiMilad(w) {
    const box = w.querySelector('#miladIsi'); if (!box) return;
    const kini = new Date(), hk = hijri(kini);
    const label = { masehi: BULAN[kini.getMonth()] + ' ' + kini.getFullYear(), hijriah: hk ? BULAN_H[hk.bulan - 1] + ' ' + hk.tahun + ' H' : '—', jawa: hk ? BULAN_J[hk.bulan - 1] + ' ' + (hk.tahun + 512) + ' J' : '—' };
    w.querySelector('#miladBulan').textContent = label[modeMilad];
    w.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === modeMilad)));
    if (!API.Sesi.token) {
      box.innerHTML = '<div class="kosong-dalam">' + IK.kunci(26) + '<b>Khusus keluarga</b><p>Tanggal lahir hanya terlihat setelah masuk dengan nomor HP.</p><a class="tombol kecil" href="#/masuk">Masuk untuk melihat</a></div>';
      return;
    }
    if (modeMilad !== 'masehi' && !hk) { box.innerHTML = '<div class="kosong-dalam"><p>Peramban ini belum mendukung kalender Hijriah.</p></div>'; return; }
    const daftar = [];
    Sil.daftar.forEach((p) => {
      if (p.wafat) return;
      const d = keTanggal(p.tgl_lahir); if (!d) return;
      if (modeMilad === 'masehi') {
        if (d.getMonth() === kini.getMonth()) daftar.push({ p: p, hari: d.getDate(), teks: d.getDate() + ' ' + BULAN[d.getMonth()], usia: kini.getFullYear() - d.getFullYear(), ini: d.getDate() === kini.getDate() });
      } else {
        const h = hijri(d);
        if (h && h.bulan === hk.bulan) {
          const nama = modeMilad === 'jawa' ? BULAN_J : BULAN_H;
          daftar.push({ p: p, hari: h.hari, teks: (modeMilad === 'jawa' ? HARI[d.getDay()] + ' ' + pasaran(d) + ' · ' : '') + h.hari + ' ' + nama[h.bulan - 1], usia: hk.tahun - h.tahun, ini: h.hari === hk.hari });
        }
      }
    });
    daftar.sort((a, b) => a.hari - b.hari);
    if (!daftar.length) {
      box.innerHTML = '<div class="kosong-dalam">' + IK.kue(26) + '<b>Belum ada milad di bulan ' + esc(label[modeMilad].split(' ').slice(0, -1).join(' ').replace(/ \d+$/, '')) + '</b><p>Belum ada catatan kelahiran anggota keluarga yang masih hidup pada bulan ini (' + ({ masehi: 'Masehi', hijriah: 'Hijriah', jawa: 'Jawa' })[modeMilad] + ').</p></div>';
      return;
    }
    box.innerHTML = '<ul class="daftar-milad">' + daftar.slice(0, 8).map((x) => '<li><button data-profil="' + esc(x.p.id) + '">' + K().avatar(x.p) +
      '<span class="dm-teks"><b>' + esc(x.p.nama) + '</b><small>' + esc(x.teks) + ' · ' + x.usia + ' tahun</small></span>' + (x.ini ? '<span class="lencana emas">Hari ini</span>' : '') + '</button></li>').join('') + '</ul>' +
      (daftar.length > 8 ? '<p class="info-jumlah" style="margin:10px 0 0">+' + (daftar.length - 8) + ' anggota lain bermilad bulan ini.</p>' : '');
    box.querySelectorAll('[data-profil]').forEach((b) => { b.onclick = () => K().bukaProfil(b.dataset.profil); });
  }

  // ================= Agenda =================
  function kartuAgenda() {
    const ag = K().S.agenda.filter((a) => String(a.tampil || 'ya') !== 'tidak');
    const kini = hariIniStr();
    const datang = ag.filter((a) => a.tanggal >= kini).slice(0, 2);
    const isi = datang.length ? datang.map((a) => itemAgenda(a)).join('') :
      '<div class="kosong-dalam">' + IK.kalender(26) + '<b>Belum ada agenda terdekat</b><p>Agenda haul, arisan, atau pertemuan keluarga berikutnya akan tampil di sini.</p>' + (API.Sesi.admin ? '<a class="tombol kecil" href="#/kelola/agenda">Tambah agenda</a>' : '') + '</div>';
    return '<div class="kartu kartu-fitur" id="kAgenda"><div class="fitur-kepala"><span class="ikon-ubin">' + IK.kalender(24) + '</span><div><h3>Agenda Haul & Pertemuan Keluarga</h3>' +
      (ag.length > datang.length ? '<small>' + ag.length + ' agenda tercatat</small>' : '') + '</div></div><div class="daftar-agenda">' + isi + '</div></div>';
  }
  function itemAgenda(a) {
    const login = !!API.Sesi.token;
    const tombolHadir = !login
      ? '<a class="tombol garis kecil" href="#/masuk">' + IK.kunci(18) + 'Masuk untuk konfirmasi</a>'
      : a.saya_hadir
        ? '<button class="tombol ok kecil" data-hadir="' + esc(a.id) + '" data-nilai="0" title="Ketuk untuk membatalkan">' + IK.centang(18) + 'Anda hadir</button>'
        : '<button class="tombol kecil" data-hadir="' + esc(a.id) + '" data-nilai="1">' + IK.centang(18) + 'Saya akan hadir</button>';
    return '<article class="agenda"><div class="agenda-atas"><div><span class="lencana merah">' + esc(a.jenis || 'Agenda Keluarga') + '</span><h4>' + esc(a.judul) + '</h4></div>' +
      '<div class="agenda-tgl"><b>' + tglPendek(a.tanggal) + '</b>' + (a.jam ? '<small>' + esc(a.jam) + '</small>' : '') + '</div></div>' +
      (a.lokasi ? '<p class="agenda-lokasi">' + IK.pin(18) + '<span>' + esc(a.lokasi) + '</span></p>' : '') +
      '<div class="agenda-bawah"><span class="agenda-hadir">' + IK.orang(18) + (a.hadir || 0) + ' kerabat hadir</span><div class="deret-tombol">' + tombolHadir +
      '<button class="tombol garis kecil" data-rinci="' + esc(a.id) + '">Rincian ' + IK.panah(16) + '</button></div></div></article>';
  }
  function rinciAgenda(a) {
    const maps = linkMaps(a.maps_url, a.lokasi);
    const k = K().modal('<div class="modal-judul">' + '<span class="ikon-ubin padat">' + IK.kalender(26) + '</span><div><span class="label-kecil" style="color:var(--emas-muda)">' + esc(a.jenis || 'Agenda Keluarga') + '</span><h3 style="margin:0">' + esc(a.judul) + '</h3></div></div>' +
      '<div class="blok-info"><h4>' + IK.kalender(20) + 'Waktu & tempat</h4><dl class="data-baris"><dt>Tanggal</dt><dd>' + esc(tglPanjang(a.tanggal)) + '</dd>' + (a.jam ? '<dt>Waktu</dt><dd>' + esc(a.jam) + '</dd>' : '') + (a.lokasi ? '<dt>Lokasi</dt><dd>' + esc(a.lokasi) + '</dd>' : '') + '</dl></div>' +
      (a.isi ? '<div class="blok-info"><h4>' + sv('<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>', 20) + 'Rincian acara</h4><p style="white-space:pre-line;margin:0">' + esc(a.isi) + '</p></div>' : '') +
      '<div class="blok-info"><h4>' + IK.orang(20) + (a.hadir || 0) + ' kerabat akan hadir</h4>' +
      (API.Sesi.token ? (a.daftar_hadir && a.daftar_hadir.length ? '<div class="daftar-kerabat">' + a.daftar_hadir.map((n) => '<span class="kerabat">' + K().avatar({ nama: n }) + esc(n) + '</span>').join('') + '</div>' : '<p style="margin:0;color:var(--redup)">Belum ada yang mengonfirmasi.</p>')
        : '<p style="margin:0;color:var(--redup)">Nama kerabat yang hadir terlihat setelah masuk.</p>') + '</div>' +
      '<div class="modal-kaki"><button class="tombol garis" data-tutup-modal>Tutup</button>' + (maps ? '<a class="tombol" href="' + esc(maps) + '" target="_blank" rel="noopener">' + IK.peta(20) + 'Buka di Google Maps</a>' : '') + '</div>', { tanpaFokus: true });
    return k;
  }
  function ikatAgenda(w) {
    const box = w.querySelector('#kAgenda'); if (!box) return;
    box.addEventListener('click', async (e) => {
      const r = e.target.closest('[data-rinci]');
      if (r) { const a = K().S.agenda.find((x) => x.id === r.dataset.rinci); if (a) rinciAgenda(a); return; }
      const h = e.target.closest('[data-hadir]');
      if (!h) return;
      const nilai = h.dataset.nilai === '1';
      if (!nilai && !(await K().konfirmasi('Batalkan kehadiran?', 'Konfirmasi kehadiran Anda untuk agenda ini akan dibatalkan.', 'Batalkan'))) return;
      await K().sibuk(h, async () => {
        const res = await API.panggil('agenda.hadir', { agenda_id: h.dataset.hadir, hadir: nilai });
        K().notif(res.message, !res.success);
        if (res.success) await K().muatData(true, true);
      });
    });
  }

  // ================= Makam leluhur =================
  function petaMini(alamat) {
    const bagian = String(alamat || '').split(',').map((x) => x.trim()).filter(Boolean);
    const baris1 = bagian[0] || 'Lokasi makam', baris2 = bagian.slice(1).join(', ');
    // jalan-jalan ilustratif (bukan peta sungguhan)
    const jalan = [
      'M-10 40 L120 52 L230 30 L340 46 L470 28 L540 36', 'M-10 120 L90 104 L180 128 L300 110 L420 132 L540 118',
      'M40 -10 L58 80 L44 170 L60 230', 'M150 -10 L140 70 L168 150 L150 230', 'M290 -10 L300 60 L276 140 L298 230',
      'M410 -10 L398 90 L424 160 L410 230', 'M480 -10 L500 70 L470 150 L492 230', 'M-10 175 L120 160 L250 182 L380 166 L540 180',
      'M90 52 L120 104', 'M220 30 L240 128', 'M350 46 L330 110', 'M200 160 L240 128', 'M470 28 L455 132'
    ].map((d, i) => '<path d="' + d + '" stroke="' + (i < 2 || i === 7 ? '#23503F' : '#1C4234') + '" stroke-width="' + (i < 2 || i === 7 ? 6 : 3) + '" fill="none" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>').join('');
    return '<button class="peta-mini" data-ziarah aria-label="Lihat peta dan panduan ziarah">' +
      '<svg class="peta-svg" viewBox="0 0 520 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect width="520" height="200" fill="#0F2C23"/>' + jalan +
      '</svg><span class="peta-pin" aria-hidden="true"><svg viewBox="0 0 30 40" width="28" height="37"><path d="M15 38c-8-10-13-16-13-23a13 13 0 0 1 26 0c0 7-5 13-13 23z" fill="#F2C230" stroke="#FFE27A" stroke-width="1.5"/><circle cx="15" cy="15" r="5" fill="#0F2C23"/></svg><i></i></span><span class="peta-bilah"><span class="peta-ikon">' + IK.pin(20) + '</span><span class="peta-alamat"><b>' + esc(baris1) + '</b>' + (baris2 ? '<small>' + esc(baris2) + '</small>' : '') + '</span>' +
      '<span class="peta-tombol">' + IK.peta(18) + '<i></i>Peta</span></span></button>';
  }
  function kartuMakam() {
    const p = K().S.peng;
    if (!String(p.makam_alamat || '').trim()) return '';
    return '<div class="kartu makam">' +
      '<img class="makam-ikon" src="assets/ikon-makam.png" alt="" width="64" height="64">' +
      '<div class="makam-teks"><span class="label-kecil" style="color:var(--emas-muda)">Makam & pasarean leluhur</span><h3>' + esc(p.makam_judul || 'Makam Leluhur') + '</h3>' +
      '<p>Panduan lokasi, navigasi Google Maps, serta adab ziarah bagi keluarga besar dan kerabat yang hendak berziarah.</p>' +
      '<button class="tombol" data-ziarah>' + IK.rute(20) + 'Panduan Rute Ziarah</button></div>' +
      petaMini(p.makam_alamat) + '</div>';
  }
  function panduanZiarah() {
    const p = K().S.peng, maps = linkMaps(p.makam_maps, p.makam_alamat);
    const poin = String(p.makam_info || '').split(/\n+/).map((x) => x.trim()).filter(Boolean);
    K().modal('<div class="modal-judul"><img src="assets/ikon-makam.png" alt="" width="52" height="52" style="flex-shrink:0;border-radius:14px"><div><span class="label-kecil" style="color:var(--emas-muda)">Makam & pasarean leluhur</span><h3 style="margin:0">' + esc(p.makam_judul || 'Makam Leluhur') + '</h3><p style="margin:4px 0 0;color:var(--redup)">' + esc(p.makam_alamat) + '</p></div></div>' +
      '<div class="blok-info"><h4>' + IK.arah(22) + 'Panduan akses & navigasi lokasi</h4><ul><li><b>Alamat makam:</b> ' + esc(p.makam_alamat) + '</li>' +
      (maps ? '<li><b>Petunjuk arah langsung:</b> tekan tombol <i>Buka rute di Google Maps</i> di bawah untuk memulai navigasi dari lokasi Anda.</li>' : '') + '</ul></div>' +
      (poin.length ? '<div class="blok-info"><h4>' + IK.hati(22) + 'Waktu kunjungan & adab berziarah</h4><ul>' + poin.map((x) => { const m = /^([^:]{2,40}):\s*(.+)$/.exec(x); return '<li>' + (m ? '<b>' + esc(m[1]) + ':</b> ' + esc(m[2]) : esc(x)) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="modal-kaki"><button class="tombol garis" data-tutup-modal>Tutup</button>' + (maps ? '<a class="tombol" href="' + esc(maps) + '" target="_blank" rel="noopener">' + IK.peta(20) + 'Buka rute di Google Maps</a>' : '') + '</div>', { tanpaFokus: true });
  }

  // ================= Kabar keluarga =================
  const GAYA_KABAR = {
    'Kelahiran': ['bintang', 'kb-lahir'], 'Pernikahan': ['cincin', 'kb-nikah'], 'Berita Duka': ['bunga', 'kb-duka'],
    'Kabar Gembira': ['kilau', 'kb-gembira'], 'Pengumuman': ['toa', 'kb-umum']
  };
  function gayaKabar(j) { return GAYA_KABAR[j] || GAYA_KABAR.Pengumuman; }
  function tglKabar(s) { const d = keTanggal(s); return d ? d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() : esc(s); }
  function itemKabar(x, ringkas) {
    const g = gayaKabar(x.jenis);
    return '<button class="kabar ' + g[1] + '" data-kabar="' + esc(x.id) + '"><span class="kabar-ikon">' + IK[g[0]](20) + '</span><span class="kabar-teks">' +
      '<small>' + esc(x.jenis) + ' · ' + tglKabar(x.tanggal) + (x.akses !== 'publik' && API.Sesi.admin ? ' · khusus keluarga' : '') + '</small><b>' + esc(x.judul) + '</b>' +
      (x.isi && !ringkas ? '<span class="kabar-isi">' + esc(x.isi) + '</span>' : '') + '</span></button>';
  }
  function bukaKabar(x) {
    if (!x) return;
    const g = gayaKabar(x.jenis);
    const orang = String(x.anggota_id || '').split(',').map((id) => Sil.get(id.trim())).filter(Boolean);
    K().modal('<div class="modal-judul"><span class="ikon-ubin kabar-ikon-besar ' + g[1] + '">' + IK[g[0]](26) + '</span><div><span class="label-kecil" style="color:var(--emas-muda)">' + esc(x.jenis) + ' · ' + tglKabar(x.tanggal) + '</span><h3 style="margin:0">' + esc(x.judul) + '</h3></div></div>' +
      (x.gambar_url ? '<div class="foto-besar" style="margin-bottom:16px"><img src="' + esc(x.gambar_url) + '" alt="" referrerpolicy="no-referrer"></div>' : '') +
      (x.isi ? '<p style="white-space:pre-line">' + esc(x.isi) + '</p>' : '') +
      (orang.length ? '<div class="blok-info"><h4>' + IK.orang(20) + 'Anggota keluarga terkait</h4><div class="daftar-kerabat">' + orang.map((o) => '<button class="kerabat" data-buka-profil="' + esc(o.id) + '">' + K().avatar(o) + esc(Sil.sebutan(o)) + '</button>').join('') + '</div></div>' : '') +
      '<p class="info-jumlah" style="margin:8px 0 0">Ditulis oleh ' + esc(x.dibuat_oleh || 'admin') + '</p>', { tanpaFokus: true });
    document.querySelectorAll('[data-buka-profil]').forEach((b) => { b.onclick = () => { K().tutupModal(); K().bukaProfil(b.dataset.bukaProfil); }; });
  }
  function kartuKabar() {
    const l = K().S.kabar.filter((x) => String(x.tampil || 'ya') !== 'tidak').slice(0, 3);
    return '<div class="kartu kartu-fitur" id="kKabar"><div class="fitur-kepala"><span class="ikon-ubin">' + IK.toa(24) + '</span><div><h3>Kabar Keluarga</h3><small>Kelahiran, pernikahan, berita duka</small></div>' +
      '<a class="tombol garis kecil" href="#/kabar">Semua ' + IK.panah(16) + '</a></div><div class="isi-fitur daftar-kabar">' +
      (l.length ? l.map((x) => itemKabar(x)).join('') : '<div class="kosong-dalam">' + IK.toa(26) + '<b>Belum ada kabar</b><p>' + (API.Sesi.token ? 'Kabar keluarga terbaru akan tampil di sini.' : 'Sebagian kabar hanya terlihat oleh keluarga yang sudah masuk.') + '</p>' + (API.Sesi.admin ? '<a class="tombol kecil" href="#/kelola/kabar">Tulis kabar</a>' : '') + '</div>') + '</div></div>';
  }
  function halamanKabar(main) {
    const semua = K().S.kabar.filter((x) => String(x.tampil || 'ya') !== 'tidak');
    let saring = '';
    main.innerHTML = '<section class="bagian"><div class="wadah" style="max-width:860px"><div class="judul-bagian"><div><span class="label-kecil">' + IK.toa(16) + 'Kabar keluarga</span><h2>Kabar Keluarga Besar</h2><p>Kelahiran, pernikahan, berita duka, dan pengumuman keluarga.</p></div>' +
      (API.Sesi.admin ? '<a class="tombol" href="#/kelola/kabar">+ Tulis kabar</a>' : '') + '</div>' +
      '<div class="deret-tombol" id="kbSaring" style="margin-bottom:16px">' + ['', 'Kelahiran', 'Pernikahan', 'Berita Duka', 'Kabar Gembira', 'Pengumuman'].map((j) => '<button class="tombol kecil ' + (j ? 'garis' : '') + '" data-j="' + j + '">' + (j || 'Semua') + '</button>').join('') + '</div>' +
      '<div class="daftar-tumpuk" id="kbDaftar"></div>' + (!API.Sesi.token ? '<p class="info-jumlah" style="margin-top:16px">Sebagian kabar hanya terlihat setelah <a href="#/masuk">masuk</a>.</p>' : '') + '</div></section>';
    const gambar = () => {
      const l = semua.filter((x) => !saring || x.jenis === saring);
      main.querySelector('#kbDaftar').innerHTML = l.length ? l.map((x) => '<div class="kartu" style="padding:6px">' + itemKabar(x) + '</div>').join('') : '<div class="kartu kosong">Belum ada kabar.</div>';
      main.querySelectorAll('[data-j]').forEach((b) => b.classList.toggle('garis', b.dataset.j !== saring));
    };
    main.querySelector('#kbSaring').onclick = (e) => { const b = e.target.closest('[data-j]'); if (b) { saring = b.dataset.j; gambar(); } };
    main.querySelector('#kbDaftar').onclick = (e) => { const b = e.target.closest('[data-kabar]'); if (b) bukaKabar(semua.find((x) => x.id === b.dataset.kabar)); };
    gambar();
  }

  // ================= Pasang ke Beranda =================
  function pasang(slot) {
    if (!slot) return;
    slot.innerHTML = kartuGaleri() +
      '<section class="bagian kartu-bagian" style="padding-top:0"><div class="wadah"><div class="kisi-fitur">' + kartuMilad() + kartuAgenda() + kartuKabar() + '</div></div></section>';
    ikatGaleri(slot);
    slot.querySelector('#kKabar').addEventListener('click', (e) => { const b = e.target.closest('[data-kabar]'); if (b) bukaKabar(K().S.kabar.find((x) => x.id === b.dataset.kabar)); });
    isiMilad(slot);
    slot.querySelector('#kMilad').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) { modeMilad = b.dataset.mode; isiMilad(slot); } });
    ikatAgenda(slot);
  }
  function pasangMakam(slot) {
    if (!slot) return;
    slot.innerHTML = kartuMakam();
    slot.querySelectorAll('[data-ziarah]').forEach((b) => { b.onclick = panduanZiarah; });
  }

  window.KartuBeranda = { halamanKabar: halamanKabar, bukaKabar: bukaKabar, fotoKosong: fotoKosong, pasang: pasang, pasangMakam: pasangMakam, galeriArsip: galeriArsip, lihatFoto: lihatFoto, hijri: hijri, pasaran: pasaran, tglPanjang: tglPanjang };
})();
