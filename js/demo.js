/**
 * MODE CONTOH — data fiktif + server tiruan di browser.
 * Dipakai otomatis selama GAS_URL di js/config.js belum diisi.
 * Perilakunya meniru Kode.gs supaya semua menu bisa dicoba.
 */
(function () {
  'use strict';

  // ---------- Pembangkit data contoh (deterministik) ----------
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const R = rng(20261214);
  const pilih = (a) => a[Math.floor(R() * a.length)];
  const antara = (a, b) => a + Math.floor(R() * (b - a + 1));

  const LK = ['Ahmad', 'Abdullah', 'Hasan', 'Husein', 'Umar', 'Usman', 'Ali', 'Yusuf', 'Ibrahim', 'Ismail', 'Rahman', 'Rizal', 'Fikri', 'Arif', 'Bayu',
    'Dimas', 'Fajar', 'Hendra', 'Irfan', 'Jamal', 'Lukman', 'Malik', 'Nasir', 'Rafi', 'Salim', 'Taufik', 'Wahyu', 'Yahya', 'Zaki', 'Faris', 'Haikal',
    'Rayyan', 'Daffa', 'Alif', 'Bilal', 'Hamzah', 'Idris', 'Karim', 'Musa', 'Sofyan'];
  const PR = ['Aminah', 'Fatimah', 'Khadijah', 'Aisyah', 'Maryam', 'Halimah', 'Salmah', 'Rukiah', 'Nurlela', 'Sarifah', 'Hasnah', 'Zainab', 'Rahmawati',
    'Dewi', 'Fitri', 'Indah', 'Kartika', 'Lestari', 'Mutiara', 'Nadia', 'Putri', 'Rina', 'Sari', 'Tiara', 'Wulan', 'Yulia', 'Zahra', 'Alya', 'Naila',
    'Keisha', 'Aira', 'Hafsah', 'Laila', 'Nurul', 'Safira'];
  const BELAKANG = ['Abdullah', 'Rahman', 'Hasan', 'Salim', 'Umar', 'Yusuf', 'Hamid', 'Latif', 'Karim', 'Syukur', 'Majid', 'Hakim', 'Saleh', 'Ridwan'];
  const KOTA = ['Ternate', 'Tidore', 'Sofifi', 'Manado', 'Makassar', 'Ambon', 'Jakarta', 'Surabaya', 'Bitung', 'Tobelo'];

  const anggota = [];
  let nomor = 0;
  const idBaru = () => 'A' + String(++nomor).padStart(4, '0');
  const tgl = (th) => th + '-' + String(antara(1, 12)).padStart(2, '0') + '-' + String(antara(1, 28)).padStart(2, '0');
  let hpUrut = 100;

  function orang(jk, gen, ayah, ibu, anakKe) {
    const th = [1895, 1925, 1952, 1978, 1999, 2019][gen - 1] + antara(-4, 6);
    const nama = (jk === 'L' ? pilih(LK) : pilih(PR)) + ' ' + pilih(BELAKANG);
    const usia = 2026 - th;
    const wafat = th < 1935 || (th < 1960 && R() < 0.5) || (th < 1975 && R() < 0.1);
    const o = {
      id: idBaru(), nama: nama, panggilan: '', jk: jk, ayah_id: ayah || '', ibu_id: ibu || '', pasangan_id: '', anak_ke: anakKe ? String(anakKe) : '',
      status: wafat ? 'Wafat' : 'Hidup', tempat_lahir: pilih(KOTA), tgl_lahir: tgl(th), tgl_wafat: wafat ? String(Math.min(2025, th + antara(55, 88))) : '',
      no_hp: !wafat && usia >= 17 ? '0812' + String(48000000 + (hpUrut += 7919)).slice(-8) : '', alamat: !wafat && usia >= 17 ? 'Kel. ' + pilih(['Gamalama', 'Kalumpang', 'Bastiong', 'Santiong', 'Toboko', 'Kayu Merah']) + ', ' + pilih(KOTA) : '',
      foto_url: '', catatan: '', diubah: '2026-12-01 09:00', _th: th
    };
    anggota.push(o);
    return o;
  }
  function nikahkan(a, b) { a.pasangan_id = b.id; b.pasangan_id = a.id; }

  const leluhur = orang('L', 1);
  leluhur.nama = 'Kiem'; leluhur.status = 'Wafat'; leluhur.tgl_wafat = '1968';
  leluhur.catatan = 'Leluhur pangkal silsilah keluarga besar Kiem. (Data contoh)';
  const nenek = orang('P', 1); nenek.nama = 'Siti Aminah'; nenek.status = 'Wafat'; nenek.tgl_wafat = '1974';
  nikahkan(leluhur, nenek);

  const target = { 2: [5, 5], 3: [2, 4], 4: [1, 3], 5: [0, 3], 6: [0, 2] };
  let gelombang = [[leluhur, nenek]];
  for (let g = 2; g <= 6; g++) {
    const berikut = [];
    gelombang.forEach(function (ps) {
      const [ay, ib] = ps[0].jk === 'L' ? ps : [ps[1], ps[0]];
      const n = antara(target[g][0], target[g][1]);
      for (let k = 1; k <= n; k++) {
        const jk = R() < 0.5 ? 'L' : 'P';
        const anak = orang(jk, g, ay.id, ib.id, k);
        const cukupUmur = 2026 - anak._th >= 24;
        if (g <= 5 && cukupUmur && R() < 0.88) {
          const ps2 = orang(jk === 'L' ? 'P' : 'L', g);
          ps2.catatan = ''; ps2.anak_ke = '';
          if (anak.status === 'Wafat' && R() < 0.6) { ps2.status = 'Wafat'; ps2.tgl_wafat = String(Number(anak.tgl_wafat) + antara(-6, 6)); ps2.no_hp = ''; ps2.alamat = ''; }
          nikahkan(anak, ps2);
          berikut.push([anak, ps2]);
        }
      }
    });
    gelombang = berikut;
  }
  anggota.forEach(function (o) { delete o._th; });

  // Akun contoh dihubungkan ke anggota generasi 4 yang masih hidup
  const hidupDenganHp = anggota.filter(function (o) { return o.no_hp && o.ayah_id; });
  const adminOrang = hidupDenganHp[3] || anggota[2];
  const anggotaOrang = hidupDenganHp[12] || anggota[3];
  adminOrang.no_hp = '081200000001';
  anggotaOrang.no_hp = '081200000002';

  const akun = [
    { no_hp: '081200000001', nama: adminOrang.nama + ' (Admin)', peran: 'admin', status: 'aktif', pin: '47120985', anggota_id: adminOrang.id, keterangan: 'Admin contoh', dibuat: '2026-12-01 08:00', login_terakhir: '' },
    { no_hp: '081200000002', nama: anggotaOrang.nama, peran: 'anggota', status: 'aktif', pin: '135790', anggota_id: anggotaOrang.id, keterangan: '', dibuat: '2026-12-02 10:15', login_terakhir: '' },
    { no_hp: '081355551234', nama: 'Nadia Rahman', peran: 'anggota', status: 'menunggu', pin: '908172', anggota_id: '', keterangan: 'Cucu dari ' + anggota[2].nama + ', tinggal di Manado', dibuat: '2026-12-10 19:40', login_terakhir: '' }
  ];

  const calonAyah = anggota.filter(function (o) { return o.jk === 'L' && o.pasangan_id && o.status === 'Hidup'; })[2] || anggota[2];
  const usulan = [
    { id: 'U2612100001', tanggal: '2026-12-10 20:11', no_hp: '081200000002', nama_pengusul: anggotaOrang.nama, jenis: 'tambah', target_id: '',
      data: { nama: 'Muhammad Alfatih', jk: 'L', ayah_id: calonAyah.id, ibu_id: calonAyah.pasangan_id, status: 'Hidup', tgl_lahir: '2026-11-02', tempat_lahir: 'Ternate', catatan: 'Lahir di RSUD Chasan Boesoirie' },
      keterangan: 'Anak baru lahir bulan lalu', status: 'menunggu', catatan_admin: '', diproses_oleh: '', diproses_tgl: '', hasil_id: '' },
    { id: 'U2612110002', tanggal: '2026-12-11 07:30', no_hp: '081200000002', nama_pengusul: anggotaOrang.nama, jenis: 'ubah', target_id: anggotaOrang.id,
      data: { alamat: 'Jl. Pahlawan Revolusi No. 12, Ternate' }, keterangan: 'Pindah rumah', status: 'menunggu', catatan_admin: '', diproses_oleh: '', diproses_tgl: '', hasil_id: '' },
    { id: 'U2612080003', tanggal: '2026-12-08 19:05', no_hp: '081200000002', nama_pengusul: anggotaOrang.nama, jenis: 'sejarah', target_id: 'R0001',
      data: { tahun: '± 1918' }, keterangan: 'Menurut cerita nenek, leluhur datang sekitar tahun 1918, bukan 1920.', status: 'menunggu', catatan_admin: '', diproses_oleh: '', diproses_tgl: '', hasil_id: '' },
    { id: 'U2612050004', tanggal: '2026-12-05 16:40', no_hp: '081200000002', nama_pengusul: anggotaOrang.nama, jenis: 'hubungan', target_id: anggotaOrang.id,
      data: { ayah_id: anggotaOrang.ayah_id || '' }, keterangan: 'Ayah saya tercatat keliru', status: 'perbaikan', catatan_admin: 'Mohon pilih nama ayah yang benar dan sebutkan sumbernya (misalnya akta kelahiran).', diproses_oleh: 'Admin Contoh', diproses_tgl: '2026-12-06 08:00', hasil_id: '' }
  ];

  const arsip = [
    { id: 'R0001', judul: 'Awal Mula Keluarga Kiem', tahun: '± 1920', kategori: 'Sejarah', gambar_url: '', urutan: '1', tampil: 'ya',
      isi: 'Tulisan ini adalah contoh. Di sini keluarga dapat menuliskan kisah leluhur Kiem: dari mana beliau berasal, bagaimana perjalanannya hingga menetap, dan siapa saja yang menemani perjuangannya.\n\nAdmin dapat mengganti tulisan ini dari menu Kelola → Arsip, lengkap dengan foto lama yang sudah dipindai.' },
    { id: 'R0002', judul: 'Rumah Tua di Tepi Pantai', tahun: '1950-an', kategori: 'Tempat', gambar_url: '', urutan: '2', tampil: 'ya',
      isi: 'Contoh arsip tentang rumah keluarga: tempat anak-anak Kiem dibesarkan dan berkumpul setiap Lebaran. Ceritakan siapa yang pernah tinggal di sana dan kenangan apa yang paling diingat.' }
  ];

  const pengaturan = {
    nama_situs: 'KIEM', subjudul: 'Silsilah Keluarga Besar Kiem',
    sambutan: 'Selamat datang di rumah digital keluarga besar Kiem. Di sini kita mencatat, merawat, dan menyambung tali persaudaraan dari generasi ke generasi.',
    leluhur_id: 'A0001', pohon_publik: 'ya', kontak_admin: '081200000001', otp_wa: 'tidak', wewenang_anggota: '3',
    leluhur_asal: 'Tidore, Maluku Utara (contoh)', leluhur_tahun: '± 1895 – 1968', leluhur_foto: '',
    leluhur_kisah: 'Tulisan ini adalah contoh. Kiem dikenal keluarga sebagai sosok yang tekun, ramah kepada tetangga, dan gemar merantau. Bersama istrinya, Siti Aminah, beliau membangun rumah keluarga yang kelak menjadi tempat berkumpul anak cucu setiap Lebaran. Anak-anaknya kemudian merantau ke berbagai kota, namun selalu pulang untuk ziarah dan halalbihalal bersama.\n\nAdmin dapat mengganti kisah ini dari menu Kelola → Pengaturan → Profil leluhur: ceritakan asal-usul, perjalanan hidup, dan nilai-nilai yang beliau wariskan kepada keturunannya.',
    makam_judul: 'Makam Leluhur Keluarga Kiem',
    makam_alamat: 'Kompleks Pemakaman Umum Kel. Contoh, Kota Ternate, Maluku Utara (alamat contoh)',
    makam_maps: '0.7893,127.3772',
    makam_info: 'Keluarga dapat berziarah sewaktu-waktu sesuai kelonggaran masing-masing.\nBerbusana sopan, menjaga ketenangan serta kebersihan area makam.\nBerkoordinasi dengan pengurus makam bila datang dalam rombongan besar.'
  };

  // Galeri, agenda & kehadiran contoh
  const hariIni = new Date();
  const tglNanti = (hari) => { const d = new Date(hariIni.getFullYear(), hariIni.getMonth(), hariIni.getDate() + hari); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const galeri = [
    { id: 'G1', judul: 'Halalbihalal Akbar Keluarga', lokasi: 'Rumah keluarga, Ternate', tanggal: '2019-06-09', gambar_url: '', keterangan: 'Contoh album pertemuan keluarga besar: berapa yang hadir, di mana diadakan, dan foto bersama dari lima generasi. Admin mengunggah foto asli dari menu Kelola → Galeri.', unggulan: 'ya', urutan: '1', akses: 'publik', tampil: 'ya' },
    { id: 'G2', judul: 'Pertemuan Bulanan', lokasi: 'Kediaman keluarga di Tidore', tanggal: '2026-10-12', gambar_url: '', keterangan: 'Contoh album pertemuan rutin keluarga setiap bulan.', unggulan: 'ya', urutan: '2', akses: 'publik', tampil: 'ya' },
    { id: 'G3', judul: 'Ziarah Bersama', lokasi: 'Makam leluhur', tanggal: '2026-03-01', gambar_url: '', keterangan: 'Contoh album ziarah bersama ke makam leluhur sebelum Ramadan.', unggulan: 'tidak', urutan: '3', akses: 'keluarga', tampil: 'ya' },
    { id: 'G4', judul: 'Syukuran Pernikahan', lokasi: 'Gedung serbaguna, Ternate', tanggal: '2025-08-17', gambar_url: '', keterangan: 'Contoh album syukuran pernikahan salah satu cucu keluarga.', unggulan: 'tidak', urutan: '4', akses: 'keluarga', tampil: 'ya' }
  ];
  const agenda = [
    { id: 'J1', jenis: 'Agenda Keluarga', judul: 'Pertemuan Keluarga Akhir Tahun', tanggal: tglNanti(11), jam: '13.00 – selesai', lokasi: 'Rumah keluarga, Kel. Contoh, Kota Ternate (alamat contoh)', maps_url: '', isi: 'Silaturahmi akhir tahun, doa bersama untuk leluhur, dan pembahasan rencana halalbihalal tahun depan.\nMohon konfirmasi kehadiran agar tuan rumah dapat menyiapkan hidangan.', akses: 'publik', tampil: 'ya' },
    { id: 'J2', jenis: 'Haul', judul: 'Haul Leluhur Kiem', tanggal: tglNanti(40), jam: '19.30 WIT', lokasi: 'Masjid dekat rumah keluarga (contoh)', maps_url: '', isi: 'Tahlil dan doa bersama memperingati wafatnya leluhur keluarga.', akses: 'publik', tampil: 'ya' }
  ];
  const kehadiran = [
    { agenda_id: 'J1', no_hp: '081355550001', nama: anggota[5].nama },
    { agenda_id: 'J1', no_hp: '081355550002', nama: anggota[9].nama }
  ];
  // Beberapa anggota wafat pada bulan Hijriah yang sama dengan bulan ini (agar kartu Haul terisi)
  const pad2 = (n) => String(n).padStart(2, '0');
  anggota.filter((o) => o.status === 'Wafat').slice(0, 4).forEach((o, i) => {
    const th = Number(String(o.tgl_wafat).slice(0, 4)) || (1975 + i * 9);
    // tanggal Masehi di tahun itu yang jatuh pada bulan Hijriah yang sama dengan hari ini (geser 354 hari per tahun Hijriah)
    const selisihTahunH = Math.round((hariIni.getFullYear() - th) * 365.2425 / 354.367);
    let d = new Date(hariIni.getTime() - selisihTahunH * 354.367 * 864e5 + (i * 4 - 6) * 864e5);
    try {   // pastikan jatuh di bulan Hijriah yang sama dengan hari ini
      const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric' });
      const target = f.format(hariIni);
      for (let k = 0; k < 60 && f.format(d) !== target; k++) d = new Date(d.getTime() + (k % 2 ? -k : k) * 864e5);
    } catch (e) {}
    o.tgl_wafat = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  });
  const kabar = [
    { id: 'K1', jenis: 'Kelahiran', judul: 'Selamat datang, anggota keluarga baru!', isi: 'Contoh kabar: telah lahir cucu keluarga besar Kiem dengan selamat. Semoga menjadi anak yang saleh dan berbakti.', tanggal: tglNanti(-5), anggota_id: '', gambar_url: '', akses: 'keluarga', tampil: 'ya', dibuat_oleh: 'Admin Contoh' },
    { id: 'K2', jenis: 'Pernikahan', judul: 'Akad nikah di keluarga cabang ketiga', isi: 'Contoh kabar pernikahan. Mohon doa restu keluarga besar.', tanggal: tglNanti(-19), anggota_id: '', gambar_url: '', akses: 'publik', tampil: 'ya', dibuat_oleh: 'Admin Contoh' },
    { id: 'K3', jenis: 'Pengumuman', judul: 'Iuran kas keluarga untuk perbaikan makam', isi: 'Contoh pengumuman. Rincian dapat ditanyakan kepada bendahara keluarga.', tanggal: tglNanti(-33), anggota_id: '', gambar_url: '', akses: 'keluarga', tampil: 'ya', dibuat_oleh: 'Admin Contoh' }
  ];
  const log = [];
  const catat = (akun, aksi, detail) => log.push({ waktu: sekarang(), no_hp: akun ? akun.no_hp : '', nama: akun ? akun.nama : '', aksi: aksi, detail: detail || '' });
  [['2026-12-01 08:00', 'ANGGOTA_TAMBAH', 'A0150'], ['2026-12-02 10:15', 'AKUN_UBAH', '081200000002 anggota/aktif'], ['2026-12-05 19:30', 'ARSIP_TAMBAH', 'R0002'], ['2026-12-10 20:11', 'USULAN', 'tambah']]
    .forEach((x, i) => log.push({ waktu: x[0], no_hp: i === 3 ? '081200000002' : '081200000001', nama: i === 3 ? 'Anggota Contoh' : 'Admin Contoh', aksi: x[1], detail: x[2] }));

  // Beberapa anggota berulang tahun bulan ini (agar kartu Milad terisi)
  anggota.filter((o) => o.status === 'Hidup' && o.tgl_lahir).slice(4, 9).forEach((o, i) => {
    const p = (n) => String(n).padStart(2, '0');
    o.tgl_lahir = o.tgl_lahir.slice(0, 4) + '-' + p(hariIni.getMonth() + 1) + '-' + p(Math.min(28, 3 + i * 6));
  });

  // ---------- Server tiruan ----------
  const PRIVAT = ['tempat_lahir', 'tgl_lahir', 'no_hp', 'alamat', 'foto_url', 'catatan'];
  const ISIAN = ['nama', 'panggilan', 'jk', 'ayah_id', 'ibu_id', 'pasangan_id', 'anak_ke', 'status', 'tempat_lahir', 'tgl_lahir', 'tgl_wafat', 'no_hp', 'alamat', 'foto_url', 'catatan'];
  const salin = (o) => JSON.parse(JSON.stringify(o));
  const ok = (data, message) => ({ success: true, data: data || {}, message: message });
  const gagal = (message, code) => ({ success: false, message: message, code: code });
  const sekarang = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
  const normHp = (v) => { let s = String(v || '').replace(/\D/g, ''); if (s.indexOf('62') === 0) s = '0' + s.slice(2); else if (s.indexOf('8') === 0) s = '0' + s; return s; };
  const hpValid = (h) => /^08\d{7,12}$/.test(h);
  const ids = (v) => String(v || '').split(/[,;\s]+/).filter(Boolean);
  const cari = (id) => anggota.find((a) => a.id === id);
  const me = (a) => Object.assign({ no_hp: a.no_hp, nama: a.nama, peran: a.peran, anggota_id: a.anggota_id || '' }, a.lemah ? { wajib_ganti_pin: true } : {});
  // ---- Keamanan (cermin Kode.gs v2.5) ----
  const KEAM = { gagal: {}, gagalGlobal: 0, token: '', otp: {}, kirimJam: 0 };
  // ---- Wewenang rumpun keluarga (cermin Kode.gs v2.6) ----
  const idList = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
  function rumpunAkun(akunX) {
    if (!akunX || akunX.peran === 'admin' || !akunX.anggota_id) return null;
    const gen = Number(pengaturan.wewenang_anggota); if ([2, 3, 4].indexOf(gen) === -1) return null;
    const byId = {}, anak = {}; anggota.forEach((a) => { byId[a.id] = a; });
    anggota.forEach((a) => [a.ayah_id, a.ibu_id].forEach((o) => { if (o && byId[o]) (anak[o] = anak[o] || []).push(a.id); }));
    const akar = byId[pengaturan.leluhur_id]; if (!akar) return null;
    const ortu = {}, darah = { [akar.id]: true }, antre = [akar.id];
    while (antre.length) { const n = antre.shift(); (anak[n] || []).forEach((c) => { if (!darah[c]) { darah[c] = true; ortu[c] = n; antre.push(c); } }); }
    let basis = byId[akunX.anggota_id]; if (!basis) return null;
    if (!darah[basis.id]) { const p = idList(basis.pasangan_id).find((q) => darah[q]) || (anggota.find((x) => darah[x.id] && idList(x.pasangan_id).indexOf(basis.id) > -1) || {}).id; if (!p) return null; basis = byId[p]; }
    if (basis.id === akar.id) return null;
    let puncak = basis.id;
    for (let i = 0; i < gen - 1; i++) { const o = ortu[puncak]; if (!o || o === akar.id) break; puncak = o; }
    const ids = {}, st = [puncak];
    while (st.length) { const x = st.pop(); if (ids[x]) continue; ids[x] = true; (anak[x] || []).forEach((c) => st.push(c)); }
    Object.keys(ids).forEach((x) => idList(byId[x].pasangan_id).forEach((q) => { if (byId[q] && q !== akar.id) ids[q] = true; }));
    anggota.forEach((a) => { if (!ids[a.id] && a.id !== akar.id && idList(a.pasangan_id).some((q) => ids[q] && darah[q])) ids[a.id] = true; });
    return { puncak, generasi: gen, ids };
  }
  function rumpunKeluar(akunX) { const r = rumpunAkun(akunX); return r ? { aktif: true, puncak_id: r.puncak, generasi: r.generasi, ids: Object.keys(r.ids) } : { aktif: false }; }
  function wewenangLangsung(akunX, jenis, targetId, data) {
    if (jenis === 'sejarah') return 'Perbaikan arsip sejarah selalu diperiksa admin.';
    const r = rumpunAkun(akunX); if (!r) return 'Wewenang langsung tidak aktif untuk akun ini.';
    const di = (id) => !!r.ids[id];
    const lama = targetId ? anggota.find((a) => a.id === targetId) : null;
    if (jenis !== 'tambah' && (!lama || !di(targetId))) return 'Anggota ini berada di luar rumpun keluarga Anda.';
    const berubah = (k) => data[k] !== undefined && (!lama || String(data[k] || '') !== String(lama[k] || ''));
    for (const k of ['ayah_id', 'ibu_id']) if (berubah(k) && data[k] && !di(data[k])) return 'Orang tua yang dipilih berada di luar rumpun keluarga Anda.';
    if (berubah('pasangan_id')) { const sb = lama ? idList(lama.pasangan_id) : []; if (idList(data.pasangan_id).some((q) => sb.indexOf(q) === -1 && !di(q))) return 'Pasangan yang dipilih berada di luar rumpun keluarga Anda.'; }
    if (jenis === 'tambah') return [data.ayah_id, data.ibu_id].concat(idList(data.pasangan_id)).filter(Boolean).some(di) ? '' : 'Anggota baru tidak terhubung ke rumpun keluarga Anda.';
    if (jenis === 'hapus') {
      if (targetId === akunX.anggota_id) return 'Menghapus data diri sendiri perlu diperiksa admin.';
      if (targetId === r.puncak) return 'Leluhur rumpun hanya bisa dihapus oleh admin.';
      if (akun.some((a) => a.anggota_id === targetId)) return 'Orang ini punya akun sendiri, jadi penghapusannya diperiksa admin.';
      return '';
    }
    if (targetId !== r.puncak && (lama.ayah_id || lama.ibu_id) && (berubah('ayah_id') || berubah('ibu_id'))) {
      const ay = data.ayah_id !== undefined ? data.ayah_id : lama.ayah_id, ib = data.ibu_id !== undefined ? data.ibu_id : lama.ibu_id;
      if (!(ay && di(ay)) && !(ib && di(ib))) return 'Perubahan ini memindahkan anggota keluar dari rumpun keluarga Anda.';
    }
    if (targetId === r.puncak && (berubah('ayah_id') || berubah('ibu_id'))) return 'Orang tua leluhur rumpun hanya bisa diubah oleh admin.';
    return '';
  }
  function cekCaptcha(d) {
    const cap = captchaDemo[d.captcha_token]; delete captchaDemo[d.captcha_token];
    if (!cap) return 'Silakan jawab captcha terlebih dahulu.';
    if (cap.exp < Date.now()) return 'Captcha sudah kedaluwarsa. Jawab soal yang baru.';
    if (String(d.captcha_jawaban || '').replace(/\s/g, '') !== String(cap.j)) return 'Jawaban captcha salah. Coba soal yang baru.';
    return '';
  }
  function polaLemah(pin) {
    if (/^(\d)\1+$/.test(pin)) return 'PIN tidak boleh berisi angka yang sama semua.';
    if ('01234567890123456789'.indexOf(pin) > -1 || '98765432109876543210'.indexOf(pin) > -1) return 'PIN tidak boleh angka berurutan.';
    if (/^(\d\d)\1+$/.test(pin) || /^(\d\d\d)\1+$/.test(pin) || /^(\d\d\d\d)\1+$/.test(pin)) return 'PIN terlalu berpola (berulang). Pilih angka lain.';
    return '';
  }
  function pinLemah(pin, hp, anggotaId, admin) {
    pin = String(pin || ''); const min = admin ? 8 : 6;
    if (!/^\d+$/.test(pin) || pin.length < min || pin.length > 12) return admin ? 'PIN admin harus 8–12 angka.' : 'PIN harus 6–12 angka.';
    const pola = polaLemah(pin); if (pola) return pola;
    if (String(hp || '').indexOf(pin) > -1) return 'PIN tidak boleh diambil dari nomor HP Anda.';
    const o = anggota.find((x) => (anggotaId && x.id === anggotaId) || (hp && normHp(x.no_hp) === hp));
    const m = o && String(o.tgl_lahir || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) {
      const Y = m[1], M = ('0' + m[2]).slice(-2), D = ('0' + m[3]).slice(-2), y = Y.slice(-2);
      const t = [D + M + Y, Y + M + D, D + M + y, y + M + D, M + D + Y, M + D + y, Y + D + M];
      if (t.some((x) => x === pin || (pin.length > x.length && pin.indexOf(x) > -1) || (x.length > pin.length && x.indexOf(pin) === 0))) return 'PIN tidak boleh memakai tanggal lahir Anda.';
    }
    return '';
  }
  const samarHp = (hp) => hp.slice(0, 4) + '•••' + hp.slice(-3);
  const otpAktif = (tujuan) => !!KEAM.token && (tujuan === 'daftar' ? pengaturan.otp_wa !== 'tidak' : pengaturan.otp_wa === 'semua');
  function kirimOtp(hp, tujuan) {
    const t = 'otp' + Math.random().toString(16).slice(2, 14), kode = String(100000 + Math.floor(Math.random() * 900000));
    KEAM.otp[t] = { hp: hp, tujuan: tujuan, kode: kode, exp: Date.now() + 300000, salah: 0 }; KEAM.kirimJam++;
    return ok({ otp: true, otp_token: t, ke: samarHp(hp), demo_kode: kode }, 'Kode verifikasi dikirim ke WhatsApp ' + samarHp(hp) + '. (Mode contoh: kodenya ' + kode + ')');
  }
  function cekOtp(d, hp, tujuan) {
    const o = KEAM.otp[d.otp_token];
    if (!o || o.hp !== hp || o.tujuan !== tujuan || o.exp < Date.now()) return 'Kode verifikasi sudah kedaluwarsa. Minta kode baru.';
    if (o.salah >= 5) return 'Terlalu banyak kode salah. Minta kode baru.';
    if (String(d.otp_kode || '').replace(/\D/g, '') !== o.kode) { o.salah++; return 'Kode verifikasi salah.'; }
    delete KEAM.otp[d.otp_token]; return '';
  }
  function statusKeamanan() {
    return ok({ tokenAda: !!KEAM.token, tokenSamar: KEAM.token ? KEAM.token.slice(0, 4) + '••••••' + KEAM.token.slice(-3) : '', otp_wa: pengaturan.otp_wa, otpAktif: otpAktif('daftar'),
      otpTerkirimJam: KEAM.kirimJam, gagalGlobal: KEAM.gagalGlobal, captchaGlobal: KEAM.gagalGlobal >= 20, kebijakan: { pinMin: 6, pinMinAdmin: 8, sesiHari: 30, sesiAdminHari: 7 } });
  }

  function saring(d) {
    const o = {};
    ISIAN.forEach(function (k) {
      if (d[k] === undefined || d[k] === null) return;
      let v = String(d[k]).trim();
      if (k === 'no_hp') v = v ? normHp(v) : '';
      if (k === 'jk') v = v.toUpperCase().slice(0, 1);
      if (k === 'status') v = /wafat|meninggal/i.test(v) ? 'Wafat' : 'Hidup';
      if (k === 'pasangan_id') v = ids(v).join(',');
      o[k] = v;
    });
    return o;
  }
  // ---- Usulan v2.4: jenis hubungan & sejarah, status perbaikan (cermin Kode.gs) ----
  const SEJARAH = { judul: 200, tahun: 30, kategori: 60, isi: 20000 };
  function dataUsulan(jenis, raw) {
    raw = raw || {};
    if (jenis === 'hapus') return {};
    if (jenis === 'sejarah') { const o = {}; Object.keys(SEJARAH).forEach((k) => { if (raw[k] !== undefined && raw[k] !== null) o[k] = String(raw[k]).trim().slice(0, SEJARAH[k]); }); return o; }
    const a = saring(raw);
    if (jenis !== 'hubungan') return a;
    const o = {}; ['ayah_id', 'ibu_id', 'pasangan_id'].forEach((k) => { if (a[k] !== undefined) o[k] = a[k]; }); return o;
  }
  function periksaHubungan(t, d) {
    if (d.ayah_id === undefined && d.ibu_id === undefined && d.pasangan_id === undefined) return '';
    if (d.ayah_id && cari(d.ayah_id) && cari(d.ayah_id).jk === 'P') return 'Ayah yang dipilih tercatat sebagai perempuan.';
    if (d.ibu_id && cari(d.ibu_id) && cari(d.ibu_id).jk === 'L') return 'Ibu yang dipilih tercatat sebagai laki-laki.';
    if (d.ayah_id && d.ayah_id === d.ibu_id) return 'Ayah dan ibu tidak boleh orang yang sama.';
    const o = cari(t); if (!o) return '';
    const ket = {}, st = [t];
    while (st.length) { const x = st.pop(); anggota.forEach((a) => { if ((a.ayah_id === x || a.ibu_id === x) && !ket[a.id]) { ket[a.id] = 1; st.push(a.id); } }); }
    if ((d.ayah_id && ket[d.ayah_id]) || (d.ibu_id && ket[d.ibu_id])) return 'Orang tua yang dipilih adalah keturunan orang ini sendiri (hubungan melingkar).';
    const ortu = [d.ayah_id !== undefined ? d.ayah_id : o.ayah_id, d.ibu_id !== undefined ? d.ibu_id : o.ibu_id].filter(Boolean);
    for (const p of ids(d.pasangan_id)) { if (ket[p]) return 'Pasangan yang dipilih adalah keturunan orang ini.'; if (ortu.indexOf(p) > -1) return 'Pasangan tidak boleh orang tuanya sendiri.'; }
    return '';
  }
  function periksaLengkap(jenis, t, d, ket) {
    if (jenis === 'sejarah') {
      if (!arsip.some((a) => a.id === t)) return 'Arsip yang dituju tidak ditemukan.';
      if (!Object.keys(d).length && String(ket || '').trim().length < 10) return 'Tuliskan perbaikan yang diusulkan (minimal satu isian atau keterangan).';
      if (d.judul !== undefined && d.judul.length < 3) return 'Judul terlalu pendek.';
      return '';
    }
    if (jenis === 'hubungan' && !Object.keys(d).length) return 'Pilih minimal satu hubungan: ayah, ibu, atau pasangan.';
    const c = periksa(jenis === 'hubungan' ? 'ubah' : jenis, t, d); if (c) return c;
    return jenis === 'hapus' ? '' : periksaHubungan(t, d);
  }
  function terapkanLengkap(jenis, t, d) {
    if (jenis === 'sejarah') { const a = arsip.find((x) => x.id === t); Object.assign(a, d); return t; }
    return terapkan(jenis === 'hubungan' ? 'ubah' : jenis, t, d);
  }
  function periksa(jenis, t, d) {
    const ada = (id) => !id || !!cari(id);
    if (jenis !== 'tambah' && !cari(t)) return 'Anggota yang dituju tidak ditemukan.';
    if (jenis === 'hapus') return anggota.some((a) => a.ayah_id === t || a.ibu_id === t) ? 'Anggota ini masih punya anak di silsilah. Hapus atau pindahkan anaknya terlebih dahulu.' : '';
    if (jenis === 'tambah' && !d.nama) return 'Nama wajib diisi.';
    if (!ada(d.ayah_id) || !ada(d.ibu_id)) return 'Orang tua yang dipilih tidak ditemukan.';
    if (ids(d.pasangan_id).some((p) => !ada(p))) return 'Pasangan yang dipilih tidak ditemukan.';
    if (jenis === 'tambah' && !d.ayah_id && !d.ibu_id && !ids(d.pasangan_id).length) return 'Pilih hubungan: anak dari siapa, atau pasangan dari siapa.';
    if (t && (d.ayah_id === t || d.ibu_id === t || ids(d.pasangan_id).indexOf(t) > -1)) return 'Hubungan tidak boleh menunjuk dirinya sendiri.';
    return '';
  }
  function aturPasangan(idO, idP, tambah) {
    const o = cari(idO); if (!o) return;
    let l = ids(o.pasangan_id);
    if (tambah && l.indexOf(idP) === -1) l.push(idP);
    if (!tambah) l = l.filter((x) => x !== idP);
    o.pasangan_id = l.join(',');
  }
  function terapkan(jenis, t, d) {
    if (jenis === 'hapus') {
      ids(cari(t).pasangan_id).forEach((p) => aturPasangan(p, t, false));
      anggota.splice(anggota.findIndex((a) => a.id === t), 1);
      return t;
    }
    if (jenis === 'tambah') {
      let maks = 0; anggota.forEach((a) => { const m = /^A(\d+)$/.exec(a.id); if (m) maks = Math.max(maks, +m[1]); });
      const o = { id: 'A' + String(maks + 1).padStart(4, '0'), status: 'Hidup', diubah: sekarang() };
      ISIAN.forEach((k) => { o[k] = d[k] !== undefined ? d[k] : (o[k] || ''); });
      anggota.push(o);
      ids(o.pasangan_id).forEach((p) => aturPasangan(p, o.id, true));
      return o.id;
    }
    const o = cari(t), sebelum = ids(o.pasangan_id);
    ISIAN.forEach((k) => { if (d[k] !== undefined) o[k] = d[k]; });
    o.diubah = sekarang();
    if (d.pasangan_id !== undefined) {
      const sesudah = ids(d.pasangan_id);
      sesudah.forEach((p) => { if (sebelum.indexOf(p) === -1) aturPasangan(p, t, true); });
      sebelum.forEach((p) => { if (sesudah.indexOf(p) === -1) aturPasangan(p, t, false); });
    }
    return t;
  }
  const pinAcak = (n) => { n = n || 6; let p; do { p = String(Math.floor(Math.random() * Math.pow(10, n))).padStart(n, '0'); } while (polaLemah(p)); return p; };

  const H = {
    'data.muat': function (ctx) {
      const login = !!ctx.akun, wajib = pengaturan.pohon_publik === 'tidak', admin = login && ctx.akun.peran === 'admin';
      let a = salin(anggota);
      if (!login) a = wajib ? [] : a.map((o) => { PRIVAT.forEach((k) => delete o[k]); return o; });
      const terlihat = (x) => admin || x.tampil !== 'tidak';
      const boleh = (x) => login || x.akses === 'publik';
      const ag = salin(agenda.filter(terlihat).filter(boleh)).map((x) => {
        const h = kehadiran.filter((k) => k.agenda_id === x.id);
        x.hadir = h.length;
        if (login) { x.saya_hadir = h.some((k) => k.no_hp === ctx.akun.no_hp); x.daftar_hadir = h.map((k) => k.nama); }
        return x;
      }).sort((p, q) => p.tanggal.localeCompare(q.tanggal));
      const kosong = !login && wajib;
      const kb = salin(kabar.filter(terlihat).filter(boleh)).sort((p, q) => q.tanggal.localeCompare(p.tanggal));
      return ok({ kabar: kosong ? [] : kb, pengaturan: salin(pengaturan), anggota: a, arsip: kosong ? [] : salin(arsip.filter(terlihat)),
        galeri: kosong ? [] : salin(galeri.filter(terlihat).filter(boleh)).sort((p, q) => (+p.urutan || 999) - (+q.urutan || 999)),
        agenda: kosong ? [] : ag,
        jumlahGaleriKeluarga: login ? 0 : galeri.filter((x) => x.tampil !== 'tidak' && x.akses !== 'publik').length,
        me: login ? me(ctx.akun) : null, perluLogin: kosong, rumpun: login && !admin ? rumpunKeluar(ctx.akun) : null });
    },
    'agenda.hadir': function (ctx, d) {
      const x = agenda.find((g) => g.id === d.agenda_id); if (!x) return gagal('Agenda tidak ditemukan.');
      const i = kehadiran.findIndex((k) => k.agenda_id === x.id && k.no_hp === ctx.akun.no_hp);
      if (d.hadir) {
        if (i > -1) return ok({}, 'Kehadiran Anda sudah tercatat.');
        const p = cari(ctx.akun.anggota_id);
        kehadiran.push({ agenda_id: x.id, no_hp: ctx.akun.no_hp, nama: p ? p.nama : ctx.akun.nama });
        return ok({}, 'Terima kasih, kehadiran Anda tercatat.');
      }
      if (i > -1) kehadiran.splice(i, 1);
      return ok({}, 'Konfirmasi kehadiran dibatalkan.');
    },
    'galeri.simpan': function (ctx, d) {
      if (String(d.judul || '').trim().length < 3) return gagal('Judul foto wajib diisi.');
      if (!d.gambar_url) return gagal('Unggah foto atau isi tautan gambar (https://).');
      const o = { judul: d.judul, lokasi: d.lokasi || '', tanggal: d.tanggal || '', gambar_url: d.gambar_url, keterangan: d.keterangan || '', unggulan: d.unggulan === 'ya' ? 'ya' : 'tidak', urutan: d.urutan || '', akses: d.akses === 'publik' ? 'publik' : 'keluarga', tampil: d.tampil === 'tidak' ? 'tidak' : 'ya' };
      if (d.id) { Object.assign(galeri.find((x) => x.id === d.id), o); return ok({ id: d.id }, 'Foto diperbarui.'); }
      o.id = 'G' + Date.now(); galeri.push(o); return ok({ id: o.id }, 'Foto ditambahkan ke galeri.');
    },
    'galeri.hapus': function (ctx, d) { const i = galeri.findIndex((x) => x.id === d.id); if (i > -1) galeri.splice(i, 1); return ok({}, 'Foto dihapus dari galeri.'); },
    'agenda.simpan': function (ctx, d) {
      if (String(d.judul || '').trim().length < 3) return gagal('Judul agenda wajib diisi.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.tanggal || ''))) return gagal('Tanggal agenda wajib diisi.');
      const o = { jenis: d.jenis || 'Agenda Keluarga', judul: d.judul, tanggal: d.tanggal, jam: d.jam || '', lokasi: d.lokasi || '', maps_url: d.maps_url || '', isi: d.isi || '', akses: d.akses === 'keluarga' ? 'keluarga' : 'publik', tampil: d.tampil === 'tidak' ? 'tidak' : 'ya' };
      if (d.id) { Object.assign(agenda.find((x) => x.id === d.id), o); return ok({ id: d.id }, 'Agenda diperbarui.'); }
      o.id = 'J' + Date.now(); agenda.push(o); return ok({ id: o.id }, 'Agenda ditambahkan.');
    },
    'kabar.simpan': function (ctx, d) {
      if (String(d.judul || '').trim().length < 3) return gagal('Judul kabar wajib diisi.');
      const o = { jenis: d.jenis || 'Pengumuman', judul: d.judul, isi: d.isi || '', tanggal: /^\d{4}-\d{2}-\d{2}$/.test(d.tanggal || '') ? d.tanggal : tglNanti(0), anggota_id: d.anggota_id || '', gambar_url: d.gambar_url || '', akses: d.akses === 'publik' ? 'publik' : 'keluarga', tampil: d.tampil === 'tidak' ? 'tidak' : 'ya', dibuat_oleh: ctx.akun.nama };
      if (d.id) { Object.assign(kabar.find((x) => x.id === d.id), o); catat(ctx.akun, 'KABAR_UBAH', d.id); return ok({ id: d.id }, 'Kabar diperbarui.'); }
      o.id = 'K' + Date.now(); kabar.push(o); catat(ctx.akun, 'KABAR_TAMBAH', o.id + ' ' + o.judul); return ok({ id: o.id }, 'Kabar diterbitkan.');
    },
    'kabar.hapus': function (ctx, d) { const i = kabar.findIndex((x) => x.id === d.id); if (i > -1) kabar.splice(i, 1); catat(ctx.akun, 'KABAR_HAPUS', d.id); return ok({}, 'Kabar dihapus.'); },
    'log.daftar': () => ok({ log: salin(log).reverse() }),
    'agenda.hapus': function (ctx, d) {
      const i = agenda.findIndex((x) => x.id === d.id); if (i > -1) agenda.splice(i, 1);
      for (let k = kehadiran.length - 1; k >= 0; k--) if (kehadiran[k].agenda_id === d.id) kehadiran.splice(k, 1);
      return ok({}, 'Agenda dihapus.');
    },
    'auth.masuk': function (ctx, d) {
      const hp = normHp(d.hp), pin = String(d.pin || '');
      if (!hpValid(hp)) return gagal('Nomor HP tidak valid. Contoh: 081234567890');
      if (!/^\d{6,12}$/.test(pin)) return gagal('PIN berupa 6–12 angka.');
      const g = KEAM.gagal[hp] || 0;
      if (g >= 5) return gagal('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
      const lewatOtp = d.otp_token && KEAM.otp[d.otp_token] && KEAM.otp[d.otp_token].hp === hp;
      if ((g >= 2 || KEAM.gagalGlobal >= 20) && !lewatOtp) { const c = cekCaptcha(d); if (c) return Object.assign(gagal(c), { kode: 'CAPTCHA', perlu_captcha: true }); }
      const a = akun.find((x) => x.no_hp === hp);
      if (!a || a.pin !== pin) {
        KEAM.gagal[hp] = g + 1; KEAM.gagalGlobal++;
        return Object.assign(gagal('Nomor HP atau PIN salah.' + (g + 1 >= 3 && g + 1 < 5 ? ' Sisa percobaan: ' + (4 - g) + '.' : '')), { perlu_captcha: g + 1 >= 2 || KEAM.gagalGlobal >= 20 });
      }
      delete KEAM.gagal[hp];
      if (a.status === 'menunggu') return gagal('Pendaftaran Anda masih menunggu persetujuan admin keluarga.');
      if (a.status !== 'aktif') return gagal('Akun Anda sedang tidak aktif. Hubungi admin keluarga.');
      if (otpAktif('masuk')) {
        if (!d.otp_token) return kirimOtp(hp, 'masuk');
        const s2 = cekOtp(d, hp, 'masuk'); if (s2) return Object.assign(gagal(s2), { kode: 'OTP' });
      }
      a.lemah = a.peran === 'admin' && pin.length < 8;
      a.login_terakhir = sekarang(); catat(a, 'MASUK', '');
      return ok({ token: 'demo:' + hp, me: me(a) }, 'Selamat datang, ' + a.nama + '!');
    },
    'otp.ulang': function (ctx, d) {
      const hp = normHp(d.hp), tujuan = d.tujuan === 'daftar' ? 'daftar' : 'masuk', o = KEAM.otp[d.otp_token];
      if (!otpAktif(tujuan)) return gagal('Verifikasi WhatsApp sedang tidak aktif.');
      if (!o || o.hp !== hp) return gagal('Sesi verifikasi berakhir. Ulangi dari awal.');
      delete KEAM.otp[d.otp_token]; const r = kirimOtp(hp, tujuan); r.message = 'Kode baru dikirim. (Mode contoh: kodenya ' + r.data.demo_kode + ')'; return r;
    },
    'keamanan.status': () => statusKeamanan(),
    'keamanan.simpan': function (ctx, d) {
      if (d.token === '__HAPUS__') KEAM.token = '';
      else if (d.token) { if (!/^[\x21-\x7E]{8,200}$/.test(String(d.token).trim())) return gagal('Format token Fonnte tidak valid.'); KEAM.token = String(d.token).trim(); }
      if (d.otp_wa !== undefined) {
        const m = ['daftar', 'semua'].indexOf(d.otp_wa) > -1 ? d.otp_wa : 'tidak';
        if (m !== 'tidak' && !KEAM.token) return gagal('Simpan token Fonnte terlebih dahulu sebelum mengaktifkan verifikasi WhatsApp.');
        pengaturan.otp_wa = m;
      }
      catat(ctx.akun, 'KEAMANAN', 'pengaturan keamanan'); return statusKeamanan();
    },
    'keamanan.uji': function (ctx) {
      if (!KEAM.token) return gagal('Token Fonnte belum disimpan.');
      return ok({}, 'Mode contoh: pesan uji tidak benar-benar dikirim. Di situs asli pesan masuk ke WhatsApp ' + samarHp(ctx.akun.no_hp) + '.');
    },
    'auth.daftar': function (ctx, d) {
      const hp = normHp(d.hp), nama = String(d.nama || '').trim(), pin = String(d.pin || '');
      if (nama.length < 3) return gagal('Nama lengkap wajib diisi.');
      if (!hpValid(hp)) return gagal('Nomor HP tidak valid. Contoh: 081234567890');
      if (d.setuju !== true) return gagal('Mohon baca dan setujui Kebijakan Privasi terlebih dahulu.');
      const lemah = pinLemah(pin, hp, d.anggota_id, false); if (lemah) return Object.assign(gagal(lemah), { kode: 'PIN' });
      const ada = akun.find((x) => x.no_hp === hp);
      if (ada) return gagal(ada.status === 'menunggu' ? 'Nomor ini sudah mendaftar dan sedang menunggu persetujuan admin.' : 'Nomor ini sudah terdaftar. Silakan masuk.');
      const otp = otpAktif('daftar');
      if (otp && d.otp_token) { const s2 = cekOtp(d, hp, 'daftar'); if (s2) return Object.assign(gagal(s2), { kode: 'OTP' }); }
      else { const c = cekCaptcha(d); if (c) return Object.assign(gagal(c), { kode: 'CAPTCHA' }); }
      if (otp && !d.otp_token) return kirimOtp(hp, 'daftar');
      akun.push({ no_hp: hp, nama: nama, peran: 'anggota', status: 'menunggu', pin: pin, anggota_id: d.anggota_id || '', keterangan: d.keterangan || '', dibuat: sekarang(), login_terakhir: '' });
      return ok({}, 'Pendaftaran terkirim. Admin keluarga akan memeriksa, lalu Anda bisa masuk dengan nomor HP dan PIN tadi.');
    },
    'captcha.baru': function () {
      const op = ['+', '−', '×'][Math.floor(Math.random() * 3)], r = (n) => Math.floor(Math.random() * n);
      let a, b, j;
      if (op === '+') { a = 2 + r(18); b = 1 + r(9); j = a + b; } else if (op === '−') { a = 8 + r(12); b = 1 + r(7); j = a - b; } else { a = 2 + r(8); b = 2 + r(4); j = a * b; }
      const t = 'demo' + Math.random().toString(16).slice(2, 18) + '.' + (Date.now() + 600000) + '.x';
      captchaDemo[t] = { j: j, exp: Date.now() + 600000 };
      return ok({ soal: a + ' ' + op + ' ' + b, token: t });
    },
    'auth.saya': (ctx) => ok({ me: me(ctx.akun) }),
    'auth.gantiPin': function (ctx, d) {
      if (ctx.akun.pin !== String(d.pinLama)) return gagal('PIN lama salah.');
      if (String(d.pinBaru) === ctx.akun.pin) return gagal('PIN baru harus berbeda dari PIN lama.');
      const lemah = pinLemah(d.pinBaru, ctx.akun.no_hp, ctx.akun.anggota_id, ctx.akun.peran === 'admin'); if (lemah) return gagal(lemah);
      ctx.akun.pin = String(d.pinBaru); ctx.akun.lemah = false; catat(ctx.akun, 'GANTI_PIN', '');
      return ok({ token: 'demo:' + ctx.akun.no_hp, me: me(ctx.akun) }, 'PIN berhasil diganti. Perangkat lain yang memakai akun ini telah dikeluarkan.');
    },
    'usulan.kirim': function (ctx, d) {
      const jenis = d.jenis, t = d.target_id || '';
      if (['tambah', 'ubah', 'hapus', 'hubungan', 'sejarah'].indexOf(jenis) === -1) return gagal('Jenis usulan tidak dikenal.');
      const data = dataUsulan(jenis, d.data);
      const c = periksaLengkap(jenis, t, data, d.keterangan); if (c) return gagal(c);
      const u = { id: 'U' + Date.now(), tanggal: sekarang(), no_hp: ctx.akun.no_hp, nama_pengusul: ctx.akun.nama, jenis: jenis, target_id: t, data: data,
        keterangan: d.keterangan || '', status: 'menunggu', catatan_admin: '', diproses_oleh: '', diproses_tgl: '', hasil_id: '' };
      if (ctx.akun.peran === 'admin') {
        u.hasil_id = terapkanLengkap(jenis, t, data); u.status = 'disetujui'; u.diproses_oleh = ctx.akun.nama; u.diproses_tgl = sekarang();
        usulan.push(u);
        return ok({ id: u.id, langsung: true, hasil_id: u.hasil_id }, 'Perubahan langsung diterapkan (Anda admin).');
      }
      const alasan = wewenangLangsung(ctx.akun, jenis, t, data);
      if (alasan === '') {
        u.hasil_id = terapkanLengkap(jenis, t, data); u.status = 'disetujui'; u.diproses_oleh = ctx.akun.nama + ' (rumpun keluarga)'; u.diproses_tgl = sekarang();
        u.catatan_admin = 'Diterapkan langsung — masih di dalam rumpun keluarga pengusul.';
        usulan.push(u); catat(ctx.akun, 'USULAN_RUMPUN', jenis + ' ' + (u.hasil_id || t));
        return ok({ id: u.id, langsung: true, hasil_id: u.hasil_id }, 'Perubahan langsung diterapkan karena masih di dalam rumpun keluarga Anda.');
      }
      usulan.push(u);
      return ok({ id: u.id, langsung: false, alasan: alasan }, 'Usulan terkirim dan menunggu persetujuan admin.');
    },
    'usulan.saya': (ctx) => ok({ usulan: salin(usulan.filter((u) => u.no_hp === ctx.akun.no_hp)).reverse() }),
    'foto.unggah': (ctx, d) => ok({ url: d.base64 }, 'Foto terunggah.'),
    'usulan.daftar': function (ctx, d) {
      const s = d.status || 'menunggu';
      return ok({ usulan: salin(usulan.filter((u) => s === 'semua' || u.status === s)).reverse() });
    },
    'usulan.proses': function (ctx, d) {
      const u = usulan.find((x) => x.id === d.id);
      if (!u) return gagal('Usulan tidak ditemukan.');
      const kp = d.keputusan;
      if (['setuju', 'tolak', 'perbaikan'].indexOf(kp) === -1) return gagal('Keputusan tidak dikenal.');
      if (u.status !== 'menunggu' && !(u.status === 'perbaikan' && kp !== 'perbaikan')) return gagal('Usulan ini sudah diproses sebelumnya.');
      if (kp === 'perbaikan' && String(d.catatan || '').trim().length < 5) return gagal('Tuliskan apa yang perlu diperbaiki pengusul.');
      if (kp === 'setuju') {
        const data = dataUsulan(u.jenis, d.data || u.data);
        const c = periksaLengkap(u.jenis, u.target_id, data, u.keterangan); if (c) return gagal(c);
        u.hasil_id = terapkanLengkap(u.jenis, u.target_id, data);
      }
      u.status = { setuju: 'disetujui', tolak: 'ditolak', perbaikan: 'perbaikan' }[kp];
      catat(ctx.akun, 'PROSES_USULAN', u.id + ' ' + kp);
      u.catatan_admin = d.catatan || ''; u.diproses_oleh = ctx.akun.nama; u.diproses_tgl = sekarang();
      return ok({ hasil_id: u.hasil_id }, { setuju: 'Usulan disetujui dan diterapkan.', tolak: 'Usulan ditolak.', perbaikan: 'Usulan dikembalikan ke pengusul untuk diperbaiki.' }[kp]);
    },
    'usulan.revisi': function (ctx, d) {
      const u = usulan.find((x) => x.id === d.id);
      if (!u || u.no_hp !== ctx.akun.no_hp) return gagal('Usulan tidak ditemukan.');
      if (u.status !== 'perbaikan') return gagal('Hanya usulan berstatus "Perlu perbaikan" yang bisa diubah.');
      const t = d.target_id !== undefined ? d.target_id : u.target_id, data = dataUsulan(u.jenis, d.data), ket = d.keterangan !== undefined ? d.keterangan : u.keterangan;
      const c = periksaLengkap(u.jenis, t, data, ket); if (c) return gagal(c);
      Object.assign(u, { target_id: t, data: data, keterangan: ket, tanggal: sekarang(), status: 'menunggu', catatan_admin: '', diproses_oleh: '', diproses_tgl: '' });
      catat(ctx.akun, 'USULAN_REVISI', u.id);
      return ok({ id: u.id }, 'Perbaikan usulan terkirim dan menunggu persetujuan admin.');
    },
    'anggota.simpan': function (ctx, d) {
      const data = saring(d.data || {}), jenis = d.id ? 'ubah' : 'tambah';
      const c = periksaLengkap(jenis, d.id, data, ''); if (c) return gagal(c);
      const idH = terapkan(jenis, d.id, data); catat(ctx.akun, 'ANGGOTA_' + jenis.toUpperCase(), idH);
      return ok({ id: idH }, 'Data anggota tersimpan.');
    },
    'anggota.hapus': function (ctx, d) {
      const c = periksa('hapus', d.id, {}); if (c) return gagal(c);
      terapkan('hapus', d.id, {}); return ok({}, 'Anggota dihapus.');
    },
    'akun.daftar': () => ok({ akun: akun.map((a) => { const o = salin(a); delete o.pin; return o; }) }),
    'akun.simpan': function (ctx, d) {
      const hp = normHp(d.no_hp); if (!hpValid(hp)) return gagal('Nomor HP tidak valid.');
      const a = akun.find((x) => x.no_hp === hp);
      const peran = d.peran === 'admin' ? 'admin' : 'anggota', status = d.status || 'aktif';
      const adminLain = akun.filter((x) => x.peran === 'admin' && x.status === 'aktif' && x.no_hp !== hp).length;
      if (a && a.peran === 'admin' && (peran !== 'admin' || status !== 'aktif') && !adminLain) return gagal('Harus ada minimal satu admin aktif.');
      if (!a) {
        if (!d.baru) return gagal('Akun tidak ditemukan.');
        if (String(d.nama || '').trim().length < 3) return gagal('Nama wajib diisi.');
        const pin = pinAcak(peran === 'admin' ? 8 : 6);
        akun.push({ no_hp: hp, nama: d.nama, peran: peran, status: status, pin: pin, anggota_id: d.anggota_id || '', keterangan: d.keterangan || '', dibuat: sekarang(), login_terakhir: '' });
        return ok({ pin: pin }, 'Akun dibuat. Sampaikan PIN awal kepada pemilik akun.');
      }
      if (a.peran !== peran) a.lemah = false;
      Object.assign(a, { peran: peran, status: status });
      if (d.nama !== undefined) a.nama = d.nama || a.nama;
      if (d.anggota_id !== undefined) a.anggota_id = d.anggota_id;
      if (d.keterangan !== undefined) a.keterangan = d.keterangan;
      return ok({}, 'Akun diperbarui.');
    },
    'akun.resetPin': function (ctx, d) {
      const a = akun.find((x) => x.no_hp === normHp(d.no_hp)); if (!a) return gagal('Akun tidak ditemukan.');
      a.pin = pinAcak(a.peran === 'admin' ? 8 : 6); return ok({ pin: a.pin }, 'PIN baru dibuat. Sampaikan kepada pemilik akun.');
    },
    'arsip.simpan': function (ctx, d) {
      if (String(d.judul || '').trim().length < 3) return gagal('Judul wajib diisi.');
      const o = { judul: d.judul, tahun: d.tahun || '', kategori: d.kategori || '', isi: d.isi || '', gambar_url: d.gambar_url || '', urutan: d.urutan || '', tampil: d.tampil === 'tidak' ? 'tidak' : 'ya' };
      if (d.id) { Object.assign(arsip.find((x) => x.id === d.id), o); return ok({ id: d.id }, 'Arsip diperbarui.'); }
      o.id = 'R' + Date.now(); arsip.push(o); return ok({ id: o.id }, 'Arsip ditambahkan.');
    },
    'arsip.hapus': function (ctx, d) { const i = arsip.findIndex((x) => x.id === d.id); if (i > -1) arsip.splice(i, 1); return ok({}, 'Arsip dihapus.'); },
    'foto.rapikan': function (ctx, d) {
      const n = anggota.filter((a) => a.foto_url).length + galeri.length;
      if (d.jalankan) { KEAM.fotoDibersihkan = true; catat(ctx.akun, 'FOTO_RAPIKAN', '3 foto ke Sampah'); return ok({ total: n, dipakai: n, takTerpakai: 0, ukuranKB: 0, dibuang: 3 }, 'Mode contoh: 3 foto tak terpakai dipindahkan ke Sampah Google Drive.'); }
      return ok({ total: n + (KEAM.fotoDibersihkan ? 0 : 3), dipakai: n, takTerpakai: KEAM.fotoDibersihkan ? 0 : 3, ukuranKB: KEAM.fotoDibersihkan ? 0 : 118, dibuang: 0 });
    },
    'pengaturan.simpan': function (ctx, d) {
      Object.keys(pengaturan).forEach((k) => { if (d[k] !== undefined) pengaturan[k] = String(d[k]); });
      return ok({ pengaturan: salin(pengaturan) }, 'Pengaturan tersimpan.');
    }
  };
  const ADMIN = ['kabar.simpan', 'kabar.hapus', 'log.daftar', 'galeri.simpan', 'galeri.hapus', 'agenda.simpan', 'agenda.hapus', 'usulan.daftar', 'usulan.proses', 'anggota.simpan', 'anggota.hapus', 'akun.daftar', 'akun.simpan', 'akun.resetPin', 'keamanan.status', 'keamanan.simpan', 'keamanan.uji', 'arsip.simpan', 'arsip.hapus', 'pengaturan.simpan', 'foto.rapikan'];
  const captchaDemo = {};
  const PUBLIK = ['data.muat', 'auth.masuk', 'auth.daftar', 'captcha.baru', 'otp.ulang'];

  window.DemoServer = {
    akunContoh: [{ peran: 'Admin', hp: '081200000001', pin: '47120985' }, { peran: 'Anggota', hp: '081200000002', pin: '135790' }],
    panggil: function (action, data, token) {
      return new Promise(function (res) {
        setTimeout(function () {
          const fn = H[action];
          if (!fn) return res(gagal('Perintah tidak dikenal.'));
          const hp = String(token || '').indexOf('demo:') === 0 ? token.slice(5) : '';
          const a = akun.find((x) => x.no_hp === hp && x.status === 'aktif') || null;
          if (PUBLIK.indexOf(action) === -1 && !a) return res(gagal('Sesi berakhir. Silakan masuk kembali.', 'AUTH'));
          if (ADMIN.indexOf(action) > -1 && a.peran !== 'admin') return res(gagal('Hanya admin yang dapat melakukan ini.', 'FORBIDDEN'));
          if (ADMIN.indexOf(action) > -1 && a.lemah) return res(gagal('PIN admin harus minimal 8 angka. Ganti PIN Anda di menu Akun Saya terlebih dahulu.', 'PIN_LEMAH'));
          try { res(fn({ akun: a }, data || {})); } catch (e) { res(gagal(e.message)); }
        }, action === 'data.muat' ? 350 : 220);
      });
    }
  };
})();
