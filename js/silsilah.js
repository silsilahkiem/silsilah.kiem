/**
 * Model silsilah: hubungan, generasi, cabang, garis keturunan, dan hubungan kekerabatan.
 */
(function () {
  'use strict';
  const ids = (v) => String(v || '').split(/[,;\s]+/).filter(Boolean);

  const Sil = {
    daftar: [], byId: {}, akar: null, pasanganAkar: [],

    bangun(anggota, leluhurId) {
      const byId = {};
      const daftar = anggota.map(function (a) {
        const p = Object.assign({}, a);
        p.pasangan = []; p.anakSemua = []; p.anak = []; p.darah = false; p.gen = null; p.ortuDarah = null; p.menantu = false; p.cabang = null;
        p.wafat = /wafat/i.test(p.status || '');
        byId[p.id] = p;
        return p;
      });
      // pasangan (dibuat simetris)
      daftar.forEach(function (p) {
        ids(p.pasangan_id).forEach(function (q) {
          if (!byId[q] || q === p.id) return;
          if (p.pasangan.indexOf(q) === -1) p.pasangan.push(q);
          if (byId[q].pasangan.indexOf(p.id) === -1) byId[q].pasangan.push(p.id);
        });
      });
      // anak
      daftar.forEach(function (p) {
        [p.ayah_id, p.ibu_id].forEach(function (o) { if (o && byId[o] && byId[o].anakSemua.indexOf(p.id) === -1) byId[o].anakSemua.push(p.id); });
      });
      // akar
      let akar = byId[leluhurId];
      if (!akar) akar = daftar.find(function (p) { return !p.ayah_id && !p.ibu_id && p.anakSemua.length; }) || daftar[0];
      this.byId = byId; this.daftar = daftar; this.akar = akar || null; this.pasanganAkar = [];
      if (!akar) return this;

      // BFS garis darah
      akar.darah = true; akar.gen = 1;
      const antre = [akar];
      while (antre.length) {
        const n = antre.shift();
        n.anakSemua.forEach(function (cid) {
          const c = byId[cid];
          if (c.darah) return;
          c.darah = true; c.gen = n.gen + 1; c.ortuDarah = n.id;
          c.cabang = n.gen === 1 ? c.id : n.cabang;
          antre.push(c);
        });
      }
      // pasangan yang masuk keluarga (menantu)
      daftar.forEach(function (p) {
        if (!p.darah) return;
        p.pasangan.forEach(function (q) {
          const s = byId[q];
          if (!s.darah && s.gen == null) { s.gen = p.gen; s.menantu = true; s.cabang = p.cabang; s.pasanganDarah = p.id; }
        });
      });
      this.pasanganAkar = akar.pasangan.slice();
      // urutan anak di pohon
      const urut = this.urutkan.bind(this);
      daftar.forEach(function (p) {
        p.anak = p.anakSemua.filter(function (c) { return byId[c].ortuDarah === p.id; }).map(function (c) { return byId[c]; }).sort(urut).map(function (c) { return c.id; });
      });
      return this;
    },

    urutkan(a, b) {
      const ka = Number(a.anak_ke) || 99, kb = Number(b.anak_ke) || 99;
      if (ka !== kb) return ka - kb;
      if ((a.tgl_lahir || '') !== (b.tgl_lahir || '')) return (a.tgl_lahir || '9999').localeCompare(b.tgl_lahir || '9999');
      return a.nama.localeCompare(b.nama);
    },

    get(id) { return this.byId[id] || null; },
    orangTua(p) { return [p.ayah_id, p.ibu_id].map((x) => this.byId[x]).filter(Boolean); },
    pasanganDari(p) { return p.pasangan.map((x) => this.byId[x]).filter(Boolean); },
    anakDari(p) { return p.anakSemua.map((x) => this.byId[x]).filter(Boolean).sort(this.urutkan); },
    saudaraDari(p) {
      const set = {};
      this.orangTua(p).forEach((o) => o.anakSemua.forEach((c) => { if (c !== p.id) set[c] = 1; }));
      return Object.keys(set).map((x) => this.byId[x]).sort(this.urutkan);
    },
    jumlahKeturunan(p) {
      let n = 0; const st = p.anak.slice();
      while (st.length) { const c = this.byId[st.pop()]; n++; st.push.apply(st, c.anak); }
      return n;
    },

    /** Rantai dari leluhur sampai orang ini (lewat garis darah). */
    garis(p) {
      if (!p) return [];
      let mulai = p, tambahan = null;
      if (!p.darah && p.pasanganDarah) { mulai = this.byId[p.pasanganDarah]; tambahan = p; }
      if (!mulai.darah) return [p];
      const r = []; let n = mulai;
      while (n) { r.unshift(n); n = n.ortuDarah ? this.byId[n.ortuDarah] : null; }
      if (tambahan) r.push(tambahan);
      return r;
    },

    sebutan(p) {
      const alm = p.wafat ? (p.jk === 'P' ? 'Almh. ' : 'Alm. ') : '';
      return alm + p.nama;
    },
    inisial(nama) {
      const k = String(nama || '?').replace(/[^A-Za-z\s]/g, '').trim().split(/\s+/);
      return ((k[0] || '?')[0] + (k[1] ? k[1][0] : '')).toUpperCase();
    },
    keteranganSingkat(p) {
      const b = [];
      if (p.gen) b.push('Generasi ke-' + p.gen);
      if (p.menantu) b.push(p.jk === 'P' ? 'istri' : 'suami');
      if (!p.gen) b.push('belum terhubung');
      return b.join(' · ');
    },

    /**
     * Hubungan kekerabatan: "B adalah ___ dari A".
     * Hasil: { label, kalimat, rinci, balik, jelas, lca }
     *   label  : sebutan singkat (mis. "nenek sepupu")
     *   rinci  : penjelasan jalur (mis. "Sepupu dari nenek Hafizh Hamim, yaitu Almh. Kiem Lan Dio.")
     *   balik  : sebutan dari arah sebaliknya (mis. "Hafizh Hamim adalah cucu sepupu dari Maryam Muchsin.")
     */
    hubungan(a, b) {
      if (!a || !b) return null;
      if (a.id === b.id) return { label: 'orang yang sama', kalimat: 'Anda memilih orang yang sama.', jelas: '' };
      if (a.pasangan.indexOf(b.id) > -1) {
        const lb = b.jk === 'P' ? 'istri' : 'suami';
        return { label: lb, kalimat: b.nama + ' adalah ' + lb + ' dari ' + a.nama + '.', jelas: 'Keduanya pasangan suami-istri.', balik: a.nama + ' adalah ' + (a.jk === 'P' ? 'istri' : 'suami') + ' dari ' + b.nama + '.' };
      }
      const wakil = (p) => (!p.darah && p.pasanganDarah) ? this.byId[p.pasanganDarah] : p;
      const A = wakil(a), B = wakil(b);
      if (!A.darah || !B.darah) return { label: 'belum dapat ditentukan', kalimat: 'Hubungan belum dapat ditentukan.', jelas: 'Salah satu belum terhubung ke pohon keluarga.' };
      if (A.id === B.id) return { label: 'sesama pasangan', kalimat: a.nama + ' dan ' + b.nama + ' sama-sama pasangan dari ' + A.nama + '.', jelas: '' };

      const naik = (p) => { const m = {}; let n = p, d = 0; while (n) { m[n.id] = d++; n = n.ortuDarah ? this.byId[n.ortuDarah] : null; } return m; };
      const ma = naik(A);
      let n = B, db = 0, lca = null;
      while (n) { if (ma[n.id] !== undefined) { lca = n; break; } n = n.ortuDarah ? this.byId[n.ortuDarah] : null; db++; }
      if (!lca) return { label: 'belum dapat ditentukan', kalimat: 'Hubungan belum dapat ditentukan.', jelas: '' };
      const da = ma[lca.id];
      const label = this.labelKerabat(da, db, B.jk, A, B);
      const pas = (p) => (p.jk === 'P' ? 'istri' : 'suami');
      let kalimat;
      if (b === B && a === A) kalimat = b.nama + ' adalah ' + label + ' dari ' + a.nama + '.';
      else if (b !== B && a === A) kalimat = b.nama + ' adalah ' + pas(b) + ' dari ' + B.nama + ', yang merupakan ' + label + ' dari ' + a.nama + '.';
      else if (b === B && a !== A) kalimat = b.nama + ' adalah ' + label + ' dari ' + A.nama + ', ' + pas(A) + ' dari ' + a.nama + '.';
      else kalimat = b.nama + ' adalah ' + pas(b) + ' dari ' + B.nama + ', yang merupakan ' + label + ' dari ' + A.nama + ', ' + pas(A) + ' dari ' + a.nama + '.';
      const jelas = 'Leluhur bersama terdekat: ' + this.sebutan(lca) + ' (generasi ke-' + lca.gen + ').';
      const rinci = this.rincianKerabat(A, B, da, db, lca);
      const balik = (a === A && b === B) ? a.nama + ' adalah ' + this.labelKerabat(db, da, A.jk, B, A) + ' dari ' + b.nama + '.' : '';
      return { label: label, kalimat: kalimat, rinci: rinci, balik: balik, jelas: jelas, lca: lca };
    },

    /** Sebutan untuk B dilihat dari A. da/db = jarak A/B ke leluhur bersama terdekat. */
    labelKerabat(da, db, jk, A, B) {
      const L = jk !== 'P';
      const lurusAtas = ['', L ? 'ayah' : 'ibu', L ? 'kakek' : 'nenek', 'buyut', 'canggah', 'wareng', 'udeg-udeg', 'gantung siwur'];
      const lurusBawah = ['', 'anak', 'cucu', 'cicit', 'piut', 'anggas', 'gantung siwur'];
      const sampingAtas = ['', L ? 'paman' : 'bibi', L ? 'kakek' : 'nenek', 'buyut', 'canggah', 'wareng', 'udeg-udeg'];
      const sampingBawah = ['', 'keponakan', 'cucu', 'cicit', 'piut', 'anggas', 'gantung siwur'];
      const angka = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'];
      // Garis lurus (leluhur / keturunan langsung)
      if (da === 0) return lurusBawah[db] || ('keturunan langsung generasi ke-' + db);
      if (db === 0) return lurusAtas[da] || ('leluhur langsung ' + da + ' generasi di atas');
      const c = Math.min(da, db) - 1;          // 0 = garis saudara kandung, 1 = sepupu, 2 = sepupu dua kali, ...
      const r = Math.abs(db - da);             // selisih generasi
      const atas = da > db;                    // B berada di generasi lebih tua
      // Garis saudara kandung
      if (c === 0) {
        if (r === 0) {
          const urut = this.urutanLahir(A, B);
          return (urut === 'tua' ? 'kakak ' : urut === 'muda' ? 'adik ' : 'saudara ') + (L ? 'laki-laki' : 'perempuan');
        }
        if (atas) {
          if (r === 1) return sampingAtas[1];
          // B saudara kandung dari leluhur A pada tingkat r (X)
          let X = A; for (let i = 0; i < r && X; i++) X = X.ortuDarah ? this.byId[X.ortuDarah] : null;
          const peranX = r === 2 ? (X && X.jk === 'P' ? 'nenek' : 'kakek') : (['', '', '', 'buyut', 'canggah', 'wareng', 'udeg-udeg', 'gantung siwur'][r] || 'leluhur');
          return r === 2 ? (L ? 'kakek' : 'nenek') + ' (saudara ' + peranX + ')' : 'saudara ' + peranX;
        }
        return r === 1 ? 'keponakan' : (sampingBawah[r] ? sampingBawah[r] + ' keponakan' : 'keturunan saudara generasi ke-' + r);
      }
      // Garis sepupu
      const sepupu = c === 1 ? 'sepupu' : 'sepupu ' + (angka[c] || c) + ' kali';
      if (r === 0) return sepupu;
      if (atas) return sampingAtas[r] ? sampingAtas[r] + ' ' + sepupu : 'saudara senasab ' + r + ' generasi di atas';
      return sampingBawah[r] ? sampingBawah[r] + ' ' + sepupu : 'saudara senasab ' + r + ' generasi di bawah';
    },

    /** 'tua' bila B lahir lebih dulu dari A, 'muda' bila sesudahnya, '' bila tidak diketahui. */
    urutanLahir(A, B) {
      if (!A || !B) return '';
      const ka = parseInt(A.anak_ke, 10), kb = parseInt(B.anak_ke, 10);
      if (ka && kb && ka !== kb) return kb < ka ? 'tua' : 'muda';
      const ta = String(A.tgl_lahir || ''), tb = String(B.tgl_lahir || '');
      if (/^\d{4}/.test(ta) && /^\d{4}/.test(tb) && ta !== tb) return tb < ta ? 'tua' : 'muda';
      return '';
    },

    /** Kalimat penjelas jalur kekerabatan B terhadap A. */
    rincianKerabat(A, B, da, db, lca) {
      const naikN = (p, k) => { let x = p; for (let i = 0; i < k && x; i++) x = x.ortuDarah ? this.byId[x.ortuDarah] : null; return x; };
      const peran = (p, k) => { const L = p.jk !== 'P'; return ['', L ? 'ayah' : 'ibu', L ? 'kakek' : 'nenek', 'buyut', 'canggah', 'wareng', 'udeg-udeg'][k] || 'leluhur'; };
      const turunan = ['', 'anak', 'cucu', 'cicit', 'piut', 'anggas', 'gantung siwur'];
      const angka = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'];
      if (da === 0) return B.nama + ' termasuk keturunan langsung ' + A.nama + '.';
      if (db === 0) return B.nama + ' termasuk leluhur langsung ' + A.nama + '.';
      const c = Math.min(da, db) - 1, r = Math.abs(db - da);
      const ikatan = c === 0 ? 'saudara kandung' : (c === 1 ? 'sepupu' : 'sepupu ' + (angka[c] || c) + ' kali');
      if (r === 0) {
        if (c === 0) return 'Keduanya anak dari ' + this.sebutan(lca) + '.';
        return 'Keduanya sama-sama ' + (turunan[da] || 'keturunan generasi ke-' + da) + ' dari ' + this.sebutan(lca) + '.';
      }
      if (da > db) {
        const X = naikN(A, r);
        return X ? 'Ia adalah ' + ikatan + ' dari ' + peran(X, r) + ' ' + A.nama + ', yaitu ' + this.sebutan(X) + '.' : '';
      }
      const Y = naikN(B, r);
      return Y ? 'Ia adalah ' + (turunan[r] || 'keturunan') + ' dari ' + this.sebutan(Y) + ', ' + ikatan + ' ' + A.nama + '.' : '';
    },

    statistik() {
      const d = this.daftar;
      const terhubung = d.filter((p) => p.gen);
      const maksGen = terhubung.reduce((m, p) => Math.max(m, p.gen || 0), 0);
      return {
        total: d.length,
        keturunan: d.filter((p) => p.darah).length,
        generasi: maksGen,
        hidup: d.filter((p) => !p.wafat).length,
        wafat: d.filter((p) => p.wafat).length
      };
    },

    cabangUtama() {
      if (!this.akar) return [];
      return this.akar.anak.map((id) => this.byId[id]);
    },

    cari(q, batas) {
      q = String(q || '').toLowerCase().trim();
      if (!q) return [];
      const hasil = this.daftar.filter((p) => (p.nama + ' ' + (p.panggilan || '')).toLowerCase().indexOf(q) > -1);
      hasil.sort((a, b) => {
        const sa = a.nama.toLowerCase().indexOf(q) === 0 ? 0 : 1, sb = b.nama.toLowerCase().indexOf(q) === 0 ? 0 : 1;
        return sa - sb || (a.gen || 99) - (b.gen || 99) || a.nama.localeCompare(b.nama);
      });
      return hasil.slice(0, batas || 30);
    }
  };

  window.Sil = Sil;
})();
