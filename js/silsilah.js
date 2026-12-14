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

    /** Hubungan kekerabatan: kalimat "B adalah ___ dari A". */
    hubungan(a, b) {
      if (!a || !b) return null;
      if (a.id === b.id) return { label: 'orang yang sama', kalimat: 'Anda memilih orang yang sama.', jelas: '' };
      if (a.pasangan.indexOf(b.id) > -1) {
        const lb = b.jk === 'P' ? 'istri' : 'suami';
        return { label: lb, kalimat: b.nama + ' adalah ' + lb + ' dari ' + a.nama + '.', jelas: 'Keduanya pasangan suami-istri.' };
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
      const label = this.labelKerabat(da, db, B.jk);
      const pas = (p) => (p.jk === 'P' ? 'istri' : 'suami');
      let kalimat;
      if (b === B && a === A) kalimat = b.nama + ' adalah ' + label + ' dari ' + a.nama + '.';
      else if (b !== B && a === A) kalimat = b.nama + ' adalah ' + pas(b) + ' dari ' + B.nama + ', yang merupakan ' + label + ' dari ' + a.nama + '.';
      else if (b === B && a !== A) kalimat = b.nama + ' adalah ' + label + ' dari ' + A.nama + ', ' + pas(A) + ' dari ' + a.nama + '.';
      else kalimat = b.nama + ' adalah ' + pas(b) + ' dari ' + B.nama + ', yang merupakan ' + label + ' dari ' + A.nama + ', ' + pas(A) + ' dari ' + a.nama + '.';
      const jelas = 'Leluhur bersama terdekat: ' + this.sebutan(lca) + ' (generasi ke-' + lca.gen + ').';
      return { label: label, kalimat: kalimat, jelas: jelas, lca: lca };
    },

    labelKerabat(da, db, jk) {
      const L = jk !== 'P';
      const atas = ['', L ? 'ayah' : 'ibu', L ? 'kakek' : 'nenek', 'buyut', 'canggah', 'wareng', 'udeg-udeg'];
      const bawah = ['', 'anak', 'cucu', 'cicit', 'piut', 'anggas', 'gantung siwur'];
      if (da === 0) return bawah[db] || ('keturunan ke-' + db);
      if (db === 0) return atas[da] || ('leluhur ke-' + da);
      if (da === 1 && db === 1) return L ? 'saudara laki-laki' : 'saudara perempuan';
      if (da === db) return ['', '', 'sepupu', 'sepupu dua kali', 'sepupu tiga kali', 'sepupu empat kali', 'sepupu lima kali'][da] || 'sepupu jauh';
      if (da === 1) return db === 2 ? 'keponakan' : (db === 3 ? 'cucu keponakan' : 'keturunan saudara (' + db + ' generasi di bawah)');
      if (db === 1) return da === 2 ? (L ? 'paman' : 'bibi') : (da === 3 ? (L ? 'kakek' : 'nenek') + ' (saudara kakek/nenek)' : 'saudara leluhur (' + da + ' generasi di atas)');
      if (da === 2 && db === 3) return 'keponakan sepupu (anak dari sepupu)';
      if (da === 3 && db === 2) return (L ? 'paman' : 'bibi') + ' sepupu (sepupu orang tua)';
      const selisih = db - da;
      return 'kerabat jauh — ' + (selisih === 0 ? 'satu angkatan' : Math.abs(selisih) + ' generasi ' + (selisih > 0 ? 'di bawah' : 'di atas'));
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
