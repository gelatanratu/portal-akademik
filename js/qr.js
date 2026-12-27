/* Generator kode QR ringkas (mode byte, koreksi galat M/L, versi 1–40).
   Algoritma mengikuti spesifikasi ISO/IEC 18004; struktur terinspirasi pustaka QR Nayuki (MIT). */
(function () {
  'use strict';
  var ECC = { L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28] };
  var BLOK = { L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49] };
  var FMT = { L: 1, M: 0 };

  function rawModul(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
  function dataCw(v, e) { return Math.floor(rawModul(v) / 8) - ECC[e][v] * BLOK[e][v]; }
  function kali(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function pembagi(d) { var r = []; for (var i = 0; i < d - 1; i++) r.push(0); r.push(1); var akar = 1; for (i = 0; i < d; i++) { for (var j = 0; j < r.length; j++) { r[j] = kali(r[j], akar); if (j + 1 < r.length) r[j] ^= r[j + 1]; } akar = kali(akar, 2); } return r; }
  function sisa(data, div) { var r = div.map(function () { return 0; }); data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= kali(c, f); }); }); return r; }
  function bit(x, i) { return ((x >>> i) & 1) !== 0; }

  function buat(teks, e) {
    var bytes = Array.prototype.slice.call(new TextEncoder().encode(teks));
    var v, cc;
    for (v = 1; v <= 40; v++) { cc = v < 10 ? 8 : 16; if (4 + cc + bytes.length * 8 <= dataCw(v, e) * 8) break; }
    if (v > 40) throw new Error('Teks terlalu panjang untuk kode QR');
    var bb = [], tambah = function (val, n) { for (var i = n - 1; i >= 0; i--) bb.push((val >>> i) & 1); };
    tambah(4, 4); tambah(bytes.length, cc); bytes.forEach(function (b) { tambah(b, 8); });
    var kap = dataCw(v, e) * 8;
    tambah(0, Math.min(4, kap - bb.length)); tambah(0, (8 - bb.length % 8) % 8);
    for (var pad = 0xEC; bb.length < kap; pad ^= 0xEC ^ 0x11) tambah(pad, 8);
    var data = []; for (var i = 0; i < bb.length; i += 8) { var x = 0; for (var j = 0; j < 8; j++) x = (x << 1) | bb[i + j]; data.push(x); }
    /* ECC + interleave */
    var nb = BLOK[e][v], el = ECC[e][v], raw = Math.floor(rawModul(v) / 8), nPendek = nb - raw % nb, panjangPendek = Math.floor(raw / nb), div = pembagi(el), blok = [], k = 0;
    for (i = 0; i < nb; i++) { var dat = data.slice(k, k + panjangPendek - el + (i < nPendek ? 0 : 1)); k += dat.length; var ec = sisa(dat, div); if (i < nPendek) dat.push(0); blok.push(dat.concat(ec)); }
    var akhir = [];
    for (i = 0; i < blok[0].length; i++) blok.forEach(function (b, j) { if (i !== panjangPendek - el || j >= nPendek) akhir.push(b[i]); });
    /* matriks */
    var n = v * 4 + 17, M = [], F = [];
    for (i = 0; i < n; i++) { M.push(new Array(n).fill(false)); F.push(new Array(n).fill(false)); }
    var set = function (x, y, d) { M[y][x] = d; F[y][x] = true; };
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    var finder = function (x, y) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < n && yy >= 0 && yy < n) set(xx, yy, d !== 2 && d !== 4); } };
    finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
    var pos = [];
    if (v > 1) { var na = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2; pos = [6]; for (var p = n - 7; pos.length < na; p -= step) pos.splice(1, 0, p); }
    pos.forEach(function (a, ia) { pos.forEach(function (b, ib) { if ((ia === 0 && ib === 0) || (ia === 0 && ib === pos.length - 1) || (ia === pos.length - 1 && ib === 0)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    var format = function (mask) {
      var d = FMT[e] << 3 | mask, r = d; for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var b = (d << 10 | r) ^ 0x5412;
      for (i = 0; i <= 5; i++) set(8, i, bit(b, i));
      set(8, 7, bit(b, 6)); set(8, 8, bit(b, 7)); set(7, 8, bit(b, 8));
      for (i = 9; i < 15; i++) set(14 - i, 8, bit(b, i));
      for (i = 0; i < 8; i++) set(n - 1 - i, 8, bit(b, i));
      for (i = 8; i < 15; i++) set(8, n - 15 + i, bit(b, i));
      set(8, n - 8, true);
    };
    format(0);
    if (v >= 7) { var r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); var vb = v << 12 | r; for (i = 0; i < 18; i++) { var bt = bit(vb, i), a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b, bt); set(b, a, bt); } }
    /* tempatkan kode */
    var ib = 0;
    for (var kanan = n - 1; kanan >= 1; kanan -= 2) {
      if (kanan === 6) kanan = 5;
      for (var vert = 0; vert < n; vert++) for (j = 0; j < 2; j++) {
        var xx = kanan - j, naik = ((kanan + 1) & 2) === 0, yy = naik ? n - 1 - vert : vert;
        if (!F[yy][xx] && ib < akhir.length * 8) { M[yy][xx] = bit(akhir[ib >>> 3], 7 - (ib & 7)); ib++; }
      }
    }
    var masker = function (m) {
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        if (F[y][x]) continue;
        var inv;
        switch (m) {
          case 0: inv = (x + y) % 2 === 0; break; case 1: inv = y % 2 === 0; break; case 2: inv = x % 3 === 0; break; case 3: inv = (x + y) % 3 === 0; break;
          case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break; case 5: inv = x * y % 2 + x * y % 3 === 0; break;
          case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break; default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
        if (inv) M[y][x] = !M[y][x];
      }
    };
    var penalti = function () {
      var s = 0, y, x, tambahRiwayat = function (len, h) { if (h[0] === 0) len += n; h.pop(); h.unshift(len); };
      var hitungPola = function (h) { var m = h[1], inti = m > 0 && h[2] === m && h[3] === m * 3 && h[4] === m && h[5] === m; return (inti && h[0] >= m * 4 && h[6] >= m ? 1 : 0) + (inti && h[6] >= m * 4 && h[0] >= m ? 1 : 0); };
      var garis = function (ambil) {
        for (var a = 0; a < n; a++) {
          var warna = false, run = 0, h = [0, 0, 0, 0, 0, 0, 0];
          for (var b = 0; b < n; b++) {
            if (ambil(a, b) === warna) { run++; if (run === 5) s += 3; else if (run > 5) s++; }
            else { tambahRiwayat(run, h); if (!warna) s += hitungPola(h) * 40; warna = ambil(a, b); run = 1; }
          }
          if (warna) { tambahRiwayat(run, h); run = 0; }
          run += n; tambahRiwayat(run, h); s += hitungPola(h) * 40;
        }
      };
      garis(function (a, b) { return M[a][b]; }); garis(function (a, b) { return M[b][a]; });
      for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++) { var c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) s += 3; }
      var gelap = 0; M.forEach(function (row) { row.forEach(function (c) { if (c) gelap++; }); });
      var tot = n * n; s += (Math.ceil(Math.abs(gelap * 20 - tot * 10) / tot) - 1) * 10;
      return s;
    };
    var terbaik = 0, min = Infinity;
    for (var m = 0; m < 8; m++) { masker(m); format(m); var pn = penalti(); if (pn < min) { min = pn; terbaik = m; } masker(m); }
    masker(terbaik); format(terbaik);
    return M;
  }

  function svg(teks, o) {
    o = o || {};
    var M = buat(teks, o.ecc || (teks.length > 120 ? 'L' : 'M')), n = M.length, b = o.batas == null ? 2 : o.batas, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (M[y][x]) d += 'M' + (x + b) + ' ' + (y + b) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 2 * b) + ' ' + (n + 2 * b) + '" shape-rendering="crispEdges" role="img" aria-label="Kode QR"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#111827"/></svg>';
  }
  var api = { svg: svg, matriks: buat };
  if (typeof window !== 'undefined') window.QR = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
