/**
 * Lapisan komunikasi ke backend (Google Apps Script) + sesi login.
 */
(function () {
  'use strict';
  const cfg = window.APP_CONFIG || {};
  const GAS_URL = String(cfg.GAS_URL || '');
  const DEMO = !GAS_URL || /GANTI|XXXX/.test(GAS_URL);

  const simpan = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    hapus(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const KUNCI = DEMO ? 'kiem_demo_' : 'kiem_';

  const Sesi = {
    token: simpan.get(KUNCI + 'token') || '',
    me: (function () { try { return JSON.parse(simpan.get(KUNCI + 'me') || 'null'); } catch (e) { return null; } })(),
    masuk(token, me) { this.token = token; this.me = me; simpan.set(KUNCI + 'token', token); simpan.set(KUNCI + 'me', JSON.stringify(me)); },
    perbarui(me) { this.me = me; simpan.set(KUNCI + 'me', JSON.stringify(me)); },
    keluar() { this.token = ''; this.me = null; simpan.hapus(KUNCI + 'token'); simpan.hapus(KUNCI + 'me'); simpan.hapus(KUNCI + 'data'); },
    get admin() { return !!(this.me && this.me.peran === 'admin'); }
  };

  async function panggil(action, data) {
    let hasil;
    if (DEMO) {
      hasil = await window.DemoServer.panggil(action, data || {}, Sesi.token);
    } else {
      try {
        const res = await fetch(GAS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: action, token: Sesi.token, data: data || {} })
        });
        hasil = await res.json();
      } catch (e) {
        hasil = { success: false, message: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', code: 'NET' };
      }
    }
    if (!hasil.success && hasil.code === 'PIN_LEMAH' && Sesi.me) {
      Sesi.perbarui(Object.assign({}, Sesi.me, { wajib_ganti_pin: true }));
      window.dispatchEvent(new CustomEvent('kiem:pin-lemah'));
    }
    if (!hasil.success && hasil.code === 'AUTH' && Sesi.token) {
      Sesi.keluar();
      window.dispatchEvent(new CustomEvent('kiem:sesi-habis'));
    }
    return hasil;
  }

  window.API = {
    DEMO: DEMO,
    Sesi: Sesi,
    panggil: panggil,
    cacheData: {
      ambil() { try { return JSON.parse(simpan.get(KUNCI + 'data') || 'null'); } catch (e) { return null; } },
      taruh(d) { if (!DEMO) simpan.set(KUNCI + 'data', JSON.stringify(d)); },
      hapus() { simpan.hapus(KUNCI + 'data'); }
    }
  };
})();
