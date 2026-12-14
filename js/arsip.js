/* =========================================================
 * KIEM 2027 — Arsip Warisan Digital Keluarga (#/arsip, #/arsip/:id)
 * Linimasa per dekade, kategori, pencarian, galeri album, dan halaman
 * detail bergaya editorial. Menimpa HALAMAN.arsip dari app.js.
 * ========================================================= */
(function () {
  'use strict';
  const K = window.KIEM, { Sesi } = API;
  const { esc, $, $$, notif, IKON } = K;
  const S = K.S;
  const simpan = {
    baca(k, d) { try { const v = localStorage.getItem('kiem_pub_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    tulis(k, v) { try { localStorage.setItem('kiem_pub_' + k, JSON.stringify(v)); } catch (e) { /* abaikan */ } }
  };
  const tahunDari = (t) => { const m = /(\d{4})/.exec(String(t || '')); return m ? Number(m[1]) : null; };
  const potong = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t; };
  const arsipTampil = () => (S.arsip || []).filter((a) => String(a.tampil || 'ya') !== 'tidak').sort((a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999));

  /** Gabungan kisah (arsip) dan album (galeri) dalam satu bentuk. */
  function semuaItem() {
    const kisah = arsipTampil().map((a) => ({ tipe: 'kisah', id: a.id, judul: a.judul, tahun: a.tahun || '', tahunN: tahunDari(a.tahun), kategori: a.kategori || 'Kisah', ringkas: a.isi, gambar: a.gambar_url, sumber: a }));
    const album = (window.KartuBeranda ? KartuBeranda.urutGaleri() : []).map((g, i) => ({ tipe: 'album', id: g.id, idx: i, judul: g.judul, tahun: g.tanggal ? String(g.tanggal).slice(0, 4) : '', tahunN: tahunDari(g.tanggal), kategori: 'Album foto', ringkas: g.keterangan, lokasi: g.lokasi, gambar: g.gambar_url, sumber: g }));
    return kisah.concat(album);
  }
  function gambarAtauPola(x, kecil) {
    return '<span class="ar-gbr' + (kecil ? ' kecil' : '') + '">' + (x.gambar ? '<img src="' + esc(x.gambar) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
      '<span class="ar-tipe">' + (x.tipe === 'album' ? IKON.galeri + 'Album' : IKON.kisah + esc(x.kategori)) + '</span></span>';
  }
  function kartuItem(x) {
    const tag = x.tipe === 'album' ? 'button type="button" data-album="' + x.idx + '"' : 'a href="#/arsip/' + encodeURIComponent(x.id) + '"';
    return '<' + tag + ' class="ar-kartu">' + gambarAtauPola(x) +
      '<span class="ar-isi"><small>' + esc([x.tipe === 'album' ? (x.lokasi || 'Dokumentasi') : x.kategori, x.tahun].filter(Boolean).join(' · ')) + '</small><b>' + esc(x.judul) + '</b>' +
      (x.ringkas ? '<span class="ar-ringkas">' + esc(potong(x.ringkas, 150)) + '</span>' : '') + '<span class="ar-baca">' + (x.tipe === 'album' ? 'Lihat foto' : 'Baca kisah') + IKON.panahKanan + '</span></span></' + (x.tipe === 'album' ? 'button' : 'a') + '>';
  }

  // ================= DAFTAR ARSIP =================
  function halamanDaftar(main, r) {
    const semua = semuaItem();
    const kategori = Array.from(new Set(semua.filter((x) => x.tipe === 'kisah').map((x) => x.kategori))).sort();
    if (semua.some((x) => x.tipe === 'album')) kategori.push('Album foto');
    const tahun = semua.map((x) => x.tahunN).filter(Boolean);
    const kisah = semua.filter((x) => x.tipe === 'kisah'), album = semua.filter((x) => x.tipe === 'album');
    let tampilan = simpan.baca('arsip_tampilan', 'linimasa'), kat = r.q.kategori || '';
    const unggulan = kisah[0];

    main.innerHTML = '<section class="ar-kepala"><div class="wadah">' +
      '<span class="label-kecil">' + IKON.sejarah + 'Arsip sejarah</span><h1>Arsip Warisan Keluarga</h1>' +
      '<p class="ar-lead">Kisah leluhur, foto kegiatan, dan catatan perjalanan keluarga besar yang dihimpun bersama, disusun menurut waktu agar mudah ditelusuri.</p>' +
      '<dl class="ar-angka"><div><dt>Kisah</dt><dd>' + kisah.length + '</dd></div><div><dt>Album foto</dt><dd>' + album.length + '</dd></div>' + (tahun.length ? '<div><dt>Rentang waktu</dt><dd>' + Math.min(...tahun) + (Math.max(...tahun) !== Math.min(...tahun) ? '–' + Math.max(...tahun) : '') + '</dd></div>' : '') + '</dl>' +
      '<div class="deret-tombol">' + (Sesi.admin ? '<a class="tombol" href="#/admin/arsip">' + IKON.plus + 'Kelola arsip</a>' : '') + (Sesi.token && !Sesi.admin && unggulan ? '<a class="tombol garis" href="#/usulan?jenis=sejarah&arsip=' + encodeURIComponent(unggulan.id) + '">' + IKON.usul + 'Usulkan perbaikan informasi</a>' : '') + '</div>' +
      '</div></section>' +
      '<section class="bagian bagian27" style="padding-top:0"><div class="wadah">' +
      (unggulan ? '<a class="ar-unggulan" href="#/arsip/' + encodeURIComponent(unggulan.id) + '">' + gambarAtauPola(unggulan) + '<span class="ar-unggulan-isi"><span class="label-kecil">' + IKON.kilau + 'Kisah pilihan</span><b>' + esc(unggulan.judul) + '</b><small>' + esc([unggulan.kategori, unggulan.tahun].filter(Boolean).join(' · ')) + '</small>' +
        (unggulan.ringkas ? '<span class="ar-kutip">' + IKON.kutip + esc(potong(unggulan.ringkas, 280)) + '</span>' : '') + '<span class="ar-baca">Baca selengkapnya ' + IKON.panahKanan + '</span></span></a>' : '') +
      '<div class="alat27 ar-alat" role="search"><label class="cari27">' + IKON.cari + '<input class="input" id="arCari" type="search" placeholder="Cari judul, tahun, atau isi kisah…" aria-label="Cari arsip"></label>' +
        '<div class="segmen" role="group" aria-label="Tampilan arsip"><button type="button" data-tampil="linimasa" aria-pressed="' + (tampilan === 'linimasa') + '">' + IKON.jam + '<span>Linimasa</span></button><button type="button" data-tampil="kisi" aria-pressed="' + (tampilan === 'kisi') + '">' + IKON.kisi + '<span>Kisi</span></button></div></div>' +
      '<div class="ar-kategori" role="group" aria-label="Kategori arsip"><button type="button" class="chip27" data-kat="">Semua</button>' + kategori.map((k) => '<button type="button" class="chip27" data-kat="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div>' +
      '<p class="info27" id="arInfo" aria-live="polite"></p><div id="arHasil"></div>' +
      (!Sesi.token && S.jumlahGaleriKeluarga ? '<div class="kartu ajakan27" style="margin-top:22px">' + IKON.kunci + '<div><h2>' + S.jumlahGaleriKeluarga + ' album khusus keluarga</h2><p>Sebagian foto dan arsip hanya dapat dilihat setelah masuk dengan nomor HP.</p></div><div class="deret-tombol"><a class="tombol" href="#/masuk">Masuk</a></div></div>' : '') +
      '</div></section>';

    const el = (id) => $('#' + id, main);
    function saring() {
      const q = el('arCari').value.toLowerCase().trim();
      return semua.filter((x) => (!kat || x.kategori === kat) && (!q || [x.judul, x.tahun, x.kategori, x.ringkas, x.lokasi].join(' ').toLowerCase().indexOf(q) > -1));
    }
    function tampil() {
      const l = saring();
      $$('[data-kat]', main).forEach((b) => b.classList.toggle('aktif', b.dataset.kat === kat));
      $$('[data-tampil]', main).forEach((b) => b.setAttribute('aria-pressed', b.dataset.tampil === tampilan));
      el('arInfo').innerHTML = '<b>' + l.length + '</b> dari ' + semua.length + ' arsip' + (kat ? ' · kategori ' + esc(kat) : '');
      const w = el('arHasil');
      if (!l.length) { w.innerHTML = '<div class="kosong27">' + IKON.cari + '<b>' + (semua.length ? 'Tidak ada arsip yang cocok' : 'Belum ada arsip') + '</b><span>' + (semua.length ? 'Coba kata kunci atau kategori lain.' : 'Kisah dan foto keluarga yang ditambahkan admin akan tampil di sini.') + '</span></div>'; return; }
      if (tampilan === 'kisi') { w.innerHTML = '<div class="ar-kisi">' + l.map(kartuItem).join('') + '</div>'; return; }
      // Linimasa per dekade
      const urut = l.slice().sort((a, b) => (a.tahunN || 99999) - (b.tahunN || 99999));
      const grup = [];
      urut.forEach((x) => {
        const label = x.tahunN ? (Math.floor(x.tahunN / 10) * 10) + '-an' : 'Tanpa tahun';
        let g = grup[grup.length - 1];
        if (!g || g.label !== label) { g = { label: label, isi: [] }; grup.push(g); }
        g.isi.push(x);
      });
      w.innerHTML = '<ol class="ar-linimasa">' + grup.map((g) => '<li class="ar-dekade"><h2 class="ar-dekade-judul"><span>' + esc(g.label) + '</span></h2><ol>' +
        g.isi.map((x) => '<li class="ar-titik"><span class="ar-tahun">' + esc(x.tahun || '—') + '</span>' + kartuItem(x) + '</li>').join('') + '</ol></li>').join('') + '</ol>';
    }
    let tunda;
    el('arCari').addEventListener('input', () => { clearTimeout(tunda); tunda = setTimeout(tampil, 120); });
    main.addEventListener('click', (e) => {
      const k = e.target.closest('[data-kat]'); if (k) { kat = k.dataset.kat; tampil(); return; }
      const t = e.target.closest('[data-tampil]'); if (t) { tampilan = t.dataset.tampil; simpan.tulis('arsip_tampilan', tampilan); tampil(); return; }
      const a = e.target.closest('[data-album]'); if (a && window.KartuBeranda) KartuBeranda.lihatFoto(KartuBeranda.urutGaleri()[Number(a.dataset.album)]);
    });
    tampil();
  }

  // ================= DETAIL ARSIP =================
  function halamanDetail(main, r) {
    const daftar = arsipTampil();
    const a = (S.arsip || []).find((x) => x.id === r.sub);
    if (!a || (String(a.tampil || 'ya') === 'tidak' && !Sesi.admin)) {
      main.innerHTML = '<div class="wadah bagian"><div class="kosong27">' + IKON.dokumen + '<b>Arsip tidak ditemukan</b><span>Arsip ini mungkin sudah dihapus atau disembunyikan.</span><a class="tombol garis kecil" href="#/arsip">Kembali ke arsip</a></div></div>';
      return;
    }
    const i = daftar.indexOf(a), sebelum = i > 0 ? daftar[i - 1] : null, sesudah = i > -1 && i < daftar.length - 1 ? daftar[i + 1] : null;
    const terkait = daftar.filter((x) => x !== a && x.kategori === a.kategori).concat(daftar.filter((x) => x !== a && x.kategori !== a.kategori)).slice(0, 3);
    const paragraf = String(a.isi || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    const menit = Math.max(1, Math.round(String(a.isi || '').split(/\s+/).length / 200));
    main.innerHTML = '<article class="ar-artikel">' +
      '<header class="ar-artikel-kepala"><div class="wadah ar-sempit">' +
        '<nav class="ar-remah" aria-label="Lokasi"><a href="#/arsip">' + IKON.kiri + 'Arsip sejarah</a>' + (a.kategori ? '<span>' + esc(a.kategori) + '</span>' : '') + '</nav>' +
        '<span class="label-kecil">' + esc([a.kategori, a.tahun].filter(Boolean).join(' · ') || 'Kisah keluarga') + '</span>' +
        '<h1>' + esc(a.judul) + '</h1>' +
        '<div class="ar-meta">' + (a.tahun ? '<span>' + IKON.kalender + esc(a.tahun) + '</span>' : '') + '<span>' + IKON.jam + menit + ' menit baca</span>' + (String(a.tampil) === 'tidak' ? '<span class="lencana merah">Disembunyikan</span>' : '') + '</div>' +
      '</div></header>' +
      '<div class="wadah ar-sempit">' + (a.gambar_url ? '<figure class="ar-sampul"><img src="' + esc(a.gambar_url) + '" alt="' + esc(a.judul) + '" referrerpolicy="no-referrer"></figure>' : '<div class="ar-pita" aria-hidden="true"></div>') + '</div>' +
      '<div class="wadah ar-badan">' +
        '<div class="ar-teks">' + (paragraf.length ? paragraf.map((p) => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('') : '<p class="ar-kosong">Isi kisah ini belum ditulis.</p>') + '</div>' +
        '<aside class="ar-samping"><div class="kartu ar-info"><h2>Tentang arsip ini</h2><dl>' +
          '<dt>Kategori</dt><dd>' + esc(a.kategori || '—') + '</dd><dt>Tahun</dt><dd>' + esc(a.tahun || 'Belum diketahui') + '</dd><dt>Jenis</dt><dd>Kisah tertulis</dd></dl>' +
          '<div class="ar-aksi">' +
            (Sesi.token && !Sesi.admin ? '<a class="tombol" href="#/usulan?jenis=sejarah&arsip=' + encodeURIComponent(a.id) + '">' + IKON.usul + 'Usulkan perbaikan</a>' : '') +
            (Sesi.admin ? '<a class="tombol" href="#/admin/arsip">' + IKON.ubah + 'Ubah di panel</a>' : '') +
            (!Sesi.token ? '<p class="ex-kunci">' + IKON.info + 'Punya informasi tambahan? Masuk sebagai keluarga untuk mengusulkan perbaikan.</p>' : '') +
            '<button class="tombol garis" data-salin>' + IKON.hubungan + 'Salin tautan</button></div></div></aside>' +
      '</div>' +
      '<nav class="wadah ar-sempit ar-sambung" aria-label="Arsip sebelum dan sesudah">' +
        (sebelum ? '<a href="#/arsip/' + encodeURIComponent(sebelum.id) + '">' + IKON.kiri + '<span><small>Sebelumnya</small><b>' + esc(sebelum.judul) + '</b></span></a>' : '<span></span>') +
        (sesudah ? '<a class="kanan" href="#/arsip/' + encodeURIComponent(sesudah.id) + '"><span><small>Berikutnya</small><b>' + esc(sesudah.judul) + '</b></span>' + IKON.kanan + '</a>' : '<span></span>') +
      '</nav>' +
      (terkait.length ? '<section class="bagian bagian27"><div class="wadah"><div class="judul27"><div><span class="label-kecil">' + IKON.kisah + 'Baca juga</span><h2>Kisah lainnya</h2></div></div><div class="ar-kisi">' +
        terkait.map((x) => kartuItem({ tipe: 'kisah', id: x.id, judul: x.judul, tahun: x.tahun, kategori: x.kategori || 'Kisah', ringkas: x.isi, gambar: x.gambar_url })).join('') + '</div></div></section>' : '') +
      '</article>';
    const salin = $('[data-salin]', main);
    if (salin) salin.onclick = async () => {
      const url = location.href;
      try { await navigator.clipboard.writeText(url); notif('Tautan arsip disalin.'); }
      catch (e) { K.modal('<h3>Salin tautan</h3><input class="input" value="' + esc(url) + '" readonly onfocus="this.select()"><div class="modal-kaki"><button class="tombol" data-tutup-modal>Selesai</button></div>'); }
    };
  }

  K.HALAMAN.arsip = function (main, r) { if (r.sub) halamanDetail(main, r); else halamanDaftar(main, r); };
})();
