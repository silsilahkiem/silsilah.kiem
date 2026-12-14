/* =========================================================
 * KIEM 2027 — Usulan Data (#/usulan): pengajuan bertahap
 * Pilih jenis → isi data → tinjau & kirim. Jenis: tambah anggota,
 * perbaiki data, usulan hubungan keluarga, perbaikan informasi sejarah,
 * hapus data ganda. Status: Menunggu, Perlu perbaikan, Disetujui, Ditolak.
 * Admin: perubahan langsung diterapkan (server yang memutuskan).
 * ========================================================= */
(function () {
  'use strict';
  const K = window.KIEM, { Sesi } = API;
  const { esc, $, $$, avatar, notif, konfirmasi, sibuk, pemilih, IKON } = K;
  const S = K.S;
  const ids = (v) => String(v || '').split(/[,;\s]+/).filter(Boolean);

  const JENIS = [
    { k: 'tambah', ik: 'bayi', t: 'Tambah anggota', d: 'Anggota baru: kelahiran, atau keluarga yang belum tercatat.' },
    { k: 'ubah', ik: 'ubah', t: 'Perbaiki data', d: 'Nama, tanggal lahir, status, alamat, atau foto yang keliru.' },
    { k: 'hubungan', ik: 'hubungan', t: 'Usulan hubungan keluarga', d: 'Ayah, ibu, atau pasangan yang belum tepat.' },
    { k: 'sejarah', ik: 'kisah', t: 'Perbaikan informasi sejarah', d: 'Tahun, nama tempat, atau isi kisah di Arsip.' },
    { k: 'hapus', ik: 'hapus', t: 'Hapus data ganda', d: 'Data yang tercatat dua kali atau keliru sama sekali.', kecil: true }
  ];
  const STATUS = {
    menunggu: ['Menunggu', 'emas', 'jam'], perbaikan: ['Perlu perbaikan', '', 'galat'],
    disetujui: ['Disetujui', 'hijau', 'sukses'], ditolak: ['Ditolak', 'merah', 'silang']
  };
  const L = () => K.Kelola;

  K.HALAMAN.usulan = function (main, r) {
    if (!Sesi.token) { location.hash = '#/masuk?ke=' + encodeURIComponent(location.hash); return; }
    const admin = Sesi.admin;
    const st = {
      langkah: 1, jenis: ['tambah', 'ubah', 'hubungan', 'sejarah', 'hapus'].indexOf(r.q.jenis) > -1 ? r.q.jenis : '',
      target: r.q.jenis === 'sejarah' ? (r.q.arsip || '') : (r.q.id || ''), revisi: null, form: null, hub: {}, keterangan: '', saring: 'semua', daftar: []
    };
    if (st.jenis) st.langkah = 2;

    main.innerHTML = '<section class="bagian bagian27"><div class="wadah">' +
      '<div class="judul27 judul27-halaman"><div><span class="label-kecil">' + IKON.usul + (admin ? 'Ubah data' : 'Usulan data') + '</span><h1>' + (admin ? 'Tambah & Perbaiki Data' : 'Usulkan Data Keluarga') + '</h1>' +
      '<p>' + (admin ? 'Sebagai admin, perubahan Anda langsung diterapkan setelah melewati pemeriksaan yang sama dengan usulan anggota.' : 'Bantu lengkapi silsilah. Perubahan di rumpun keluarga Anda langsung tersimpan; di luar rumpun, usulan diperiksa admin keluarga terlebih dahulu.') + '</p></div></div>' +
      (!admin ? bannerRumpun() : '') +
      '<div class="us-kisi"><div class="us-utama">' +
        '<ol class="us-langkah" aria-label="Langkah pengajuan">' + ['Pilih jenis', 'Isi data', 'Tinjau & kirim'].map((t, i) => '<li data-langkah="' + (i + 1) + '"><span>' + (i + 1) + '</span>' + t + '</li>').join('') + '</ol>' +
        '<div id="usPanel"></div>' +
      '</div>' +
      '<aside class="us-samping"><div class="kartu us-saya"><div class="us-saya-kepala"><h2>' + IKON.riwayat + 'Usulan saya</h2></div><div class="us-tab" id="usTab" role="tablist"></div><div id="usDaftar"><div class="kerangka" style="height:90px"></div></div></div></aside>' +
      '</div></div></section>';
    const panel = $('#usPanel', main);

    // ---------- Wewenang rumpun keluarga ----------
    function bannerRumpun() {
      const R = S.rumpun;
      if (!R) return '<div class="us-rumpun mati">' + IKON.info + '<div><b>Semua perubahan diperiksa admin.</b><span>Akun Anda belum terhubung ke nama di silsilah, atau wewenang rumpun sedang tidak aktif.</span></div></div>';
      const p = Sil.get(R.puncak);
      return '<div class="us-rumpun">' + IKON.cabang + '<div><b>Rumpun keluarga Anda: keturunan ' + esc(p ? Sil.sebutan(p) : '—') + '</b>' +
        '<span>' + R.ids.size + ' orang (termasuk pasangan) bisa langsung Anda tambah, perbaiki, atau hapus tanpa menunggu admin. Perubahan untuk keluarga di luar rumpun ini tetap dikirim sebagai usulan.</span></div>' +
        (p ? '<a class="tombol hantu kecil" href="#/pohon?id=' + encodeURIComponent(p.id) + '">' + IKON.pohon + 'Lihat di pohon</a>' : '') + '</div>';
    }
    /** Perkiraan di peramban; keputusan akhir tetap di server. */
    function perkiraanLangsung() {
      if (admin) return true;
      const R = S.rumpun; if (!R || st.jenis === 'sejarah') return false;
      const di = (id) => R.ids.has(id), d = st.data || {}, lama = st.jenis === 'tambah' ? null : Sil.get(st.target);
      const idl = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
      if (st.jenis !== 'tambah' && (!lama || !di(st.target))) return false;
      const berubah = (k) => d[k] !== undefined && (!lama || String(d[k] || '') !== String(lama[k] || ''));
      if (['ayah_id', 'ibu_id'].some((k) => berubah(k) && d[k] && !di(d[k]))) return false;
      if (berubah('pasangan_id')) { const sb = lama ? (lama.pasangan || []) : []; if (idl(d.pasangan_id).some((q) => sb.indexOf(q) === -1 && !di(q))) return false; }
      if (st.jenis === 'tambah') return [d.ayah_id, d.ibu_id].concat(idl(d.pasangan_id)).filter(Boolean).some(di);
      if (st.jenis === 'hapus') return st.target !== (Sesi.me || {}).anggota_id && st.target !== R.puncak;
      if (st.target === R.puncak && (berubah('ayah_id') || berubah('ibu_id'))) return false;
      return true;
    }

    function tandaLangkah() {
      $$('.us-langkah li', main).forEach((li) => {
        const n = Number(li.dataset.langkah);
        li.classList.toggle('aktif', n === st.langkah); li.classList.toggle('selesai', n < st.langkah);
        if (n === st.langkah) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
    }
    function gambar() {
      tandaLangkah();
      if (st.langkah === 1) return langkahJenis();
      if (st.langkah === 2) return langkahIsi();
      return langkahTinjau();
    }

    // ---------- Langkah 1: jenis ----------
    function langkahJenis() {
      panel.innerHTML = '<div class="kartu us-kartu"><h2 class="us-h">Apa yang ingin Anda ' + (admin ? 'lakukan' : 'usulkan') + '?</h2><div class="us-jenis" role="radiogroup" aria-label="Jenis usulan">' +
        JENIS.map((j) => '<button type="button" role="radio" aria-checked="' + (st.jenis === j.k) + '" class="us-jenis-b' + (j.kecil ? ' kecil' : '') + (st.jenis === j.k ? ' pilih' : '') + '" data-jenis="' + j.k + '"><span class="us-jenis-ik">' + IKON[j.ik] + '</span><span><b>' + j.t + '</b><small>' + j.d + '</small></span></button>').join('') +
        '</div></div>';
      panel.querySelector('.us-jenis').onclick = (e) => {
        const b = e.target.closest('[data-jenis]'); if (!b) return;
        if (st.jenis !== b.dataset.jenis) { st.target = ''; st.form = null; st.hub = {}; }
        st.jenis = b.dataset.jenis; st.langkah = 2; gambar();
      };
    }

    // ---------- Langkah 2: isi ----------
    function langkahIsi() {
      const j = JENIS.find((x) => x.k === st.jenis);
      panel.innerHTML = (st.revisi ? '<div class="us-revisi">' + IKON.galat + '<div><b>Memperbaiki usulan yang dikembalikan admin</b><span>Catatan admin: “' + esc(st.revisi.catatan_admin) + '”</span></div></div>' : '') +
        '<div class="kartu us-kartu"><div class="us-kartu-kepala"><span class="us-jenis-ik">' + IKON[j.ik] + '</span><div><small>Langkah 2 dari 3</small><h2 class="us-h">' + j.t + '</h2></div>' + (st.revisi ? '' : '<button class="tombol hantu kecil" data-ganti>Ganti jenis</button>') + '</div>' +
        '<div id="usTarget"></div><div id="usForm"></div>' +
        '<label class="isian us-ket"><span>' + (admin ? 'Catatan perubahan (opsional)' : 'Keterangan & sumber informasi' + (st.jenis === 'hapus' ? ' <b class="wajib">*</b>' : '')) + '</span><textarea class="input" id="usKet" maxlength="500" placeholder="Contoh: sesuai akta kelahiran; cerita dari Ibu Rukiah">' + esc(st.keterangan) + '</textarea><small>Sumber yang jelas membantu admin memeriksa lebih cepat.</small></label>' +
        '<div class="us-navigasi"><button class="tombol garis" data-kembali>' + IKON.kiri + (st.revisi ? 'Batal' : 'Kembali') + '</button><button class="tombol" data-lanjut>Tinjau usulan ' + IKON.panahKanan + '</button></div></div>';
      const ganti = panel.querySelector('[data-ganti]'); if (ganti) ganti.onclick = () => { st.langkah = 1; gambar(); };
      panel.querySelector('[data-kembali]').onclick = () => { if (st.revisi) { batalRevisi(); return; } st.langkah = 1; gambar(); };
      panel.querySelector('#usKet').addEventListener('input', (e) => { st.keterangan = e.target.value; });
      panel.querySelector('[data-lanjut]').onclick = () => { const c = kumpulkan(); if (c) { notif(c, true); return; } st.langkah = 3; gambar(); };
      ({ tambah: isiTambah, ubah: isiUbah, hubungan: isiHubungan, sejarah: isiSejarah, hapus: isiHapus })[st.jenis]();
    }
    function pilihOrang(label, onUbah) {
      const w = $('#usTarget', panel);
      w.innerHTML = '<div class="isian"><span>' + label + ' <b class="wajib">*</b></span><div id="usPilih"></div></div>';
      pemilih($('#usPilih', w), { nilai: st.target, placeholder: 'Ketik nama…', onUbah: (id) => { st.target = id; st.form = null; onUbah(); } });
    }
    function isiTambah() {
      const awal = st.revisi ? st.revisi.data : (st.awalTambah || {});
      if (!st.revisi && !st.awalTambah) {
        const ortu = Sil.get(r.q.ortu);
        if (ortu) { if (ortu.jk === 'P') { awal.ibu_id = ortu.id; if (ortu.pasangan.length === 1) awal.ayah_id = ortu.pasangan[0]; } else { awal.ayah_id = ortu.id; if (ortu.pasangan.length === 1) awal.ibu_id = ortu.pasangan[0]; } }
        if (Sil.get(r.q.pasangan)) awal.pasangan_id = r.q.pasangan;
        st.awalTambah = awal;
      }
      st.form = L().formAnggota($('#usForm', panel), st.data || awal, '');
    }
    function isiUbah() {
      pilihOrang('Data siapa yang ingin diperbaiki?', gambarUbah);
      gambarUbah();
    }
    function gambarUbah() {
      const p = Sil.get(st.target), w = $('#usForm', panel);
      if (!p) { w.innerHTML = '<p class="us-petunjuk">' + IKON.info + 'Pilih nama terlebih dahulu. Formulir akan terisi data yang tercatat sekarang.</p>'; st.form = null; return; }
      const awal = Object.assign({}, p, st.revisi && st.revisi.target_id === p.id ? st.revisi.data : {}, st.data || {});
      st.form = L().formAnggota(w, awal, p.id);
    }
    function isiHubungan() {
      pilihOrang('Hubungan siapa yang ingin diperbaiki?', gambarHubungan);
      gambarHubungan();
    }
    function gambarHubungan() {
      const p = Sil.get(st.target), w = $('#usForm', panel);
      if (!p) { w.innerHTML = '<p class="us-petunjuk">' + IKON.info + 'Pilih nama terlebih dahulu untuk melihat hubungan yang tercatat sekarang.</p>'; return; }
      if (st.revisi && !st.hubDimuat) { st.hub = Object.assign({}, st.revisi.data); st.hubDimuat = true; }
      const kini = { ayah_id: p.ayah_id || '', ibu_id: p.ibu_id || '', pasangan_id: (p.pasangan || []).join(',') };
      const nilai = (k) => st.hub[k] !== undefined ? st.hub[k] : kini[k];
      const nama = (id) => { const o = Sil.get(id); return o ? esc(Sil.sebutan(o)) : '<span class="redup">—</span>'; };
      const pasNow = ids(nilai('pasangan_id'));
      w.innerHTML = '<div class="us-hub-kini"><h3>Tercatat sekarang</h3><dl><dt>Ayah</dt><dd>' + nama(kini.ayah_id) + '</dd><dt>Ibu</dt><dd>' + nama(kini.ibu_id) + '</dd><dt>Pasangan</dt><dd>' + (ids(kini.pasangan_id).map(nama).join(', ') || '<span class="redup">—</span>') + '</dd></dl></div>' +
        '<h3 class="us-sub">Usulan hubungan yang benar</h3><p class="us-petunjuk">' + IKON.info + 'Ubah hanya yang perlu diperbaiki. Sistem menolak hubungan yang mustahil, misalnya orang tua yang ternyata keturunannya sendiri.</p>' +
        '<div class="form-2"><div class="isian"><span>Ayah</span><div id="hAyah"></div></div><div class="isian"><span>Ibu</span><div id="hIbu"></div></div></div>' +
        '<div class="isian"><span>Pasangan</span><div class="us-pas">' + pasNow.map((id) => '<span class="chip27">' + nama(id) + '<button type="button" data-lepas="' + esc(id) + '" aria-label="Lepas pasangan">' + IKON.silang + '</button></span>').join('') + '</div><div id="hPas"></div><small>Tambahkan pasangan lewat kolom di atas, atau lepas yang keliru.</small></div>';
      pemilih($('#hAyah', w), { nilai: nilai('ayah_id'), placeholder: 'Cari nama ayah…', saring: (o) => o.jk !== 'P' && o.id !== p.id, onUbah: (id) => { st.hub.ayah_id = id; } });
      pemilih($('#hIbu', w), { nilai: nilai('ibu_id'), placeholder: 'Cari nama ibu…', saring: (o) => o.jk !== 'L' && o.id !== p.id, onUbah: (id) => { st.hub.ibu_id = id; } });
      pemilih($('#hPas', w), { placeholder: 'Tambah pasangan…', saring: (o) => o.id !== p.id && pasNow.indexOf(o.id) === -1, onUbah: (id) => { if (!id) return; st.hub.pasangan_id = pasNow.concat([id]).join(','); gambarHubungan(); } });
      w.onclick = (e) => { const b = e.target.closest('[data-lepas]'); if (b) { st.hub.pasangan_id = pasNow.filter((x) => x !== b.dataset.lepas).join(','); gambarHubungan(); } };
    }
    function isiSejarah() {
      const daftar = (S.arsip || []).filter((a) => String(a.tampil || 'ya') !== 'tidak');
      const w = $('#usTarget', panel);
      if (!daftar.length) { w.innerHTML = '<p class="us-petunjuk">' + IKON.info + 'Belum ada arsip sejarah yang bisa diperbaiki.</p>'; $('#usForm', panel).innerHTML = ''; return; }
      w.innerHTML = '<label class="isian"><span>Arsip yang ingin diperbaiki <b class="wajib">*</b></span><select class="input" id="usArsip"><option value="">Pilih arsip…</option>' + daftar.map((a) => '<option value="' + esc(a.id) + '"' + (a.id === st.target ? ' selected' : '') + '>' + esc(a.judul + (a.tahun ? ' (' + a.tahun + ')' : '')) + '</option>').join('') + '</select></label>';
      $('#usArsip', w).onchange = (e) => { st.target = e.target.value; st.sej = null; gambarSejarah(); };
      gambarSejarah();
    }
    function gambarSejarah() {
      const a = (S.arsip || []).find((x) => x.id === st.target), w = $('#usForm', panel);
      if (!a) { w.innerHTML = '<p class="us-petunjuk">' + IKON.info + 'Pilih arsip. Isiannya akan terisi tulisan yang ada sekarang, lalu ubah bagian yang keliru.</p>'; return; }
      const v = Object.assign({}, a, st.revisi && st.revisi.target_id === a.id ? st.revisi.data : {}, st.sej || {});
      w.innerHTML = '<div class="form"><div class="form-2"><label class="isian"><span>Judul</span><input class="input" data-s="judul" value="' + esc(v.judul) + '" maxlength="200"></label>' +
        '<label class="isian"><span>Tahun kejadian</span><input class="input" data-s="tahun" value="' + esc(v.tahun) + '" maxlength="30" placeholder="1920, ± 1920, atau 1950-an"></label></div>' +
        '<label class="isian"><span>Kategori</span><input class="input" data-s="kategori" value="' + esc(v.kategori) + '" maxlength="60" placeholder="Sejarah, Tempat, Tokoh…"></label>' +
        '<label class="isian"><span>Isi kisah</span><textarea class="input us-isi" data-s="isi">' + esc(v.isi) + '</textarea><small>Ubah kalimat yang keliru; bagian lain biarkan seperti semula.</small></label></div>';
      w.oninput = (e) => { const f = e.target.closest('[data-s]'); if (f) { st.sej = st.sej || {}; st.sej[f.dataset.s] = f.value; } };
    }
    function isiHapus() {
      pilihOrang('Data siapa yang ingin dihapus?', gambarHapus);
      gambarHapus();
    }
    function gambarHapus() {
      const p = Sil.get(st.target), w = $('#usForm', panel);
      w.innerHTML = p ? '<div class="us-peringatan">' + IKON.galat + '<div><b>Hapus hanya bila datanya ganda atau keliru.</b><span>Jelaskan alasannya di kolom keterangan.' + (p.anak.length || p.anakSemua.length ? ' Orang ini masih punya anak di silsilah, jadi admin perlu memindahkan anaknya terlebih dahulu.' : '') + '</span></div></div>' : '';
    }

    /** Kumpulkan data langkah 2 ke st.data dan periksa kelengkapan. Mengembalikan pesan galat atau ''. */
    function kumpulkan() {
      st.keterangan = ($('#usKet', panel) || {}).value || '';
      if (st.jenis === 'tambah') {
        const err = st.form.periksa(); if (err) return err;
        const d = st.form.baca(); st.data = d;
        if (!d.ayah_id && !d.ibu_id && !d.pasangan_id) return 'Pilih minimal ayah, ibu, atau pasangan agar terhubung ke silsilah.';
        return '';
      }
      if (st.jenis === 'sejarah') {
        const a = (S.arsip || []).find((x) => x.id === st.target); if (!a) return 'Pilih arsip yang ingin diperbaiki.';
        const d = {}; Object.keys(st.sej || {}).forEach((k) => { if (String(st.sej[k]).trim() !== String(a[k] || '').trim()) d[k] = st.sej[k].trim(); });
        st.data = d;
        if (!Object.keys(d).length && st.keterangan.trim().length < 10) return 'Ubah minimal satu isian, atau tuliskan perbaikannya di keterangan.';
        if (d.judul !== undefined && d.judul.length < 3) return 'Judul terlalu pendek.';
        return '';
      }
      const p = Sil.get(st.target); if (!p) return 'Pilih nama terlebih dahulu.';
      if (st.jenis === 'ubah') {
        if (!st.form) return 'Pilih nama terlebih dahulu.';
        const err = st.form.periksa(); if (err) return err;
        const baru = st.form.baca(), d = {};
        L().URUTAN.forEach((k) => { if (String(baru[k] || '') !== String(p[k] || '')) d[k] = baru[k]; });
        st.data = d;
        return Object.keys(d).length ? '' : 'Belum ada data yang diubah.';
      }
      if (st.jenis === 'hubungan') {
        const kini = { ayah_id: p.ayah_id || '', ibu_id: p.ibu_id || '', pasangan_id: (p.pasangan || []).join(',') }, d = {};
        Object.keys(st.hub).forEach((k) => { const a = k === 'pasangan_id' ? ids(st.hub[k]).sort().join(',') : st.hub[k] || ''; const b = k === 'pasangan_id' ? ids(kini[k]).sort().join(',') : kini[k]; if (a !== b) d[k] = st.hub[k] || ''; });
        st.data = d;
        if (d.ayah_id && Sil.get(d.ayah_id) && Sil.get(d.ayah_id).jk === 'P') return 'Ayah yang dipilih tercatat sebagai perempuan.';
        if (d.ibu_id && Sil.get(d.ibu_id) && Sil.get(d.ibu_id).jk === 'L') return 'Ibu yang dipilih tercatat sebagai laki-laki.';
        return Object.keys(d).length ? '' : 'Belum ada hubungan yang diubah.';
      }
      st.data = {};
      if (!admin && st.keterangan.trim().length < 5) return 'Tuliskan alasan penghapusan di kolom keterangan.';
      return '';
    }

    // ---------- Langkah 3: tinjau ----------
    function ringkasTarget() {
      if (st.jenis === 'tambah') return '<b>' + esc(st.data.nama) + '</b> (anggota baru)';
      if (st.jenis === 'sejarah') { const a = (S.arsip || []).find((x) => x.id === st.target); return 'Arsip <b>' + esc(a ? a.judul : st.target) + '</b>'; }
      const p = Sil.get(st.target); return p ? avatar(p) + '<b>' + esc(Sil.sebutan(p)) + '</b>' : esc(st.target);
    }
    function langkahTinjau() {
      const j = JENIS.find((x) => x.k === st.jenis);
      const tabel = st.jenis === 'sejarah' ? L().tabelSejarah((S.arsip || []).find((x) => x.id === st.target), st.data)
        : st.jenis === 'hapus' ? '<div class="us-peringatan">' + IKON.hapus + '<div><b>Data ini diusulkan untuk dihapus.</b></div></div>'
        : L().tabelBeda(st.jenis === 'hubungan' ? 'ubah' : st.jenis, st.jenis === 'tambah' ? null : Sil.get(st.target), st.data);
      const langsung = !st.revisi && perkiraanLangsung();
      panel.innerHTML = '<div class="kartu us-kartu"><div class="us-kartu-kepala"><span class="us-jenis-ik">' + IKON[j.ik] + '</span><div><small>Langkah 3 dari 3</small><h2 class="us-h">Tinjau ' + (admin || langsung ? 'perubahan' : 'usulan') + '</h2></div></div>' +
        (!admin ? (langsung ? '<p class="us-jalur langsung">' + IKON.sukses + '<span><b>Langsung tersimpan.</b> Data ini masih di rumpun keluarga Anda, jadi tidak perlu menunggu persetujuan admin. Perubahan tetap tercatat di riwayat.</span></p>'
          : '<p class="us-jalur admin">' + IKON.jam + '<span><b>Perlu persetujuan admin.</b> ' + (st.jenis === 'sejarah' ? 'Perbaikan arsip sejarah selalu diperiksa admin.' : 'Data ini berada di luar rumpun keluarga Anda, atau perubahannya menyentuh keluarga di luar rumpun.') + '</span></p>') : '') +
        '<div class="us-tinjau"><div class="us-tinjau-baris"><span>Jenis</span><b>' + j.t + '</b></div><div class="us-tinjau-baris"><span>Untuk</span><span class="us-target">' + ringkasTarget() + '</span></div></div>' +
        (tabel || '<p class="us-petunjuk">' + IKON.info + 'Tidak ada isian yang berubah; admin akan membaca keterangan Anda.</p>') +
        (st.keterangan ? '<div class="us-tinjau-ket"><span>Keterangan</span><p>“' + esc(st.keterangan) + '”</p></div>' : '') +
        (admin ? '' : '<label class="centang us-setuju"><input type="checkbox" id="usBenar"><span>' + (langsung ? 'Saya menyatakan data ini benar sejauh yang saya ketahui dan bertanggung jawab atas perubahan ini.' : 'Saya menyatakan data ini benar sejauh yang saya ketahui. Admin keluarga akan memeriksanya sebelum ditampilkan.') + '</span></label>') +
        '<div class="us-navigasi"><button class="tombol garis" data-kembali>' + IKON.kiri + 'Ubah lagi</button><button class="tombol" data-kirim>' + IKON.sukses + (admin || langsung ? (st.jenis === 'hapus' ? 'Hapus data' : 'Simpan perubahan') : st.revisi ? 'Kirim perbaikan' : 'Kirim usulan') + '</button></div></div>';
      panel.querySelector('[data-kembali]').onclick = () => { st.langkah = 2; gambar(); };
      panel.querySelector('[data-kirim]').onclick = (e) => kirim(e.currentTarget);
    }
    async function kirim(tombol) {
      if (!admin && !$('#usBenar', panel).checked) { notif('Centang pernyataan kebenaran data terlebih dahulu.', true); return; }
      if ((admin || (!st.revisi && perkiraanLangsung())) && st.jenis === 'hapus') { const p = Sil.get(st.target); if (!(await konfirmasi('Hapus ' + (p ? p.nama : 'data') + '?', 'Data akan dihapus dari silsilah dan tidak bisa dikembalikan dari situs.', 'Hapus', true))) return; }
      await sibuk(tombol, async () => {
        const res = st.revisi
          ? await API.panggil('usulan.revisi', { id: st.revisi.id, target_id: st.target, data: st.data, keterangan: st.keterangan })
          : await API.panggil('usulan.kirim', { jenis: st.jenis, target_id: st.target, data: st.data, keterangan: st.keterangan });
        if (!res.success) { notif(res.message, true); return; }
        notif(res.message);
        if (st.form && st.form.hapusDraf) st.form.hapusDraf();
        if (res.data.langsung) await K.muatData(true, false, true);   // perbarui data tanpa menggambar ulang halaman ini
        selesai(res);
      });
    }
    function selesai(res) {
      const langsung = res.data && res.data.langsung;
      tandaLangkah();
      panel.innerHTML = '<div class="kartu us-sukses">' + IKON.sukses + '<h2>' + (langsung ? 'Perubahan tersimpan' : st.revisi ? 'Perbaikan terkirim' : 'Usulan terkirim') + '</h2><p>' +
        (langsung ? 'Perubahan sudah diterapkan ke silsilah dan tercatat di riwayat.' : 'Terima kasih. Usulan Anda berstatus <b>Menunggu</b>. Anda bisa memantau statusnya di daftar “Usulan saya”.' + (res.data && res.data.alasan && S.rumpun ? '<br><small>' + esc(res.data.alasan) + '</small>' : '')) + '</p>' +
        '<div class="deret-tombol" style="justify-content:center"><button class="tombol" data-baru>' + IKON.plus + (admin ? 'Ubah data lain' : 'Usulkan lagi') + '</button>' +
        (langsung && res.data.hasil_id && st.jenis !== 'hapus' && st.jenis !== 'sejarah' ? '<button class="tombol garis" data-lihat="' + esc(res.data.hasil_id) + '">' + IKON.pengguna2 + 'Lihat profil</button>' : '') + '</div></div>';
      panel.querySelector('[data-baru]').onclick = () => { reset(); gambar(); };
      const lh = panel.querySelector('[data-lihat]'); if (lh) lh.onclick = () => K.bukaProfil(lh.dataset.lihat);
      reset(true); muatSaya();
    }
    function reset(simpanLangkah) {
      Object.assign(st, { jenis: '', target: '', revisi: null, form: null, hub: {}, hubDimuat: false, sej: null, data: null, awalTambah: null, keterangan: '' });
      if (!simpanLangkah) st.langkah = 1;
    }
    function batalRevisi() { reset(); gambar(); }

    // ---------- Usulan saya ----------
    function judulUsulan(u) {
      if (u.jenis === 'tambah') return u.data.nama || '—';
      if (u.jenis === 'sejarah') { const a = (S.arsip || []).find((x) => x.id === u.target_id); return a ? a.judul : 'Arsip ' + u.target_id; }
      const t = Sil.get(u.target_id); return t ? Sil.sebutan(t) : u.target_id;
    }
    function gambarSaya() {
      const l = st.daftar, hitung = (s) => l.filter((u) => u.status === s).length;
      $('#usTab', main).innerHTML = [['semua', 'Semua', l.length]].concat(Object.keys(STATUS).map((s) => [s, STATUS[s][0], hitung(s)])).filter((x) => x[0] === 'semua' || x[2])
        .map((x) => '<button role="tab" aria-selected="' + (st.saring === x[0]) + '" data-saring="' + x[0] + '">' + x[1] + ' <i>' + x[2] + '</i></button>').join('');
      const tampil = l.filter((u) => st.saring === 'semua' || u.status === st.saring);
      const J = {}; JENIS.forEach((j) => { J[j.k] = j; });
      $('#usDaftar', main).innerHTML = tampil.length ? '<ul class="us-daftar">' + tampil.slice(0, 40).map((u) => {
        const s = STATUS[u.status] || [u.status, 'abu', 'info'], j = J[u.jenis] || { ik: 'usul', t: u.jenis };
        return '<li class="us-item ' + esc(u.status) + '"><span class="us-item-ik">' + IKON[j.ik] + '</span><div><div class="us-item-atas"><b>' + esc(judulUsulan(u)) + '</b><span class="lencana ' + s[1] + '">' + IKON[s[2]] + s[0] + '</span></div>' +
          '<small>' + esc(j.t) + ' · ' + esc(u.tanggal) + '</small>' +
          (u.catatan_admin ? '<p class="us-catatan">' + IKON.kutip + esc(u.catatan_admin) + '</p>' : '') +
          (u.status === 'perbaikan' && !admin ? '<button class="tombol kecil" data-revisi="' + esc(u.id) + '">' + IKON.ubah + 'Perbaiki usulan</button>' : '') + '</div></li>';
      }).join('') + '</ul>' : '<div class="kosong-dalam">' + IKON.usul + '<b>' + (l.length ? 'Tidak ada di kategori ini' : 'Belum ada usulan') + '</b><p>' + (l.length ? 'Pilih tab lain.' : 'Usulan yang Anda kirim akan tampil di sini beserta statusnya.') + '</p></div>';
    }
    async function muatSaya() {
      const res = await API.panggil('usulan.saya');
      if (!$('#usDaftar', main)) return;
      if (!res.success) { $('#usDaftar', main).innerHTML = '<p class="us-petunjuk">' + esc(res.message) + '</p>'; return; }
      st.daftar = res.data.usulan;
      if (st.daftar.some((u) => u.status === 'perbaikan') && st.saring === 'semua' && !st._sudah) { st.saring = 'perbaikan'; st._sudah = true; }
      gambarSaya();
    }
    main.querySelector('.us-saya').addEventListener('click', (e) => {
      const t = e.target.closest('[data-saring]'); if (t) { st.saring = t.dataset.saring; gambarSaya(); return; }
      const rv = e.target.closest('[data-revisi]');
      if (rv) {
        const u = st.daftar.find((x) => x.id === rv.dataset.revisi); if (!u) return;
        reset(); Object.assign(st, { revisi: u, jenis: u.jenis, target: u.target_id, keterangan: u.keterangan || '', langkah: 2 });
        if (u.jenis === 'tambah') st.data = Object.assign({}, u.data);
        gambar(); panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    gambar(); muatSaya();
  };
})();
