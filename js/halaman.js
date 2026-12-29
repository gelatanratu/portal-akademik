/* =====================================================================
 * halaman.js — Halaman publik & mahasiswa: Beranda, Materi, Detail MK,
 * Belajar (pemutar + kuis + komentar), Diskusi, Cari, Publikasi, Karya,
 * Linimasa, Statistik, Lainnya, Masuk, Favorit, Profil.
 * Setiap halaman mendeklarasikan muat(q) dengan kunci yang sama persis
 * dengan yang dipakai render → prefetch niat & batch otomatis berlaku.
 * ===================================================================== */
(function () {
  'use strict';
  var A = window.App, esc = A.esc, Q = A.Q, T = A.T, UI = A.UI, Sesi = A.Sesi, Router = A.Router, Data = A.Data, toast = A.toast, angka = A.angka, Grafik = A.Grafik;

  /* ---------- data umum */
  var TIPE = {
    Publikasi: { ikon: 'dokumen', hal: '#/publikasi' }, Buku: { ikon: 'bukuTutup', hal: '#/karya?tab=buku' }, HKI: { ikon: 'lencanaCek', hal: '#/karya?tab=hki' },
    Aplikasi: { ikon: 'aplikasi', hal: '#/karya?tab=aplikasi' }, 'Mata Kuliah': { ikon: 'toga' }, Materi: { ikon: 'buku' }
  };
  var IKON_JENIS = { PDF: 'dokumen', Video: 'video', Slide: 'slide', Tautan: 'tautan' };
  function semuaKarya(k) {
    var out = [];
    (k.publikasi || []).forEach(function (r) { out.push({ tipe: 'Publikasi', id: r.id, judul: r.judul, tahun: +r.tahun || 0, sub: r.jenis, meta: [r.penerbit, r.penulis].filter(Boolean).join(', '), tautan: r.tautan_jurnal || (r.doi ? 'https://doi.org/' + r.doi : ''), topik: r.topik, jenis: r.jenis, r: r }); });
    (k.buku || []).forEach(function (r) { out.push({ tipe: 'Buku', id: r.id, judul: r.judul, tahun: +r.tahun || 0, sub: r.penerbit, meta: [r.penerbit, r.isbn ? 'ISBN ' + r.isbn : ''].filter(Boolean).join(', '), tautan: r.tautan, gambar: r.sampul, deskripsi: r.deskripsi, topik: r.topik, jenis: 'Buku', r: r }); });
    (k.hki || []).forEach(function (r) { out.push({ tipe: 'HKI', id: r.id, judul: r.judul, tahun: +r.tahun || 0, sub: r.jenis, meta: [r.jenis, r.nomor_pendaftaran ? 'No. ' + r.nomor_pendaftaran : ''].filter(Boolean).join(', '), tautan: r.tautan, deskripsi: r.deskripsi, topik: r.topik, jenis: r.jenis, r: r }); });
    (k.aplikasi || []).forEach(function (r) { out.push({ tipe: 'Aplikasi', id: r.id, judul: r.nama, tahun: +r.tahun || 0, sub: r.teknologi, meta: r.teknologi, tautan: r.tautan_demo, gambar: r.gambar, deskripsi: r.deskripsi, topik: r.topik, jenis: 'Aplikasi', r: r }); });
    return out;
  }
  function daftarTahun(items) { var t = {}; items.forEach(function (x) { if (x.tahun) t[x.tahun] = 1; }); return Object.keys(t).map(Number).sort(function (a, b) { return b - a; }); }
  function rentangTahun(items, maks) {
    var t = daftarTahun(items); if (!t.length) return [];
    var hi = t[0], lo = Math.max(t[t.length - 1], hi - (maks || 8) + 1), out = [];
    for (var y = lo; y <= hi; y++) out.push(y);
    return out;
  }
  function kartuMasuk(judul, teks) {
    return '<div class="kartu tengah tumpuk" style="justify-items:center;padding:28px 20px">' +
      '<div class="masuk-logo" style="margin:0">' + ik('gembok', 'ik-xl') + '</div><h3 class="judul-bag">' + esc(judul || 'Masuk untuk melanjutkan') + '</h3>' +
      '<p class="muted" style="max-width:40ch">' + esc(teks || 'Masuk dengan akun Google untuk membuka materi kuliah, mengerjakan kuis, dan berdiskusi.') + '</p>' +
      '<a class="btn btn-primer btn-besar" href="#/masuk?ke=' + encodeURIComponent(location.hash) + '">' + ik('login') + 'Masuk dengan Google</a></div>';
  }
  function kunciMuat(d) { return Promise.all(d.map(function (x) { return Q(x[0], x[1]); })); }
  function opsiSampul(x) {
    var r = x.r || {};
    if (x.tipe === 'Publikasi') return { judul: x.judul, wadah: r.penerbit || r.jenis, sub: [r.jenis, x.tahun].filter(Boolean).join(', ') };
    if (x.tipe === 'Buku') return { judul: x.judul, gambar: x.gambar, sub: r.penulis || r.penerbit };
    if (x.tipe === 'HKI') return { judul: x.judul, wadah: r.jenis, sub: r.nomor_pendaftaran ? 'No. ' + r.nomor_pendaftaran : '' };
    return { judul: x.judul, gambar: x.gambar, sub: r.teknologi };
  }
  /* ---------- potongan Beranda bergaya portofolio */
  var KILAU = '<svg class="b-kilau" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M20 30 8 22"/><path d="M27 23 22 7"/><path d="M33 27 43 14"/></svg>';
  var GORES = '<svg viewBox="0 0 150 16" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M4 12C40 5 92 2 146 6"/></svg>';
  var GUMPAL = '<svg class="b-gumpal" viewBox="0 0 500 500" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M455.5 309Q433 368 384.5 412T265 467.5 140 431 63 312 78 171.5 186 73 325 67 436 145.5 478 250.5 455.5 309Z"/></svg>';
  var PANAH_LENGKUNG = '<svg viewBox="0 0 46 34" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4c4 14 16 22 34 24"/><path d="m31 22 8 6-9 4"/></svg>';
  function fotoAtauMonogram(url, nama, terang) {
    var src = A.gambarUrl(url, 900);
    var mono = '<span class="b-monogram' + (terang ? ' terang' : '') + '"><b>' + esc(A.inisial(nama).charAt(0)) + '</b><i></i></span>';
    return src ? '<img src="' + esc(src) + '" alt="Foto ' + esc(nama) + '" referrerpolicy="no-referrer" onerror="this.outerHTML=this.nextElementSibling.innerHTML"><template>' + mono + '</template>' : mono;
  }
  /* Klik alamat email: tampilkan pilihan, karena mailto: diam saja bila perangkat tidak punya aplikasi email */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (!a || a.hasAttribute('data-langsung')) return;
    e.preventDefault();
    var surel = a.getAttribute('href').slice(7);
    var l = UI.buka('<div class="tumpuk"><h3 class="judul-bag">Hubungi lewat email</h3><p class="muted" style="overflow-wrap:anywhere">' + esc(surel) + '</p>' +
      '<a class="btn btn-primer" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=' + encodeURIComponent(surel) + '" target="_blank" rel="noopener">Tulis di Gmail</a>' +
      '<a class="btn btn-garis" data-langsung href="mailto:' + esc(surel) + '">Buka aplikasi email</a>' +
      '<button type="button" class="btn btn-garis" data-salin>Salin alamat email</button>' +
      '<button type="button" class="btn btn-hantu" data-tutup>Tutup</button></div>', { tipe: 'tengah', fokus: false });
    l.el.querySelector('[data-salin]').onclick = function () { UI.salin(surel); l.tutup(); };
  });

  function tautanSosial(p) {
    return [['TAUTAN_SCHOLAR', 'Google Scholar', ik('toga')], ['TAUTAN_SINTA', 'SINTA', 'S'], ['TAUTAN_ORCID', 'ORCID', 'iD'], ['EMAIL_KONTAK', 'Email', ik('surel')]].filter(function (x) { return p[x[0]]; }).map(function (x) {
      var href = x[0] === 'EMAIL_KONTAK' ? 'mailto:' + String(p[x[0]]).trim() : A.urlAman(p[x[0]]);
      return '<a href="' + esc(href) + '"' + (x[0] === 'EMAIL_KONTAK' ? '' : ' target="_blank" rel="noopener"') + ' aria-label="' + x[1] + '" title="' + x[1] + '">' + x[2] + '</a>';
    }).join('');
  }
  function kalimatAwal(teks, maks) {
    var t = String(teks || '').replace(/\s+/g, ' ').trim(); if (t.length <= maks) return t;
    var potong = t.slice(0, maks), titik = potong.lastIndexOf('. ');
    return titik > 60 ? potong.slice(0, titik + 1) : potong.replace(/\s+\S*$/, '') + '…';
  }
  function singkatanMk(nama) { var w = String(nama || '').replace(/^\s*\[[^\]]*\]\s*/, '').split(/\s+/).filter(function (x) { return /^[A-Za-z]/.test(x) && !/^(dan|di|ke|dari|untuk)$/i.test(x); }); return (w[0] || '?').charAt(0).toUpperCase() + (w[1] ? w[1].charAt(0).toLowerCase() : ''); }

  /* =====================================================================
   * BERANDA
   * =================================================================== */
  Router.daftar('beranda', {
    judul: 'Beranda', nav: 'beranda', kerangka: 'beranda',
    muat: function () { return [['app.boot', {}], ['katalog.publik', {}]].concat(Sesi.login() ? [['belajar.katalog', {}]] : []); },
    render: function (ctx) {
      return kunciMuat(this.muat()).then(function (h) {
        if (ctx.basi()) return;
        var boot = h[0] || {}, kat = h[1] || {}, bel = h[2], p = boot.profil || {}, semua = semuaKarya(kat);
        var nama = p.NAMA_DOSEN || 'Portal Akademik', jab = String(p.JABATAN || '').trim(), kata = jab.split(/\s+/), jabA = kata.shift() || '', jabB = kata.join(' ');
        var pub = kat.publikasi || [], sitasi = pub.reduce(function (a, r) { return a + (Number(r.sitasi) || 0); }, 0);
        var lain = (kat.buku || []).length + (kat.hki || []).length + (kat.aplikasi || []).length;
        var slogan = p.SLOGAN === undefined ? 'Mengajar, Meneliti, Berkarya' : (String(p.SLOGAN).trim() === '-' ? '' : String(p.SLOGAN || ''));
        var intro = kalimatAwal(p.BIO, 170) || 'Selamat datang di portal pembelajaran saya. Di sini tersedia materi kuliah, publikasi, buku, HKI, dan aplikasi yang saya kembangkan.';
        var sosial = tautanSosial(p), html = '';

        /* 1. Hero: sapaan, nama, peran, ajakan, tombol, tautan profil + foto di atas kotak merah */
        html += '<section class="b-hero"><span class="b-titik" aria-hidden="true"></span><div class="b-hero-teks">' +
          '<p class="b-halo">Halo, saya</p><h1 class="b-nama">' + esc(nama).replace(/, (.+)$/, ', <span class="b-gelar">$1</span>') + '</h1>' +
          (jab ? '<p class="b-peran"><b>' + esc(jabA) + '</b> ' + esc(jabB) + '</p>' : '') +
          '<p class="b-intro">' + esc(intro) + '</p>' +
          '<p class="b-ajak">Mari belajar dan <b>berkarya</b> bersama! ' + ik('hati') + '</p>' +
          '<div class="b-tombol"><a class="btn btn-primer btn-besar" href="#/karya">Lihat Karya ' + ik('kanan', 'ik-sm') + '</a><a class="btn btn-garis btn-besar" href="#/materi">Materi Kuliah ' + ik('buku', 'ik-sm') + '</a></div>' +
          (sosial ? '<div class="b-sosial">' + sosial + '</div>' : '') + '</div>' +
          '<div class="b-visual">' + GUMPAL + '<span class="b-kotak" aria-hidden="true"></span>' + KILAU + '<div class="b-foto">' + fotoAtauMonogram(p.FOTO_PROFIL, nama) + '</div>' +
          (slogan ? '<p class="b-slogan tulis">' + slogan.split(/,\s*/).map(function (s, i, arr) { return '<span>' + esc(s + (i < arr.length - 1 ? ',' : '')) + '</span>'; }).join('') + GORES + '</p>' : '') +
          '</div></section>';

        /* lanjutkan belajar (mahasiswa yang sudah masuk) */
        if (bel) {
          var terakhir = Object.keys(bel.progres || {}).sort(function (a, b) { return String(bel.progres[b]).localeCompare(String(bel.progres[a])); })[0];
          var mt = terakhir && (bel.materi || []).filter(function (m) { return m.id === terakhir; })[0];
          if (mt) {
            var mkL = (bel.mataKuliah || []).filter(function (m) { return m.id === mt.id_mata_kuliah; })[0] || {};
            html += '<a class="kartu kartu-klik lanjut-kartu" style="margin-top:28px" href="#/belajar/' + encodeURIComponent(mt.id) + '"><span class="lanjut-ikon">' + ik('putar', 'ik-lg ik-isi') + '</span><div style="min-width:0;flex:1"><div class="mini" style="opacity:.85">Lanjutkan belajar, ' + esc(mkL.kode || '') + '</div><div class="tebal potong">' + esc(mt.judul) + '</div></div>' + ik('chevKanan') + '</a>';
          }
        }

        /* 2. Mata kuliah yang diampu (kartu dengan bilah kemajuan) */
        var mks = (bel ? bel.mataKuliah : kat.mataKuliah) || [];
        if (mks.length) {
          var nMat = {}, nBuka = {};
          if (bel) (bel.materi || []).forEach(function (m) { nMat[m.id_mata_kuliah] = (nMat[m.id_mata_kuliah] || 0) + 1; if (bel.progres && bel.progres[m.id]) nBuka[m.id_mata_kuliah] = (nBuka[m.id_mata_kuliah] || 0) + 1; });
          html += '<section class="b-sesi b-mk"><div class="b-mk-teks"><p class="alis">Mata kuliah</p><h2 class="b-judul">Materi Kuliah yang Saya Ampu</h2>' +
            '<p class="b-sub">Materi, kuis latihan, dan ruang diskusi tersedia untuk setiap pertemuan.</p><a class="btn btn-garis-primer" href="#/materi">Jelajahi Materi ' + ik('kanan', 'ik-sm') + '</a></div><div class="b-mk-kartu">' +
            mks.slice(0, 4).map(function (m) {
              var n = bel ? (nMat[m.id] || 0) : (Number(m.n_materi) || 0), total = Math.max(n, Number(m.jumlah_pertemuan) || 0) || n || 1;
              var nilai = bel ? (nBuka[m.id] || 0) : n, persen = Math.round(nilai / total * 100);
              var ket = bel ? nilai + ' dari ' + total + ' pertemuan dibuka' : n + ' dari ' + total + ' pertemuan tersedia';
              return '<a class="kartu b-keahlian ' + UI.warnaKode(m.kode) + '" href="#/mk/' + encodeURIComponent(m.id) + '" title="' + esc(ket) + '"><span class="b-ikon" aria-hidden="true">' + esc(singkatanMk(m.nama)) + '</span>' +
                '<b>' + esc(m.nama) + '</b><small>' + esc([m.kode, m.semester ? 'Semester ' + m.semester : ''].filter(Boolean).join(', ')) + '</small>' +
                '<span class="b-bar"><span class="progres" role="img" aria-label="' + esc(ket) + '"><i style="width:' + persen + '%"></i></span>' + persen + '%</span></a>';
            }).join('') + '</div></section>';
        }

        /* 3. Tentang saya: foto kedua, lencana tahun berkarya, bio, angka */
        var tahunKarya = daftarTahun(semua), lamaKarya = tahunKarya.length ? (new Date().getFullYear() - tahunKarya[tahunKarya.length - 1] + 1) : 0;
        html += '<section class="b-sesi b-tentang"><div class="b-tentang-visual"><span class="b-aksen-merah" aria-hidden="true"></span><div class="b-foto2">' + fotoAtauMonogram(p.FOTO_TENTANG || p.FOTO_PROFIL, nama, true) + '</div>' +
          '<p class="b-tulisan tulis" aria-hidden="true">Belajar<br>Bersama' + PANAH_LENGKUNG + '</p>' +
          '<div class="b-lencana-kartu"><span>' + ik(lamaKarya ? 'penghargaan' : 'toga') + '</span><div><b>' + (lamaKarya ? lamaKarya : mks.length) + '</b><small>' + (lamaKarya ? 'Tahun berkarya' : 'Mata kuliah diampu') + '</small></div></div></div>' +
          '<div class="b-tentang-teks"><span class="b-titik" aria-hidden="true"></span><p class="alis">Tentang saya</p><h2 class="b-judul" style="font-size:clamp(28px,3.6vw,42px)">Saya ' + esc(nama) + '</h2>' +
          '<p class="b-peran2">' + esc([jab, p.INSTITUSI].filter(Boolean).join(', ')) + '</p>' +
          '<p class="b-bio">' + esc(p.BIO || 'Profil singkat dosen akan tampil di sini setelah diisi di Pengaturan.') + '</p>' +
          '<div class="b-statistik"><div><b>' + angka(pub.length) + '</b><small>Publikasi</small></div><div><b>' + angka(sitasi) + '</b><small>Sitasi</small></div><div><b>' + angka(lain) + '</b><small>Buku, HKI &amp; aplikasi</small></div></div>' +
          '<a class="btn btn-primer" href="#/linimasa">Lihat Perjalanan Karya ' + ik('kanan', 'ik-sm') + '</a></div></section>';

        /* 4. Karya terbaru (kartu bergambar) */
        var terbaru = semua.slice().sort(function (a, b) { return b.tahun - a.tahun; }).slice(0, 4);
        html += '<section class="b-sesi"><div class="b-kepala"><div><p class="alis">Karya saya</p><h2 class="b-judul">Karya Terbaru</h2><p class="b-sub">Publikasi, buku, HKI, dan aplikasi yang sudah saya hasilkan.</p></div><a class="tautan-merah" href="#/linimasa">Lihat Semua Karya ' + ik('kanan', 'ik-sm') + '</a></div>' +
          (terbaru.length ? '<div class="b-proyek">' + terbaru.map(function (x) {
            return '<a class="kartu b-proyek-kartu ' + UI.kategori(x.tipe) + '" href="' + esc(A.urlAman(x.tautan) || TIPE[x.tipe].hal) + '"' + (x.tautan ? ' target="_blank" rel="noopener"' : '') + '>' +
              '<div class="b-proyek-gambar">' + UI.sampulKarya(x.tipe, opsiSampul(x)) + '</div>' +
              '<div class="b-proyek-badan"><div><b>' + esc(x.judul) + '</b><small>' + esc([x.tipe === 'Publikasi' ? (x.jenis || 'Publikasi') : x.tipe, x.tahun || ''].filter(Boolean).join(', ')) + '</small></div><span class="b-panah" aria-hidden="true">' + ik('kanan') + '</span></div></a>';
          }).join('') + '</div>' : UI.kosong({ judul: 'Belum ada karya', teks: 'Karya yang ditayangkan akan muncul di sini.' })) + '</section>';

        /* 5. Pita ajakan kolaborasi */
        var surel = String(p.EMAIL_KONTAK || '').trim();
        html += '<section class="b-ajakan">' + KILAU + '<div><p class="alis">Mari berkolaborasi</p><h2>Punya Ide Penelitian atau Kolaborasi?</h2><p>Saya terbuka untuk kolaborasi riset, pengabdian, dan diskusi akademik. Mari wujudkan karya yang bermanfaat bersama.</p></div>' +
          '<div class="b-ajakan-aksi"><a class="btn btn-primer btn-besar" href="' + (surel ? 'mailto:' + esc(surel) : '#/diskusi') + '">' + (surel ? 'Hubungi Saya' : 'Mulai Diskusi') + ' ' + ik('kanan', 'ik-sm') + '</a>' + ik('hati') + '</div></section>';

        /* 6. Kaki situs */
        html += '<footer class="b-kaki"><div class="b-kaki-atas"><a class="merek" href="#/"><span class="merek-logo" aria-hidden="true">' + esc(A.inisial(nama).charAt(0)) + '</span><span class="merek-teks"><b>' + esc(nama) + '</b><small>' + esc(jab || 'Portal Akademik') + '</small></span></a>' +
          '<nav aria-label="Navigasi kaki">' + [['#/', 'Beranda'], ['#/materi', 'Materi'], ['#/publikasi', 'Publikasi'], ['#/karya', 'Karya'], ['#/linimasa', 'Linimasa'], ['#/statistik', 'Statistik']].map(function (x, i) { return '<a href="' + x[0] + '"' + (i === 0 ? ' class="aktif"' : '') + '>' + x[1] + '</a>'; }).join('') + '</nav>' +
          (sosial ? '<div class="b-sosial">' + sosial + '</div>' : '<span></span>') + '</div>' +
          '<div class="b-kaki-bawah"><span>© ' + new Date().getFullYear() + ' ' + esc(nama) + (/\.$/.test(nama) ? '' : '.') + ' Hak cipta dilindungi.</span><span>Portal Akademik ' + ik('hati') + '</span></div></footer>';

        ctx.el.innerHTML = '<div class="beranda">' + html + '</div>';
        if (Sesi.login() && !bel) Data.prefetch([['belajar.katalog', {}]]);
      });
    }
  });

  /* =====================================================================
   * MATERI KULIAH (daftar)
   * =================================================================== */
  function dataBelajar() { return Sesi.login() ? Q('belajar.katalog', {}) : Q('katalog.publik', {}).then(function (k) { return { mataKuliah: k.mataKuliah || [], materi: null, publik: true }; }); }
  function gambarDaftarMk(ctx, d) {
    var st = ctx.st, q = A.norm(st.q || ''), mks = d.mataKuliah || [];
    var nMat = {}, nLihat = {};
    if (d.materi) d.materi.forEach(function (m) { nMat[m.id_mata_kuliah] = (nMat[m.id_mata_kuliah] || 0) + 1; if (d.progres && d.progres[m.id]) nLihat[m.id_mata_kuliah] = (nLihat[m.id_mata_kuliah] || 0) + 1; });
    var list = mks.filter(function (m) { return (!st.sem || String(m.semester) === st.sem) && (!q || A.norm(m.nama + ' ' + m.kode + ' ' + m.deskripsi).indexOf(q) >= 0); });
    if (!list.length) return UI.kosong({ ikon: 'cari', judul: mks.length ? 'Tidak ada yang cocok' : 'Belum ada mata kuliah', teks: mks.length ? 'Coba kata kunci atau semester lain.' : 'Mata kuliah yang ditayangkan dosen akan muncul di sini.' });
    return '<div class="grid-auto">' + list.map(function (m) {
      var n = d.materi ? (nMat[m.id] || 0) : (m.n_materi || 0), dl = nLihat[m.id] || 0, total = Math.max(n, Number(m.jumlah_pertemuan) || 0) || n;
      var persen = total ? Math.round(dl / total * 100) : 0;
      return '<a class="kartu kartu-klik mk-kartu ' + UI.warnaKode(m.kode) + '" href="#/mk/' + encodeURIComponent(m.id) + '">' +
        '<div class="mk-ubin">' + ik('toga') + '<div><b>' + esc(m.kode) + '</b>' + (m.semester ? '<small>Semester ' + esc(m.semester) + '</small>' : '') + '</div></div>' +
        '<div class="mk-badan"><div class="baris-antara" style="align-items:flex-start"><h3>' + esc(m.nama) + '</h3>' + (m.status_tayang && m.status_tayang !== 'Tayang' ? UI.pil('Draf') : '') + '</div>' +
        '<p class="muted kecil potong-2">' + esc(m.deskripsi || '') + '</p>' +
        (d.materi ? '<div class="mk-progres"><div class="baris-antara mini" style="margin-bottom:6px"><span class="muted">' + dl + ' dari ' + total + ' pertemuan dibuka</span><span class="tebal angka">' + persen + '%</span></div><div class="progres"><i style="width:' + persen + '%"></i></div></div>' : '<p class="mini muted mk-progres mk-jumlah">' + ik('buku', 'ik-sm') + ' ' + n + ' materi tersedia</p>') +
        '</div></a>';
    }).join('') + '</div>';
  }
  Router.daftar('materi', {
    judul: 'Materi Kuliah', nav: 'materi', kerangka: 'daftar',
    muat: function () { return Sesi.login() ? [['belajar.katalog', {}]] : [['katalog.publik', {}]]; },
    render: function (ctx) {
      return dataBelajar().then(function (d) {
        if (ctx.basi()) return;
        ctx.st.data = d;
        var sem = {}; (d.mataKuliah || []).forEach(function (m) { if (m.semester) sem[m.semester] = 1; });
        var html = '<div class="tumpuk"><div class="baris-antara"><div class="kepala-hal"><p class="alis">Mata kuliah</p><h1 class="judul-hal">Materi Kuliah</h1></div>' + (Sesi.login() ? '<a class="btn btn-garis btn-kecil" href="#/favorit">' + ik('bintang', 'ik-sm') + 'Favorit</a>' : '') + '</div>';
        if (d.publik) html += '<div class="catatan">' + ik('gembok') + '<span>Daftar mata kuliah terbuka untuk umum. <a href="#/masuk?ke=%23%2Fmateri"><b>Masuk dengan Google</b></a> untuk membuka materi, kuis, dan diskusi.</span></div>';
        html += '<label class="input-ikon cari-besar">' + ik('cari') + '<input class="input" type="search" placeholder="Cari nama mata kuliah atau kode (contoh: IF-301)" value="' + esc(ctx.st.q || '') + '" data-input="cari-mk" aria-label="Cari mata kuliah"></label>';
        html += '<div class="chip-baris"><button class="chip' + (!ctx.st.sem ? ' aktif' : '') + '" data-aksi="sem" data-v="">Semua</button>' + Object.keys(sem).sort(function (a, b) { return a - b; }).map(function (s) { return '<button class="chip' + (ctx.st.sem === s ? ' aktif' : '') + '" data-aksi="sem" data-v="' + esc(s) + '">Semester ' + esc(s) + '</button>'; }).join('') + '</div>';
        html += '<div id="daftarMk">' + gambarDaftarMk(ctx, d) + '</div></div>';
        ctx.el.innerHTML = html;
      });
    },
    aksi: {
      'cari-mk': A.debounce(function (el, e, ctx) { ctx.st.q = el.value; var w = document.getElementById('daftarMk'); if (w) w.innerHTML = gambarDaftarMk(ctx, ctx.st.data); }, 120),
      'sem': function (el, e, ctx) { ctx.st.sem = el.getAttribute('data-v'); A.$$('[data-aksi="sem"]').forEach(function (b) { b.classList.toggle('aktif', b === el); }); var w = document.getElementById('daftarMk'); if (w) w.innerHTML = gambarDaftarMk(ctx, ctx.st.data); }
    }
  });

  /* =====================================================================
   * DETAIL MATA KULIAH
   * =================================================================== */
  function togelFavorit(id, aktif) {
    Data.ubahLokal('belajar.katalog', {}, function (d) { d.favorit = (d.favorit || []).filter(function (x) { return x !== id; }); if (aktif) d.favorit.push(id); });
    Data.ubahLokal('materi.detail', { id: id }, function (d) { d.favorit = aktif; });
    T('materi.favorit', { id: id, aktif: aktif }, { diam: true, pengaruh: [] }).then(function () { toast(aktif ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit', 'sukses', 1800); }, function (er) {
      Data.ubahLokal('belajar.katalog', {}, function (d) { d.favorit = (d.favorit || []).filter(function (x) { return x !== id; }); if (!aktif) d.favorit.push(id); });
      toast(er.message, 'galat'); Router.segarkanDiam();
    });
  }
  Router.daftar('mk', {
    judul: function (ctx) { return ctx.st.judul || 'Mata Kuliah'; }, nav: 'materi', kembali: '#/materi', kerangka: 'detail',
    muat: function () { return Sesi.login() ? [['belajar.katalog', {}]] : [['katalog.publik', {}]]; },
    render: function (ctx) {
      var id = ctx.params[0];
      return dataBelajar().then(function (d) {
        if (ctx.basi()) return;
        var mk = (d.mataKuliah || []).filter(function (m) { return m.id === id; })[0];
        if (!mk) { ctx.el.innerHTML = UI.kosong({ ikon: 'toga', judul: 'Mata kuliah tidak ditemukan', teks: 'Mungkin belum ditayangkan atau sudah dihapus.', tombol: '<a class="btn btn-primer" href="#/materi">Kembali ke daftar</a>' }); return; }
        ctx.st.judul = mk.nama; document.getElementById('atasJudul').textContent = mk.nama;
        var tab = ctx.q.tab || 'pertemuan';
        var matMk = (d.materi || []).filter(function (m) { return m.id_mata_kuliah === id; }), nBuka = matMk.filter(function (m) { return d.progres && d.progres[m.id]; }).length;
        var html = '<div class="tumpuk-lg sempit"><section class="hero-mk hero-sempit ' + UI.warnaKode(mk.kode) + '"><div class="baris bungkus"><span class="kaca">' + ik('toga', 'ik-sm') + esc(mk.kode) + '</span>' + (mk.semester ? '<span class="kaca">Semester ' + esc(mk.semester) + '</span>' : '') + (mk.jumlah_pertemuan ? '<span class="kaca">' + esc(mk.jumlah_pertemuan) + ' pertemuan</span>' : '') + '</div>' +
          '<h1>' + esc(mk.nama) + '</h1><p class="potong-3">' + esc(mk.deskripsi || '') + '</p>' +
          (d.publik ? '' : '<div class="hero-mk-baris">' + UI.cincin(matMk.length ? nBuka / matMk.length * 100 : 0) + '<div><div class="tebal">' + nBuka + ' dari ' + matMk.length + ' materi sudah dibuka</div><div class="mini" style="opacity:.85">' + (matMk.length && nBuka === matMk.length ? 'Semua materi sudah Anda buka.' : 'Lanjutkan dari materi yang belum bertanda centang.') + '</div></div></div>') +
          '</section>';
        if (d.publik) { ctx.el.innerHTML = html + kartuMasuk('Masuk untuk membuka materi', 'Mata kuliah ini memiliki ' + (mk.n_materi || 0) + ' materi. Masuk dengan akun Google untuk membuka materi, kuis, dan diskusi.') + '</div>'; return; }
        var materi = (d.materi || []).filter(function (m) { return m.id_mata_kuliah === id; });
        var fav = {}; (d.favorit || []).forEach(function (x) { fav[x] = 1; });
        html += '<div class="tab-bar" role="tablist">' + [['pertemuan', 'Pertemuan', materi.length], ['deskripsi', 'Deskripsi'], ['diskusi', 'Diskusi']].map(function (t) { return '<a class="tab' + (tab === t[0] ? ' aktif' : '') + '" role="tab" href="#/mk/' + encodeURIComponent(id) + (t[0] === 'pertemuan' ? '' : '?tab=' + t[0]) + '">' + t[1] + (t[2] != null ? ' <span class="lencana">' + t[2] + '</span>' : '') + '</a>'; }).join('') + '</div>';
        if (tab === 'deskripsi') {
          html += '<div class="kartu tumpuk"><p style="white-space:pre-line">' + esc(mk.deskripsi || 'Belum ada deskripsi.') + '</p><hr class="pemisah"><div class="grid-2 kecil"><div><div class="muted">Kode</div><b>' + esc(mk.kode) + '</b></div><div><div class="muted">Semester</div><b>' + esc(mk.semester || '-') + '</b></div><div><div class="muted">Jumlah pertemuan</div><b>' + esc(mk.jumlah_pertemuan || materi.length) + '</b></div><div><div class="muted">Materi tersedia</div><b>' + materi.length + '</b></div></div></div>';
          ctx.el.innerHTML = html + '</div>'; return;
        }
        if (tab === 'diskusi') {
          return Q('komentar.saya', {}).then(function (k) {
            if (ctx.basi()) return;
            var ids = {}; materi.forEach(function (m) { ids[m.id] = 1; });
            var list = (k.terbaru || []).filter(function (x) { return ids[x.id_materi]; });
            html += list.length ? '<div class="tumpuk">' + list.map(kartuDiskusi).join('') + '</div>' : UI.kosong({ ikon: 'diskusi', judul: 'Belum ada diskusi', teks: 'Buka salah satu materi lalu tulis pertanyaan di tab Komentar.' });
            ctx.el.innerHTML = html + '</div>';
          });
        }
        if (!materi.length) html += UI.kosong({ judul: 'Materi belum tersedia', teks: 'Dosen belum menayangkan materi untuk mata kuliah ini.' });
        else {
          html += '<div class="baris-antara mini muted"><span class="tebal">' + materi.length + ' materi pertemuan</span><span>' + Object.keys(d.progres || {}).filter(function (x) { return materi.some(function (m) { return m.id === x; }); }).length + ' sudah dibuka</span></div>';
          html += '<div class="tumpuk">' + materi.map(function (m, i) {
            var dilihat = d.progres && d.progres[m.id], hs = d.hasil && d.hasil[m.id];
            return '<div class="kartu kartu-klik materi-item' + (dilihat ? ' dilihat' : '') + '" style="padding:0"><a href="#/belajar/' + encodeURIComponent(m.id) + '" class="materi-item" style="flex:1;color:inherit;text-decoration:none;padding:14px 0 14px 16px;min-width:0">' +
              '<span class="materi-no">' + (dilihat ? ik('cek') : (i + 1)) + '</span><div class="materi-teks"><h4 class="potong">' + esc(m.judul) + '</h4><div class="baris bungkus">' + UI.jenisLencana(m.jenis) + (m.durasi ? '<span class="mini muted">' + esc(m.durasi) + '</span>' : '') +
              (m.n_kuis ? '<span class="lencana ' + (hs ? (hs.skor / hs.total >= .6 ? 'hijau' : 'kuning') : '') + '">' + ik('kuis', 'ik-sm') + (hs ? hs.skor + '/' + hs.total : m.n_kuis + ' soal') + '</span>' : '') + (m.status_tayang && m.status_tayang !== 'Tayang' ? UI.pil('Draf') : '') + '</div></div></a>' +
              '<button class="bintang' + (fav[m.id] ? ' aktif' : '') + '" data-aksi="fav" data-id="' + esc(m.id) + '" aria-label="' + (fav[m.id] ? 'Hapus dari favorit' : 'Tambah ke favorit') + '" aria-pressed="' + !!fav[m.id] + '">' + ik('bintang') + '</button>' +
              '<a href="#/belajar/' + encodeURIComponent(m.id) + '" class="btn-ikon" style="margin-right:8px" aria-hidden="true" tabindex="-1">' + ik('chevKanan') + '</a></div>';
          }).join('') + '</div>';
          var target = materi.filter(function (m) { return m.n_kuis && !(d.hasil && d.hasil[m.id]); })[0], lanjut = materi.filter(function (m) { return !(d.progres && d.progres[m.id]); })[0];
          if (target) html += '<div class="bilah-bawah"><a class="btn btn-primer btn-besar btn-penuh" href="#/belajar/' + encodeURIComponent(target.id) + '?tab=kuis">' + ik('kuis') + 'Mulai Kuis: ' + esc(target.judul.replace(/^\[Contoh\]\s*/, '')) + '</a></div>';
          else if (lanjut) html += '<div class="bilah-bawah"><a class="btn btn-primer btn-besar btn-penuh" href="#/belajar/' + encodeURIComponent(lanjut.id) + '">' + ik('putar', 'ik-isi') + 'Lanjutkan Belajar</a></div>';
        }
        ctx.el.innerHTML = html + '</div>';
        Data.prefetch(materi.slice(0, 3).map(function (m) { return ['materi.detail', { id: m.id }]; }));
      });
    },
    aksi: {
      fav: function (el) { var aktif = !el.classList.contains('aktif'); el.classList.toggle('aktif', aktif); el.setAttribute('aria-pressed', aktif); togelFavorit(el.getAttribute('data-id'), aktif); }
    }
  });

  /* =====================================================================
   * BELAJAR: pemutar materi + ringkasan + kuis + komentar
   * =================================================================== */
  function gambarPemutar(m) {
    var s = A.sematan(m.jenis, m.tautan_drive);
    if (!m.tautan_drive) return '<div class="kartu">' + UI.kosong({ ikon: 'dokumen', judul: 'Berkas materi belum ditautkan', teks: 'Dosen belum menambahkan tautan berkas untuk materi ini.' }) + '</div>';
    if (s.tipe === 'iframe') return '<div class="kartu pemutar"><div class="bingkai' + (s.rasio === 'pdf' ? ' pdf' : '') + '"><iframe src="' + esc(s.src) + '" title="' + esc(m.judul) + '" loading="lazy" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>' +
      '<div class="pemutar-kaki"><span class="baris mini muted">' + ik(IKON_JENIS[m.jenis] || 'dokumen', 'ik-sm') + esc(m.jenis) + (m.durasi ? ', ' + esc(m.durasi) : '') + '</span><a class="btn btn-garis btn-kecil" href="' + esc(A.urlAman(m.tautan_drive)) + '" target="_blank" rel="noopener">' + ik('keluar', 'ik-sm') + 'Buka di tab baru</a></div></div>';
    return '<div class="kartu tautan-materi"><span class="stat-ikon">' + ik(IKON_JENIS[m.jenis] || 'tautan', 'ik-lg') + '</span><div style="flex:1;min-width:0"><div class="tebal">Materi berupa tautan</div><div class="mini muted potong">' + esc(A.domain(m.tautan_drive)) + '</div></div><a class="btn btn-primer" href="' + esc(A.urlAman(m.tautan_drive)) + '" target="_blank" rel="noopener">Buka ' + ik('keluar', 'ik-sm') + '</a></div>';
  }
  function gambarKuis(ctx, d) {
    var kuis = d.kuis || [], st = ctx.st.kuis = ctx.st.kuis && ctx.st.kuis.id === d.materi.id ? ctx.st.kuis : { id: d.materi.id, i: 0, jawab: {}, hasil: null };
    if (!kuis.length) return UI.kosong({ ikon: 'kuis', judul: 'Belum ada kuis', teks: 'Materi ini belum memiliki kuis latihan.' });
    if (st.hasil) {
      var h = st.hasil, lulus = h.persen >= 60, rinci = {};
      h.rinci.forEach(function (r) { rinci[r.id] = r; });
      return '<div class="tumpuk"><div class="kartu hasil-kuis"><div class="label-kecil">Hasil evaluasi kuis</div><div class="baris-antara" style="margin-top:6px"><div class="skor">Skor: ' + h.skor + '/' + h.total + '</div><span class="pil ' + (lulus ? 'tayang' : 'ditolak') + '">' + h.persen + '% ' + (lulus ? 'Lulus' : 'Belum lulus') + '</span></div><p class="muted kecil" style="margin-top:6px">' + (lulus ? 'Pemahaman Anda sudah baik. Pertahankan!' : 'Pelajari kembali materinya lalu coba lagi.') + '</p></div>' +
        kuis.map(function (q, i) {
          var r = rinci[q.id] || {};
          return '<div class="kartu tumpuk"><div class="baris-antara"><span class="label-kecil">Soal ' + (i + 1) + '</span>' + (r.benar ? '<span class="pil tayang">Benar</span>' : '<span class="pil ditolak">Salah</span>') + '</div><p class="tebal">' + esc(q.pertanyaan) + '</p>' +
            q.opsi.map(function (o, j) { var kls = j === r.jawaban_benar ? ' benar' : (j === r.pilihan ? ' salah' : ''); return '<div class="soal-opsi' + kls + '"><span><span class="huruf">' + String.fromCharCode(65 + j) + '.</span> ' + esc(o) + '</span></div>'; }).join('') +
            (r.pembahasan ? '<div class="catatan">' + ik('info') + '<span>' + esc(r.pembahasan) + '</span></div>' : '') + '</div>';
        }).join('') + '<button class="btn btn-garis btn-penuh" data-aksi="kuis-ulang">' + ik('segarkan') + 'Ulangi kuis</button></div>';
    }
    var q = kuis[st.i], pilih = st.jawab[q.id], akhir = st.i === kuis.length - 1, terjawab = Object.keys(st.jawab).length;
    return '<div class="kartu tumpuk">' + (d.hasil ? '<div class="catatan sukses">' + ik('cekBulat') + '<span>Skor terakhir Anda: <b>' + d.hasil.skor + '/' + d.hasil.total + '</b>. Anda boleh mengulang kuis.</span></div>' : '') +
      '<div class="baris-antara"><span class="label-kecil">Pertanyaan ' + (st.i + 1) + ' dari ' + kuis.length + '</span><span class="lencana garis">Pilihan ganda</span></div>' +
      '<div class="langkah-titik" aria-hidden="true">' + kuis.map(function (x, i) { return '<i class="' + (i === st.i ? 'aktif' : st.jawab[x.id] != null ? 'isi' : '') + '"></i>'; }).join('') + '</div>' +
      '<p style="font-size:17px;font-weight:600;line-height:1.45">' + esc(q.pertanyaan) + '</p><div class="tumpuk" role="radiogroup">' +
      q.opsi.map(function (o, j) { return '<button class="soal-opsi' + (pilih === j ? ' pilih' : '') + '" role="radio" aria-checked="' + (pilih === j) + '" data-aksi="kuis-pilih" data-j="' + j + '"><span class="radio"></span><span><span class="huruf">' + String.fromCharCode(65 + j) + '.</span> ' + esc(o) + '</span></button>'; }).join('') + '</div>' +
      '<div class="baris" style="margin-top:4px">' + (st.i > 0 ? '<button class="btn btn-garis" data-aksi="kuis-geser" data-d="-1">' + ik('chevKiri', 'ik-sm') + 'Sebelumnya</button>' : '') +
      (akhir ? '<button class="btn btn-primer rata-kanan" data-aksi="kuis-kirim"' + (terjawab < kuis.length ? ' disabled' : '') + '>Periksa Jawaban</button>' : '<button class="btn btn-primer rata-kanan" data-aksi="kuis-geser" data-d="1"' + (pilih == null ? ' disabled' : '') + '>Berikutnya' + ik('chevKanan', 'ik-sm') + '</button>') + '</div>' +
      (akhir && terjawab < kuis.length ? '<p class="mini muted tengah">Jawab semua soal (' + terjawab + '/' + kuis.length + ') untuk memeriksa hasil.</p>' : '') + '</div>';
  }
  function gambarKomentar(ctx, d) {
    var semua = d.komentar || [], akar = semua.filter(function (k) { return !k.id_induk; }), anak = {};
    semua.forEach(function (k) { if (k.id_induk) (anak[k.id_induk] = anak[k.id_induk] || []).push(k); });
    var adm = Sesi.admin(), balas = ctx.st.balas;
    var satu = function (k, kecil) {
      return '<div class="komentar">' + UI.avatar(k.nama, '', kecil ? 'xs' : 'sm') + '<div class="komentar-isi"><div class="komentar-kepala"><span class="komentar-nama">' + esc(k.nama) + '</span>' + (k.peran === 'admin' ? '<span class="lencana aksen">Dosen</span>' : '') +
        (k.status && k.status !== 'Disetujui' ? UI.pil(k.status, k.status === 'Menunggu' ? 'Menunggu persetujuan' : k.status) : '') + '<span class="mini muted rata-kanan">' + esc(A.relatif(k.tanggal)) + '</span></div><div class="komentar-pesan">' + esc(k.pesan) + '</div>' +
        '<div class="baris" style="margin-top:6px">' + (!kecil ? '<button class="btn btn-hantu btn-kecil" data-aksi="balas" data-id="' + esc(k.id) + '" data-nama="' + esc(k.nama) + '">' + ik('balas', 'ik-sm') + 'Balas</button>' : '') +
        (adm && k.status === 'Menunggu' ? '<button class="btn btn-sukses btn-kecil" data-aksi="moderasi" data-id="' + esc(k.id) + '" data-st="Disetujui">' + ik('cek', 'ik-sm') + 'Setujui</button><button class="btn btn-bahaya-garis btn-kecil" data-aksi="moderasi" data-id="' + esc(k.id) + '" data-st="Ditolak">Tolak</button>' : '') + '</div></div></div>';
    };
    var html = '<div class="tumpuk">' + (akar.length ? akar.map(function (k) { return '<div class="kartu tumpuk">' + satu(k) + ((anak[k.id] || []).length ? '<div class="komentar-balasan tumpuk">' + anak[k.id].map(function (x) { return satu(x, true); }).join('') + '</div>' : '') + '</div>'; }).join('')
      : UI.kosong({ ikon: 'diskusi', judul: 'Belum ada komentar', teks: 'Jadilah yang pertama bertanya atau berdiskusi tentang materi ini.' }));
    html += '<form class="penulis-komentar" data-kirim="komentar" style="flex-direction:column;align-items:stretch">' + (balas ? '<div class="balas-ke">' + ik('balas', 'ik-sm') + 'Membalas <b>' + esc(balas.nama) + '</b><button type="button" class="btn-ikon" style="width:28px;height:28px" data-aksi="batal-balas" aria-label="Batal membalas">' + ik('x', 'ik-sm') + '</button></div>' : '') +
      '<div class="baris" style="align-items:flex-end"><textarea class="textarea" name="pesan" rows="1" maxlength="1500" placeholder="Tulis komentar…" aria-label="Tulis komentar" required></textarea><button class="btn-kirim" type="submit" aria-label="Kirim komentar">' + ik('kirim') + '</button></div>' +
      (!adm && Sesi.boot && Sesi.boot.profil && Sesi.boot.profil.MODERASI_KOMENTAR === 'ya' ? '<p class="mini muted" style="padding:2px 4px 0">Komentar tampil untuk umum setelah disetujui dosen.</p>' : '') + '</form>';
    return html + '</div>';
  }
  Router.daftar('belajar', {
    judul: function (ctx) { return ctx.st.judul || 'Materi'; }, nav: 'materi', kerangka: 'detail',
    kembali: function (ctx) { return ctx.st.mk ? '#/mk/' + encodeURIComponent(ctx.st.mk) : '#/materi'; },
    muat: function (ctx) { return Sesi.login() && ctx.params && ctx.params[0] ? [['materi.detail', { id: ctx.params[0] }]] : []; },
    render: function (ctx) {
      if (!Sesi.login()) { ctx.el.innerHTML = '<div class="sempit">' + kartuMasuk() + '</div>'; return; }
      var id = ctx.params[0], tab = ctx.q.tab || 'ringkasan';
      return Q('materi.detail', { id: id }).then(function (d) {
        if (ctx.basi()) return;
        var m = d.materi;
        ctx.st.mk = m.id_mata_kuliah; ctx.st.judul = 'Pertemuan ' + d.posisi + ': ' + m.judul; ctx.st.d = d;
        document.getElementById('atasJudul').textContent = ctx.st.judul;
        var html = '<div class="dua-kolom"><div class="tumpuk">' + gambarPemutar(m) +
          '<div class="baris-antara"><div style="min-width:0"><div class="mini muted">' + esc(d.mataKuliah.kode) + ', ' + esc(d.mataKuliah.nama) + '</div><h1 class="judul-bag">' + esc(m.judul) + '</h1></div><button class="bintang' + (d.favorit ? ' aktif' : '') + '" data-aksi="fav" aria-label="Favorit" aria-pressed="' + !!d.favorit + '">' + ik('bintang', 'ik-lg') + '</button></div></div><div class="tumpuk">';
        html += '<div class="tab-bar" role="tablist">' + [['ringkasan', 'Ringkasan'], ['kuis', 'Kuis', (d.kuis || []).length], ['komentar', 'Komentar', (d.komentar || []).length]].map(function (t) {
          return '<a class="tab' + (tab === t[0] ? ' aktif' : '') + '" role="tab" href="#/belajar/' + encodeURIComponent(id) + (t[0] === 'ringkasan' ? '' : '?tab=' + t[0]) + '">' + t[1] + (t[2] ? ' <span class="lencana">' + t[2] + '</span>' : '') + '</a>';
        }).join('') + '</div>';
        if (tab === 'kuis') html += gambarKuis(ctx, d);
        else if (tab === 'komentar') html += gambarKomentar(ctx, d);
        else {
          html += '<div class="kartu tumpuk"><p style="white-space:pre-line">' + esc(m.ringkasan || 'Belum ada ringkasan untuk materi ini.') + '</p><hr class="pemisah"><div class="grid-2 kecil"><div><div class="muted">Jenis</div><b>' + esc(m.jenis) + '</b></div><div><div class="muted">Durasi</div><b>' + esc(m.durasi || '-') + '</b></div><div><div class="muted">Diunggah</div><b>' + esc(A.tglPanjang(m.tanggal_unggah) || '-') + '</b></div><div><div class="muted">Urutan</div><b>' + d.posisi + ' dari ' + d.jumlah + '</b></div></div></div>';
          if ((d.kuis || []).length) html += '<a class="kartu kartu-klik baris" href="#/belajar/' + encodeURIComponent(id) + '?tab=kuis"><span class="stat-ikon aksen">' + ik('kuis') + '</span><div style="flex:1"><div class="tebal">Kuis latihan</div><div class="mini muted">' + d.kuis.length + ' soal' + (d.hasil ? ', skor terakhir ' + d.hasil.skor + '/' + d.hasil.total : '') + '</div></div>' + ik('chevKanan') + '</a>';
        }
        html += '<div class="grid-2">' + (d.sebelum ? '<a class="kartu kartu-klik" href="#/belajar/' + encodeURIComponent(d.sebelum.id) + '"><div class="mini muted">' + ik('chevKiri', 'ik-sm') + ' Sebelumnya</div><div class="tebal kecil potong-2">' + esc(d.sebelum.judul) + '</div></a>' : '<span></span>') +
          (d.berikut ? '<a class="kartu kartu-klik" style="text-align:right" href="#/belajar/' + encodeURIComponent(d.berikut.id) + '"><div class="mini muted">Berikutnya ' + ik('chevKanan', 'ik-sm') + '</div><div class="tebal kecil potong-2">' + esc(d.berikut.judul) + '</div></a>' : '') + '</div>';
        ctx.el.innerHTML = html + '</div></div>';
        ctx.nanti(function () {
          var lihat = ctx.st.dilihat = ctx.st.dilihat || {};
          if (!lihat[id]) {
            lihat[id] = 1;
            Data.ubahLokal('belajar.katalog', {}, function (b) { b.progres = b.progres || {}; b.progres[id] = new Date().toISOString().slice(0, 19).replace('T', ' '); });
            T('materi.lihat', { id: id }, { diam: true, pengaruh: [] }).catch(function () { });
          }
          var pre = []; if (d.berikut) pre.push(['materi.detail', { id: d.berikut.id }]); if (d.sebelum) pre.push(['materi.detail', { id: d.sebelum.id }]);
          Data.prefetch(pre);
          var ta = ctx.el.querySelector('.penulis-komentar textarea');
          if (ta) ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; });
        });
      });
    },
    aksi: {
      fav: function (el, e, ctx) { var aktif = !el.classList.contains('aktif'); el.classList.toggle('aktif', aktif); togelFavorit(ctx.params[0], aktif); },
      'kuis-pilih': function (el, e, ctx) { var d = ctx.st.d, st = ctx.st.kuis, q = d.kuis[st.i]; st.jawab[q.id] = Number(el.getAttribute('data-j')); Router.tampilkan({ diam: true }); },
      'kuis-geser': function (el, e, ctx) { ctx.st.kuis.i = Math.max(0, Math.min(ctx.st.d.kuis.length - 1, ctx.st.kuis.i + Number(el.getAttribute('data-d')))); Router.tampilkan({ diam: true }); },
      'kuis-ulang': function (el, e, ctx) { ctx.st.kuis = null; Router.tampilkan({ diam: true }); window.scrollTo({ top: 0, behavior: 'smooth' }); },
      'kuis-kirim': function (el, e, ctx) {
        var id = ctx.params[0], st = ctx.st.kuis; UI.sibuk(el, true);
        T('kuis.kirim', { id_materi: id, jawaban: st.jawab }, { pengaruh: ['materi.detail'], sesudah: [['materi.detail', { id: id }]] }).then(function (h) {
          st.hasil = h; toast('Skor Anda ' + h.skor + '/' + h.total, h.persen >= 60 ? 'sukses' : 'info');
          Data.ubahLokal('belajar.katalog', {}, function (b) { b.hasil = b.hasil || {}; b.hasil[id] = { skor: h.skor, total: h.total }; });
          Router.tampilkan({ diam: true }); window.scrollTo({ top: 0, behavior: 'smooth' });
        }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); });
      },
      balas: function (el, e, ctx) { ctx.st.balas = { id: el.getAttribute('data-id'), nama: el.getAttribute('data-nama') }; Router.tampilkan({ diam: true }); setTimeout(function () { var t = document.querySelector('.penulis-komentar textarea'); if (t) t.focus(); }, 50); },
      'batal-balas': function (el, e, ctx) { ctx.st.balas = null; Router.tampilkan({ diam: true }); },
      komentar: function (form, e, ctx) {
        var pesan = form.pesan.value.trim(), btn = form.querySelector('button[type=submit]'), id = ctx.params[0];
        if (pesan.length < 2) { form.pesan.focus(); return; }
        UI.sibuk(btn, true);
        T('komentar.kirim', { id_materi: id, pesan: pesan, id_induk: ctx.st.balas ? ctx.st.balas.id : '' }, { pengaruh: Sesi.admin() ? ['materi.detail', 'komentar.saya', 'app.boot'] : ['materi.detail', 'komentar.saya'], sesudah: [['materi.detail', { id: id }]] }).then(function (k) {
          ctx.st.balas = null; toast(k.status === 'Menunggu' ? 'Komentar terkirim. Tampil untuk umum setelah disetujui dosen.' : 'Komentar terkirim.', 'sukses');
          Router.tampilkan({ diam: true });
        }, function (er) { UI.sibuk(btn, false); toast(er.message, 'galat'); });
      },
      moderasi: function (el, e, ctx) {
        UI.sibuk(el, true);
        T('admin.moderasi', { ids: [el.getAttribute('data-id')], status: el.getAttribute('data-st') }, { pengaruh: ['materi.detail', 'komentar.saya', 'app.boot', 'admin.tabel'], sesudah: [['materi.detail', { id: ctx.params[0] }], ['app.boot', {}]] }).then(function (x, res) {
          toast('Komentar ' + el.getAttribute('data-st').toLowerCase(), 'sukses'); var b = Data.ada('app.boot', {}); if (b) Sesi.terapkanBoot(b); Router.tampilkan({ diam: true });
        }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); });
      }
    }
  });

  /* =====================================================================
   * DISKUSI (komentar saya, balasan, diskusi terbaru)
   * =================================================================== */
  function kartuDiskusi(k) {
    return '<a class="kartu kartu-klik komentar" href="#/belajar/' + encodeURIComponent(k.id_materi) + '?tab=komentar">' + UI.avatar(k.nama, '', 'sm') + '<div class="komentar-isi"><div class="komentar-kepala"><span class="komentar-nama">' + esc(k.nama) + '</span>' + (k.peran === 'admin' ? '<span class="lencana aksen">Dosen</span>' : '') +
      (k.status && k.status !== 'Disetujui' ? UI.pil(k.status) : '') + '<span class="mini muted rata-kanan">' + esc(A.relatif(k.tanggal)) + '</span></div><div class="komentar-pesan potong-3">' + esc(k.pesan) + '</div><div style="margin-top:8px"><span class="lencana primer">' + esc((k.kode_mk ? k.kode_mk + ', ' : '') + k.judul_materi) + '</span></div></div></a>';
  }
  Router.daftar('diskusi', {
    judul: 'Diskusi', nav: 'diskusi', kerangka: 'daftar',
    muat: function () { return Sesi.login() ? [['komentar.saya', {}]] : []; },
    render: function (ctx) {
      if (!Sesi.login()) { ctx.el.innerHTML = '<div class="tumpuk sempit"><div class="kepala-hal"><p class="alis">Ruang diskusi</p><h1 class="judul-hal">Diskusi</h1></div>' + kartuMasuk('Masuk untuk berdiskusi', 'Diskusi materi kuliah hanya untuk mahasiswa dan dosen yang sudah masuk.') + '</div>'; return; }
      return Q('komentar.saya', {}).then(function (k) {
        if (ctx.basi()) return;
        var tab = ctx.q.tab || 'terbaru', n = Sesi.boot && Sesi.boot.badge ? Sesi.boot.badge.moderasi : 0;
        var html = '<div class="tumpuk sempit"><div class="kepala-hal"><p class="alis">Ruang diskusi</p><h1 class="judul-hal">Diskusi</h1></div>';
        if (Sesi.admin() && n) html += '<a class="kartu kartu-klik baris" href="#/admin/komentar"><span class="stat-ikon aksen">' + ik('diskusi') + '</span><div style="flex:1"><div class="tebal">' + n + ' komentar menunggu moderasi</div><div class="mini muted">Tinjau di panel admin</div></div>' + ik('chevKanan') + '</a>';
        html += '<div class="tab-bar">' + [['terbaru', 'Terbaru', k.terbaru.length], ['saya', 'Komentar saya', k.milik.length], ['balasan', 'Balasan', k.balasan.length]].map(function (t) { return '<a class="tab' + (tab === t[0] ? ' aktif' : '') + '" href="#/diskusi' + (t[0] === 'terbaru' ? '' : '?tab=' + t[0]) + '">' + t[1] + ' <span class="lencana">' + t[2] + '</span></a>'; }).join('') + '</div>';
        var list = tab === 'saya' ? k.milik : tab === 'balasan' ? k.balasan : k.terbaru;
        html += list.length ? '<div class="tumpuk">' + list.map(kartuDiskusi).join('') + '</div>' : UI.kosong({ ikon: 'diskusi', judul: tab === 'balasan' ? 'Belum ada balasan' : tab === 'saya' ? 'Anda belum berkomentar' : 'Belum ada diskusi', teks: 'Buka materi kuliah lalu tulis pertanyaan di tab Komentar.', tombol: '<a class="btn btn-primer" href="#/materi">Buka materi</a>' });
        ctx.el.innerHTML = html + '</div>';
      });
    }
  });

  /* =====================================================================
   * CARI (seluruh kategori, di peramban — tanpa panggilan server tambahan)
   * =================================================================== */
  function indeksCari(kat, bel) {
    var items = semuaKarya(kat).map(function (x) { x.teks = A.norm([x.judul, x.meta, x.deskripsi, x.topik, x.jenis].join(' ')); return x; });
    (kat.mataKuliah || []).forEach(function (m) { items.push({ tipe: 'Mata Kuliah', id: m.id, judul: m.nama, tahun: 0, meta: m.kode + (m.semester ? ' • Semester ' + m.semester : ''), tautan: '#/mk/' + m.id, internal: true, jenis: 'Mata Kuliah', teks: A.norm([m.nama, m.kode, m.deskripsi].join(' ')) }); });
    if (bel) {
      var mk = {}; (bel.mataKuliah || []).forEach(function (m) { mk[m.id] = m; });
      (bel.materi || []).forEach(function (m) { var c = mk[m.id_mata_kuliah] || {}; items.push({ tipe: 'Materi', id: m.id, judul: m.judul, tahun: +(String(m.tanggal_unggah || '').slice(0, 4)) || 0, meta: [c.nama, m.jenis, m.durasi].filter(Boolean).join(', '), tautan: '#/belajar/' + m.id, internal: true, jenis: m.jenis, teks: A.norm([m.judul, m.ringkasan, c.nama, c.kode].join(' ')) }); });
    }
    return items;
  }
  function hasilCari(ctx) {
    var st = ctx.st, q = A.norm(st.q || '').trim(), kata = q.split(/\s+/).filter(Boolean), f = st.f || {};
    var items = st.idx.filter(function (x) {
      if (st.k && st.k !== 'Semua' && x.tipe !== st.k) return false;
      if (f.dari && x.tahun && x.tahun < f.dari) return false;
      if (f.sampai && x.tahun && x.tahun > f.sampai) return false;
      if (f.jenis && x.jenis !== f.jenis) return false;
      if (f.topik && A.norm(x.topik || '').indexOf(A.norm(f.topik)) < 0) return false;
      return kata.every(function (w) { return x.teks.indexOf(w) >= 0; });
    });
    if (q) items.forEach(function (x) { var j = A.norm(x.judul); x.skor = kata.reduce(function (a, w) { return a + (j.indexOf(w) >= 0 ? 3 : 1) + (j.indexOf(w) === 0 ? 1 : 0); }, 0); });
    items.sort(st.urut === 'terbaru' || !q ? function (a, b) { return b.tahun - a.tahun; } : function (a, b) { return b.skor - a.skor || b.tahun - a.tahun; });
    return items;
  }
  function gambarHasilCari(ctx) {
    var st = ctx.st, items = hasilCari(ctx), adaFilter = st.f && (st.f.dari || st.f.sampai || st.f.jenis || st.f.topik);
    if (!st.q && !adaFilter && (!st.k || st.k === 'Semua')) {
      var riwayat = JSON.parse(A.ls('pa_cari') || '[]'), topik = {};
      st.idx.forEach(function (x) { String(x.topik || '').split(/\s*,\s*/).forEach(function (t) { if (t) topik[t] = (topik[t] || 0) + 1; }); });
      var tp = Object.keys(topik).sort(function (a, b) { return topik[b] - topik[a]; }).slice(0, 10);
      return (riwayat.length ? '<div class="kepala-bag"><h3 class="judul-kartu">Pencarian terakhir</h3><button class="btn btn-hantu btn-kecil" data-aksi="hapus-riwayat">Hapus</button></div><div class="baris bungkus">' + riwayat.map(function (r) { return '<button class="chip" data-aksi="isi-cari" data-v="' + esc(r) + '">' + ik('riwayat', 'ik-sm') + esc(r) + '</button>'; }).join('') + '</div>' : '') +
        (tp.length ? '<div class="kepala-bag"><h3 class="judul-kartu">Topik</h3></div><div class="baris bungkus">' + tp.map(function (t) { return '<button class="chip" data-aksi="isi-cari" data-v="' + esc(t) + '">' + ik('label', 'ik-sm') + esc(t) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="kepala-bag"><h3 class="judul-kartu">Semua koleksi</h3><span class="mini muted">' + st.idx.length + ' item</span></div>' + daftarHasil(items.slice(0, 20));
    }
    return '<div class="baris-antara kecil" style="margin:4px 0 10px"><span class="tebal">Hasil pencarian (' + items.length + ')</span><button class="btn btn-hantu btn-kecil" data-aksi="urut">Urutkan: ' + (st.urut === 'terbaru' ? 'Terbaru' : 'Relevansi') + ik('chevBawah', 'ik-sm') + '</button></div>' +
      (items.length ? daftarHasil(items.slice(0, 60)) : UI.kosong({ ikon: 'cari', judul: 'Tidak ada hasil', teks: 'Coba ubah kata kunci atau atur ulang filter pencarian Anda.', tombol: adaFilter ? '<button class="btn btn-garis" data-aksi="reset-filter">Atur ulang filter</button>' : '' }));
  }
  function daftarHasil(items) {
    return '<div class="tumpuk">' + items.map(function (x) {
      return '<a class="kartu kartu-klik" href="' + esc(x.internal ? x.tautan : A.urlAman(x.tautan)) + '"' + (x.internal ? '' : ' target="_blank" rel="noopener"') + '><div class="baris-antara">' + UI.jenisLencana(x.tipe) + (x.tahun ? '<span class="mini muted angka">' + x.tahun + '</span>' : '') + '</div>' +
        '<h3 class="judul-kartu" style="margin:8px 0 4px">' + esc(x.judul) + '</h3>' + (x.meta ? '<p class="kecil muted potong-2">' + esc(x.meta) + '</p>' : '') + '</a>';
    }).join('') + '</div>';
  }
  function simpanRiwayat(q) { if (!q || q.length < 3) return; var r = JSON.parse(A.ls('pa_cari') || '[]').filter(function (x) { return x !== q; }); r.unshift(q); A.ls('pa_cari', JSON.stringify(r.slice(0, 6))); }
  var simpanRiwayatNanti = A.debounce(simpanRiwayat, 1500);
  Router.daftar('cari', {
    judul: 'Cari', nav: 'cari', kerangka: 'daftar',
    muat: function () { return [['katalog.publik', {}]].concat(Sesi.login() ? [['belajar.katalog', {}]] : []); },
    render: function (ctx) {
      return kunciMuat(this.muat()).then(function (h) {
        if (ctx.basi()) return;
        var st = ctx.st; st.idx = indeksCari(h[0] || {}, h[1]);
        if (ctx.q.q != null && st.qDariUrl !== ctx.q.q) { st.q = ctx.q.q; st.qDariUrl = ctx.q.q; }
        if (ctx.q.k) st.k = ctx.q.k;
        var kat = ['Semua'].concat(h[1] ? ['Materi'] : [], ['Publikasi', 'Buku', 'HKI', 'Aplikasi', 'Mata Kuliah']), nf = st.f ? ['dari', 'sampai', 'jenis', 'topik'].filter(function (k) { return st.f[k]; }).length : 0;
        ctx.el.innerHTML = '<div class="tumpuk sempit"><div class="grup-input"><label class="input-ikon cari-besar" style="flex:1">' + ik('cari') + '<input class="input" id="inputCari" type="search" enterkeyhint="search" autocomplete="off" placeholder="Cari materi, publikasi, buku, HKI, aplikasi…" value="' + esc(st.q || '') + '" data-input="cari" aria-label="Kata kunci"></label>' +
          '<button class="btn btn-garis" style="height:46px;position:relative" data-aksi="filter" aria-label="Filter">' + ik('saring') + (nf ? '<span class="lencana-angka" style="right:-6px;top:-6px">' + nf + '</span>' : '') + '</button></div>' +
          '<div class="chip-baris">' + kat.map(function (k) { return '<button class="chip' + ((st.k || 'Semua') === k ? ' aktif' : '') + '" data-aksi="kat" data-v="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') + '</div>' +
          '<div id="hasilCari">' + gambarHasilCari(ctx) + '</div></div>';
        ctx.nanti(function () { var i = document.getElementById('inputCari'); if (i && !st.q && window.innerWidth >= 640) i.focus(); });
      });
    },
    aksi: {
      cari: A.debounce(function (el, e, ctx) { ctx.st.q = el.value; ctx.st.qDariUrl = el.value; history.replaceState(null, '', '#/cari' + (el.value ? '?q=' + encodeURIComponent(el.value) : '')); var w = document.getElementById('hasilCari'); if (w) w.innerHTML = gambarHasilCari(ctx); simpanRiwayatNanti(el.value.trim()); }, 90),
      kat: function (el, e, ctx) { ctx.st.k = el.getAttribute('data-v'); A.$$('[data-aksi="kat"]').forEach(function (b) { b.classList.toggle('aktif', b === el); }); var w = document.getElementById('hasilCari'); if (w) w.innerHTML = gambarHasilCari(ctx); },
      'isi-cari': function (el, e, ctx) { ctx.st.q = el.getAttribute('data-v'); ctx.st.qDariUrl = ctx.st.q; history.replaceState(null, '', '#/cari?q=' + encodeURIComponent(ctx.st.q)); Router.tampilkan({ diam: true }); },
      'hapus-riwayat': function () { A.ls('pa_cari', null); Router.tampilkan({ diam: true }); },
      urut: function (el, e, ctx) { ctx.st.urut = ctx.st.urut === 'terbaru' ? 'relevansi' : 'terbaru'; var w = document.getElementById('hasilCari'); if (w) w.innerHTML = gambarHasilCari(ctx); },
      'reset-filter': function (el, e, ctx) { ctx.st.f = {}; Router.tampilkan({ diam: true }); },
      filter: function (el, e, ctx) {
        var st = ctx.st, f = st.f || {}, thn = daftarTahun(st.idx), jenis = {}, topik = {};
        st.idx.forEach(function (x) { if (x.jenis) jenis[x.jenis] = 1; String(x.topik || '').split(/\s*,\s*/).forEach(function (t) { if (t) topik[t] = 1; }); });
        var opsiTahun = function (pilih) { return '<option value="">Semua</option>' + thn.slice().reverse().map(function (y) { return '<option' + (+pilih === y ? ' selected' : '') + '>' + y + '</option>'; }).join(''); };
        var l = UI.buka('<form class="tumpuk" data-kirim="terapkan-filter"><div class="baris-antara"><h3 class="judul-bag">Filter pencarian</h3><button type="button" class="btn btn-hantu btn-kecil" data-aksi="filter-reset">Reset</button></div>' +
          '<div class="grid-2"><div class="isian"><label>Dari tahun</label><select class="select" name="dari">' + opsiTahun(f.dari) + '</select></div><div class="isian"><label>Sampai tahun</label><select class="select" name="sampai">' + opsiTahun(f.sampai) + '</select></div></div>' +
          '<div class="isian"><label>Jenis</label><select class="select" name="jenis"><option value="">Semua jenis</option>' + Object.keys(jenis).sort().map(function (j) { return '<option' + (f.jenis === j ? ' selected' : '') + '>' + esc(j) + '</option>'; }).join('') + '</select></div>' +
          '<div class="isian"><label>Topik</label><select class="select" name="topik"><option value="">Semua topik</option>' + Object.keys(topik).sort().map(function (j) { return '<option' + (f.topik === j ? ' selected' : '') + '>' + esc(j) + '</option>'; }).join('') + '</select></div>' +
          '<button class="btn btn-primer btn-besar btn-penuh" type="submit">Terapkan</button></form>');
        UI.aksiLapis['terapkan-filter'] = function (form) { var v = UI.bacaForm(form); st.f = { dari: +v.dari || 0, sampai: +v.sampai || 0, jenis: v.jenis, topik: v.topik }; l.tutup(); Router.tampilkan({ diam: true }); };
        UI.aksiLapis['filter-reset'] = function () { st.f = {}; l.tutup(); Router.tampilkan({ diam: true }); };
      }
    }
  });

  /* =====================================================================
   * PUBLIKASI
   * =================================================================== */
  Router.daftar('publikasi', {
    judul: 'Publikasi', nav: 'publikasi', kembali: '#/lainnya', kerangka: 'daftar',
    muat: function () { return [['katalog.publik', {}]]; },
    render: function (ctx) {
      return Q('katalog.publik', {}).then(function (k) {
        if (ctx.basi()) return;
        var st = ctx.st, pub = k.publikasi || [], thn = daftarTahun(pub.map(function (r) { return { tahun: +r.tahun }; }));
        var jenis = {}; pub.forEach(function (r) { if (r.jenis) jenis[r.jenis] = (jenis[r.jenis] || 0) + 1; });
        var list = pub.filter(function (r) { return (!st.tahun || +r.tahun === st.tahun) && (!st.jenis || r.jenis === st.jenis); });
        if (st.urut === 'sitasi') list = list.slice().sort(function (a, b) { return (b.sitasi || 0) - (a.sitasi || 0); });
        var html = '<div class="tumpuk sempit"><div class="baris-antara"><div class="kepala-hal"><p class="alis">Karya ilmiah</p><h1 class="judul-hal">Publikasi</h1></div><button class="btn btn-garis btn-kecil" data-aksi="urut">' + ik('saring', 'ik-sm') + (st.urut === 'sitasi' ? 'Sitasi terbanyak' : 'Terbaru') + '</button></div>' +
          '<div class="chip-baris"><button class="chip' + (!st.tahun ? ' aktif' : '') + '" data-aksi="tahun" data-v="">Semua</button>' + thn.slice(0, 8).map(function (y) { return '<button class="chip' + (st.tahun === y ? ' aktif' : '') + '" data-aksi="tahun" data-v="' + y + '">' + y + '</button>'; }).join('') + '</div>' +
          (Object.keys(jenis).length > 1 ? '<div class="chip-baris"><button class="chip' + (!st.jenis ? ' aktif' : '') + '" data-aksi="jenis" data-v="">Semua jenis</button>' + Object.keys(jenis).map(function (j) { return '<button class="chip' + (st.jenis === j ? ' aktif' : '') + '" data-aksi="jenis" data-v="' + esc(j) + '">' + esc(j) + ' <span style="opacity:.65">' + jenis[j] + '</span></button>'; }).join('') + '</div>' : '') +
          '<p class="kecil muted">' + list.length + ' publikasi, ' + angka(list.reduce(function (a, r) { return a + (Number(r.sitasi) || 0); }, 0)) + ' sitasi</p>';
        html += list.length ? '<div class="tumpuk">' + list.map(function (r) {
          var url = r.tautan_jurnal || (r.doi ? 'https://doi.org/' + r.doi : '');
          return '<article class="kartu pub-kartu j-' + esc(String(r.jenis || 'jurnal').toLowerCase().replace(/\s+/g, '-')) + '"><div class="baris-antara">' + UI.jenisLencana(r.jenis || 'Publikasi') + (Number(r.sitasi) ? '<span class="lencana aksen">' + ik('kutip', 'ik-sm') + angka(r.sitasi) + ' Sitasi</span>' : '') + '</div>' +
            '<h3 style="margin:10px 0 0"><a class="pub-judul" href="' + esc(A.urlAman(url)) + '" target="_blank" rel="noopener">' + esc(r.judul) + ' ' + ik('keluar', 'ik-sm') + '</a></h3>' +
            (r.penulis ? '<p class="pub-meta" style="color:var(--teks)">' + esc(r.penulis) + '</p>' : '') + '<p class="pub-meta">' + esc([r.penerbit, r.tahun].filter(Boolean).join(', ')) + '</p>' +
            (r.doi ? '<hr class="pemisah"><p class="mini muted">DOI: <a href="https://doi.org/' + esc(r.doi) + '" target="_blank" rel="noopener">' + esc(r.doi) + '</a></p>' : '') + '</article>';
        }).join('') + '</div>' : UI.kosong({ ikon: 'dokumen', judul: 'Belum ada publikasi', teks: pub.length ? 'Tidak ada publikasi pada filter ini.' : 'Publikasi yang ditayangkan akan muncul di sini.' });
        ctx.el.innerHTML = html + '</div>';
      });
    },
    aksi: {
      tahun: function (el, e, ctx) { ctx.st.tahun = +el.getAttribute('data-v') || 0; Router.tampilkan({ diam: true }); },
      jenis: function (el, e, ctx) { ctx.st.jenis = el.getAttribute('data-v'); Router.tampilkan({ diam: true }); },
      urut: function (el, e, ctx) { ctx.st.urut = ctx.st.urut === 'sitasi' ? '' : 'sitasi'; Router.tampilkan({ diam: true }); }
    }
  });

  /* =====================================================================
   * KARYA: Buku · HKI · Aplikasi
   * =================================================================== */
  function pasangQR(akar) {
    var el = akar.querySelectorAll('[data-qr]'); if (!el.length) return;
    A.muatSkrip('js/qr.js').then(function () { Array.prototype.forEach.call(el, function (x) { try { x.innerHTML = window.QR.svg(x.getAttribute('data-qr')); } catch (e) { x.innerHTML = ik('qr'); } }); });
  }
  Router.daftar('karya', {
    judul: 'Karya', nav: 'karya', kembali: '#/lainnya', kerangka: 'daftar',
    muat: function () { return [['katalog.publik', {}]]; },
    render: function (ctx) {
      return Q('katalog.publik', {}).then(function (k) {
        if (ctx.basi()) return;
        var tab = ['buku', 'hki', 'aplikasi'].indexOf(ctx.q.tab) >= 0 ? ctx.q.tab : 'buku';
        var html = '<div class="tumpuk"><div class="kepala-hal"><p class="alis">Portofolio</p><h1 class="judul-hal">Karya</h1></div><div class="segmen" role="tablist">' + [['buku', 'Buku', (k.buku || []).length], ['hki', 'HKI', (k.hki || []).length], ['aplikasi', 'Aplikasi', (k.aplikasi || []).length]].map(function (t) {
          return '<button role="tab" class="' + (tab === t[0] ? 'aktif' : '') + '" data-aksi="tab" data-v="' + t[0] + '">' + t[1] + ' <span class="mini" style="opacity:.75">' + t[2] + '</span></button>';
        }).join('') + '</div>';
        if (tab === 'buku') {
          var b = k.buku || [];
          html += b.length ? '<div class="grid-buku">' + b.map(function (r) {
            return '<a class="kartu kartu-klik karya-kartu" href="' + esc(A.urlAman(r.tautan)) + '" target="_blank" rel="noopener" aria-label="' + esc(r.judul + (r.tahun ? ', ' + r.tahun : '')) + '">' + UI.sampulKarya('Buku', { judul: r.judul, gambar: r.sampul, sub: r.penulis || r.penerbit }, 'tegak') + '<div><h3 class="potong-2" style="font-size:15px;font-weight:600">' + esc(r.judul) + '</h3><p class="mini muted potong" style="margin-top:4px">' + esc([r.penerbit, r.tahun].filter(Boolean).join(', ')) + '</p></div></a>';
          }).join('') + '</div>' : UI.kosong({ ikon: 'bukuTutup', judul: 'Belum ada buku' });
        } else if (tab === 'hki') {
          var hk = k.hki || [];
          html += hk.length ? '<div class="grid-auto">' + hk.map(function (r) {
            return '<article class="kartu tumpuk hki-kartu"><span class="hki-segel">' + ik('lencanaCek') + '</span><div class="baris bungkus" style="padding-right:46px"><span class="lencana k-hki">' + esc(r.jenis || 'HKI') + '</span>' + (r.status ? UI.pil(r.status) : '') + '</div><h3 class="judul-kartu">' + esc(r.judul) + '</h3>' + (r.tahun ? '<p class="mini muted">Terdaftar ' + esc(r.tahun) + '</p>' : '') +
              (r.nomor_pendaftaran ? '<p class="mini muted">No. registrasi: <span class="kode">' + esc(r.nomor_pendaftaran) + '</span></p>' : '') + (r.deskripsi ? '<p class="kecil muted potong-2">' + esc(r.deskripsi) + '</p>' : '') +
              (r.tautan ? '<div><a class="btn btn-garis btn-kecil" href="' + esc(A.urlAman(r.tautan)) + '" target="_blank" rel="noopener">' + ik('lencanaCek', 'ik-sm') + 'Sertifikat</a></div>' : '') + '</article>';
          }).join('') + '</div>' : UI.kosong({ ikon: 'lencanaCek', judul: 'Belum ada HKI' });
        } else {
          var ap = k.aplikasi || [];
          html += ap.length ? '<div class="grid-auto">' + ap.map(function (r) {
            var qr = r.kode_qr ? '<img src="' + esc(A.gambarUrl(r.kode_qr, 200)) + '" alt="Kode QR" style="width:100%;height:100%;object-fit:contain">' : '';
            return '<article class="kartu tumpuk">' + UI.sampulKarya('Aplikasi', { judul: r.nama, gambar: r.gambar, sub: r.tahun ? 'Sejak ' + r.tahun : '' }) + '<h3 class="judul-kartu">' + esc(r.nama) + '</h3>' + (r.deskripsi ? '<p class="kecil muted potong-3">' + esc(r.deskripsi) + '</p>' : '') +
              (r.teknologi ? '<div class="baris bungkus">' + String(r.teknologi).split(/\s*,\s*/).filter(Boolean).map(function (t) { return '<span class="lencana">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
              '<hr class="pemisah" style="margin:2px 0"><div class="baris-antara"><a class="btn btn-primer btn-kecil" href="' + esc(A.urlAman(r.tautan_demo)) + '" target="_blank" rel="noopener">Demo ' + ik('keluar', 'ik-sm') + '</a>' +
              (r.tautan_demo ? '<button class="qr-kecil" data-aksi="qr" data-url="' + esc(r.tautan_demo) + '" data-nama="' + esc(r.nama) + '" aria-label="Tampilkan kode QR" ' + (qr ? '' : 'data-qr="' + esc(r.tautan_demo) + '"') + '>' + (qr || ik('qr')) + '</button>' : '') + '</div></article>';
          }).join('') + '</div>' : UI.kosong({ ikon: 'aplikasi', judul: 'Belum ada aplikasi' });
        }
        ctx.el.innerHTML = html + '</div>';
        ctx.nanti(pasangQR);
      });
    },
    aksi: {
      tab: function (el) { Router.ganti({ tab: el.getAttribute('data-v') }); },
      qr: function (el) {
        var url = el.getAttribute('data-url');
        var l = UI.buka('<div class="tumpuk tengah"><h3 class="judul-bag">' + esc(el.getAttribute('data-nama')) + '</h3><div class="qr-besar" data-qr="' + esc(url) + '">' + ik('qr', 'ik-xl') + '</div><p class="mini muted" style="overflow-wrap:anywhere">' + esc(url) + '</p><div class="baris" style="justify-content:center"><button class="btn btn-garis" data-aksi="salin-url" data-url="' + esc(url) + '">' + ik('salin', 'ik-sm') + 'Salin tautan</button><a class="btn btn-primer" href="' + esc(A.urlAman(url)) + '" target="_blank" rel="noopener">Buka demo</a></div></div>', { tipe: 'tengah' });
        pasangQR(l.el);
        UI.aksiLapis['salin-url'] = function (b) { UI.salin(b.getAttribute('data-url')); };
      }
    }
  });

  /* =====================================================================
   * LINIMASA
   * =================================================================== */
  Router.daftar('linimasa', {
    judul: 'Linimasa', nav: 'linimasa', kembali: '#/lainnya', kerangka: 'daftar',
    muat: function () { return [['katalog.publik', {}]]; },
    render: function (ctx) {
      return Q('katalog.publik', {}).then(function (k) {
        if (ctx.basi()) return;
        var st = ctx.st, semua = semuaKarya(k), thn = daftarTahun(semua), list = semua.filter(function (x) { return (!st.tahun || x.tahun === st.tahun) && (!st.tipe || x.tipe === st.tipe); });
        var per = {}; list.forEach(function (x) { (per[x.tahun || 0] = per[x.tahun || 0] || []).push(x); });
        var html = '<div class="tumpuk sempit"><div class="kepala-hal"><p class="alis">Perjalanan karya</p><h1 class="judul-hal">Linimasa Karya</h1></div><div class="kartu tumpuk"><div class="baris-antara kecil"><span class="tebal">Filter</span><span class="muted">' + list.length + ' karya</span></div>' +
          '<div class="chip-baris" style="margin:0;padding:0"><button class="chip' + (!st.tahun ? ' aktif' : '') + '" data-aksi="tahun" data-v="">Semua tahun</button>' + thn.slice(0, 8).map(function (y) { return '<button class="chip' + (st.tahun === y ? ' aktif' : '') + '" data-aksi="tahun" data-v="' + y + '">' + y + '</button>'; }).join('') + '</div>' +
          '<div class="chip-baris" style="margin:0;padding:0"><button class="chip' + (!st.tipe ? ' aktif' : '') + '" data-aksi="tipe" data-v="">Semua jenis</button>' + ['Publikasi', 'Buku', 'HKI', 'Aplikasi'].map(function (t) { return '<button class="chip' + (st.tipe === t ? ' aktif' : '') + '" data-aksi="tipe" data-v="' + t + '">' + t + '</button>'; }).join('') + '</div></div>';
        var tahunUrut = Object.keys(per).map(Number).sort(function (a, b) { return b - a; });
        html += tahunUrut.length ? '<div class="linimasa">' + tahunUrut.map(function (y) {
          return '<div class="lm-tahun"><div class="lm-label">' + (y || '—') + '</div><div class="lm-garis"></div><div class="tumpuk">' + per[y].map(function (x) {
            return '<a class="kartu kartu-klik lm-item ' + UI.kategori(x.tipe) + '" href="' + esc(A.urlAman(x.tautan)) + '" target="_blank" rel="noopener"><div class="tipe"><span class="tipe-ikon">' + ik(TIPE[x.tipe].ikon, 'ik-sm') + '</span>' + esc(x.tipe) + (x.sub && x.sub !== x.tipe ? '<span class="muted" style="font-weight:500">' + esc(x.sub) + '</span>' : '') + '</div><h3 class="judul-kartu">' + esc(x.judul) + '</h3>' + (x.meta || x.deskripsi ? '<p class="kecil muted potong" style="margin-top:4px">' + esc(x.deskripsi || x.meta) + '</p>' : '') + '</a>';
          }).join('') + '</div></div>';
        }).join('') + '</div>' : UI.kosong({ ikon: 'riwayat', judul: 'Belum ada karya', teks: 'Karya pada filter ini belum tersedia.' });
        html += '<button class="fab" data-aksi-global="ke-atas" aria-label="Kembali ke atas">' + ik('naik') + '</button>';
        ctx.el.innerHTML = html + '</div>';
      });
    },
    aksi: {
      tahun: function (el, e, ctx) { ctx.st.tahun = +el.getAttribute('data-v') || 0; Router.tampilkan({ diam: true }); },
      tipe: function (el, e, ctx) { ctx.st.tipe = el.getAttribute('data-v'); Router.tampilkan({ diam: true }); }
    }
  });

  /* =====================================================================
   * STATISTIK
   * =================================================================== */
  Router.daftar('statistik', {
    judul: 'Statistik', nav: 'statistik', kembali: '#/lainnya', kerangka: 'daftar',
    muat: function () { return [['katalog.publik', {}]]; },
    render: function (ctx) {
      return Q('katalog.publik', {}).then(function (k) {
        if (ctx.basi()) return;
        var st = ctx.st, semua = semuaKarya(k), thnAll = daftarTahun(semua).slice().reverse();
        if (!thnAll.length) { ctx.el.innerHTML = '<div class="sempit"><div class="kepala-hal"><p class="alis">Angka &amp; tren</p><h1 class="judul-hal">Statistik</h1></div>' + UI.kosong({ ikon: 'batang', judul: 'Belum ada data statistik' }) + '</div>'; return; }
        var dari = st.dari || Math.max(thnAll[0], thnAll[thnAll.length - 1] - 7), sampai = st.sampai || thnAll[thnAll.length - 1], thn = [];
        for (var y = dari; y <= sampai; y++) thn.push(y);
        var dlm = function (x) { return x.tahun >= dari && x.tahun <= sampai; }, pub = (k.publikasi || []).map(function (r) { return { tahun: +r.tahun, sitasi: Number(r.sitasi) || 0, jenis: r.jenis }; }).filter(dlm);
        var nPub = thn.map(function (y) { return pub.filter(function (r) { return r.tahun === y; }).length; });
        var nSit = thn.map(function (y) { return pub.filter(function (r) { return r.tahun === y; }).reduce(function (a, r) { return a + r.sitasi; }, 0); });
        var s2 = semua.filter(dlm), per = function (t) { return s2.filter(function (x) { return x.tipe === t; }).length; };
        var jenis = {}; pub.forEach(function (r) { jenis[r.jenis || 'Lainnya'] = (jenis[r.jenis || 'Lainnya'] || 0) + 1; });
        var opsi = function (pilih) { return thnAll.map(function (y) { return '<option' + (y === pilih ? ' selected' : '') + '>' + y + '</option>'; }).join(''); };
        var totSit = nSit.reduce(function (a, b) { return a + b; }, 0), totPub = nPub.reduce(function (a, b) { return a + b; }, 0);
        ctx.el.innerHTML = '<div class="tumpuk-lg"><div class="kepala-hal"><p class="alis">Angka &amp; tren</p><h1 class="judul-hal">Statistik</h1></div>' +
          '<form class="kartu tumpuk" data-kirim="rentang"><div class="grid-2"><div class="isian"><label>Dari tahun</label><select class="select" name="dari">' + opsi(dari) + '</select></div><div class="isian"><label>Sampai tahun</label><select class="select" name="sampai">' + opsi(sampai) + '</select></div></div><button class="btn btn-primer btn-penuh" type="submit">Terapkan</button><p class="mini muted">Menampilkan karya yang tayang tahun ' + dari + '–' + sampai + '.</p></form>' +
          '<div class="beranda-grid tumpuk">' +
          '<div class="kartu"><div class="baris-antara" style="margin-bottom:10px"><h3 class="judul-kartu">Tren publikasi</h3><span class="mini muted">Total <b class="angka" style="color:var(--teks)">' + totPub + '</b></span></div>' + Grafik.garis({ label: thn, seri: [{ nama: 'Publikasi', data: nPub, warna: 'var(--k-pub)', area: true }] }) + '<p class="mini muted" style="margin-top:8px">Sumber: data publikasi yang ditayangkan di portal ini.</p></div>' +
          '<div class="kartu"><div class="baris-antara" style="margin-bottom:10px"><h3 class="judul-kartu">Sitasi per tahun terbit</h3><span class="mini muted">Total <b class="angka" style="color:var(--teks)">' + angka(totSit) + '</b></span></div>' + Grafik.batang({ label: thn, data: nSit, warna: 'var(--grafik-2)' }) + '<p class="mini muted" style="margin-top:8px">Jumlah sitasi dikelompokkan menurut tahun terbit publikasi.</p></div>' +
          '<div class="kartu"><div class="baris-antara" style="margin-bottom:10px"><h3 class="judul-kartu">Komposisi karya</h3><span class="mini muted">Semua jenis</span></div>' + Grafik.donat({ bagian: [{ label: 'Publikasi', nilai: per('Publikasi'), warna: 'var(--k-pub)' }, { label: 'Buku', nilai: per('Buku'), warna: 'var(--k-buku)' }, { label: 'HKI', nilai: per('HKI'), warna: 'var(--k-hki)' }, { label: 'Aplikasi', nilai: per('Aplikasi'), warna: 'var(--k-apl)' }], teksTengah: 'Total karya' }) + '</div>' +
          '<div class="kartu"><div class="baris-antara" style="margin-bottom:10px"><h3 class="judul-kartu">Publikasi per jenis</h3></div>' + (Object.keys(jenis).length ? '<div class="tumpuk">' + Object.keys(jenis).sort(function (a, b) { return jenis[b] - jenis[a]; }).map(function (j) { var p = Math.round(jenis[j] / (pub.length || 1) * 100); return '<div><div class="baris-antara kecil"><span>' + esc(j) + '</span><b class="angka">' + jenis[j] + ' <span class="muted" style="font-weight:500">(' + p + '%)</span></b></div><div class="progres" style="height:8px;margin-top:4px"><i style="width:' + p + '%"></i></div></div>'; }).join('') + '</div>' : '<div class="grafik-kosong">Belum ada data</div>') + '</div>' +
          '</div></div>';
      });
    },
    aksi: { rentang: function (form, e, ctx) { var v = UI.bacaForm(form), a = +v.dari, b = +v.sampai; ctx.st.dari = Math.min(a, b); ctx.st.sampai = Math.max(a, b); Router.tampilkan({ diam: true }); } }
  });

  /* =====================================================================
   * LAINNYA (menu, tema, akun, admin, pasang aplikasi)
   * =================================================================== */
  Router.daftar('lainnya', {
    judul: 'Lainnya', nav: 'lainnya', kerangka: 'daftar',
    muat: function () { return [['app.boot', {}]]; },
    render: function (ctx) {
      return (Sesi.boot ? Promise.resolve(Sesi.boot) : Q('app.boot', {})).then(function (b) {
        if (ctx.basi()) return;
        var me = Sesi.me, p = (b && b.profil) || {}, Tm = A.Tema;
        var menu = function (href, ikon, judul, sub, ekstra) { return '<a class="menu-item" href="' + href + '"><span class="menu-ikon">' + ik(ikon) + '</span><div><div class="tebal">' + esc(judul) + '</div>' + (sub ? '<div class="mini muted">' + esc(sub) + '</div>' : '') + '</div>' + (ekstra || '') + ik('chevKanan') + '</a>'; };
        var html = '<div class="tumpuk-lg sempit">';
        html += '<section class="hero-akun hero-sempit"><div class="profil-kartu">' + (me ? UI.avatar(me.nama || me.email, me.foto) + '<div style="min-width:0;flex:1"><h1 class="profil-nama potong" style="font-size:21px">' + esc(me.nama || me.email) + '</h1><div class="kecil potong" style="opacity:.85">' + esc(me.darurat ? 'Akses darurat admin' : me.email) + '</div><div style="margin-top:8px"><span class="lencana">' + (me.peran === 'admin' ? 'Admin' : 'Mahasiswa') + '</span></div></div>'
          : UI.avatar(p.NAMA_DOSEN, p.FOTO_PROFIL) + '<div style="min-width:0;flex:1"><h1 class="profil-nama" style="font-size:21px">' + esc(p.NAMA_DOSEN || 'Portal Akademik') + '</h1><div class="kecil" style="opacity:.85">' + esc(p.EMAIL_KONTAK || p.JABATAN || '') + '</div></div>') + '</div></section>';
        html += '<div class="tarik-atas"><div class="kartu menu-grup">' + menu('#/publikasi', 'dokumen', 'Publikasi', 'Jurnal, prosiding, bab buku') + menu('#/karya', 'aplikasi', 'Karya', 'Buku, HKI, dan aplikasi') + menu('#/linimasa', 'riwayat', 'Linimasa', 'Perjalanan akademik') + menu('#/statistik', 'batang', 'Statistik', 'Grafik tren & komposisi karya') + '</div></div>';
        if (me) html += '<div><div class="label-kecil" style="margin:0 4px 8px">Belajar</div><div class="kartu menu-grup">' + menu('#/favorit', 'bintang', 'Materi favorit') + (me.darurat ? '' : menu('#/profil', 'orang', 'Profil & notifikasi WhatsApp', 'Nama, NIM, nomor WA')) + '</div></div>';
        html += '<div><div class="label-kecil" style="margin:0 4px 8px">Tampilan</div><div class="kartu tumpuk"><div class="tebal">Tema warna</div>' + Object.keys(A.TEMA).map(function (t) {
          var T0 = A.TEMA[t];
          return '<button class="tema-pilih' + (Tm.tema === t ? ' aktif' : '') + '" data-aksi="tema" data-v="' + t + '" aria-pressed="' + (Tm.tema === t) + '"><span class="tema-contoh"><i style="background:' + T0.warna[0] + '"></i><i style="background:' + T0.warna[2] + '"></i><i style="background:' + T0.warna[1] + '"></i><i style="background:' + T0.warna[3] + '"></i></span><span><span class="tebal">' + T0.nama + '</span><br><span class="mini muted">' + T0.sub + '</span></span>' + ik('cekBulat', 'ik-cek') + '</button>';
        }).join('') + '<div class="baris-saklar"><div><div class="tebal">Mode gelap ikuti perangkat</div><div class="mini muted">' + (Tm.tema === 'b' ? 'Tema B selalu gelap' : 'Otomatis menyesuaikan pengaturan HP/laptop') + '</div></div><label class="saklar"><input type="checkbox" data-change="ikuti"' + (Tm.mode === 'auto' ? ' checked' : '') + (Tm.tema === 'b' ? ' disabled' : '') + ' aria-label="Mode gelap ikuti perangkat"><span></span></label></div></div></div>';
        html += '<div><div class="label-kecil" style="margin:0 4px 8px">Akun</div><div class="kartu tumpuk">' + (me ? '<button class="btn btn-bahaya-garis btn-penuh" data-aksi-global="keluar">' + ik('logout') + 'Keluar</button>' : '<a class="btn btn-primer btn-besar btn-penuh" href="#/masuk">' + ik('login') + 'Masuk dengan Google</a>') + '</div></div>';
        if (me && me.peran === 'admin') html += '<div><div class="baris-antara" style="margin:0 4px 8px"><span class="label-kecil">Admin</span><span class="lencana aksen">Hanya admin</span></div><div class="kartu menu-grup">' + menu('#/admin', 'dasbor', 'Panel Admin', 'Kelola materi, kuis, karya, dan pengguna', b && b.badge && b.badge.moderasi ? '<span class="lencana merah">' + b.badge.moderasi + '</span>' : '') + '</div></div>';
        html += '<div><div class="label-kecil" style="margin:0 4px 8px">Aplikasi</div><div class="kartu menu-grup">' + (A.Pasang.prompt ? '<button class="menu-item" data-aksi="pasang"><span class="menu-ikon">' + ik('pasang') + '</span><div><div class="tebal">Pasang di layar utama</div><div class="mini muted">Buka seperti aplikasi, tanpa Play Store</div></div>' + ik('chevKanan') + '</button>' : '') +
          '<button class="menu-item" data-aksi="segarkan"><span class="menu-ikon">' + ik('segarkan') + '</span><div><div class="tebal">Perbarui data</div><div class="mini muted">Ambil data terbaru dari server</div></div></button>' +
          '<div class="menu-item"><span class="menu-ikon">' + ik('info') + '</span><div><div class="tebal">Versi ' + A.VERSI + '</div><div class="mini muted">Server ' + esc(A.API.versiServer || '-') + (A.API.lastMs ? ' · respons terakhir ' + A.API.lastMs + ' ms' : '') + '</div></div></div></div></div>';
        ctx.el.innerHTML = html + '</div>';
      });
    },
    aksi: {
      tema: function (el) { A.Tema.set(el.getAttribute('data-v')); Router.tampilkan({ diam: true }); },
      ikuti: function (el) { A.Tema.setMode(el.checked ? 'auto' : (A.Tema.gelap() ? 'gelap' : 'terang')); Router.tampilkan({ diam: true }); },
      pasang: function () { var pr = A.Pasang.prompt; if (!pr) return; pr.prompt(); pr.userChoice.then(function (c) { if (c.outcome === 'accepted') toast('Aplikasi dipasang', 'sukses'); A.Pasang.prompt = null; Router.tampilkan({ diam: true }); }); },
      segarkan: function (el) {
        UI.sibuk(el, true);
        var tugas = [Q('app.boot', {}, { paksa: true }), Q('katalog.publik', {}, { paksa: true })];
        if (Sesi.login()) tugas.push(Q('belajar.katalog', {}, { paksa: true }));
        Promise.all(tugas).then(function (h) { Sesi.terapkanBoot(h[0]); toast('Data diperbarui', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); });
      }
    }
  });

  /* =====================================================================
   * MASUK (Google Identity Services + akses darurat admin)
   * =================================================================== */
  function muatGIS() {
    if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
    return new Promise(function (ok, gagal) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
      s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat layanan login Google. Periksa koneksi.')); }; document.head.appendChild(s);
    });
  }
  Router.daftar('masuk', {
    judul: 'Masuk', shell: 'polos', kerangka: 'detail',
    muat: function () { return [['app.boot', {}]]; },
    render: function (ctx) {
      var tujuan = ctx.q.ke && /^#\//.test(ctx.q.ke) && ctx.q.ke.indexOf('#/masuk') !== 0 ? ctx.q.ke : '';
      if (Sesi.login()) { location.replace(tujuan || (Sesi.admin() ? '#/admin' : '#/materi')); return; }
      return Q('app.boot', {}).then(function (b) {
        if (ctx.basi()) return;
        var cid = b && b.clientId, darurat = ctx.q.darurat === '1' || !cid;
        var rakKecil = '<div class="masuk-merek" aria-hidden="true">' + esc(A.inisial((Sesi.boot && Sesi.boot.profil && Sesi.boot.profil.NAMA_DOSEN) || 'Portal').charAt(0)) + '</div>';
        ctx.el.innerHTML = '<div class="masuk-layar"><div class="kartu masuk-kartu">' + rakKecil + '<h2 class="judul-bag">Portal Akademik</h2><p class="muted" style="margin-top:6px">' + esc((b && b.profil && b.profil.NAMA_DOSEN) || '') + '</p>' +
          '<h1 style="font-size:21px;font-weight:700;margin-top:18px">Masuk untuk mengakses materi kuliah</h1>' +
          (cid ? '<div class="tombol-google" id="tombolGoogle"><span class="muted kecil">Memuat tombol Google…</span></div>' : '<div class="catatan peringatan" style="margin-top:18px;text-align:left">' + ik('info') + '<span>Login Google belum diaktifkan. Admin: masuk dengan akses darurat, lalu isi Client ID di Pengaturan → Login &amp; Akses.</span></div>') +
          '<p class="mini muted" style="margin-top:14px">Halaman publik tidak memerlukan login.</p><a class="tautan-aksi" href="#/" style="margin-top:6px">Lanjut sebagai tamu</a>' +
          '<hr class="pemisah" style="margin:22px 0 14px">' +
          (darurat ? '<form class="tumpuk" data-kirim="darurat" style="text-align:left"><div class="baris">' + ik('perisai', 'ik-sm') + '<span class="tebal kecil">Akses darurat admin</span></div><div class="isian"><label for="du">Nama pengguna</label><input class="input" id="du" name="user" autocomplete="username" value="darurat" required></div><div class="isian"><label for="dp">Kata sandi</label><input class="input" id="dp" name="sandi" type="password" autocomplete="current-password" required></div><button class="btn btn-primer btn-penuh" type="submit">' + ik('login') + 'Masuk sebagai admin</button></form>'
            : '<a class="mini muted" href="#/masuk?darurat=1' + (tujuan ? '&ke=' + encodeURIComponent(tujuan) : '') + '">' + ik('perisai', 'ik-sm') + ' Masuk sebagai admin (akses darurat)</a>') + '</div></div>';
        if (cid) ctx.nanti(function () {
          muatGIS().then(function () {
            var el = document.getElementById('tombolGoogle'); if (!el || ctx.basi()) return;
            google.accounts.id.initialize({ client_id: cid, auto_select: false, cancel_on_tap_outside: true, use_fedcm_for_prompt: true, callback: function (r) {
              el.innerHTML = '<span class="btn btn-garis sibuk">Memverifikasi akun…</span>';
              Sesi.masukGoogle(r.credential, tujuan).catch(function (er) { toast(er.message, 'galat', 7000); Router.tampilkan({ diam: true }); });
            } });
            el.innerHTML = '';
            google.accounts.id.renderButton(el, { type: 'standard', theme: A.Tema.gelap() ? 'filled_black' : 'filled_blue', size: 'large', text: 'signin_with', shape: 'pill', locale: 'id', width: Math.min(340, el.offsetWidth || 320) });
          }, function (er) { var el = document.getElementById('tombolGoogle'); if (el) el.innerHTML = '<span class="catatan bahaya">' + esc(er.message) + '</span>'; });
        });
      });
    },
    aksi: {
      darurat: function (form, e, ctx) {
        var v = UI.bacaForm(form), btn = form.querySelector('button[type=submit]'); UI.sibuk(btn, true);
        var tujuan = ctx.q.ke && /^#\/admin/.test(ctx.q.ke) ? ctx.q.ke : '#/admin';
        Sesi.masukDarurat(v.user, v.sandi, tujuan).catch(function (er) { UI.sibuk(btn, false); toast(er.message, 'galat', 6000); form.sandi.value = ''; form.sandi.focus(); });
      }
    }
  });

  /* =====================================================================
   * FAVORIT & PROFIL
   * =================================================================== */
  Router.daftar('favorit', {
    judul: 'Materi Favorit', nav: 'lainnya', kembali: '#/lainnya', kerangka: 'daftar',
    muat: function () { return Sesi.login() ? [['belajar.katalog', {}]] : []; },
    render: function (ctx) {
      if (!Sesi.login()) { ctx.el.innerHTML = '<div class="sempit">' + kartuMasuk() + '</div>'; return; }
      return Q('belajar.katalog', {}).then(function (d) {
        if (ctx.basi()) return;
        var mk = {}; d.mataKuliah.forEach(function (m) { mk[m.id] = m; });
        var list = d.materi.filter(function (m) { return (d.favorit || []).indexOf(m.id) >= 0; });
        ctx.el.innerHTML = '<div class="tumpuk sempit"><div class="kepala-hal"><p class="alis">Simpanan saya</p><h1 class="judul-hal">Materi Favorit</h1></div>' + (list.length ? '<div class="tumpuk">' + list.map(function (m) {
          return '<a class="kartu kartu-klik materi-item" href="#/belajar/' + encodeURIComponent(m.id) + '"><span class="materi-no" style="color:var(--aksen)">' + ik('bintang', 'ik-isi') + '</span><div class="materi-teks"><h4 class="potong">' + esc(m.judul) + '</h4><div class="baris">' + UI.jenisLencana(m.jenis) + '<span class="mini muted potong">' + esc((mk[m.id_mata_kuliah] || {}).nama || '') + '</span></div></div>' + ik('chevKanan') + '</a>';
        }).join('') + '</div>' : UI.kosong({ ikon: 'bintang', judul: 'Belum ada favorit', teks: 'Ketuk ikon bintang pada materi untuk menyimpannya di sini.', tombol: '<a class="btn btn-primer" href="#/materi">Jelajahi materi</a>' })) + '</div>';
      });
    }
  });

  Router.daftar('profil', {
    judul: 'Profil Saya', nav: 'lainnya', kembali: '#/lainnya', kerangka: 'detail',
    muat: function () { return Sesi.login() ? [['profil.saya', {}]] : []; },
    render: function (ctx) {
      if (!Sesi.login()) { ctx.el.innerHTML = '<div class="sempit">' + kartuMasuk() + '</div>'; return; }
      return Q('profil.saya', {}).then(function (p) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="sempit tumpuk-lg"><div class="kepala-hal"><p class="alis">Akun</p><h1 class="judul-hal">Profil Saya</h1></div><form class="kartu tumpuk" data-kirim="simpan" novalidate>' +
          '<div class="isian"><label>Email</label><input class="input" value="' + esc(p.email) + '" disabled></div>' +
          '<div class="isian"><label for="pn">Nama lengkap</label><input class="input" id="pn" name="nama" value="' + esc(p.nama || '') + '" maxlength="120" autocomplete="name"></div>' +
          '<div class="isian"><label for="pm">NIM</label><input class="input" id="pm" name="nim" value="' + esc(p.nim || '') + '" maxlength="30" inputmode="numeric"></div>' +
          '<div class="isian"><label for="pw">Nomor WhatsApp</label><input class="input" id="pw" name="no_wa" value="' + esc(p.no_wa || '') + '" inputmode="tel" placeholder="081234567890" autocomplete="tel"><span class="bantuan">Opsional. Dipakai untuk pemberitahuan materi baru dan balasan dosen.</span></div>' +
          '<button class="btn btn-primer btn-besar" type="submit">Simpan profil</button></form></div>';
      });
    },
    aksi: {
      simpan: function (form) {
        var btn = form.querySelector('button[type=submit]'), v = UI.bacaForm(form); UI.sibuk(btn, true);
        T('profil.ubah', v, { pengaruh: ['profil.saya'], sesudah: [['profil.saya', {}]] }).then(function (p) {
          Sesi.me.nama = p.nama; A.ls('pa_me', JSON.stringify(Sesi.me)); A.Shell.perbarui(); toast('Profil disimpan', 'sukses'); UI.sibuk(btn, false); UI.galatIsian(form, {});
        }, function (er) { UI.sibuk(btn, false); UI.galatIsian(form, er.fields); toast(er.message, 'galat'); });
      }
    }
  });

  Router.daftar('404', {
    judul: 'Tidak ditemukan', kembali: '#/',
    render: function (ctx) { ctx.el.innerHTML = UI.kosong({ ikon: 'cari', judul: 'Halaman tidak ditemukan', teks: 'Alamat yang Anda buka tidak tersedia.', tombol: '<a class="btn btn-primer" href="#/">Ke beranda</a>' }); }
  });
})();
