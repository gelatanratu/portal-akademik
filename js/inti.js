/* =====================================================================
 * inti.js — Inti frontend: utilitas, klien API (tanpa preflight CORS),
 * lapisan data SWR + batch + prefetch (gas-scale-turbo2), sesi, tema,
 * router instan, komponen UI, dan grafik SVG buatan sendiri.
 * ===================================================================== */
(function () {
  'use strict';
  var CFG = window.CONFIG || {};
  var VERSI = '1.2.1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ===================================================================
   * 1. Utilitas
   * ================================================================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  var NF = new Intl.NumberFormat('id-ID');
  function angka(n) { return NF.format(Number(n) || 0); }
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var BULAN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function keTanggal(s) {
    if (!s) return null;
    var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if (!m) { var d = new Date(s); return isNaN(d) ? null : d; }
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  }
  function tglPanjang(s) { var d = keTanggal(s); return d ? d.getDate() + ' ' + BULAN_P[d.getMonth()] + ' ' + d.getFullYear() : ''; }
  function tglPendek(s) { var d = keTanggal(s); return d ? d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() : ''; }
  function relatif(s) {
    var d = keTanggal(s); if (!d) return '';
    var dt = (Date.now() - d.getTime()) / 1000;
    if (dt < 60) return 'baru saja';
    if (dt < 3600) return Math.floor(dt / 60) + ' menit lalu';
    if (dt < 86400) return Math.floor(dt / 3600) + ' jam lalu';
    if (dt < 172800) return 'kemarin';
    if (dt < 7 * 86400) return Math.floor(dt / 86400) + ' hari lalu';
    return tglPendek(s);
  }
  function inisial(n) {
    var p = String(n || '?').split(/[\s,]+/).filter(function (w) { return w && !/\./.test(w) && !/^(dr|prof|ir|drs|dra|hj|h)$/i.test(w) && !/^[A-Z]{1,3}$/.test(w); });
    if (!p.length) p = String(n || '?').split(/[\s,@]+/).filter(Boolean);
    return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase();
  }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function idDrive(u) { var m = String(u || '').match(/\/d\/([A-Za-z0-9_-]{20,})/) || String(u || '').match(/[?&]id=([A-Za-z0-9_-]{20,})/); return m ? m[1] : ''; }
  function gambarUrl(u, w) { if (!u) return ''; var id = idDrive(u); return id ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + (w || 800) : (/^https?:\/\//.test(u) ? u : ''); }
  function domain(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function urlAman(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : '#'; }
  function sematan(jenis, url) {
    var u = String(url || ''), id;
    var yt = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
    if (yt) return { tipe: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?rel=0', rasio: 'video' };
    var gd = u.match(/docs\.google\.com\/(document|presentation|spreadsheets)\/d\/([\w-]+)/);
    if (gd) return { tipe: 'iframe', src: 'https://docs.google.com/' + gd[1] + '/d/' + gd[2] + '/preview', rasio: gd[1] === 'presentation' ? 'video' : 'pdf' };
    if ((id = idDrive(u)) && /drive\.google\.com/.test(u)) return { tipe: 'iframe', src: 'https://drive.google.com/file/d/' + id + '/preview', rasio: jenis === 'Video' || jenis === 'Slide' ? 'video' : 'pdf' };
    if (/\.pdf($|\?)|arxiv\.org\/pdf\//i.test(u)) return { tipe: 'iframe', src: 'https://docs.google.com/viewer?embedded=true&url=' + encodeURIComponent(u), rasio: 'pdf' };
    if (/vimeo\.com\/(\d+)/.test(u)) return { tipe: 'iframe', src: 'https://player.vimeo.com/video/' + u.match(/vimeo\.com\/(\d+)/)[1], rasio: 'video' };
    return { tipe: 'tautan', src: u };
  }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }

  /* ===================================================================
   * 2. Toast & bilah muat
   * ================================================================= */
  function toast(pesan, jenis, ms) {
    var w = $('#toast'); if (!w) return;
    var el = document.createElement('div'), ik0 = { sukses: 'cekBulat', galat: 'xBulat', info: 'info', peringatan: 'awas' }[jenis || 'info'];
    el.className = 'toast ' + (jenis || ''); el.setAttribute('role', jenis === 'galat' ? 'alert' : 'status');
    el.innerHTML = ik(ik0) + '<span>' + esc(pesan) + '</span><button aria-label="Tutup">' + ik('x', 'ik-sm') + '</button>';
    $('button', el).onclick = function () { el.remove(); };
    w.appendChild(el); if (w.children.length > 3) w.firstChild.remove();
    setTimeout(function () { el.remove(); }, ms || (jenis === 'galat' ? 5000 : 3200));
  }
  var Muat = {
    n: 0, t: null,
    mulai: function () { var b = $('#muat'); this.n++; if (this.n === 1) { clearTimeout(this.t); this.t = setTimeout(function () { b.className = 'muat-bar jalan'; }, 120); } },
    selesai: function () { var b = $('#muat'); this.n = Math.max(0, this.n - 1); if (!this.n) { clearTimeout(this.t); if (b.className.indexOf('jalan') >= 0) { b.className = 'muat-bar selesai'; setTimeout(function () { if (!Muat.n) b.className = 'muat-bar'; }, 600); } } }
  };

  /* ===================================================================
   * 3. Klien API — POST text/plain (simple request, tanpa preflight)
   * ================================================================= */
  var BACA = {};
  function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
  aksiBaca('app.boot katalog.publik belajar.katalog materi.detail komentar.saya profil.saya admin.ringkas admin.tabel pengaturan.ambil blast.hitung');
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);

  var API = {
    token: '', putus: false, lastMs: 0, versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0) Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah, o.pengaruh);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      if (!CFG.GAS_API_URL) return Promise.reject(new ApiError('CONFIG', 'Alamat server (js/config.js) belum diisi.'));
      return fetch(CFG.GAS_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new ApiError('CONFIG', 'Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          if (self.putus) { self.putus = false; Shell.pitaPutus(false); }
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (err instanceof ApiError) throw err;
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true; Shell.pitaPutus(true);
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa internet Anda.');
        });
    },
    hangatkan: function (lingkup, hitung) {
      try {
        if (!CFG.GAS_API_URL) return;
        var k = 'warm_' + lingkup, t = +ss(k) || 0; if (Date.now() - t < 240000) return;
        ss(k, String(Date.now()));
        fetch(CFG.GAS_API_URL + '?w=' + lingkup + (hitung ? '&k=1' : ''), { mode: 'no-cors' }).catch(function () { });
      } catch (e) { }
    }
  };
  var kurasNotif = debounce(function () { if (Sesi.login()) API.panggil('notif.kuras', {}, { diam: true, pengaruh: [] }).catch(function () { }); }, 600);

  /* ===================================================================
   * 4. Lapisan data: SWR + dedupe + epoch + batcher + prefetch + simpan sesi
   * ================================================================= */
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return e && !e.tulis ? e.d : null; },
    _jaringan: function (a, p, k, latar, segarkan) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pp = segarkan ? Object.assign({}, p, { _fresh: true }) : p;
      var pr = this._antre(a, pp, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
                if (r.ok) j.ok(r.data);
                else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    /* Setelah TULIS: cache yang terpengaruh wajib diambil baru; hasil _sesudah langsung mengisi cache. */
    setelahTulis: function (minta, hasil, pengaruh) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { var a = k.split('|')[0]; if (!pengaruh || pengaruh.indexOf(a) >= 0) { c[k].basi = true; c[k].tulis = true; } });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      this.simpanSesi();
    },
    /* Ubah isi cache secara lokal (UI optimistis) tanpa panggilan jaringan. */
    ubahLokal: function (a, p, fn) {
      var self = this;
      Object.keys(this.c).forEach(function (k) { if (k.split('|')[0] === a && (p === undefined || k === self.kunci(a, p))) { var e = self.c[k]; fn(e.d); e.h = hashData(e.d); } });
      this.simpanSesi();
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; ss('swr_' + Sesi.uid, null); },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () {
      try {
        var o = {}, pub = {};
        Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { if (!Data.c[k].tulis) o[k] = Data.c[k]; });
        ss('swr_' + Sesi.uid, JSON.stringify(o));
        ['katalog.publik|{}'].forEach(function (k) { if (Data.c[k] && !Data.c[k].tulis) pub[k] = Data.c[k]; });   // katalog publik tidak sensitif → bertahan antar kunjungan
        if (Object.keys(pub).length) ls('pa_katalog', JSON.stringify(pub));
      } catch (e) { }
    }, 1200),
    pulihkanSesi: function () {
      try {
        var pub = JSON.parse(ls('pa_katalog') || '{}');
        Object.keys(pub).forEach(function (k) { pub[k].basi = true; Data.c[k] = pub[k]; });
        var o = JSON.parse(ss('swr_' + Sesi.uid) || '{}');
        Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
      } catch (e) { }
    }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  /* ===================================================================
   * 5. Sesi (token HMAC di localStorage, boot di sessionStorage)
   * ================================================================= */
  var Sesi = {
    token: '', me: null, uid: 'publik', boot: null,
    init: function () {
      this.token = ls('pa_token') || ''; API.token = this.token;
      try { this.me = JSON.parse(ls('pa_me') || 'null'); } catch (e) { this.me = null; }
      if (!this.token) this.me = null;
      this.uid = this.me ? this.me.email : 'publik';
    },
    login: function () { return !!(this.token && this.me); },
    admin: function () { return !!(this.me && this.me.peran === 'admin'); },
    simpan: function (token, me) {
      this.token = token; API.token = token; this.me = me; this.uid = me ? me.email : 'publik';
      ls('pa_token', token); ls('pa_me', JSON.stringify(me));
    },
    simpanToken: function (t) { this.token = t; ls('pa_token', t); },
    terapkanBoot: function (b) {
      if (!b) return;
      this.boot = b;
      if (this.token && !b.me) { this.hapus(); toast('Sesi Anda telah berakhir. Silakan masuk kembali.', 'info'); }
      else if (b.me) { this.me = Object.assign({}, this.me || {}, b.me); ls('pa_me', JSON.stringify(this.me)); }
      ss('boot_' + this.uid, JSON.stringify(b));
      if (!b.me) ls('pa_boot', JSON.stringify(b));
      Shell.perbarui();
    },
    bootTersimpan: function () { try { return JSON.parse(ss('boot_' + this.uid) || (this.uid === 'publik' ? ls('pa_boot') : '') || 'null'); } catch (e) { return null; } },
    _setelahMasuk: function (res, tujuan) {
      Data.hapusSemua();
      this.simpan(res.data.token, res.data.me);
      var minta = res._minta;
      (res.sesudah || []).forEach(function (r, i) { if (r && r.ok && minta[i]) Data.c[Data.kunci(minta[i][0], minta[i][1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      var boot = res.sesudah && res.sesudah[0];
      if (boot && boot.ok) this.terapkanBoot(boot.data);
      toast('Selamat datang, ' + (res.data.me.nama || res.data.me.email) + '!', 'sukses');
      location.hash = tujuan || (res.data.me.peran === 'admin' ? '#/admin' : '#/materi');
    },
    masukGoogle: function (credential, tujuan) {
      var self = this, minta = [['app.boot', {}], ['belajar.katalog', {}]];
      return T('auth.google', { credential: credential }, { lengkap: true, sesudah: minta }).then(function (res) { res._minta = minta; self._setelahMasuk(res, tujuan); });
    },
    masukDarurat: function (user, sandi, tujuan) {
      var self = this, minta = [['app.boot', {}], ['admin.ringkas', {}]];
      return T('auth.darurat', { user: user, sandi: sandi }, { lengkap: true, sesudah: minta }).then(function (res) { res._minta = minta; self._setelahMasuk(res, tujuan || '#/admin'); });
    },
    hapus: function () {
      Data.hapusSemua(); ss('boot_' + this.uid, null);
      this.token = ''; API.token = ''; this.me = null; this.uid = 'publik';
      ls('pa_token', null); ls('pa_me', null);
      try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (e) { }
      Object.keys(HST).forEach(function (k) { delete HST[k]; });
      Data.pulihkanSesi();
      Shell.perbarui();
    },
    keluar: function () { this.hapus(); toast('Anda telah keluar.', 'info'); location.hash = '#/'; Router.tampilkan(); },
    berakhir: debounce(function (pesan) {
      if (!Sesi.token) return;
      Sesi.hapus(); toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'peringatan');
      location.hash = '#/masuk';
    }, 50)
  };

  /* ===================================================================
   * 6. Tema: Utama (Merah) · A Biru Cerah · B Biru Malam · C Akademik Hangat + mode gelap
   * ================================================================= */
  var TEMA = {
    m: { nama: 'Tema Utama', sub: 'Merah Portofolio', warna: ['#DE0E1E', '#FFFFFF', '#0E1118', '#F4F4F7'] },
    a: { nama: 'Tema A', sub: 'Biru Cerah', warna: ['#2F6BFF', '#F4F7FD', '#FFB020', '#FFFFFF'] },
    b: { nama: 'Tema B', sub: 'Biru Malam', warna: ['#4D8BFF', '#0F172A', '#22D3EE', '#1E293B'] },
    c: { nama: 'Tema C', sub: 'Akademik Hangat', warna: ['#4338CA', '#FBF7F0', '#D97706', '#FFFFFF'] }
  };
  var mqGelap = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var Tema = {
    tema: 'm', mode: 'auto',
    init: function () {
      this.tema = TEMA[ls('pa_tema')] ? ls('pa_tema') : 'm';
      this.mode = ['auto', 'terang', 'gelap'].indexOf(ls('pa_mode')) >= 0 ? ls('pa_mode') : 'auto';
      this.terapkan();
      if (mqGelap) (mqGelap.addEventListener ? mqGelap.addEventListener('change', this.terapkan.bind(this)) : mqGelap.addListener(this.terapkan.bind(this)));
    },
    gelap: function () { return this.tema === 'b' || this.mode === 'gelap' || (this.mode === 'auto' && mqGelap && mqGelap.matches); },
    terapkan: function () {
      var h = document.documentElement;
      h.setAttribute('data-tema', this.tema);
      h.setAttribute('data-gelap', this.gelap() ? '1' : '0');
      var meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', getComputedStyle(h).getPropertyValue('--latar').trim() || '#F4F7FD');
      $$('[data-ikon-tema]').forEach(function (b) { b.innerHTML = ik(Tema.gelap() ? 'matahari' : 'bulan'); b.setAttribute('aria-label', Tema.gelap() ? 'Mode terang' : 'Mode gelap'); });
    },
    set: function (t) { if (!TEMA[t]) return; this.tema = t; ls('pa_tema', t); this.terapkan(); },
    setMode: function (m) { this.mode = m; ls('pa_mode', m); this.terapkan(); },
    tukar: function () {
      if (this.tema === 'b') { this.set('m'); this.setMode('terang'); return; }
      this.setMode(this.gelap() ? 'terang' : 'gelap');
    }
  };

  /* ===================================================================
   * 7. Router instan (hash) — skeleton hanya bila > 90 ms, penjaga seq
   * ================================================================= */
  var Halaman = {}, HST = {};
  var Router = {
    seq: 0, saatIni: null, handler: {}, jumlahNav: 1,
    daftar: function (id, def) { Halaman[id] = def; },
    parse: function (hash) {
      var h = (hash == null ? location.hash : hash).replace(/^#\/?/, ''), qi = h.indexOf('?'), q = {};
      if (qi >= 0) { h.slice(qi + 1).split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); }); h = h.slice(0, qi); }
      var seg = h.split('/').filter(Boolean).map(decodeURIComponent), id = seg[0] || 'beranda', params = seg.slice(1);
      if (id === 'admin') { id = 'admin/' + (seg[1] || 'ringkasan'); params = seg.slice(2); }
      if (id === 'darurat') { id = 'masuk'; q.darurat = '1'; }
      return { id: id, params: params, q: q };
    },
    keHash: function (id, params, q) {
      var s = '#/' + (id === 'beranda' ? '' : id) + (params && params.length ? '/' + params.map(encodeURIComponent).join('/') : '');
      var qs = Object.keys(q || {}).filter(function (k) { return q[k] !== '' && q[k] != null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&');
      return s + (qs ? '?' + qs : '');
    },
    ganti: function (q, ganti) {                                  // perbarui query halaman ini tanpa entri riwayat baru
      var r = this.parse(), h = this.keHash(r.id, r.params, Object.assign({}, r.q, q));
      if (ganti !== false) history.replaceState(null, '', h); else history.pushState(null, '', h);
      this.tampilkan({ diam: true });
    },
    tampilkan: function (o) {
      o = o || {};
      var self = this, r = this.parse(), def = Halaman[r.id];
      if (!def && r.id.indexOf('admin/') === 0 && !window.ADMIN_SIAP) return muatSkrip('js/admin.js').then(function () { self.tampilkan(o); }, function () { toast('Gagal memuat panel admin. Periksa koneksi.', 'galat'); });
      if (!def) def = Halaman['404'];
      if (def.admin && !Sesi.admin()) { if (Sesi.login()) { toast('Halaman ini khusus admin.', 'peringatan'); location.replace('#/'); } else location.replace('#/masuk?ke=' + encodeURIComponent(location.hash)); return; }
      var seq = ++this.seq, isi = $('#isi'), selesai = false, nanti = [];
      var ctx = {
        id: r.id, params: r.params, q: r.q, def: def,
        el: document.createElement('div'),
        st: HST[r.id] = HST[r.id] || {},
        basi: function () { return seq !== self.seq; },
        nanti: function (fn) { nanti.push(fn); }
      };
      ctx.el.className = 'isi-hal' + (o.diam ? ' tanpa-anim' : '');
      if (o.diam) ctx.el.style.animation = 'none';
      this.handler = def.aksi || {};
      Shell.siapkan(def, ctx);
      var sk = o.diam ? null : setTimeout(function () { if (!selesai && seq === self.seq) { isi.innerHTML = '<div class="isi-hal">' + UI.kerangka(def.kerangka || 'daftar') + '</div>'; } }, 90);
      if (o.meredup) isi.classList.add('memuat-ulang');
      return Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        selesai = true; clearTimeout(sk);
        if (ctx.basi()) return;
        var y = window.scrollY;
        isi.classList.remove('memuat-ulang');
        isi.replaceChildren(ctx.el);
        if (o.diam) window.scrollTo(0, y); else if (!o.jagaGulir) window.scrollTo(0, 0);
        self.saatIni = ctx;
        nanti.forEach(function (fn) { try { fn(ctx.el); } catch (e) { console.error(e); } });
        document.title = (def.judulDok ? def.judulDok(ctx) : (typeof def.judul === 'function' ? def.judul(ctx) : def.judul) || 'Portal Akademik') + ' · ' + (Sesi.boot && Sesi.boot.profil ? Sesi.boot.profil.NAMA_DOSEN : 'Portal Akademik');
      }).catch(function (er) {
        selesai = true; clearTimeout(sk);
        if (ctx.basi()) return;
        isi.classList.remove('memuat-ulang');
        console.error(er);
        isi.innerHTML = '<div class="isi-hal">' + UI.kosong({ ikon: er.code === 'JARINGAN' ? 'putus' : 'awas', judul: er.code === 'NOT_FOUND' ? 'Tidak ditemukan' : 'Gagal memuat halaman', teks: er.message || 'Terjadi kesalahan.', tombol: '<button class="btn btn-primer" data-aksi-global="muat-ulang">' + ik('segarkan') + 'Coba lagi</button>' }) + '</div>';
      });
    },
    segarkanDiam: debounce(function () { if (Router.saatIni && !document.querySelector('.lapis')) Router.tampilkan({ diam: true }); }, 120),
    muatUlang: function () { return this.tampilkan({ meredup: true, jagaGulir: true }); }
  };
  function muatSkrip(src) {
    return new Promise(function (ok, gagal) {
      if (document.querySelector('script[data-src="' + src + '"]')) return ok();
      var s = document.createElement('script'); s.src = src + '?v=' + VERSI; s.async = true; s.setAttribute('data-src', src);
      s.onload = ok; s.onerror = function () { s.remove(); gagal(); }; document.head.appendChild(s);
    });
  }

  /* delegasi peristiwa: [data-aksi] → handler halaman aktif; [data-aksi-global] → aksi umum */
  var GLOBAL = {
    'muat-ulang': function () { Router.muatUlang(); },
    'kembali': function () {
      var d = Router.saatIni && Router.saatIni.def, k = d && d.kembali ? (typeof d.kembali === 'function' ? d.kembali(Router.saatIni) : d.kembali) : '#/';
      if (Router.jumlahNav > 1) history.back(); else location.replace(k || '#/');
    },
    'tema': function () { Tema.tukar(); },
    'keluar': function () { UI.konfirmasi({ judul: 'Keluar dari akun?', teks: 'Anda dapat masuk kembali kapan saja dengan akun Google.', ya: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); },
    'tutup-sisi': function () { document.body.classList.remove('sisi-buka'); },
    'buka-sisi': function () { document.body.classList.add('sisi-buka'); },
    'ke-atas': function () { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };
  document.addEventListener('click', function (e) {
    var g = e.target.closest && e.target.closest('[data-aksi-global]');
    if (g) { e.preventDefault(); var fg = GLOBAL[g.getAttribute('data-aksi-global')]; if (fg) fg(g, e); return; }
    var a = e.target.closest && e.target.closest('[data-aksi]');
    if (!a) return;
    var f = Router.handler[a.getAttribute('data-aksi')] || UI.aksiLapis[a.getAttribute('data-aksi')];
    if (f) { e.preventDefault(); f(a, e, Router.saatIni); }
  });
  ['input', 'change'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('[data-' + ev + ']');
      if (!a) return;
      var f = Router.handler[a.getAttribute('data-' + ev)] || UI.aksiLapis[a.getAttribute('data-' + ev)];
      if (f) f(a, e, Router.saatIni);
    });
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.getAttribute('data-kirim'); if (!f) return;
    e.preventDefault();
    var h = Router.handler[f] || UI.aksiLapis[f]; if (h) h(e.target, e, Router.saatIni);
  });

  /* prefetch niat: kursor mendekat / jari menyentuh / fokus pada tautan → ambil data halaman tujuan */
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
      var href = a.getAttribute('href'); if (Date.now() - (niat[href] || 0) < 30000) return;
      var r = Router.parse(href), d = Halaman[r.id]; if (!d || !d.muat) return;
      niat[href] = Date.now();
      try { var x = d.muat({ params: r.params, q: r.q, st: HST[r.id] || {} }); if (x && x.length) Data.prefetch(x, true); } catch (er) { }
    }, { passive: true });
  });

  /* ===================================================================
   * 8. Komponen UI
   * ================================================================= */
  var GAMBAR_KOSONG = '<svg class="kosong-gambar" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="var(--primer-muda)"/><rect x="34" y="30" width="52" height="64" rx="8" fill="var(--kartu)" stroke="var(--garis-kuat)" stroke-width="2"/><rect x="43" y="44" width="34" height="5" rx="2.5" fill="var(--primer)" opacity=".55"/><rect x="43" y="56" width="26" height="5" rx="2.5" fill="var(--garis-kuat)"/><rect x="43" y="68" width="30" height="5" rx="2.5" fill="var(--garis-kuat)"/><circle cx="84" cy="82" r="14" fill="var(--aksen)" opacity=".9"/><path d="M79 82h10M84 77v10" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
  var UI = {
    aksiLapis: {},
    kosong: function (o) {
      o = o || {};
      return '<div class="kosong">' + (o.ikon ? '<div class="stat-ikon" style="width:72px;height:72px;margin-bottom:6px">' + ik(o.ikon, 'ik-xl') + '</div>' : GAMBAR_KOSONG) +
        '<h3>' + esc(o.judul || 'Belum ada data') + '</h3>' + (o.teks ? '<p>' + esc(o.teks) + '</p>' : '') + (o.tombol || '') + '</div>';
    },
    kerangka: function (jenis) {
      var k = function (c, st) { return '<div class="kerangka ' + c + '"' + (st ? ' style="' + st + '"' : '') + '></div>'; };
      var kartu = function () { return '<div class="kartu">' + k('k-judul') + k('k-baris') + k('k-baris', 'width:80%') + '</div>'; };
      if (jenis === 'beranda') return '<div class="beranda"><section class="b-hero"><div>' + k('k-baris', 'width:30%') + k('k-judul', 'height:52px;width:85%;margin-top:12px') + k('k-judul', 'height:34px;width:65%;margin-top:10px') + k('k-baris', 'width:90%;margin-top:22px') + k('k-baris', 'width:70%') + '<div class="b-tombol">' + k('', 'width:150px;height:50px;border-radius:999px') + k('', 'width:160px;height:50px;border-radius:999px') + '</div></div><div class="b-visual">' + k('', 'position:absolute;left:16%;bottom:0;width:58%;height:90%;border-radius:999px 999px 32px 32px') + '</div></section></div>';
      if (jenis === 'detail') return '<div class="tumpuk"><div class="kartu">' + k('k-kotak', 'height:200px') + '</div>' + kartu() + kartu() + '</div>';
      if (jenis === 'tabel') return '<div class="kartu kartu-pad-0">' + [1, 2, 3, 4, 5, 6].map(function () { return '<div class="kartu-admin-baris">' + k('k-baris', 'flex:1') + k('k-baris', 'width:80px') + '</div>'; }).join('') + '</div>';
      return '<div class="tumpuk">' + k('k-judul', 'height:28px;width:40%') + kartu() + kartu() + kartu() + kartu() + '</div>';
    },
    jenisLencana: function (j) {
      /* warna = kategori karya (sama di rak, sampul, legenda, grafik); jenis materi memakai warna netral-berbeda */
      var peta = { 'Jurnal': 'k-pub', 'Prosiding': 'k-pub', 'Bab Buku': 'k-pub', 'Publikasi': 'k-pub', 'Buku': 'k-buku', 'HKI': 'k-hki', 'Aplikasi': 'k-apl', 'Materi': 'hijau', 'Mata Kuliah': 'aksen',
        'PDF': 'biru', 'Video': 'ungu', 'Slide': 'jingga', 'Tautan': 'hijau', 'Paten': 'k-hki', 'Paten Sederhana': 'k-hki', 'Hak Cipta': 'k-hki', 'Merek': 'k-hki', 'Desain Industri': 'k-hki' };
      return '<span class="lencana ' + (peta[j] || '') + '">' + esc(j) + '</span>';
    },
    pil: function (st, teks) { var k = String(st || '').toLowerCase().replace(/\s+/g, '-'); return '<span class="pil ' + esc(k) + '">' + esc(teks || st) + '</span>'; },
    avatar: function (nama, foto, kelas) { var src = gambarUrl(foto, 200); return '<span class="avatar ' + (kelas || '') + '">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + esc(inisial(nama)) + '</span>'; },
    sampul: function (url, ikon, teks, kelas) {
      var src = gambarUrl(url, 640);
      return '<div class="sampul ' + (kelas || '') + (src ? '' : ' sampul-buatan') + '">' + ik(ikon || 'dokumen') + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'sampul-buatan\');this.remove()">' : '') + (teks && !src ? '<span class="sampul-teks">' + esc(teks) + '</span>' : '') + '</div>';
    },
    /* Sampul karya: gambar asli bila ada; bila tidak, dibuat dari judulnya menurut jenis
       (buku = sampul buku, publikasi = halaman jurnal, HKI = sertifikat, aplikasi = jendela peramban). */
    kategori: function (tipe) { return { 'Publikasi': 'k-pub', 'Buku': 'k-buku', 'HKI': 'k-hki', 'Aplikasi': 'k-apl' }[tipe] || 'k-pub'; },
    sampulKarya: function (tipe, o, kelas) {
      o = Object.assign({}, o || {}); o.judul = String(o.judul || '').replace(/^\s*\[[^\]]*\]\s*/, '');   /* label seperti "[Contoh]" tidak ikut di sampul */
      var src = gambarUrl(o.gambar, 640), jenis = { 'Publikasi': 'pub', 'Buku': 'buku', 'HKI': 'hki', 'Aplikasi': 'apl' }[tipe] || 'pub';
      var img = src ? '<img src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '';
      var j = '<span class="sg-judul">' + esc(o.judul || '') + '</span>', isi;
      if (jenis === 'buku') isi = j + '<span class="sg-sub">' + esc(o.sub || '') + '</span>';
      else if (jenis === 'pub') isi = '<span class="sg-pita">' + esc(o.wadah || 'Publikasi ilmiah') + '</span>' + j + '<span class="sg-teks"></span><span class="sg-sub">' + esc(o.sub || '') + '</span>';
      else if (jenis === 'hki') isi = '<span class="sg-segel">' + ik('lencanaCek') + '</span><span class="sg-jenis">' + esc(o.wadah || 'Hak Kekayaan Intelektual') + '</span>' + j + '<span class="sg-sub">' + esc(o.sub || '') + '</span>';
      else isi = '<span class="sg-inisial">' + esc(o.judul.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || 'A') + '</span><span class="sg-sub">' + esc(o.sub || '') + '</span>';
      return '<div class="sg ' + jenis + ' ' + (kelas || '') + '" aria-hidden="true">' + isi + img + '</div>';
    },
    /* Warna tetap per kode mata kuliah (dipilih dari 4 warna kategori) */
    warnaKode: function (kode) { var s = String(kode || ''), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return ['k-pub', 'k-apl', 'k-hki', 'k-buku'][Math.abs(h) % 4]; },
    cincin: function (persen) {
      var p = Math.max(0, Math.min(100, Math.round(persen || 0))), r = 26, kel = 2 * Math.PI * r;
      return '<span class="cincin" role="img" aria-label="Kemajuan ' + p + '%"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="6"/><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + (kel * p / 100).toFixed(1) + ' ' + kel.toFixed(1) + '"/></svg><b>' + p + '%</b></span>';
    },
    /* lapisan: lembar bawah (sheet), dialog tengah, laci kanan */
    buka: function (html, o) {
      o = o || {};
      var lapis = document.createElement('div');
      lapis.className = 'lapis' + (o.tipe === 'tengah' ? ' tengah' : o.tipe === 'laci' ? ' laci' : '');
      lapis.innerHTML = o.tipe === 'laci' ? '<div class="laci-panel" role="dialog" aria-modal="true">' + html + '</div>' : '<div class="lembar" role="dialog" aria-modal="true">' + (o.tipe === 'tengah' ? '' : '<div class="lembar-pegangan"></div>') + html + '</div>';
      var tutup = function (nilai) { if (!lapis.parentNode) return; lapis.remove(); document.removeEventListener('keydown', esc1); document.body.style.overflow = ''; if (o.saatTutup) o.saatTutup(nilai); if (fokusLama && fokusLama.focus) fokusLama.focus(); };
      var esc1 = function (e) { if (e.key === 'Escape') tutup(); };
      var fokusLama = document.activeElement;
      lapis.addEventListener('click', function (e) { if (e.target === lapis) tutup(); var t = e.target.closest('[data-tutup]'); if (t) { e.preventDefault(); tutup(); } });
      document.addEventListener('keydown', esc1);
      document.body.appendChild(lapis); document.body.style.overflow = 'hidden';
      var f = lapis.querySelector('[autofocus], input, textarea, select, button'); if (f && o.fokus !== false) setTimeout(function () { f.focus(); }, 30);
      return { el: lapis, tutup: tutup };
    },
    konfirmasi: function (o) {
      return new Promise(function (ok) {
        var l = UI.buka('<div class="tumpuk"><h3 class="judul-bag">' + esc(o.judul || 'Yakin?') + '</h3>' + (o.teks ? '<p class="muted">' + esc(o.teks) + '</p>' : '') +
          '<div class="baris" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-garis" data-tutup>Batal</button><button class="btn ' + (o.bahaya ? 'btn-bahaya' : 'btn-primer') + '" data-ya>' + esc(o.ya || 'Ya') + '</button></div></div>',
          { tipe: 'tengah', saatTutup: function (v) { ok(v === true); } });
        l.el.querySelector('[data-ya]').onclick = function () { l.tutup(true); };
      });
    },
    galatIsian: function (form, fields) {
      $$('.isian.salah', form).forEach(function (x) { x.classList.remove('salah'); var g = $('.galat', x); if (g) g.remove(); });
      var pertama = null;
      Object.keys(fields || {}).forEach(function (k) {
        var inp = form.querySelector('[name="' + k + '"]'); if (!inp) return;
        var w = inp.closest('.isian'); if (!w) return;
        w.classList.add('salah'); w.insertAdjacentHTML('beforeend', '<span class="galat">' + ik('awas', 'ik-sm') + esc(fields[k]) + '</span>');
        if (!pertama) pertama = inp;
      });
      if (pertama) pertama.focus();
    },
    sibuk: function (btn, ya) { if (!btn) return; btn.classList.toggle('sibuk', !!ya); btn.disabled = !!ya; },
    salin: function (teks) {
      var ok = function () { toast('Tersalin ke papan klip', 'sukses'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(teks).then(ok, function () { prompt('Salin teks ini:', teks); });
      else prompt('Salin teks ini:', teks);
    },
    bacaForm: function (form) {
      var o = {};
      $$('input[name], select[name], textarea[name]', form).forEach(function (el) {
        if (el.type === 'checkbox') o[el.name] = el.checked;
        else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
        else o[el.name] = el.value.trim();
      });
      return o;
    }
  };

  /* ===================================================================
   * 9. Grafik SVG buatan sendiri (garis, batang, donat)
   * ================================================================= */
  function langkahSumbu(m) { var st = m / 4; if (st <= 1) return 4; if (st <= 10) return Math.ceil(st) * 4; var p = Math.pow(10, Math.floor(Math.log10(st))), n = st / p, c = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].filter(function (x) { return x >= n - 1e-9; })[0]; return c * p * 4; }
  function skalaAtas(m) { if (m <= 0) return 4; var p = Math.pow(10, Math.floor(Math.log10(m))), n = m / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
  /* kurva halus melalui titik (monotone-ish Catmull-Rom, tidak melampaui sumbu bawah) */
  function kurva(P) {
    if (!P.length) return '';
    var d = 'M' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1);
    for (var i = 0; i < P.length - 1; i++) {
      var p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2, t = .18;
      var c1y = p1[1] + (p2[1] - p0[1]) * t, c2y = p2[1] - (p3[1] - p1[1]) * t, lo = Math.max(p1[1], p2[1]), hi = Math.min(p1[1], p2[1]);
      c1y = Math.min(lo, Math.max(hi, c1y)); c2y = Math.min(lo, Math.max(hi, c2y));
      d += ' C' + (p1[0] + (p2[0] - p0[0]) * t).toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) * t).toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }
  var Grafik = {
    _n: 0,
    garis: function (o) {
      var kecil = window.innerWidth < 640, L = o.label || [], S = o.seri || [], W = kecil ? 360 : (o.lebar || 640), H = kecil ? Math.round((o.tinggi || 240) * .8) : (o.tinggi || 240), pl = 36, pr = 12, pt = 14, pb = 28;
      if (!L.length) return '<div class="grafik-kosong">Belum ada data</div>';
      var maks = langkahSumbu(Math.max.apply(null, S.reduce(function (a, s) { return a.concat(s.data); }, [1]))), w = W - pl - pr, h = H - pt - pb;
      var x = function (i) { return pl + (L.length === 1 ? w / 2 : i * w / (L.length - 1)); }, y = function (v) { return pt + h - (v / maks) * h; };
      var g = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.judul || 'Grafik garis') + '">';
      for (var k = 0; k <= 4; k++) { var vy = maks * k / 4, yy = y(vy); g += '<line class="g-grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '"/><text x="' + (pl - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + angka(Math.round(vy * 10) / 10) + '</text>'; }
      var lompat = Math.ceil(L.length / (kecil ? 6 : 8));
      L.forEach(function (l, i) { if (i % lompat === 0 || i === L.length - 1) g += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(l) + '</text>'; });
      var uid = 'g' + (++Grafik._n);
      S.forEach(function (s, si) {
        var P = s.data.map(function (v, i) { return [x(i), y(v)]; }), d = kurva(P), dasar = y(0);
        if (s.area && P.length > 1) {
          g += '<defs><linearGradient id="' + uid + 'a' + si + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.warna + '" stop-opacity=".28"/><stop offset="1" stop-color="' + s.warna + '" stop-opacity="0"/></linearGradient></defs>';
          g += '<path d="' + d + ' L' + P[P.length - 1][0].toFixed(1) + ' ' + dasar + ' L' + P[0][0].toFixed(1) + ' ' + dasar + 'Z" fill="url(#' + uid + 'a' + si + ')"/>';
        }
        g += '<path d="' + d + '" fill="none" stroke="' + s.warna + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"' + (s.putus ? ' stroke-dasharray="5 5"' : '') + '/>';
        var mi = 0; s.data.forEach(function (v, i) { if (v >= s.data[mi]) mi = i; });
        s.data.forEach(function (v, i) {
          var puncak = s.area && i === mi && v > 0;
          g += '<circle class="g-titik" cx="' + P[i][0] + '" cy="' + P[i][1] + '" r="' + (puncak ? 6 : L.length > 16 ? 2.5 : 3.5) + '" fill="' + (puncak ? 'var(--kartu)' : s.warna) + '" stroke="' + s.warna + '" stroke-width="' + (puncak ? 3 : 0) + '"><title>' + esc(L[i] + ', ' + (s.nama ? s.nama + ': ' : '') + angka(v)) + '</title></circle>';
          if (puncak) g += '<text class="g-nilai" x="' + P[i][0] + '" y="' + (P[i][1] - 12) + '" text-anchor="middle">' + angka(v) + '</text>';
        });
      });
      return g + '</svg>';
    },
    batang: function (o) {
      var kecil = window.innerWidth < 640, L = o.label || [], D = o.data || [], W = kecil ? 360 : 640, H = kecil ? Math.round((o.tinggi || 240) * .8) : (o.tinggi || 240), pl = 36, pr = 10, pt = 22, pb = 28;
      if (!L.length) return '<div class="grafik-kosong">Belum ada data</div>';
      var maks = langkahSumbu(Math.max.apply(null, D.concat([1]))), w = W - pl - pr, h = H - pt - pb, bw = Math.min(46, w / L.length * .58);
      var gid = 'b' + (++Grafik._n), warna = o.warna || 'var(--grafik-2)';
      var g = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.judul || 'Grafik batang') + '"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + warna + '"/><stop offset="1" stop-color="' + warna + '" stop-opacity=".55"/></linearGradient></defs>';
      for (var k = 0; k <= 4; k++) { var vy = maks * k / 4, yy = pt + h - (vy / maks) * h; g += '<line class="g-grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '"/><text x="' + (pl - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + angka(Math.round(vy)) + '</text>'; }
      var lompat = Math.ceil(L.length / (kecil ? 6 : 10));
      L.forEach(function (l, i) {
        var cx = pl + (i + .5) * w / L.length, bh = Math.max(D[i] ? 2 : 0, (D[i] / maks) * h), by = pt + h - bh;
        var rr = Math.min(8, bw / 2, bh), x0 = cx - bw / 2, x1 = cx + bw / 2, yb = pt + h;
        if (bh > 0) g += '<path d="M' + x0 + ' ' + yb + ' V' + (by + rr) + ' Q' + x0 + ' ' + by + ' ' + (x0 + rr) + ' ' + by + ' H' + (x1 - rr) + ' Q' + x1 + ' ' + by + ' ' + x1 + ' ' + (by + rr) + ' V' + yb + 'Z" fill="url(#' + gid + ')"><title>' + esc(l + ': ' + angka(D[i])) + '</title></path>';
        if (o.nilai !== false && D[i] && L.length <= 12) g += '<text class="g-nilai" x="' + cx + '" y="' + (by - 6) + '" text-anchor="middle">' + angka(D[i]) + '</text>';
        if (i % lompat === 0) g += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(l) + '</text>';
      });
      return g + '</svg>';
    },
    donat: function (o) {
      var B = (o.bagian || []).filter(function (b) { return b.nilai > 0; }), tot = B.reduce(function (a, b) { return a + b.nilai; }, 0), R = 70, r = 46, c = 90;
      if (!tot) return '<div class="grafik-kosong">Belum ada data</div>';
      var a0 = -Math.PI / 2, g = '<svg class="grafik" viewBox="0 0 180 180" style="max-width:220px;margin:0 auto" role="img" aria-label="' + esc(o.judul || 'Komposisi') + '">';
      B.forEach(function (b) {
        var a1 = a0 + b.nilai / tot * Math.PI * 2 - (B.length > 1 ? .02 : 0), besar = a1 - a0 > Math.PI ? 1 : 0;
        if (B.length === 1) { g += '<circle cx="' + c + '" cy="' + c + '" r="' + (R + r) / 2 + '" fill="none" stroke="' + b.warna + '" stroke-width="' + (R - r) + '"/>'; }
        else {
          var p = function (rad, a) { return (c + rad * Math.cos(a)).toFixed(2) + ' ' + (c + rad * Math.sin(a)).toFixed(2); };
          g += '<path d="M' + p(R, a0) + ' A' + R + ' ' + R + ' 0 ' + besar + ' 1 ' + p(R, a1) + ' L' + p(r, a1) + ' A' + r + ' ' + r + ' 0 ' + besar + ' 0 ' + p(r, a0) + 'Z" fill="' + b.warna + '"><title>' + esc(b.label + ': ' + angka(b.nilai)) + '</title></path>';
        }
        a0 = a1 + (B.length > 1 ? .02 : 0);
      });
      g += '<text x="90" y="88" text-anchor="middle" style="font-size:26px;font-weight:800;fill:var(--teks)">' + angka(o.tengah != null ? o.tengah : tot) + '</text><text x="90" y="108" text-anchor="middle" style="font-size:11px">' + esc(o.teksTengah || 'Total') + '</text></svg>';
      g += '<div class="legenda">' + B.map(function (b) { return '<span><i style="background:' + b.warna + '"></i>' + esc(b.label) + '<b>' + Math.round(b.nilai / tot * 100) + '%</b></span>'; }).join('') + '</div>';
      return g;
    }
  };

  /* ===================================================================
   * 10. Shell: header, navigasi bawah/desktop, mode admin
   * ================================================================= */
  var NAV = [
    { id: 'beranda', label: 'Beranda', ikon: 'home', href: '#/' },
    { id: 'materi', label: 'Materi', ikon: 'buku', href: '#/materi' },
    { id: 'cari', label: 'Cari', ikon: 'cari', href: '#/cari', tengah: true },
    { id: 'diskusi', label: 'Diskusi', ikon: 'diskusi', href: '#/diskusi' },
    { id: 'lainnya', label: 'Lainnya', ikon: 'lainnya', href: '#/lainnya' }
  ];
  var NAV_DESKTOP = [
    { id: 'beranda', label: 'Beranda', href: '#/' }, { id: 'materi', label: 'Materi', href: '#/materi' },
    { id: 'publikasi', label: 'Publikasi', href: '#/publikasi' }, { id: 'karya', label: 'Karya', href: '#/karya' },
    { id: 'linimasa', label: 'Linimasa', href: '#/linimasa' }, { id: 'statistik', label: 'Statistik', href: '#/statistik' },
    { id: 'diskusi', label: 'Diskusi', href: '#/diskusi' }
  ];
  var Shell = {
    navAktif: 'beranda',
    pasang: function () {
      $('#navBawah').innerHTML = NAV.map(function (n) {
        return '<a class="nav-item' + (n.tengah ? ' tengah' : '') + '" href="' + n.href + '" data-nav="' + n.id + '">' + (n.tengah ? '<span class="nav-bulat">' + ik(n.ikon, 'ik-lg') + '</span>' : ik(n.ikon)) + '<span>' + n.label + '</span>' + (n.id === 'diskusi' ? '<span class="lencana-angka" data-lencana="diskusi" hidden></span>' : '') + '</a>';
      }).join('');
      $('#navDesktop').innerHTML = NAV_DESKTOP.map(function (n) { return '<a href="' + n.href + '" data-nav="' + n.id + '">' + n.label + (n.id === 'diskusi' ? '<span class="lencana-angka" data-lencana="diskusi" hidden></span>' : '') + '</a>'; }).join('');
      Tema.terapkan();
    },
    siapkan: function (def, ctx) {
      var b = document.body, mode = def.shell || 'publik';
      b.classList.toggle('mode-admin', mode === 'admin');
      b.classList.toggle('mode-polos', mode === 'polos');
      b.classList.remove('sisi-buka');
      var judul = typeof def.judul === 'function' ? def.judul(ctx) : def.judul;
      var sub = !!def.kembali;
      $('#atasMerek').hidden = sub; $('#atasKembali').hidden = !sub; $('#atasJudul').hidden = !sub;
      $('#atasJudul').textContent = sub ? (judul || '') : '';
      this.navAktif = def.nav || ctx.id;
      $$('[data-nav]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-nav') === Shell.navAktif); if (a.classList.contains('aktif')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      if (mode === 'admin' && window.AdminShell) window.AdminShell.siapkan(def, ctx, judul);
    },
    perbarui: function () {
      var me = Sesi.me, akun = $('#atasAkun');
      if (akun) akun.innerHTML = me ? '<a class="btn-ikon" href="#/lainnya" aria-label="Akun">' + UI.avatar(me.nama || me.email, me.foto, 'xs') + '</a>' : '<a class="btn btn-primer btn-kecil btn-masuk" href="#/masuk" aria-label="Masuk"><span class="label-btn">Masuk</span>' + ik('kanan', 'ik-sm') + '</a>';
      var p = Sesi.boot && Sesi.boot.profil, merek = $('#atasMerek');                 /* merek = inisial + nama dosen + jabatan */
      if (p && p.NAMA_DOSEN && merek) {
        var html = '<span class="merek-logo" aria-hidden="true">' + esc(inisial(p.NAMA_DOSEN).charAt(0)) + '</span><span class="merek-teks"><b>' + esc(p.NAMA_DOSEN) + '</b><small>' + esc(p.JABATAN || 'Portal Akademik') + '</small></span>';
        if (merek.getAttribute('data-h') !== html) { merek.innerHTML = html; merek.setAttribute('data-h', html); merek.setAttribute('aria-label', 'Beranda ' + p.NAMA_DOSEN); }
      }
      var n = Sesi.boot && Sesi.boot.badge ? Number(Sesi.boot.badge.moderasi || 0) : 0;
      $$('[data-lencana="diskusi"]').forEach(function (x) { x.hidden = !n; x.textContent = n > 99 ? '99+' : n; });
      if (window.AdminShell) window.AdminShell.perbarui();
    },
    pitaPutus: function (ya) {
      var p = $('#pitaPutus');
      if (ya && !p) { $('#isi').insertAdjacentHTML('beforebegin', '<div id="pitaPutus" class="pita-putus" role="status">' + ik('putus', 'ik-sm') + ' Tidak dapat terhubung ke server — menampilkan data tersimpan.</div>'); }
      else if (!ya && p) p.remove();
    }
  };

  /* ===================================================================
   * 11. PWA: service worker + tombol pasang
   * ================================================================= */
  var Pasang = { prompt: null };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); Pasang.prompt = e; });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
  }

  /* ===================================================================
   * 12. Mulai
   * ================================================================= */
  function mulai() {
    Tema.init(); Sesi.init(); Shell.pasang();
    Data.pulihkanSesi();
    var bootLama = Sesi.bootTersimpan();
    if (bootLama) Sesi.terapkanBoot(bootLama); else Shell.perbarui();
    if (!CFG.GAS_API_URL || /GANTI|XXXX|TEMPEL/i.test(CFG.GAS_API_URL)) {
      $('#isi').innerHTML = '<div class="isi-hal sempit">' + UI.kosong({ ikon: 'atur', judul: 'Konfigurasi belum lengkap', teks: 'Isi alamat server Google Apps Script (berakhiran /exec) di berkas js/config.js, lalu unggah ulang situs ini.' }) + '</div>';
      return;
    }
    window.addEventListener('hashchange', function () { Router.jumlahNav++; Router.tampilkan(); });
    Router.tampilkan();
    var kb = Data.kunci('app.boot', {});                                   // boot segar di latar (tanpa menunggu; menumpang permintaan halaman bila sama)
    (Data.inflight[kb] || Data._jaringan('app.boot', {}, kb, true)).then(function (b) {
      if (!b) return;
      var beda = !bootLama || hashData(b) !== hashData(bootLama);
      Sesi.terapkanBoot(b);
      if (beda && Router.saatIni) Router.segarkanDiam();
    }).catch(function () { });
    API.hangatkan('k', true);
    if (!ls('pa_katalog')) Data.prefetch([['katalog.publik', {}]]);
    setInterval(function () {                                             // polling adaptif: hanya saat tab terlihat & login
      if (document.visibilityState === 'visible' && Sesi.login()) Data._jaringan('app.boot', {}, Data.kunci('app.boot', {}), true).then(function (b) { if (b) Sesi.terapkanBoot(b); });
    }, 90000);
  }

  window.App = {
    CFG: CFG, VERSI: VERSI, $: $, $$: $$, esc: esc, debounce: debounce, angka: angka, tglPanjang: tglPanjang, tglPendek: tglPendek, relatif: relatif, keTanggal: keTanggal,
    inisial: inisial, norm: norm, idDrive: idDrive, gambarUrl: gambarUrl, domain: domain, urlAman: urlAman, sematan: sematan, ls: ls, ss: ss, hashData: hashData, BULAN: BULAN,
    toast: toast, API: API, ApiError: ApiError, Data: Data, Q: Q, T: T, Sesi: Sesi, Tema: Tema, TEMA: TEMA, Router: Router, Halaman: Halaman, HST: HST,
    UI: UI, Grafik: Grafik, Shell: Shell, Pasang: Pasang, muatSkrip: muatSkrip, GLOBAL: GLOBAL, mulai: mulai
  };
  if (document.readyState === 'complete') setTimeout(mulai, 0); else document.addEventListener('DOMContentLoaded', mulai);
})();
