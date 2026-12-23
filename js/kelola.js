/**
 * KIEM — formulir anggota, halaman Usulan Data, dan halaman Kelola (admin).
 */
(function () {
  'use strict';
  const K = window.KIEM, { Sesi } = API;
  const { esc, $, $$, avatar, notif, modal, tutupModal, konfirmasi, sibuk, pemilih, tanggal } = K;

  const LABEL = {
    nama: 'Nama lengkap', panggilan: 'Panggilan', jk: 'Jenis kelamin', ayah_id: 'Ayah', ibu_id: 'Ibu', pasangan_id: 'Pasangan', anak_ke: 'Anak ke-',
    status: 'Status', tempat_lahir: 'Tempat lahir', tgl_lahir: 'Tanggal lahir', tgl_wafat: 'Wafat', no_hp: 'Nomor HP', alamat: 'Alamat', foto_url: 'Foto', catatan: 'Catatan'
  };
  const URUTAN = Object.keys(LABEL);
  const JENIS = { tambah: 'Tambah anggota', ubah: 'Perbaiki data', hubungan: 'Usulan hubungan', sejarah: 'Perbaikan sejarah', hapus: 'Hapus data' };
  const STATUS = { menunggu: '<span class="lencana emas">Menunggu</span>', perbaikan: '<span class="lencana">Perlu perbaikan</span>', disetujui: '<span class="lencana hijau">Disetujui</span>', ditolak: '<span class="lencana merah">Ditolak</span>' };
  const LABEL_SEJARAH = { judul: 'Judul', tahun: 'Tahun', kategori: 'Kategori', isi: 'Isi kisah' };
  /** Tabel perbandingan untuk usulan perbaikan arsip sejarah. */
  function tabelSejarah(arsip, data) {
    const k = Object.keys(LABEL_SEJARAH).filter((x) => data[x] !== undefined);
    if (!k.length) return '';
    const v = (t, x) => t === 'isi' ? esc(String(x || '').slice(0, 400)) + (String(x || '').length > 400 ? '…' : '') : esc(x || '—');
    return '<table class="beda">' + k.map((x) => '<tr><td>' + LABEL_SEJARAH[x] + '</td><td>' + (arsip ? '<span class="lama">' + v(x, arsip[x]) + '</span> → ' : '') + '<span class="baru">' + v(x, data[x]) + '</span></td></tr>').join('') + '</table>';
  }
  const ids = (v) => String(v || '').split(/[,;\s]+/).filter(Boolean);

  function nilaiTampil(k, v) {
    if (v === undefined || v === null || v === '') return '<span style="color:var(--redup)">—</span>';
    if (k === 'ayah_id' || k === 'ibu_id') { const p = Sil.get(v); return esc(p ? Sil.sebutan(p) : v); }
    if (k === 'pasangan_id') return esc(ids(v).map((x) => { const p = Sil.get(x); return p ? Sil.sebutan(p) : x; }).join(', '));
    if (k === 'jk') return v === 'P' ? 'Perempuan' : 'Laki-laki';
    if (k === 'foto_url') return '<img src="' + esc(v) + '" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover" referrerpolicy="no-referrer">';
    if (k === 'tgl_lahir' || k === 'tgl_wafat') return esc(tanggal(v));
    return esc(v);
  }

  // ================= Foto =================
  function kecilkanFoto(file, maks) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const sk = Math.min(1, (maks || 640) / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * sk); c.height = Math.round(img.height * sk);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Berkas bukan gambar.')); };
      img.src = url;
    });
  }
  async function unggahFoto(file, maks) {
    const b64 = await kecilkanFoto(file, maks);
    const r = await API.panggil('foto.unggah', { base64: b64 });
    if (!r.success) throw new Error(r.message);
    return r.data.url;
  }

  // ================= Formulir anggota (8 bagian) =================
  const BAGIAN_FORM = [
    ['01', 'Identitas Anggota', 'Nama sesuai dokumen resmi dan jenis kelamin.'],
    ['02', 'Informasi Kelahiran', 'Tempat dan tanggal lahir. Tahun saja juga boleh.'],
    ['03', 'Status Kehidupan', 'Masih hidup atau telah wafat.'],
    ['04', 'Informasi Keluarga', 'Urutan kelahiran, kontak, domisili, dan catatan.'],
    ['05', 'Hubungan Orang Tua', 'Hubungkan ke ayah dan/atau ibu yang sudah tercatat.'],
    ['06', 'Hubungan Pasangan', 'Suami atau istri; boleh lebih dari satu.'],
    ['07', 'Dokumentasi Foto', 'Foto wajah yang jelas, otomatis diperkecil sebelum diunggah.'],
    ['08', 'Konfirmasi Data', 'Periksa ringkasan sebelum menyimpan.']
  ];
  const POLA_TGL = /^\d{4}(-\d{2}(-\d{2})?)?$/;
  /**
   * Formulir tambah/perbaiki anggota dalam 8 bagian bernomor.
   * @param wadah elemen tempat formulir
   * @param awal  data awal (objek anggota)
   * @param targetId id orang yang sedang diubah (kosong jika baru)
   * @returns {{baca, atur, periksa, simpanDraf, hapusDraf}}
   */
  function formAnggota(wadah, awal, targetId) {
    awal = awal || {};
    const kunciDraf = 'kiem_draf_anggota_' + (targetId || 'baru');
    const uid = 'fa' + Math.random().toString(36).slice(2, 7);
    const v = (k) => esc(awal[k] || '');
    const bag = (i, isi, opsi) => {
      const b = BAGIAN_FORM[i];
      return '<section class="fa-bagian" id="' + uid + '-' + b[0] + '" aria-labelledby="' + uid + '-j' + b[0] + '"><header><span class="fa-no">' + b[0] + '</span><div><h4 id="' + uid + '-j' + b[0] + '">' + b[1] + (opsi && opsi.opsional ? ' <small>opsional</small>' : '') + '</h4><p>' + b[2] + '</p></div></header><div class="fa-isi">' + isi + '</div></section>';
    };
    const wajib = ' <b class="wajib" aria-hidden="true">*</b>';
    const isian = (f, label, attr, bantu) => '<label class="isian" data-isian="' + f + '"><span>' + label + '</span><input class="input" data-f="' + f + '" value="' + v(f) + '" ' + (attr || '') + '>' + (bantu ? '<small>' + bantu + '</small>' : '') + '<em class="galat-isian" hidden></em></label>';
    wadah.innerHTML = '<div class="fa">' +
      '<nav class="fa-nav" aria-label="Bagian formulir">' + BAGIAN_FORM.map((b) => '<a href="#" data-ke-bagian="' + b[0] + '"><span>' + b[0] + '</span>' + b[1] + '</a>').join('') + '</nav>' +
      '<div class="fa-draf" hidden></div>' +
      bag(0, '<div class="form-2">' + isian('nama', 'Nama lengkap' + wajib, 'maxlength="120" autocomplete="off" aria-required="true"', 'Tanpa gelar Alm./Almh.; sebutan itu ditambahkan otomatis.') + isian('panggilan', 'Nama panggilan', 'maxlength="60"', 'Nama yang biasa dipakai keluarga.') + '</div>' +
        '<div class="isian"><span>Jenis kelamin' + wajib + '</span><div class="pilihan-radio" role="radiogroup"><label><input type="radio" name="jk_' + uid + '" value="L"' + (awal.jk !== 'P' ? ' checked' : '') + '> Laki-laki</label><label><input type="radio" name="jk_' + uid + '" value="P"' + (awal.jk === 'P' ? ' checked' : '') + '> Perempuan</label></div></div>') +
      bag(1, '<div class="form-2">' + isian('tempat_lahir', 'Tempat lahir', 'maxlength="80" placeholder="Contoh: Ternate"') + isian('tgl_lahir', 'Tanggal lahir', 'placeholder="TTTT-BB-HH atau TTTT" inputmode="numeric"', 'Contoh: 1975-08-17, atau 1975 bila hanya tahun yang diketahui.') + '</div>') +
      bag(2, '<div class="form-2"><label class="isian"><span>Status</span><select class="input" data-f="status"><option value="Hidup">Masih hidup</option><option value="Wafat"' + (/wafat/i.test(awal.status) ? ' selected' : '') + '>Telah wafat</option></select></label>' +
        '<div data-wafat>' + isian('tgl_wafat', 'Tanggal / tahun wafat', 'placeholder="TTTT-BB-HH atau TTTT" inputmode="numeric"', 'Dipakai untuk pengingat haul.') + '</div></div>') +
      bag(3, '<div class="form-2">' + isian('anak_ke', 'Anak ke-', 'type="number" min="1" max="30"', 'Urutan di antara saudara kandung.') + isian('no_hp', 'Nomor HP', 'type="tel" placeholder="08xx xxxx xxxx" autocomplete="off"', 'Hanya terlihat oleh keluarga yang sudah masuk.') + '</div>' +
        isian('alamat', 'Alamat / domisili', 'maxlength="300" placeholder="Kota atau alamat singkat"') +
        '<label class="isian"><span>Catatan keluarga</span><textarea class="input" data-f="catatan" maxlength="1500" placeholder="Pekerjaan, riwayat singkat, atau hal lain yang perlu diingat keluarga">' + v('catatan') + '</textarea></label>', { opsional: true }) +
      bag(4, '<div class="form-2"><div class="isian" data-isian="ayah_id"><span>Ayah</span><div data-p="ayah"></div><small>Ketik nama untuk mencari. Hanya laki-laki yang tampil.</small><em class="galat-isian" hidden></em></div>' +
        '<div class="isian" data-isian="ibu_id"><span>Ibu</span><div data-p="ibu"></div><small>Bila ayah punya satu istri, ibu terisi otomatis.</small><em class="galat-isian" hidden></em></div></div>') +
      bag(5, '<div class="isian"><span>Pasangan (suami/istri)</span><div class="daftar-kerabat" data-pas-daftar></div><div data-p="pasangan"></div><small>Pasangan otomatis tercatat timbal balik di kedua data.</small></div>', { opsional: true }) +
      bag(6, '<div class="fa-foto"><span class="fa-foto-pratinjau" data-pratinjau></span><div class="fa-foto-aksi"><label class="tombol garis kecil fa-unggah">' + (K.IKON.foto || '') + '<span>Pilih foto</span><input type="file" accept="image/*" data-foto hidden></label><button type="button" class="tombol hantu kecil" data-hapus-foto>Hapus foto</button><small>JPG/PNG, akan diperkecil menjadi maks. 640 px.</small></div></div>', { opsional: true }) +
      bag(7, '<div class="fa-ringkas" data-ringkas></div><div class="fa-draf-aksi"><button type="button" class="tombol garis kecil" data-simpan-draf>' + (K.IKON.simpan || '') + 'Simpan draf</button><small data-info-draf>Draf disimpan di perangkat ini saja.</small></div>') +
      '</div>';

    let foto = awal.foto_url || '';
    let pasangan = ids(awal.pasangan_id);
    const jk = () => (wadah.querySelector('input[name="jk_' + uid + '"]:checked') || {}).value || 'L';
    const f = (k) => wadah.querySelector('[data-f="' + k + '"]');
    const pratinjau = () => {
      wadah.querySelector('[data-pratinjau]').innerHTML = foto ? '<img src="' + esc(foto) + '" alt="Pratinjau foto" referrerpolicy="no-referrer">' : avatar({ nama: f('nama').value || '?', jk: jk() });
      wadah.querySelector('[data-hapus-foto]').hidden = !foto;
    };
    wadah.querySelector('[data-foto]').addEventListener('change', async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const lbl = e.target.closest('label'), teks = lbl.querySelector('span');
      // pratinjau lokal seketika, lalu unggah
      try { const lokal = await kecilkanFoto(file, 320); wadah.querySelector('[data-pratinjau]').innerHTML = '<img src="' + lokal + '" alt="Pratinjau foto" class="memuat-foto">'; } catch (x) { notif(x.message, true); e.target.value = ''; return; }
      teks.textContent = 'Mengunggah…'; lbl.classList.add('sibuk');
      try { foto = await unggahFoto(file, 640); notif('Foto terunggah.'); } catch (x) { notif(x.message, true); }
      pratinjau(); ringkas();
      teks.textContent = 'Pilih foto'; lbl.classList.remove('sibuk'); e.target.value = '';
    });
    wadah.querySelector('[data-hapus-foto]').onclick = () => { foto = ''; pratinjau(); ringkas(); };

    const elWafat = wadah.querySelector('[data-wafat]'), selStatus = f('status');
    const atur = () => { elWafat.hidden = selStatus.value !== 'Wafat'; };
    selStatus.addEventListener('change', () => { atur(); ringkas(); }); atur();

    const bukanDiri = (p) => p.id !== targetId;
    let pIbu;
    const pAyah = pemilih(wadah.querySelector('[data-p=ayah]'), {
      nilai: awal.ayah_id, placeholder: 'Cari nama ayah…', saring: (p) => p.jk !== 'P' && bukanDiri(p),
      onUbah: (id) => { const a = Sil.get(id); if (a && !pIbu.get() && a.pasangan.length === 1) pIbu.set(a.pasangan[0]); ringkas(); }
    });
    pIbu = pemilih(wadah.querySelector('[data-p=ibu]'), {
      nilai: awal.ibu_id, placeholder: 'Cari nama ibu…', saring: (p) => p.jk !== 'L' && bukanDiri(p),
      onUbah: (id) => { const a = Sil.get(id); if (a && !pAyah.get() && a.pasangan.length === 1) pAyah.set(a.pasangan[0]); ringkas(); }
    });
    function gambarPasangan() {
      wadah.querySelector('[data-pas-daftar]').innerHTML = pasangan.map((id) => {
        const p = Sil.get(id);
        return '<span class="kerabat">' + avatar(p) + esc(p ? Sil.sebutan(p) : id) + ' <button type="button" data-lepas="' + esc(id) + '" class="tombol hantu kecil" style="padding:0 4px" aria-label="Lepas pasangan">×</button></span>';
      }).join('');
      $$('[data-lepas]', wadah).forEach((b) => b.onclick = () => { pasangan = pasangan.filter((x) => x !== b.dataset.lepas); gambarPasangan(); ringkas(); });
    }
    const pPas = pemilih(wadah.querySelector('[data-p=pasangan]'), {
      placeholder: '+ Tambah pasangan (cari nama)…', saring: (p) => bukanDiri(p) && pasangan.indexOf(p.id) === -1,
      onUbah: (id) => { if (id) { pasangan.push(id); gambarPasangan(); ringkas(); setTimeout(() => pPas.set(''), 0); } }
    });
    gambarPasangan();

    function baca() {
      const d = {};
      $$('[data-f]', wadah).forEach((el) => { d[el.dataset.f] = el.value.trim(); });
      d.jk = jk(); d.ayah_id = pAyah.get(); d.ibu_id = pIbu.get(); d.pasangan_id = pasangan.join(','); d.foto_url = foto;
      if (d.status !== 'Wafat') d.tgl_wafat = '';
      return d;
    }
    // ---------- Validasi ----------
    function tandai(k, pesan) {
      const box = wadah.querySelector('[data-isian="' + k + '"]'); if (!box) return;
      const em = box.querySelector('.galat-isian'), inp = box.querySelector('.input');
      box.classList.toggle('salah', !!pesan); if (inp) inp.setAttribute('aria-invalid', pesan ? 'true' : 'false');
      if (em) { em.hidden = !pesan; em.textContent = pesan || ''; }
    }
    function aturan(d) {
      const g = {};
      const kini = new Date().getFullYear();
      if (String(d.nama).length < 2) g.nama = 'Nama lengkap wajib diisi (minimal 2 huruf).';
      ['tgl_lahir', 'tgl_wafat'].forEach((k) => {
        if (!d[k]) return;
        if (!POLA_TGL.test(d[k])) g[k] = 'Gunakan format TTTT-BB-HH atau tahun saja (TTTT).';
        else if (Number(d[k].slice(0, 4)) > kini || Number(d[k].slice(0, 4)) < 1700) g[k] = 'Tahun tidak masuk akal.';
      });
      if (!g.tgl_lahir && !g.tgl_wafat && d.tgl_lahir && d.tgl_wafat && d.tgl_wafat < d.tgl_lahir.slice(0, d.tgl_wafat.length)) g.tgl_wafat = 'Tanggal wafat lebih awal dari tanggal lahir.';
      if (d.no_hp && !/^(\+?62|0)8\d{7,12}$/.test(d.no_hp.replace(/[\s-]/g, ''))) g.no_hp = 'Nomor HP tidak valid. Contoh: 0812 3456 7890.';
      if (d.anak_ke && !(Number(d.anak_ke) >= 1 && Number(d.anak_ke) <= 30)) g.anak_ke = 'Isi angka 1–30.';
      if (d.ayah_id && d.ayah_id === d.ibu_id) g.ibu_id = 'Ayah dan ibu tidak boleh orang yang sama.';
      if (pasangan.some((p) => p === d.ayah_id || p === d.ibu_id)) g.ayah_id = 'Pasangan tidak boleh sekaligus orang tua.';
      return g;
    }
    function periksa() {
      const d = baca(), g = aturan(d);
      ['nama', 'tgl_lahir', 'tgl_wafat', 'no_hp', 'anak_ke', 'ayah_id', 'ibu_id'].forEach((k) => tandai(k, g[k]));
      const k = Object.keys(g)[0];
      if (k) { const el = wadah.querySelector('[data-isian="' + k + '"]'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); const inp = el.querySelector('input'); if (inp) setTimeout(() => inp.focus(), 250); } return g[k]; }
      return '';
    }
    wadah.addEventListener('focusout', (e) => { const el = e.target.closest('[data-f]'); if (!el) return; const k = el.dataset.f, g = aturan(baca()); if (['nama', 'tgl_lahir', 'tgl_wafat', 'no_hp', 'anak_ke'].indexOf(k) > -1) tandai(k, el.value ? g[k] : (k === 'nama' ? g[k] : '')); });

    // ---------- Ringkasan (bagian 08) ----------
    function ringkas() {
      const d = baca(), nm = (id) => { const p = Sil.get(id); return p ? Sil.sebutan(p) : ''; };
      const baris = [['Nama', d.nama ? d.nama + (d.panggilan ? ' (“' + d.panggilan + '”)' : '') : ''], ['Jenis kelamin', d.jk === 'P' ? 'Perempuan' : 'Laki-laki'],
        ['Lahir', [d.tempat_lahir, d.tgl_lahir].filter(Boolean).join(', ')], ['Status', d.status === 'Wafat' ? 'Telah wafat' + (d.tgl_wafat ? ' (' + d.tgl_wafat + ')' : '') : 'Masih hidup'],
        ['Orang tua', [nm(d.ayah_id), nm(d.ibu_id)].filter(Boolean).join(' & ')], ['Pasangan', pasangan.map(nm).filter(Boolean).join(', ')], ['Foto', d.foto_url ? 'Ada' : '']];
      const kunci = ['nama', 'tgl_lahir', 'tempat_lahir', 'ayah_id', 'foto_url'], terisi = kunci.filter((k) => d[k]).length;
      wadah.querySelector('[data-ringkas]').innerHTML = '<div class="fa-lengkap"><span>Kelengkapan data</span><i><em style="width:' + Math.round(terisi / kunci.length * 100) + '%"></em></i><b>' + terisi + '/' + kunci.length + '</b></div>' +
        '<dl>' + baris.map((x) => '<dt>' + x[0] + '</dt><dd>' + (x[1] ? esc(x[1]) : '<span class="kosong-isian">belum diisi</span>') + '</dd>').join('') + '</dl>';
    }
    wadah.addEventListener('input', () => { clearTimeout(wadah._r); wadah._r = setTimeout(ringkas, 150); });
    wadah.addEventListener('change', ringkas);

    // ---------- Draf ----------
    const draf = {
      ambil() { try { return JSON.parse(localStorage.getItem(kunciDraf) || 'null'); } catch (e) { return null; } },
      simpan() { try { localStorage.setItem(kunciDraf, JSON.stringify({ waktu: new Date().toISOString(), data: baca() })); return true; } catch (e) { return false; } },
      hapus() { try { localStorage.removeItem(kunciDraf); } catch (e) { /* abaikan */ } }
    };
    function isiDari(d) {
      Object.keys(d).forEach((k) => { const el = f(k); if (el) el.value = d[k] || ''; });
      const r = wadah.querySelector('input[name="jk_' + uid + '"][value="' + (d.jk === 'P' ? 'P' : 'L') + '"]'); if (r) r.checked = true;
      pAyah.set(d.ayah_id || ''); pIbu.set(d.ibu_id || ''); pasangan = ids(d.pasangan_id); gambarPasangan(); foto = d.foto_url || ''; atur(); pratinjau(); ringkas();
    }
    const ada = draf.ambil();
    if (ada && ada.data) {
      const box = wadah.querySelector('.fa-draf');
      box.hidden = false;
      box.innerHTML = (K.IKON.draf || '') + '<span>Ada draf tersimpan dari ' + esc(new Date(ada.waktu).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })) + '.</span><button type="button" class="tombol kecil" data-pulihkan>Pulihkan</button><button type="button" class="tombol hantu kecil" data-buang>Buang</button>';
      box.querySelector('[data-pulihkan]').onclick = () => { isiDari(ada.data); box.hidden = true; notif('Draf dipulihkan.'); };
      box.querySelector('[data-buang]').onclick = () => { draf.hapus(); box.hidden = true; };
    }
    wadah.querySelector('[data-simpan-draf]').onclick = () => {
      if (draf.simpan()) { notif('Draf tersimpan di perangkat ini.'); wadah.querySelector('[data-info-draf]').textContent = 'Draf terakhir disimpan ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + '.'; }
      else notif('Draf tidak dapat disimpan di peramban ini.', true);
    };
    // Navigasi bagian
    wadah.querySelector('.fa-nav').addEventListener('click', (e) => { const a = e.target.closest('[data-ke-bagian]'); if (!a) return; e.preventDefault(); const s = wadah.querySelector('#' + uid + '-' + a.dataset.keBagian); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    f('nama').addEventListener('input', () => { if (!foto) pratinjau(); });
    $$('input[name="jk_' + uid + '"]', wadah).forEach((r) => r.addEventListener('change', () => { if (!foto) pratinjau(); }));
    pratinjau(); ringkas();

    return {
      baca, periksa,
      simpanDraf: () => draf.simpan(), hapusDraf: () => draf.hapus(),
      atur(k, val) { if (k === 'ayah_id') pAyah.set(val); else if (k === 'ibu_id') pIbu.set(val); else if (k === 'pasangan_id') { pasangan = ids(val); gambarPasangan(); } ringkas(); }
    };
  }

  function bedaData(lama, baru) {
    const d = {};
    URUTAN.forEach((k) => { if (String(baru[k] || '') !== String(lama[k] || '')) d[k] = baru[k]; });
    return d;
  }
  function tabelBeda(jenis, target, data) {
    const k = URUTAN.filter((x) => data[x] !== undefined && (jenis !== 'tambah' || data[x] !== ''));
    if (!k.length) return '';
    return '<table class="beda">' + k.map((x) => '<tr><td>' + LABEL[x] + '</td><td>' +
      (jenis === 'ubah' && target ? '<span class="lama">' + nilaiTampil(x, target[x]) + '</span> → ' : '') + '<span class="baru">' + nilaiTampil(x, data[x]) + '</span></td></tr>').join('') + '</table>';
  }

  // ================= Halaman Usulan Data =================
  K.HALAMAN.usulan = function (main, r) {
    if (!Sesi.token) { location.hash = '#/masuk?ke=' + encodeURIComponent(location.hash); return; }
    const admin = Sesi.admin;
    let jenis = ['tambah', 'ubah', 'hapus'].indexOf(r.q.jenis) > -1 ? r.q.jenis : 'tambah';
    let target = r.q.id || '';
    main.innerHTML = '<section class="bagian"><div class="wadah"><div class="judul-bagian"><div><span class="label-kecil">' + (admin ? 'Ubah data' : 'Usulan data') + '</span><h2>' + (admin ? 'Tambah & Perbaiki Data' : 'Usulkan Data Keluarga') + '</h2>' +
      '<p>' + (admin ? 'Sebagai admin, perubahan Anda langsung diterapkan ke silsilah.' : 'Tambahkan anggota baru atau perbaiki data. Admin keluarga akan memeriksa usulan Anda sebelum ditampilkan.') + '</p></div></div>' +
      '<div class="kisi-2" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)"><div class="kartu"><div class="pilihan-radio" id="uJenis" style="margin-bottom:16px">' +
      Object.keys(JENIS).map((j) => '<label><input type="radio" name="uj" value="' + j + '"' + (j === jenis ? ' checked' : '') + '> ' + JENIS[j] + '</label>').join('') + '</div>' +
      '<div id="uTarget" class="isian" style="margin-bottom:14px"></div><div id="uForm"></div>' +
      '<label class="isian" style="margin-top:14px"><span>' + (admin ? 'Catatan perubahan (opsional)' : 'Keterangan / sumber informasi') + '</span><textarea class="input" id="uKet" maxlength="500" placeholder="Contoh: sesuai akta kelahiran; info dari Ibu Rukiah"></textarea></label>' +
      '<div class="deret-tombol" style="margin-top:16px"><button class="tombol" id="uKirim">' + (admin ? 'Simpan perubahan' : 'Kirim usulan') + '</button></div></div>' +
      '<div class="kartu"><h3>Usulan saya</h3><div id="uSaya" class="daftar-tumpuk"><div class="kerangka" style="height:80px"></div></div></div></div></div></section>';

    let form = null;
    function gambarForm() {
      const wT = $('#uTarget'), wF = $('#uForm');
      form = null;
      if (jenis === 'tambah') {
        wT.innerHTML = '';
        const awal = {};
        const ortu = Sil.get(r.q.ortu);
        if (ortu) {
          if (ortu.jk === 'P') { awal.ibu_id = ortu.id; if (ortu.pasangan.length === 1) awal.ayah_id = ortu.pasangan[0]; }
          else { awal.ayah_id = ortu.id; if (ortu.pasangan.length === 1) awal.ibu_id = ortu.pasangan[0]; }
        }
        if (Sil.get(r.q.pasangan)) awal.pasangan_id = r.q.pasangan;
        form = formAnggota(wF, awal, '');
        return;
      }
      wT.innerHTML = '<span>' + (jenis === 'ubah' ? 'Data siapa yang ingin diperbaiki?' : 'Data siapa yang ingin dihapus?') + '</span><div id="uPilih"></div>';
      pemilih($('#uPilih'), { nilai: target, placeholder: 'Cari nama…', onUbah: (id) => { target = id; gambarIsi(); } });
      gambarIsi();
    }
    function gambarIsi() {
      const wF = $('#uForm'), p = Sil.get(target);
      form = null;
      if (!p) { wF.innerHTML = ''; return; }
      if (jenis === 'hapus') {
        wF.innerHTML = '<div class="terkunci" style="text-align:left">Usulkan penghapusan bila data ini <b>ganda</b> atau <b>keliru</b>. Jelaskan alasannya di kolom keterangan.' +
          (p.anak.length || p.anakSemua.length ? '<br><br>⚠️ Orang ini masih punya anak di silsilah; admin perlu memindahkan anaknya terlebih dahulu.' : '') + '</div>';
        return;
      }
      form = formAnggota(wF, p, p.id);
    }
    $('#uJenis').addEventListener('change', (e) => { jenis = e.target.value; gambarForm(); });
    gambarForm();

    $('#uKirim').onclick = async (e) => {
      let data = {}, t = '';
      if (jenis === 'tambah') {
        data = form.baca();
        if (data.nama.length < 2) { notif('Nama wajib diisi.', true); return; }
        if (!data.ayah_id && !data.ibu_id && !data.pasangan_id) { notif('Pilih minimal ayah, ibu, atau pasangan agar terhubung ke silsilah.', true); return; }
      } else {
        t = target;
        const p = Sil.get(t);
        if (!p) { notif('Pilih nama terlebih dahulu.', true); return; }
        if (jenis === 'ubah') {
          data = bedaData(p, form.baca());
          if (!Object.keys(data).length) { notif('Belum ada data yang diubah.', true); return; }
        } else if (!admin && !$('#uKet').value.trim()) { notif('Tuliskan alasan penghapusan di kolom keterangan.', true); return; }
        if (jenis === 'hapus' && admin && !(await konfirmasi('Hapus data?', 'Data ' + p.nama + ' akan dihapus dari silsilah.', 'Hapus', true))) return;
      }
      await sibuk(e.currentTarget, async () => {
        const res = await API.panggil('usulan.kirim', { jenis: jenis, target_id: t, data: data, keterangan: $('#uKet').value });
        if (!res.success) { notif(res.message, true); return; }
        notif(res.message);
        $('#uKet').value = '';
        if (res.data.langsung) {
          await K.muatData(true);
          if (res.data.hasil_id && jenis !== 'hapus') { location.hash = document.body.classList.contains('mode-admin') ? '#/admin/anggota' : '#/keluarga'; setTimeout(() => K.bukaProfil(res.data.hasil_id), 150); }
          return;
        }
        r.q = {}; target = ''; gambarForm(); muatSaya();
      });
    };

    async function muatSaya() {
      const res = await API.panggil('usulan.saya');
      const w = $('#uSaya'); if (!w) return;
      if (!res.success) { w.innerHTML = '<p style="color:var(--redup)">' + esc(res.message) + '</p>'; return; }
      const l = res.data.usulan;
      w.innerHTML = l.length ? l.slice(0, 30).map((u) => {
        const t = Sil.get(u.target_id);
        const nama = u.jenis === 'tambah' ? (u.data.nama || '—') : (t ? t.nama : u.target_id);
        return '<div style="border-bottom:1px solid var(--garis);padding-bottom:10px"><div class="usulan-kepala"><b>' + esc(JENIS[u.jenis]) + ': ' + esc(nama) + '</b>' + (STATUS[u.status] || '') + '</div>' +
          '<small style="color:var(--redup)">' + esc(u.tanggal) + (u.catatan_admin ? ' · Catatan admin: ' + esc(u.catatan_admin) : '') + '</small></div>';
      }).join('') : '<p style="color:var(--redup);margin:0">Belum ada usulan.</p>';
    }
    muatSaya();
  };

  // Label aksi pada log aktivitas

  // ---- Tombol aksi berikon (Ubah / Hapus / Lihat / Reset PIN) — seragam di semua tabel & daftar admin ----
  const AKSI_IKON = { ubah: ['ubah', 'Ubah'], hapus: ['hapus', 'Hapus'], lihat: ['mata', 'Lihat'], reset: ['kunciPin', 'Reset PIN'] };
  function ikonAksi(jenis, nilai, nama) {
    const m = AKSI_IKON[jenis], label = esc(m[1] + (nama ? ' — ' + nama : ''));
    if (jenis === 'lihat') return '<a class="aksi-ikon aksi-lihat" href="' + nilai + '" aria-label="' + label + '" title="' + m[1] + '">' + (K.IKON[m[0]] || '') + '</a>';
    return '<button type="button" class="aksi-ikon aksi-' + jenis + '" data-' + jenis + '="' + esc(nilai) + '" aria-label="' + label + '" title="' + m[1] + '">' + (K.IKON[m[0]] || '') + '</button>';
  }
  const grupAksi = (...x) => '<div class="aksi-ikon-grup">' + x.join('') + '</div>';

  const AKSI = {
    MASUK: ['Masuk', 'abu'], DAFTAR: ['Mendaftar', ''], GANTI_PIN: ['Ganti PIN', 'abu'], USULAN: ['Kirim usulan', ''], USULAN_LANGSUNG: ['Ubah data (admin)', 'emas'],
    PROSES_USULAN: ['Proses usulan', 'emas'], USULAN_REVISI: ['Revisi usulan', ''], ANGGOTA_TAMBAH: ['Tambah anggota', 'hijau'], ANGGOTA_UBAH: ['Ubah anggota', 'emas'], ANGGOTA_HAPUS: ['Hapus anggota', 'merah'],
    AKUN_BUAT: ['Buat akun', 'hijau'], AKUN_UBAH: ['Ubah akun', 'emas'], AKUN_RESET_PIN: ['Reset PIN', 'merah'], ARSIP_TAMBAH: ['Tambah arsip', 'hijau'], ARSIP_HAPUS: ['Hapus arsip', 'merah'],
    GALERI_TAMBAH: ['Tambah foto', 'hijau'], GALERI_HAPUS: ['Hapus foto', 'merah'], AGENDA_TAMBAH: ['Tambah agenda', 'hijau'], AGENDA_HAPUS: ['Hapus agenda', 'merah'],
    KABAR_TAMBAH: ['Terbitkan kabar', 'hijau'], KABAR_UBAH: ['Ubah kabar', 'emas'], KABAR_HAPUS: ['Hapus kabar', 'merah'], PENGATURAN: ['Ubah pengaturan', 'emas'], KEAMANAN: ['Ubah keamanan', 'merah'], OTP_KIRIM: ['Kirim kode OTP', 'abu'], FOTO_RAPIKAN: ['Bersihkan foto', 'abu'], USULAN_RUMPUN: ['Ubah di rumpun', 'hijau']
  };

  // ================= Fungsi area kerja admin (dipakai Panel Administrasi) =================

  function modalAnggota(judul, awal, targetId, simpan) {
    const k = modal('<h3>' + esc(judul) + '</h3><div id="mForm"></div><div class="modal-kaki fa-kaki" id="mKaki"></div>', { lebar: true, tanpaFokus: true });
    const f = formAnggota(k.querySelector('#mForm'), awal, targetId);
    const kaki = k.querySelector('#mKaki');
    function normal() {
      kaki.innerHTML = '<button class="tombol garis" data-tutup-modal>Batal</button><button class="tombol" id="mSimpan">' + (K.IKON.simpan || '') + 'Simpan</button>';
      kaki.querySelector('#mSimpan').onclick = () => {
        const err = f.periksa(); if (err) { notif(err, true); return; }
        const d = f.baca();
        // Dialog konfirmasi di dalam modal (formulir tetap utuh)
        kaki.innerHTML = '<div class="fa-konfirmasi" role="alertdialog" aria-live="assertive">' + (K.IKON.info || '') + '<span>Simpan data <b>' + esc(d.nama) + '</b>' + (targetId ? ' (perubahan langsung diterapkan)' : ' sebagai anggota baru') + '?</span></div><button class="tombol garis" id="mBalik">Periksa lagi</button><button class="tombol" id="mYa">' + (K.IKON.centang || '') + 'Ya, simpan</button>';
        kaki.querySelector('#mBalik').onclick = normal;
        kaki.querySelector('#mYa').onclick = (e) => sibuk(e.currentTarget, async () => {
          const ok = await simpan(d);
          if (ok) { f.hapusDraf(); tutupModal(); } else normal();
        });
        kaki.querySelector('#mYa').focus();
      };
    }
    normal();
  }

  const TAB_FN = {
    // ---------- Usulan masuk ----------
    async usulan(w, r, opsi) {
      opsi = opsi || {};
      const status = r.q.status || 'menunggu';
      const pilihan = opsi.pilihan || ['menunggu', 'disetujui', 'ditolak', 'semua'], dasar = opsi.dasar || '#/admin/usulan';
      w.innerHTML = (pilihan.length ? '<div class="deret-tombol segmen-status" style="margin-bottom:14px">' + pilihan.map((s) =>
        '<a class="tombol kecil ' + (s === status ? '' : 'garis') + '" href="' + dasar + '?status=' + s + '"' + (s === status ? ' aria-current="page"' : '') + '>' + ({ perbaikan: 'Perlu perbaikan' }[s] || s[0].toUpperCase() + s.slice(1)) + '</a>').join('') + '</div>' : '') + '<div id="kU" class="daftar-tumpuk"><div class="kerangka" style="height:120px"></div></div>';
      const res = await API.panggil('usulan.daftar', { status: status });
      const box = $('#kU'); if (!box) return;
      if (!res.success) { box.innerHTML = '<p>' + esc(res.message) + '</p>'; return; }
      const l = res.data.usulan;
      if (!l.length) { box.innerHTML = '<div class="kartu kosong">Tidak ada usulan ' + (status === 'semua' ? '' : status) + '.</div>'; return; }
      box.innerHTML = l.map((u) => {
        const t = u.jenis === 'sejarah' ? null : Sil.get(u.target_id);
        const ar = u.jenis === 'sejarah' ? (K.S.arsip || []).find((x) => x.id === u.target_id) : null;
        const judul = u.jenis === 'tambah' ? (u.data.nama || '—') : u.jenis === 'sejarah' ? (ar ? 'Arsip: ' + ar.judul : u.target_id + ' (arsip sudah tidak ada)') : (t ? Sil.sebutan(t) : u.target_id + ' (sudah tidak ada)');
        return '<div class="kartu usulan-item" data-u="' + esc(u.id) + '"><div class="usulan-kepala"><div><span class="lencana ' + (u.jenis === 'hapus' ? 'merah' : '') + '">' + JENIS[u.jenis] + '</span> <b style="color:var(--krem);margin-left:6px">' + esc(judul) + '</b></div>' + (STATUS[u.status] || '') + '</div>' +
          '<small style="color:var(--redup)">Diusulkan oleh <b>' + esc(u.nama_pengusul) + '</b> (' + esc(u.no_hp) + ') · ' + esc(u.tanggal) + '</small>' +
          (u.keterangan ? '<div style="font-size:.9rem">“' + esc(u.keterangan) + '”</div>' : '') +
          (u.jenis === 'sejarah' ? tabelSejarah(ar, u.data) : tabelBeda(u.jenis === 'hubungan' ? 'ubah' : u.jenis, t, u.data)) +
          (u.status === 'menunggu' ? '<div class="deret-tombol"><button class="tombol ok kecil" data-aksi="setuju">Setujui</button>' + (u.jenis === 'tambah' || u.jenis === 'ubah' ? '<button class="tombol garis kecil" data-aksi="periksa">Periksa & ubah dulu</button>' : '') + '<button class="tombol garis kecil" data-aksi="perbaikan">Minta perbaikan</button><button class="tombol bahaya kecil" data-aksi="tolak">Tolak</button></div>'
            : u.status === 'perbaikan' ? '<div class="catatan-perbaikan"><b>Menunggu perbaikan dari pengusul.</b> Catatan Anda: ' + esc(u.catatan_admin) + '<small>Diminta oleh ' + esc(u.diproses_oleh) + ' · ' + esc(u.diproses_tgl) + '</small></div><div class="deret-tombol"><button class="tombol ok kecil" data-aksi="setuju">Setujui apa adanya</button><button class="tombol bahaya kecil" data-aksi="tolak">Tolak</button></div>'
            : '<small style="color:var(--redup)">Diproses oleh ' + esc(u.diproses_oleh) + ' · ' + esc(u.diproses_tgl) + (u.catatan_admin ? ' · ' + esc(u.catatan_admin) : '') + '</small>') + '</div>';
      }).join('');
      const selesai = async (msg) => { notif(msg); K.hitungLencanaAdmin(); await K.muatData(true, true); };
      box.onclick = async (e) => {
        const b = e.target.closest('[data-aksi]'); if (!b) return;
        const u = l.find((x) => x.id === b.closest('[data-u]').dataset.u), aksi = b.dataset.aksi;
        if (aksi === 'setuju') {
          await sibuk(b, async () => { const res = await API.panggil('usulan.proses', { id: u.id, keputusan: 'setuju' }); if (!res.success) return notif(res.message, true); await selesai(res.message); });
        } else if (aksi === 'perbaikan') {
          const k = modal('<h3>Minta perbaikan usulan</h3><p style="color:var(--redup)">Usulan dikembalikan ke ' + esc(u.nama_pengusul) + ' untuk dilengkapi. Ia akan melihat catatan ini di halaman Usulan Data.</p><label class="isian"><span>Apa yang perlu diperbaiki? <b style="color:var(--merah)">*</b></span><textarea class="input" id="mPerbaikan" maxlength="500" placeholder="Contoh: mohon sertakan tahun lahir dan sumber informasinya"></textarea></label><div class="modal-kaki"><button class="tombol garis" data-tutup-modal>Batal</button><button class="tombol" id="mKirimPerbaikan">Kirim permintaan</button></div>');
          k.querySelector('#mKirimPerbaikan').onclick = (ev) => sibuk(ev.currentTarget, async () => {
            const catatan = k.querySelector('#mPerbaikan').value.trim();
            if (catatan.length < 5) { notif('Tuliskan apa yang perlu diperbaiki.', true); return; }
            const res = await API.panggil('usulan.proses', { id: u.id, keputusan: 'perbaikan', catatan: catatan });
            if (!res.success) return notif(res.message, true);
            tutupModal(); await selesai(res.message);
          });
        } else if (aksi === 'tolak') {
          const k = modal('<h3>Tolak usulan</h3><label class="isian"><span>Alasan (akan terlihat oleh pengusul)</span><textarea class="input" id="mAlasan" maxlength="500"></textarea></label><div class="modal-kaki"><button class="tombol garis" data-tutup-modal>Batal</button><button class="tombol bahaya" id="mTolak">Tolak usulan</button></div>');
          k.querySelector('#mTolak').onclick = (ev) => sibuk(ev.currentTarget, async () => {
            const res = await API.panggil('usulan.proses', { id: u.id, keputusan: 'tolak', catatan: k.querySelector('#mAlasan').value });
            if (!res.success) return notif(res.message, true);
            tutupModal(); await selesai(res.message);
          });
        } else {
          const t = Sil.get(u.target_id);
          const awal = u.jenis === 'ubah' && t ? Object.assign({}, t, u.data) : u.data;
          modalAnggota('Periksa usulan: ' + (awal.nama || ''), awal, u.jenis === 'ubah' ? u.target_id : '', async (d) => {
            const res = await API.panggil('usulan.proses', { id: u.id, keputusan: 'setuju', data: d });
            if (!res.success) { notif(res.message, true); return false; }
            await selesai(res.message); return true;
          });
        }
      };
    },

    // ---------- Anggota ----------
    anggota(w) {
      const maksGen = Sil.daftar.reduce((m, p) => Math.max(m, p.gen || 0), 0);
      w.innerHTML = '<div class="deret-tombol saringan-admin" style="margin-bottom:14px;justify-content:space-between"><div class="deret-tombol" style="flex:1"><input class="input" id="kCari" type="search" placeholder="Cari nama, panggilan, atau ID…" style="max-width:320px" aria-label="Cari anggota">' +
        '<select class="input" id="kGen" style="max-width:200px;min-width:180px" aria-label="Saring generasi"><option value="">Semua generasi</option>' + Array.from({ length: maksGen }, (_, i) => '<option value="' + (i + 1) + '">Generasi ' + (i + 1) + '</option>').join('') + '<option value="0">Belum terhubung</option></select>' +
        '<select class="input" id="kStatus" style="max-width:200px;min-width:170px" aria-label="Saring status"><option value="">Semua status</option><option value="hidup">Masih hidup</option><option value="wafat">Wafat</option></select></div><button class="tombol" id="kTambah">+ Tambah anggota</button></div>' +
        '<div class="tabel-wadah"><table class="tabel"><thead><tr><th>ID</th><th>Nama</th><th>Gen</th><th>Status</th><th>Orang tua</th><th>Pasangan</th><th class="sel-aksi">Aksi</th></tr></thead><tbody id="kBaris"></tbody></table></div><p class="info-jumlah" id="kInfo" style="margin-top:10px"></p>';
      function tampil() {
        const q = $('#kCari').value.toLowerCase().trim(), gen = $('#kGen').value, st = $('#kStatus').value;
        const l = Sil.daftar.filter((p) => (!q || (p.nama + ' ' + p.id + ' ' + (p.panggilan || '')).toLowerCase().indexOf(q) > -1) &&
          (gen === '' || String(p.gen || 0) === gen) && (!st || (st === 'wafat') === !!p.wafat))
          .sort((a, b) => (a.gen || 99) - (b.gen || 99) || a.id.localeCompare(b.id));
        $('#kBaris').innerHTML = l.map((p) => '<tr><td style="color:var(--redup)">' + esc(p.id) + '</td><td><b style="color:var(--krem);cursor:pointer" data-lihat="' + esc(p.id) + '">' + esc(p.nama) + '</b></td><td>' + (p.gen || '—') + (p.menantu ? ' <small style="color:var(--redup)">(pasangan)</small>' : '') + '</td><td>' + (p.wafat ? '<span class="lencana abu">Wafat</span>' : '<span class="lencana hijau">Hidup</span>') + '</td>' +
          '<td>' + esc(Sil.orangTua(p).map((o) => o.nama).join(' & ') || '—') + '</td><td>' + esc(Sil.pasanganDari(p).map((o) => o.nama).join(', ') || '—') + '</td>' +
          '<td class="sel-aksi">' + grupAksi(ikonAksi('ubah', p.id, p.nama), ikonAksi('hapus', p.id, p.nama)) + '</td></tr>').join('');
        $('#kInfo').textContent = l.length ? '' : 'Tidak ada anggota yang cocok dengan saringan.';
      }
      $('#kCari').addEventListener('input', tampil); $('#kGen').addEventListener('change', tampil); $('#kStatus').addEventListener('change', tampil); tampil();
      $('#kTambah').onclick = () => modalAnggota('Tambah anggota', {}, '', async (d) => {
        if (!d.ayah_id && !d.ibu_id && !d.pasangan_id && Sil.daftar.length) { notif('Pilih minimal ayah, ibu, atau pasangan.', true); return false; }
        const res = await API.panggil('anggota.simpan', { data: d });
        if (!res.success) { notif(res.message, true); return false; }
        notif(res.message); await K.muatData(true); return true;
      });
      $('#kBaris').onclick = async (e) => {
        const u = e.target.closest('[data-ubah]'), h = e.target.closest('[data-hapus]'), l = e.target.closest('[data-lihat]');
        if (l) K.bukaProfil(l.dataset.lihat);
        if (u) {
          const p = Sil.get(u.dataset.ubah);
          modalAnggota('Ubah: ' + p.nama, p, p.id, async (d) => {
            const res = await API.panggil('anggota.simpan', { id: p.id, data: d });
            if (!res.success) { notif(res.message, true); return false; }
            notif(res.message); await K.muatData(true); return true;
          });
        }
        if (h) {
          const p = Sil.get(h.dataset.hapus);
          if (!(await konfirmasi('Hapus ' + p.nama + '?', 'Data ini akan dihapus permanen dari silsilah. Hubungan pasangan juga dilepas.', 'Hapus', true))) return;
          const res = await API.panggil('anggota.hapus', { id: p.id });
          notif(res.message, !res.success); if (res.success) await K.muatData(true);
        }
      };
    },

    // ---------- Akun ----------
    async akun(w, opsi) {
      opsi = opsi || {};
      w.innerHTML = '<div class="kerangka" style="height:140px"></div>';
      const res = await API.panggil('akun.daftar');
      if (!res.success) { w.innerHTML = '<p>' + esc(res.message) + '</p>'; return; }
      const l = res.data.akun;
      if (opsi.setelah) opsi.setelah(l);
      const tunggu = l.filter((a) => a.status === 'menunggu');
      const namaAnggota = (id) => { const p = Sil.get(id); return p ? esc(p.nama) : '<span style="color:var(--redup)">—</span>'; };
      w.innerHTML = (tunggu.length ? '<h3>Menunggu persetujuan (' + tunggu.length + ')</h3><div class="daftar-tumpuk" style="margin-bottom:26px">' + tunggu.map((a) =>
        '<div class="kartu usulan-item"><div class="usulan-kepala"><div><b style="color:var(--krem)">' + esc(a.nama) + '</b> · ' + esc(a.no_hp) + '</div><small style="color:var(--redup)">Mendaftar ' + esc(a.dibuat) + '</small></div>' +
        (a.keterangan ? '<div style="font-size:.9rem">“' + esc(a.keterangan) + '”</div>' : '') + '<small style="color:var(--redup)">Nama di silsilah: ' + namaAnggota(a.anggota_id) + '</small>' +
        '<div class="deret-tombol"><button class="tombol ok kecil" data-terima="' + esc(a.no_hp) + '">Terima</button><button class="tombol garis kecil" data-ubah="' + esc(a.no_hp) + '">Periksa & hubungkan</button><button class="tombol bahaya kecil" data-tolak="' + esc(a.no_hp) + '">Tolak</button></div></div>').join('') + '</div>' : '') +
        '<div class="deret-tombol" style="justify-content:space-between;margin-bottom:12px"><h3 style="margin:0">Semua akun</h3><button class="tombol" id="aTambah">+ Buat akun</button></div>' +
        '<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Nama</th><th>Nomor HP</th><th>Peran</th><th>Status</th><th>Nama di silsilah</th><th>Masuk terakhir</th><th class="sel-aksi">Aksi</th></tr></thead><tbody>' +
        l.map((a) => '<tr><td><b style="color:var(--krem)">' + esc(a.nama) + '</b></td><td>' + esc(a.no_hp) + '</td><td>' + (a.peran === 'admin' ? '<span class="lencana emas">Admin</span>' : 'Anggota') + '</td><td>' +
          ({ aktif: '<span class="lencana hijau">Aktif</span>', menunggu: '<span class="lencana emas">Menunggu</span>', nonaktif: '<span class="lencana abu">Nonaktif</span>' }[a.status] || esc(a.status)) + '</td><td>' + namaAnggota(a.anggota_id) + '</td><td style="color:var(--redup)">' + esc(a.login_terakhir || '—') + '</td>' +
          '<td class="sel-aksi">' + grupAksi(ikonAksi('ubah', a.no_hp, a.nama), ikonAksi('reset', a.no_hp, a.nama)) + '</td></tr>').join('') + '</tbody></table></div>';

      const muatUlang = () => { K.hitungLencanaAdmin(); TAB_FN.akun(w, opsi); };
      function tampilPin(a, pin, judul) {
        const pesan = encodeURIComponent('Assalamualaikum ' + a.nama + '. Akun Anda di situs silsilah KIEM sudah aktif.\nMasuk dengan nomor HP ini dan PIN: ' + pin + '\nSilakan ganti PIN setelah masuk (menu Akun Saya).\n' + location.origin + location.pathname);
        const hp = String(a.no_hp).replace(/\D/g, '').replace(/^0/, '62');
        modal('<h3>' + esc(judul) + '</h3><p>Sampaikan PIN ini kepada <b>' + esc(a.nama) + '</b>. PIN hanya ditampilkan sekali.</p><div class="kotak-pin"><b>' + esc(pin) + '</b></div>' +
          '<div class="modal-kaki"><a class="tombol garis" target="_blank" rel="noopener" href="https://wa.me/' + hp + '?text=' + pesan + '">Kirim lewat WhatsApp</a><button class="tombol" data-tutup-modal>Selesai</button></div>', { tanpaFokus: true });
      }
      function formAkun(a, baru) {
        const k = modal('<h3>' + (baru ? 'Buat akun baru' : 'Ubah akun') + '</h3><div class="form">' +
          '<label class="isian"><span>Nama</span><input class="input" id="aNama" value="' + esc(a.nama || '') + '"></label>' +
          '<label class="isian"><span>Nomor HP</span><input class="input" id="aHp" type="tel" value="' + esc(a.no_hp || '') + '"' + (baru ? '' : ' disabled') + '></label>' +
          '<div class="form-2"><label class="isian"><span>Peran</span><select class="input" id="aPeran"><option value="anggota">Anggota</option><option value="admin"' + (a.peran === 'admin' ? ' selected' : '') + '>Admin</option></select></label>' +
          '<label class="isian"><span>Status</span><select class="input" id="aStatus">' + ['aktif', 'menunggu', 'nonaktif'].map((s) => '<option value="' + s + '"' + ((a.status || 'aktif') === s ? ' selected' : '') + '>' + s[0].toUpperCase() + s.slice(1) + '</option>').join('') + '</select></label></div>' +
          '<div class="isian"><span>Nama di silsilah</span><div id="aAnggota"></div><small>Hubungkan akun ke data orangnya agar bisa membuka "Data saya".</small></div>' +
          '<label class="isian"><span>Keterangan</span><input class="input" id="aKet" value="' + esc(a.keterangan || '') + '"></label></div>' +
          '<div class="modal-kaki"><button class="tombol garis" data-tutup-modal>Batal</button><button class="tombol" id="aSimpan">Simpan</button></div>');
        const pA = pemilih(k.querySelector('#aAnggota'), { nilai: a.anggota_id, placeholder: 'Cari nama…' });
        k.querySelector('#aSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
          const d = { baru: !!baru, nama: k.querySelector('#aNama').value, no_hp: baru ? k.querySelector('#aHp').value : a.no_hp, peran: k.querySelector('#aPeran').value, status: k.querySelector('#aStatus').value, anggota_id: pA.get(), keterangan: k.querySelector('#aKet').value };
          const res = await API.panggil('akun.simpan', d);
          if (!res.success) return notif(res.message, true);
          notif(res.message);
          if (res.data.pin) tampilPin(d, res.data.pin, 'Akun dibuat'); else tutupModal();
          muatUlang();
        });
      }
      $('#aTambah').onclick = () => formAkun({ status: 'aktif', peran: 'anggota' }, true);
      w.onclick = async (e) => {
        const b = e.target.closest('[data-terima],[data-tolak],[data-ubah],[data-reset]'); if (!b) return;
        const hp = b.dataset.terima || b.dataset.tolak || b.dataset.ubah || b.dataset.reset;
        const a = l.find((x) => x.no_hp === hp);
        if (b.dataset.ubah) return formAkun(a, false);
        if (b.dataset.reset) {
          if (!(await konfirmasi('Buat PIN baru?', 'PIN lama ' + a.nama + ' tidak berlaku lagi dan ia akan keluar dari semua perangkat.', 'Buat PIN baru'))) return;
          const res = await API.panggil('akun.resetPin', { no_hp: hp });
          if (!res.success) return notif(res.message, true);
          return tampilPin(a, res.data.pin, 'PIN baru');
        }
        await sibuk(b, async () => {
          const res = await API.panggil('akun.simpan', { no_hp: hp, peran: a.peran, status: b.dataset.terima ? 'aktif' : 'nonaktif', anggota_id: a.anggota_id });
          notif(b.dataset.terima && res.success ? 'Akun ' + a.nama + ' diterima. Ia sekarang bisa masuk dengan PIN yang dibuatnya.' : res.message, !res.success);
          if (res.success) muatUlang();
        });
      };
    },

    // ---------- Arsip ----------
    arsip(w) {
      const l = K.S.arsip;
      w.innerHTML = '<div class="deret-tombol" style="justify-content:flex-end;margin-bottom:14px"><button class="tombol" id="rTambah">+ Tambah arsip</button></div><div class="daftar-tumpuk">' +
        (l.length ? l.map((a) => '<div class="kartu usulan-kepala"><div><span class="label-kecil">' + esc([a.kategori, a.tahun].filter(Boolean).join(' · ')) + (a.tampil === 'tidak' ? ' · disembunyikan' : '') + '</span><h3 style="margin:0">' + esc(a.judul) + '</h3></div>' + grupAksi(ikonAksi('lihat', '#/arsip/' + encodeURIComponent(a.id), a.judul), ikonAksi('ubah', a.id, a.judul), ikonAksi('hapus', a.id, a.judul)) + '</div>').join('') : '<div class="kartu kosong">Belum ada arsip.</div>') + '</div>' +
        '<p class="info-jumlah" style="margin-top:12px">Arsip yang disetel "Sembunyikan" hanya terlihat oleh admin di daftar ini.</p>';
      function form(a) {
        a = a || {};
        const k = modal('<h3>' + (a.id ? 'Ubah arsip' : 'Tambah arsip') + '</h3><div class="form">' +
          '<label class="isian"><span>Judul *</span><input class="input" id="rJudul" value="' + esc(a.judul || '') + '"></label>' +
          '<div class="form-2"><label class="isian"><span>Tahun / masa</span><input class="input" id="rTahun" value="' + esc(a.tahun || '') + '" placeholder="Contoh: 1950-an"></label><label class="isian"><span>Kategori</span><input class="input" id="rKat" value="' + esc(a.kategori || '') + '" placeholder="Sejarah, Tempat, Pertemuan…"></label></div>' +
          '<div class="form-2"><label class="isian"><span>Urutan tampil</span><input class="input" id="rUrut" type="number" value="' + esc(a.urutan || '') + '"></label><label class="isian"><span>Tampilkan</span><select class="input" id="rTampil"><option value="ya">Tampilkan</option><option value="tidak"' + (a.tampil === 'tidak' ? ' selected' : '') + '>Sembunyikan</option></select></label></div>' +
          '<div class="isian"><span>Gambar sampul</span><div class="deret-tombol"><input class="input" id="rGbr" value="' + esc(a.gambar_url || '') + '" placeholder="https://… (atau unggah)" style="flex:1;min-width:200px"><label class="tombol garis kecil" style="cursor:pointer">Unggah<input type="file" accept="image/*" id="rFile" hidden></label></div></div>' +
          '<label class="isian"><span>Isi tulisan</span><textarea class="input" id="rIsi" style="min-height:220px">' + esc(a.isi || '') + '</textarea></label></div>' +
          '<div class="modal-kaki"><button class="tombol garis" data-tutup-modal>Batal</button><button class="tombol" id="rSimpan">Simpan</button></div>', { lebar: true });
        k.querySelector('#rFile').onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          try { k.querySelector('#rGbr').value = await unggahFoto(f, 1400); notif('Gambar terunggah.'); } catch (x) { notif(x.message, true); }
        };
        k.querySelector('#rSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
          const res = await API.panggil('arsip.simpan', { id: a.id || '', judul: k.querySelector('#rJudul').value, tahun: k.querySelector('#rTahun').value, kategori: k.querySelector('#rKat').value, urutan: k.querySelector('#rUrut').value, tampil: k.querySelector('#rTampil').value, gambar_url: k.querySelector('#rGbr').value, isi: k.querySelector('#rIsi').value });
          if (!res.success) return notif(res.message, true);
          notif(res.message); tutupModal(); await K.muatData(true);
        });
      }
      $('#rTambah').onclick = () => form();
      w.onclick = async (e) => {
        const u = e.target.closest('[data-ubah]'), h = e.target.closest('[data-hapus]');
        if (u) form(l.find((x) => x.id === u.dataset.ubah));
        if (h) {
          const a = l.find((x) => x.id === h.dataset.hapus);
          if (!(await konfirmasi('Hapus arsip?', '"' + a.judul + '" akan dihapus.', 'Hapus', true))) return;
          const res = await API.panggil('arsip.hapus', { id: a.id }); notif(res.message, !res.success); if (res.success) await K.muatData(true);
        }
      };
    },

    // ---------- Galeri ----------
    galeri(w) {
      const l = K.S.galeri.slice().sort((a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999));
      w.innerHTML = '<div class="deret-tombol" style="justify-content:space-between;margin-bottom:14px"><p class="info-jumlah" style="margin:0">Foto "Pilihan utama" tampil lebih dulu di Beranda. Foto "Khusus keluarga" hanya terlihat setelah masuk.</p><button class="tombol" id="fTambah">+ Tambah foto</button></div>' +
        (l.length ? '<div class="kisi-foto">' + l.map((x) => '<div class="kartu" style="padding:0;overflow:hidden"><div style="aspect-ratio:16/9">' + (x.gambar_url ? '<img src="' + esc(x.gambar_url) + '" alt="" style="width:100%;height:100%;object-fit:cover" loading="lazy" referrerpolicy="no-referrer">' : KartuBeranda.fotoKosong('Belum ada foto')) + '</div><div style="padding:14px;display:grid;gap:8px"><b style="color:var(--krem)">' + esc(x.judul) + '</b>' +
          '<div class="deret-tombol">' + (x.unggulan === 'ya' ? '<span class="lencana emas">Pilihan utama</span>' : '') + '<span class="lencana ' + (x.akses === 'publik' ? 'hijau' : 'abu') + '">' + (x.akses === 'publik' ? 'Publik' : 'Khusus keluarga') + '</span>' + (x.tampil === 'tidak' ? '<span class="lencana merah">Disembunyikan</span>' : '') + '</div>' +
          grupAksi(ikonAksi('ubah', x.id, x.judul || x.nama || ''), ikonAksi('hapus', x.id, x.judul || x.nama || '')) + '</div></div>').join('') + '</div>'
          : '<div class="kartu kosong">Belum ada foto di galeri.</div>');
      function form(x) {
        x = x || { akses: 'keluarga', tampil: 'ya', unggulan: 'tidak' };
        const k = modal('<h3>' + (x.id ? 'Ubah foto' : 'Tambah foto') + '</h3><div class="form">' +
          '<div class="isian"><span>Foto *</span><div id="fPrat" style="margin-bottom:8px"></div><div class="deret-tombol"><label class="tombol garis kecil" style="cursor:pointer">' + (x.gambar_url ? 'Ganti foto' : 'Unggah foto') + '<input type="file" accept="image/*" id="fFile" hidden></label><input class="input" id="fUrl" value="' + esc(x.gambar_url || '') + '" placeholder="atau tempel tautan https://…" style="flex:1;min-width:200px"></div></div>' +
          '<label class="isian"><span>Judul kegiatan *</span><input class="input" id="fJudul" value="' + esc(x.judul || '') + '" placeholder="Contoh: Pertemuan Bulanan"></label>' +
          '<div class="form-2"><label class="isian"><span>Lokasi</span><input class="input" id="fLokasi" value="' + esc(x.lokasi || '') + '" placeholder="Contoh: Kediaman Tante Nur"></label><label class="isian"><span>Tanggal</span><input class="input" id="fTgl" type="date" value="' + esc(x.tanggal || '') + '"></label></div>' +
          '<label class="isian"><span>Keterangan</span><textarea class="input" id="fKet">' + esc(x.keterangan || '') + '</textarea></label>' +
          '<div class="form-2"><label class="isian"><span>Siapa yang boleh melihat</span><select class="input" id="fAkses"><option value="keluarga">Khusus keluarga (wajib masuk)</option><option value="publik"' + (x.akses === 'publik' ? ' selected' : '') + '>Semua pengunjung</option></select></label>' +
          '<label class="isian"><span>Tampilkan di Beranda</span><select class="input" id="fUnggul"><option value="tidak">Biasa</option><option value="ya"' + (x.unggulan === 'ya' ? ' selected' : '') + '>Pilihan utama (tampil lebih dulu)</option></select></label></div>' +
          '<div class="form-2"><label class="isian"><span>Urutan</span><input class="input" id="fUrut" type="number" value="' + esc(x.urutan || '') + '"></label><label class="isian"><span>Status</span><select class="input" id="fTampil"><option value="ya">Tampilkan</option><option value="tidak"' + (x.tampil === 'tidak' ? ' selected' : '') + '>Sembunyikan</option></select></label></div>' +
          '<p class="info-jumlah" style="margin:0">Unggah foto kegiatan hanya dengan izin keluarga yang ada di foto, terutama untuk foto yang dibuka ke semua pengunjung.</p></div>' +
          '<div class="modal-kaki"><button class="tombol garis" data-tutup-modal>Batal</button><button class="tombol" id="fSimpan">Simpan</button></div>', { lebar: true, tanpaFokus: true });
        const prat = () => { const u = k.querySelector('#fUrl').value; k.querySelector('#fPrat').innerHTML = u ? '<img src="' + esc(u) + '" alt="" style="max-height:200px;border-radius:14px" referrerpolicy="no-referrer">' : ''; };
        prat(); k.querySelector('#fUrl').addEventListener('change', prat);
        k.querySelector('#fFile').onchange = async (e) => {
          const f = e.target.files[0]; if (!f) return;
          const lbl = e.target.closest('label'); lbl.firstChild.textContent = 'Mengunggah…';
          try { k.querySelector('#fUrl').value = await unggahFoto(f, 1600); prat(); notif('Foto terunggah.'); } catch (x2) { notif(x2.message, true); }
          lbl.firstChild.textContent = 'Ganti foto';
        };
        k.querySelector('#fSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
          const res = await API.panggil('galeri.simpan', { id: x.id || '', gambar_url: k.querySelector('#fUrl').value.trim(), judul: k.querySelector('#fJudul').value, lokasi: k.querySelector('#fLokasi').value, tanggal: k.querySelector('#fTgl').value, keterangan: k.querySelector('#fKet').value, akses: k.querySelector('#fAkses').value, unggulan: k.querySelector('#fUnggul').value, urutan: k.querySelector('#fUrut').value, tampil: k.querySelector('#fTampil').value });
          if (!res.success) return notif(res.message, true);
          notif(res.message); tutupModal(); await K.muatData(true, true);
        });
      }
      $('#fTambah').onclick = () => form();
      w.onclick = async (e) => {
        const u = e.target.closest('[data-ubah]'), h = e.target.closest('[data-hapus]');
        if (u) form(l.find((x) => x.id === u.dataset.ubah));
        if (h) {
          const x = l.find((y) => y.id === h.dataset.hapus);
          if (!(await konfirmasi('Hapus foto?', '"' + x.judul + '" akan dihapus dari galeri. Berkas fotonya tetap tersimpan di Google Drive.', 'Hapus', true))) return;
          const res = await API.panggil('galeri.hapus', { id: x.id }); notif(res.message, !res.success); if (res.success) await K.muatData(true, true);
        }
      };
    },

    // ---------- Agenda ----------
    agenda(w) {
      const l = K.S.agenda.slice().sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
      const kini = (() => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })();
      w.innerHTML = '<div class="deret-tombol" style="justify-content:space-between;margin-bottom:14px"><p class="info-jumlah" style="margin:0">Agenda terdekat tampil di Beranda. Anggota yang sudah masuk bisa mengonfirmasi kehadiran.</p><button class="tombol" id="aTambahAg">+ Tambah agenda</button></div>' +
        (l.length ? '<div class="daftar-tumpuk">' + l.map((a) => '<div class="kartu usulan-item"><div class="usulan-kepala"><div><span class="lencana merah">' + esc(a.jenis) + '</span> <b style="color:var(--krem);margin-left:6px">' + esc(a.judul) + '</b></div>' +
          '<div class="deret-tombol">' + (a.tanggal < kini ? '<span class="lencana abu">Sudah lewat</span>' : '<span class="lencana hijau">Akan datang</span>') + (a.tampil === 'tidak' ? '<span class="lencana merah">Disembunyikan</span>' : '') + (a.akses === 'keluarga' ? '<span class="lencana abu">Khusus keluarga</span>' : '') + '</div></div>' +
          '<small style="color:var(--redup)">' + esc(KartuBeranda.tglPanjang(a.tanggal)) + (a.jam ? ' · ' + esc(a.jam) : '') + (a.lokasi ? ' · ' + esc(a.lokasi) : '') + '</small>' +
          '<div style="font-size:.92rem"><b style="color:var(--emas-muda)">' + (a.hadir || 0) + ' kerabat hadir</b>' + (a.daftar_hadir && a.daftar_hadir.length ? ': ' + esc(a.daftar_hadir.join(', ')) : '') + '</div>' +
          grupAksi(ikonAksi('ubah', a.id, a.judul || a.nama || ''), ikonAksi('hapus', a.id, a.judul || a.nama || '')) + '</div>').join('') + '</div>'
          : '<div class="kartu kosong">Belum ada agenda.</div>');
      function form(a) {
        a = a || { jenis: 'Agenda Keluarga', akses: 'publik', tampil: 'ya' };
        const k = modal('<h3>' + (a.id ? 'Ubah agenda' : 'Tambah agenda') + '</h3><div class="form">' +
          '<div class="form-2"><label class="isian"><span>Jenis</span><input class="input" id="jJenis" list="jenisAgenda" value="' + esc(a.jenis || '') + '"><datalist id="jenisAgenda"><option>Agenda Keluarga</option><option>Haul</option><option>Arisan</option><option>Halalbihalal</option><option>Tahlilan</option><option>Syukuran</option></datalist></label>' +
          '<label class="isian"><span>Judul *</span><input class="input" id="jJudul" value="' + esc(a.judul || '') + '" placeholder="Contoh: Pertemuan Keluarga"></label></div>' +
          '<div class="form-2"><label class="isian"><span>Tanggal *</span><input class="input" id="jTgl" type="date" value="' + esc(a.tanggal || '') + '"></label><label class="isian"><span>Waktu</span><input class="input" id="jJam" value="' + esc(a.jam || '') + '" placeholder="13.00 – selesai"></label></div>' +
          '<label class="isian"><span>Lokasi</span><input class="input" id="jLokasi" value="' + esc(a.lokasi || '') + '" placeholder="Alamat atau nama tempat"></label>' +
          '<label class="isian"><span>Tautan Google Maps (opsional)</span><input class="input" id="jMaps" value="' + esc(a.maps_url || '') + '" placeholder="https://maps.app.goo.gl/…"></label>' +
          '<label class="isian"><span>Rincian acara</span><textarea class="input" id="jIsi" style="min-height:130px">' + esc(a.isi || '') + '</textarea></label>' +
          '<div class="form-2"><label class="isian"><span>Siapa yang boleh melihat</span><select class="input" id="jAkses"><option value="publik">Semua pengunjung</option><option value="keluarga"' + (a.akses === 'keluarga' ? ' selected' : '') + '>Khusus keluarga</option></select></label><label class="isian"><span>Status</span><select class="input" id="jTampil"><option value="ya">Tampilkan</option><option value="tidak"' + (a.tampil === 'tidak' ? ' selected' : '') + '>Sembunyikan</option></select></label></div></div>' +
          '<div class="modal-kaki"><button class="tombol garis" data-tutup-modal>Batal</button><button class="tombol" id="jSimpan">Simpan</button></div>', { lebar: true });
        k.querySelector('#jSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
          const res = await API.panggil('agenda.simpan', { id: a.id || '', jenis: k.querySelector('#jJenis').value, judul: k.querySelector('#jJudul').value, tanggal: k.querySelector('#jTgl').value, jam: k.querySelector('#jJam').value, lokasi: k.querySelector('#jLokasi').value, maps_url: k.querySelector('#jMaps').value, isi: k.querySelector('#jIsi').value, akses: k.querySelector('#jAkses').value, tampil: k.querySelector('#jTampil').value });
          if (!res.success) return notif(res.message, true);
          notif(res.message); tutupModal(); await K.muatData(true, true);
        });
      }
      $('#aTambahAg').onclick = () => form();
      w.onclick = async (e) => {
        const u = e.target.closest('[data-ubah]'), h = e.target.closest('[data-hapus]');
        if (u) form(l.find((x) => x.id === u.dataset.ubah));
        if (h) {
          const a = l.find((x) => x.id === h.dataset.hapus);
          if (!(await konfirmasi('Hapus agenda?', '"' + a.judul + '" dan seluruh konfirmasi kehadirannya akan dihapus.', 'Hapus', true))) return;
          const res = await API.panggil('agenda.hapus', { id: a.id }); notif(res.message, !res.success); if (res.success) await K.muatData(true, true);
        }
      };
    },

    // ---------- Kabar ----------
    kabar(w) {
      const l = K.S.kabar.slice();
      const JENIS_K = ['Kelahiran', 'Pernikahan', 'Berita Duka', 'Kabar Gembira', 'Pengumuman'];
      w.innerHTML = '<div class="deret-tombol" style="justify-content:space-between;margin-bottom:14px"><p class="info-jumlah" style="margin:0">Tiga kabar terbaru tampil di Beranda. Semua kabar ada di halaman Kabar Keluarga.</p><button class="tombol" id="kbTambah">+ Tulis kabar</button></div>' +
        (l.length ? '<div class="daftar-tumpuk">' + l.map((x) => '<div class="kartu usulan-item"><div class="usulan-kepala"><div><span class="lencana emas">' + esc(x.jenis) + '</span> <b style="color:var(--krem);margin-left:6px">' + esc(x.judul) + '</b></div>' +
          '<div class="deret-tombol"><span class="lencana ' + (x.akses === 'publik' ? 'hijau' : 'abu') + '">' + (x.akses === 'publik' ? 'Publik' : 'Khusus keluarga') + '</span>' + (x.tampil === 'tidak' ? '<span class="lencana merah">Disembunyikan</span>' : '') + '</div></div>' +
          '<small style="color:var(--redup)">' + esc(tanggal(x.tanggal)) + ' · oleh ' + esc(x.dibuat_oleh || '-') + '</small>' + (x.isi ? '<div style="font-size:.94rem;color:var(--teks);white-space:pre-line">' + esc(x.isi.length > 220 ? x.isi.slice(0, 220) + '…' : x.isi) + '</div>' : '') +
          grupAksi(ikonAksi('ubah', x.id, x.judul || x.nama || ''), ikonAksi('hapus', x.id, x.judul || x.nama || '')) + '</div>').join('') + '</div>'
          : '<div class="kartu kosong">Belum ada kabar. Tulis kabar kelahiran, pernikahan, atau berita duka di sini.</div>');
      function form(x) {
        x = x || { jenis: 'Pengumuman', akses: 'keluarga', tampil: 'ya' };
        let terkait = String(x.anggota_id || '').split(',').map((v) => v.trim()).filter(Boolean);
        const k = modal('<h3>' + (x.id ? 'Ubah kabar' : 'Tulis kabar') + '</h3><div class="form">' +
          '<div class="isian"><span>Jenis kabar</span><div class="pilihan-radio">' + JENIS_K.map((j) => '<label><input type="radio" name="kbJenis" value="' + j + '"' + (x.jenis === j ? ' checked' : '') + '> ' + j + '</label>').join('') + '</div></div>' +
          '<label class="isian"><span>Judul *</span><input class="input" id="kbJudul" value="' + esc(x.judul || '') + '" placeholder="Contoh: Telah lahir putra pertama…"></label>' +
          '<label class="isian"><span>Isi kabar</span><textarea class="input" id="kbIsi" style="min-height:140px">' + esc(x.isi || '') + '</textarea></label>' +
          '<div class="form-2"><label class="isian"><span>Tanggal</span><input class="input" id="kbTgl" type="date" value="' + esc(x.tanggal || '') + '"><small>Kosongkan untuk hari ini.</small></label>' +
          '<label class="isian"><span>Siapa yang boleh melihat</span><select class="input" id="kbAkses"><option value="keluarga">Khusus keluarga</option><option value="publik"' + (x.akses === 'publik' ? ' selected' : '') + '>Semua pengunjung</option></select></label></div>' +
          '<div class="isian"><span>Anggota keluarga terkait (opsional)</span><div class="daftar-kerabat" id="kbTerkait" style="margin-bottom:6px"></div><div id="kbPilih"></div></div>' +
          '<div class="isian"><span>Foto (opsional)</span><div class="deret-tombol"><input class="input" id="kbGbr" value="' + esc(x.gambar_url || '') + '" placeholder="https://… (atau unggah)" style="flex:1;min-width:200px"><label class="tombol garis kecil" style="cursor:pointer">Unggah<input type="file" accept="image/*" id="kbFile" hidden></label></div></div>' +
          '<label class="isian"><span>Status</span><select class="input" id="kbTampil"><option value="ya">Tampilkan</option><option value="tidak"' + (x.tampil === 'tidak' ? ' selected' : '') + '>Sembunyikan</option></select></label></div>' +
          '<div class="modal-kaki"><button class="tombol garis" data-tutup-modal>Batal</button><button class="tombol" id="kbSimpan">Terbitkan</button></div>', { lebar: true, tanpaFokus: true });
        const gambarTerkait = () => {
          k.querySelector('#kbTerkait').innerHTML = terkait.map((id) => { const o = Sil.get(id); return '<span class="kerabat">' + avatar(o) + esc(o ? Sil.sebutan(o) : id) + ' <button type="button" class="tombol hantu kecil" style="padding:0 4px;min-height:0" data-lepas-kb="' + esc(id) + '">×</button></span>'; }).join('');
          k.querySelectorAll('[data-lepas-kb]').forEach((b) => { b.onclick = () => { terkait = terkait.filter((v) => v !== b.dataset.lepasKb); gambarTerkait(); }; });
        };
        const pk = pemilih(k.querySelector('#kbPilih'), { placeholder: '+ Tambah nama (cari)…', saring: (o) => terkait.indexOf(o.id) === -1, onUbah: (id) => { if (id) { terkait.push(id); gambarTerkait(); setTimeout(() => pk.set(''), 0); } } });
        gambarTerkait();
        k.querySelector('#kbFile').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { k.querySelector('#kbGbr').value = await unggahFoto(f, 1400); notif('Foto terunggah.'); } catch (x2) { notif(x2.message, true); } };
        k.querySelector('#kbSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
          const res = await API.panggil('kabar.simpan', { id: x.id || '', jenis: (k.querySelector('input[name=kbJenis]:checked') || {}).value, judul: k.querySelector('#kbJudul').value, isi: k.querySelector('#kbIsi').value, tanggal: k.querySelector('#kbTgl').value, akses: k.querySelector('#kbAkses').value, anggota_id: terkait.join(','), gambar_url: k.querySelector('#kbGbr').value.trim(), tampil: k.querySelector('#kbTampil').value });
          if (!res.success) return notif(res.message, true);
          notif(res.message); tutupModal(); await K.muatData(true, true);
        });
      }
      $('#kbTambah').onclick = () => form();
      w.onclick = async (e) => {
        const u = e.target.closest('[data-ubah]'), h = e.target.closest('[data-hapus]');
        if (u) form(l.find((x) => x.id === u.dataset.ubah));
        if (h) {
          const x = l.find((y) => y.id === h.dataset.hapus);
          if (!(await konfirmasi('Hapus kabar?', '"' + x.judul + '" akan dihapus.', 'Hapus', true))) return;
          const res = await API.panggil('kabar.hapus', { id: x.id }); notif(res.message, !res.success); if (res.success) await K.muatData(true, true);
        }
      };
    },

    // ---------- Riwayat perubahan ----------
    async riwayat(w) {
      w.innerHTML = '<div class="deret-tombol" style="justify-content:space-between;margin-bottom:14px"><input class="input" id="rCari" type="search" placeholder="Cari nama, aksi, atau ID…" style="max-width:360px">' +
        '<label class="centang" style="margin:0"><input type="checkbox" id="rMasuk"><span>Tampilkan aktivitas masuk</span></label></div><div id="rIsi"><div class="kerangka" style="height:200px"></div></div>';
      const res = await API.panggil('log.daftar', { batas: 600 });
      const box = $('#rIsi'); if (!box) return;
      if (!res.success) { box.innerHTML = '<p>' + esc(res.message) + '</p>'; return; }
      const nmAnggota = (t) => String(t || '').replace(/\bA\d{4}\b/g, (id) => { const o = Sil.get(id); return o ? o.nama + ' (' + id + ')' : id; });
      function tampil() {
        const q = $('#rCari').value.toLowerCase().trim(), lihatMasuk = $('#rMasuk').checked;
        const l = res.data.log.filter((x) => (lihatMasuk || x.aksi !== 'MASUK') && (!q || (x.nama + ' ' + x.no_hp + ' ' + x.aksi + ' ' + x.detail + ' ' + nmAnggota(x.detail)).toLowerCase().indexOf(q) > -1));
        box.innerHTML = l.length ? '<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Waktu</th><th>Oleh</th><th>Aksi</th><th>Keterangan</th></tr></thead><tbody>' +
          l.slice(0, 300).map((x) => { const a = AKSI[x.aksi] || [x.aksi, 'abu']; return '<tr><td style="white-space:nowrap;color:var(--redup)">' + esc(x.waktu) + '</td><td><b style="color:var(--krem)">' + esc(x.nama || '—') + '</b><div style="color:var(--redup);font-size:.8125rem">' + esc(x.no_hp) + '</div></td><td><span class="lencana ' + a[1] + '">' + esc(a[0]) + '</span></td><td>' + esc(nmAnggota(x.detail)) + '</td></tr>'; }).join('') +
          '</tbody></table></div><p class="info-jumlah" style="margin-top:10px">' + l.length + ' catatan' + (l.length > 300 ? ' · 300 terbaru ditampilkan' : '') + '. Catatan lengkap tersimpan di sheet Log.</p>'
          : '<div class="kartu kosong">Tidak ada catatan yang cocok.</div>';
      }
      $('#rCari').addEventListener('input', tampil); $('#rMasuk').addEventListener('change', tampil);
      tampil();
    },

    // ---------- Pengaturan ----------
    pengaturan(w) {
      const p = K.S.peng;
      const kepala = (ik, judul, desk) => '<div class="adm-panel-kepala peng-kepala"><h2>' + (K.IKON[ik] || '') + judul + '</h2></div><p class="peng-desk">' + desk + '</p>';
      w.innerHTML = '<div class="peng-kisi">' +
        '<section class="kartu adm-panel peng-kartu">' + kepala('beranda', 'Identitas & akses situs', 'Nama yang tampil di kepala situs, sambutan Beranda, pangkal pohon, dan siapa yang boleh melihat.') + '<div class="form">' +
          '<div class="form-2"><label class="isian"><span>Nama situs</span><input class="input" id="gNama" value="' + esc(p.nama_situs) + '"></label><label class="isian"><span>Subjudul</span><input class="input" id="gSub" value="' + esc(p.subjudul) + '"></label></div>' +
          '<label class="isian"><span>Sambutan di Beranda</span><textarea class="input" id="gSambut" style="min-height:96px">' + esc(p.sambutan) + '</textarea></label>' +
          '<div class="isian"><span>Leluhur pangkal pohon</span><div id="gLeluhur"></div><small>Orang paling atas di pohon silsilah. Generasi dihitung dari sini.</small></div>' +
          '<div class="isian"><span>Siapa yang boleh melihat pohon silsilah?</span><div class="pilihan-radio"><label><input type="radio" name="gPub" value="ya"' + (p.pohon_publik !== 'tidak' ? ' checked' : '') + '> Semua pengunjung (nama saja)</label><label><input type="radio" name="gPub" value="tidak"' + (p.pohon_publik === 'tidak' ? ' checked' : '') + '> Hanya keluarga yang masuk</label></div><small>Nomor HP, alamat, tanggal lahir, dan foto selalu hanya untuk yang sudah masuk.</small></div>' +
          '<label class="isian"><span>Nomor WhatsApp admin untuk bantuan</span><input class="input" id="gKontak" type="tel" value="' + esc(p.kontak_admin) + '"><small>Dipakai tombol "WhatsApp Admin Silsilah" di kaki halaman. Kosongkan bila tidak ingin ditampilkan.</small></label>' +
        '</div></section>' +
        '<section class="kartu adm-panel peng-kartu">' + kepala('makam', 'Makam & pasarean leluhur', 'Isi kartu makam di Beranda: alamat, rute Google Maps, dan adab ziarah. Kosongkan alamat untuk menyembunyikan kartu.') + '<div class="form">' +
          '<label class="isian"><span>Judul kartu</span><input class="input" id="gMJudul" value="' + esc(p.makam_judul) + '" placeholder="Makam Leluhur Keluarga Kiem"></label>' +
          '<label class="isian"><span>Alamat makam</span><textarea class="input" id="gMAlamat" style="min-height:70px" placeholder="Kosongkan bila kartu makam tidak ingin ditampilkan">' + esc(p.makam_alamat) + '</textarea></label>' +
          '<label class="isian"><span>Tautan Google Maps atau koordinat</span><input class="input" id="gMMaps" value="' + esc(p.makam_maps) + '" placeholder="https://maps.app.goo.gl/… atau 0.7893,127.3772"><small>Buka lokasi di Google Maps → Bagikan → Salin link. Bila kosong, rute memakai alamat di atas.</small></label>' +
          '<label class="isian"><span>Waktu kunjungan & adab ziarah</span><textarea class="input" id="gMInfo" style="min-height:120px">' + esc(p.makam_info) + '</textarea><small>Satu baris satu poin. Awali dengan "Judul: isi" untuk membuat judul tebal, misalnya "Waktu ziarah: sewaktu-waktu".</small></label>' +
        '</div></section>' +
      '</div>' +
      '<div class="peng-simpan"><span>' + (K.IKON.info || '') + 'Kedua kartu disimpan bersama dan langsung berlaku di seluruh situs.</span><button class="tombol" id="gSimpan">' + (K.IKON.simpan || '') + 'Simpan pengaturan</button></div>' +
      '<section class="kartu adm-panel peng-foto"><div class="adm-panel-kepala"><h2>' + (K.IKON.galeri || '') + 'Penyimpanan foto di Google Drive</h2></div>' +
        '<p class="peng-desk">Saat foto anggota, galeri, arsip, kabar, atau foto leluhur diganti, atau datanya dihapus, foto lama otomatis dipindahkan ke <b>Sampah</b> Google Drive (dikosongkan otomatis oleh Google setelah 30 hari). Foto yang masih dipakai di tempat lain atau masih menunggu persetujuan usulan tidak ikut dipindahkan.</p>' +
        '<div class="peng-foto-isi"><div class="adm-pantau" id="gFotoStat"><div><b>…</b><span>memeriksa folder foto</span></div></div>' +
        '<button class="tombol garis" id="gFotoRapikan" disabled>' + (K.IKON.hapus || '') + 'Pindahkan foto tak terpakai ke Sampah</button></div>' +
        '<small class="peng-foto-ket">Foto yang baru diunggah kurang dari 1 jam tidak disentuh, supaya unggahan yang sedang diisi tidak ikut terhapus. Hanya berkas di folder foto aplikasi yang diperiksa.</small></section>';
      const pl = pemilih($('#gLeluhur'), { nilai: p.leluhur_id, placeholder: 'Cari nama leluhur…' });
      const statFoto = (d) => {
        $('#gFotoStat').innerHTML = '<div><b>' + d.total + '</b><span>foto di folder aplikasi</span></div><div><b>' + d.dipakai + '</b><span>masih dipakai</span></div>' +
          '<div><b>' + d.takTerpakai + '</b><span>tak terpakai' + (d.takTerpakai ? ' (± ' + (d.ukuranKB >= 1024 ? (d.ukuranKB / 1024).toFixed(1) + ' MB' : d.ukuranKB + ' KB') + ')' : '') + '</span></div>';
        const t = $('#gFotoRapikan'); t.disabled = !d.takTerpakai;
        t.lastChild.textContent = d.takTerpakai ? 'Pindahkan ' + d.takTerpakai + ' foto tak terpakai ke Sampah' : 'Tidak ada foto tak terpakai';
      };
      API.panggil('foto.rapikan', {}).then((r) => { if (r.success) statFoto(r.data); else $('#gFotoStat').innerHTML = '<div><b>—</b><span>' + esc(r.message) + '</span></div>'; });
      $('#gFotoRapikan').onclick = async (e) => {
        const t = e.currentTarget;
        if (!(await K.konfirmasi('Pindahkan foto tak terpakai ke Sampah?', 'Foto yang tidak dipakai di silsilah, galeri, arsip, kabar, maupun usulan yang menunggu akan dipindahkan ke Sampah Google Drive. Masih bisa dipulihkan dari Sampah selama 30 hari.', 'Pindahkan ke Sampah', true))) return;
        let r2 = null;
        await sibuk(t, async () => {
          const r = await API.panggil('foto.rapikan', { jalankan: true });
          notif(r.message || 'Selesai.', !r.success);
          r2 = await API.panggil('foto.rapikan', {});
        });
        if (r2 && r2.success) statFoto(r2.data);   // setelah tombol selesai "sibuk", supaya status aktif/nonaktifnya benar
      };
      $('#gSimpan').onclick = (e) => sibuk(e.currentTarget, async () => {
        const res = await API.panggil('pengaturan.simpan', { nama_situs: $('#gNama').value, subjudul: $('#gSub').value, sambutan: $('#gSambut').value, leluhur_id: pl.get(), pohon_publik: ($('input[name=gPub]:checked') || {}).value, kontak_admin: $('#gKontak').value, makam_judul: $('#gMJudul').value, makam_alamat: $('#gMAlamat').value, makam_maps: $('#gMMaps').value, makam_info: $('#gMInfo').value });
        notif(res.message, !res.success); if (res.success) await K.muatData(true);
      });
    }
  };

  K.Kelola = { TAB_FN, modalAnggota, JENIS, STATUS, AKSI, formAnggota, LABEL, URUTAN, nilaiTampil, tabelBeda, tabelSejarah, LABEL_SEJARAH };
})();
