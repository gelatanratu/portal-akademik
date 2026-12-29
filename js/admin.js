/* =====================================================================
 * admin.js — Panel admin (dimuat hanya saat dibutuhkan):
 * Ringkasan, CRUD konten (Mata Kuliah, Materi, Kuis, Publikasi, Buku, HKI,
 * Aplikasi, Pengguna), Moderasi Komentar, Notifikasi WA/Email & CRM,
 * Pengaturan (profil, login Google, keamanan, data & migrasi).
 * ===================================================================== */
(function () {
  'use strict';
  var A = window.App, esc = A.esc, Q = A.Q, T = A.T, UI = A.UI, Sesi = A.Sesi, Router = A.Router, Data = A.Data, toast = A.toast, angka = A.angka;
  var SEMUA_BACA = ['katalog.publik', 'belajar.katalog', 'materi.detail', 'komentar.saya', 'admin.ringkas', 'admin.tabel', 'app.boot', 'pengaturan.ambil'];

  /* ---------- kerangka admin */
  var MENU = [
    ['ringkasan', 'Ringkasan', 'dasbor'], ['mata-kuliah', 'Mata Kuliah', 'toga'], ['materi', 'Materi', 'folder'], ['kuis', 'Kuis', 'kuis'],
    ['publikasi', 'Publikasi', 'dokumen'], ['buku', 'Buku', 'bukuTutup'], ['hki', 'HKI', 'lencanaCek'], ['aplikasi', 'Aplikasi', 'aplikasi'],
    ['komentar', 'Moderasi Komentar', 'diskusi'], ['pengguna', 'Pengguna', 'pengguna'], ['notifikasi', 'Notifikasi & CRM', 'wa'], ['pengaturan', 'Pengaturan', 'atur']
  ];
  window.AdminShell = {
    siapkan: function (def, ctx, judul) {
      var aktif = ctx.id.replace('admin/', ''), me = Sesi.me || {}, p = (Sesi.boot && Sesi.boot.profil) || {}, n = this.badge();
      document.getElementById('sisi').innerHTML = '<a class="sisi-merek" href="#/admin">' + UI.avatar(p.NAMA_DOSEN, p.FOTO_PROFIL) + '<span style="min-width:0"><b class="potong" style="display:block">' + esc(p.NAMA_DOSEN || 'Portal Akademik') + '</b><small>Admin Akademik</small></span></a>' +
        MENU.map(function (m) { return '<a class="sisi-item' + (aktif === m[0] ? ' aktif' : '') + '" href="#/admin/' + (m[0] === 'ringkasan' ? '' : m[0]) + '">' + ik(m[2]) + '<span class="potong">' + m[1] + '</span>' + (m[0] === 'komentar' && n ? '<span class="lencana-angka">' + n + '</span>' : '') + '</a>'; }).join('') +
        '<div class="sisi-bawah"><a class="sisi-item" href="#/">' + ik('globe') + 'Lihat portal</a><button class="sisi-item" data-aksi-global="keluar">' + ik('logout') + 'Keluar</button></div>';
      document.getElementById('adminAtas').innerHTML = '<button class="btn-ikon btn-menu-admin" data-aksi-global="buka-sisi" aria-label="Buka menu">' + ik('menu') + '</button><h2>' + esc(judul || 'Admin') + '</h2>' +
        '<button class="btn-ikon" data-aksi-global="tema" data-ikon-tema aria-label="Mode gelap"></button>' +
        '<a class="btn-ikon" href="#/admin/komentar" aria-label="Komentar menunggu">' + ik('lonceng') + (n ? '<span class="lencana-angka">' + n + '</span>' : '') + '</a>' +
        '<div class="admin-akun">' + UI.avatar(me.nama || me.email, me.foto, 'sm') + '<div><div class="nama">' + esc(me.nama || 'Admin') + '</div><div class="peran">' + esc(me.darurat ? 'Akses darurat' : me.email || '') + '</div></div></div>';
      A.Tema.terapkan();
    },
    badge: function () { return Sesi.boot && Sesi.boot.badge ? Number(Sesi.boot.badge.moderasi || 0) : 0; },
    perbarui: function () { if (document.body.classList.contains('mode-admin') && Router.saatIni) this.siapkan(Router.saatIni.def, Router.saatIni, document.querySelector('#adminAtas h2') ? document.querySelector('#adminAtas h2').textContent : ''); }
  };
  /* cache mana yang perlu diambil ulang setelah menulis tabel tertentu (selain yang diisi lewat _sesudah) */
  function pengaruhTabel(t) {
    if (['Publikasi', 'Buku', 'HKI', 'Aplikasi'].indexOf(t) >= 0) return ['katalog.publik', 'admin.ringkas'];
    if (['Mata_Kuliah', 'Materi', 'Kuis'].indexOf(t) >= 0) return ['katalog.publik', 'belajar.katalog', 'materi.detail', 'komentar.saya', 'admin.ringkas', 'admin.tabel'];
    return ['admin.ringkas', 'admin.tabel'];
  }
  function hal(id, def) { def.shell = 'admin'; def.admin = true; def.judul = def.judul || 'Admin'; Router.daftar('admin/' + id, def); }

  /* ---------- konfigurasi tabel konten */
  var SEMESTER = ['1', '2', '3', '4', '5', '6', '7', '8'];
  var STATUS_TAYANG = { k: 'status_tayang', label: 'Tayang di portal', tipe: 'tayang', bantuan: 'Matikan untuk menyimpan sebagai draf.' };
  var TABEL = {
    'mata-kuliah': { tabel: 'Mata_Kuliah', judul: 'Mata Kuliah', tunggal: 'Mata Kuliah', ikon: 'toga', tayang: true, cari: ['nama', 'kode', 'deskripsi'],
      kolom: [{ k: 'nama', label: 'Mata kuliah', utama: 1, sub: function (r) { return r.kode; } }, { k: 'semester', label: 'Semester' }, { k: 'jumlah_pertemuan', label: 'Pertemuan' }],
      isian: [{ k: 'kode', label: 'Kode', wajib: 1, ph: 'IF-301', setengah: 1 }, { k: 'semester', label: 'Semester', tipe: 'select', opsi: SEMESTER, setengah: 1 }, { k: 'nama', label: 'Nama mata kuliah', wajib: 1, ph: 'Pemrograman Web Lanjut' },
        { k: 'deskripsi', label: 'Deskripsi', tipe: 'textarea' }, { k: 'jumlah_pertemuan', label: 'Jumlah pertemuan', tipe: 'number', ph: '14', setengah: 1 }, { k: 'urutan', label: 'Urutan tampil', tipe: 'number', ph: '1', setengah: 1 }, STATUS_TAYANG] },
    materi: { tabel: 'Materi', judul: 'Materi', tunggal: 'Materi', ikon: 'folder', tayang: true, butuh: ['Mata_Kuliah'], cari: ['judul', 'ringkasan'],
      filter: { k: 'id_mata_kuliah', label: 'Semua mata kuliah', dari: 'Mata_Kuliah', teks: function (r) { return r.kode + ' · ' + r.nama; } },
      urut: function (a, b) { return String(a.id_mata_kuliah).localeCompare(String(b.id_mata_kuliah)) || (Number(a.urutan) || 0) - (Number(b.urutan) || 0); },
      kolom: [{ k: 'judul', label: 'Judul', utama: 1, sub: function (r, rel) { var m = rel.Mata_Kuliah[r.id_mata_kuliah]; return (m ? m.kode + ' · ' : '') + 'Pertemuan ' + (r.urutan || '-'); } }, { k: 'jenis', label: 'Jenis', lencana: 1 }, { k: 'tanggal_unggah', label: 'Tanggal', tgl: 1 }],
      isian: [{ k: 'id_mata_kuliah', label: 'Mata kuliah', tipe: 'relasi', dari: 'Mata_Kuliah', teks: function (r) { return r.kode + ' · ' + r.nama; }, wajib: 1 }, { k: 'judul', label: 'Judul materi', wajib: 1, ph: 'Arsitektur SPA & Routing' },
        { k: 'jenis', label: 'Jenis', tipe: 'select', opsi: ['PDF', 'Video', 'Slide', 'Tautan'], wajib: 1, setengah: 1 }, { k: 'durasi', label: 'Durasi / halaman', ph: '18 mnt atau 24 hal', setengah: 1 },
        { k: 'tautan_drive', label: 'Berkas materi', tipe: 'tautan', folder: 'materi', bantuan: 'Tempel tautan Google Drive, YouTube, Google Slides, atau unggah PDF/PPTX (maks. 10 MB).' },
        { k: 'ringkasan', label: 'Ringkasan', tipe: 'textarea' }, { k: 'urutan', label: 'Pertemuan ke-', tipe: 'number', setengah: 1, bantuan: 'Kosongkan = otomatis' }, { k: 'tanggal_unggah', label: 'Tanggal', tipe: 'date', setengah: 1 }, STATUS_TAYANG] },
    kuis: { tabel: 'Kuis', judul: 'Kuis', tunggal: 'Soal Kuis', ikon: 'kuis', butuh: ['Materi', 'Mata_Kuliah'], cari: ['pertanyaan', 'pembahasan'],
      filter: { k: 'id_materi', label: 'Semua materi', dari: 'Materi', teks: function (r) { return r.judul; } },
      urut: function (a, b) { return String(a.id_materi).localeCompare(String(b.id_materi)) || (Number(a.urutan) || 0) - (Number(b.urutan) || 0); },
      kolom: [{ k: 'pertanyaan', label: 'Pertanyaan', utama: 1, sub: function (r, rel) { var m = rel.Materi[r.id_materi]; return m ? m.judul : '(materi terhapus)'; } }, { k: 'opsi', label: 'Pilihan', fmt: function (v) { try { return JSON.parse(v).length + ' pilihan'; } catch (e) { return '-'; } } }],
      isian: [{ k: 'id_materi', label: 'Materi', tipe: 'relasi', dari: 'Materi', teks: function (r, rel) { var m = rel.Mata_Kuliah[r.id_mata_kuliah]; return (m ? m.kode + ' · ' : '') + r.judul; }, wajib: 1 },
        { k: 'pertanyaan', label: 'Pertanyaan', tipe: 'textarea', wajib: 1 }, { k: 'opsi', label: 'Pilihan jawaban', tipe: 'opsi', wajib: 1, bantuan: 'Tandai bulatan hijau pada jawaban yang benar.' },
        { k: 'pembahasan', label: 'Pembahasan (tampil setelah kuis diperiksa)', tipe: 'textarea' }, { k: 'urutan', label: 'Urutan soal', tipe: 'number', setengah: 1 }] },
    publikasi: { tabel: 'Publikasi', judul: 'Publikasi', tunggal: 'Publikasi', ikon: 'dokumen', tayang: true, cari: ['judul', 'penulis', 'penerbit', 'doi', 'topik'],
      filter: { k: 'jenis', label: 'Semua jenis', opsi: ['Jurnal', 'Prosiding', 'Bab Buku', 'Lainnya'] },
      kolom: [{ k: 'judul', label: 'Judul', utama: 1, sub: function (r) { return r.doi ? 'DOI: ' + r.doi : r.penerbit; } }, { k: 'jenis', label: 'Jenis', lencana: 1 }, { k: 'tahun', label: 'Tahun' }, { k: 'sitasi', label: 'Sitasi' }, { k: 'tautan_jurnal', label: 'Tautan', tautan: 1 }],
      isian: [{ k: 'judul', label: 'Judul publikasi', tipe: 'textarea', wajib: 1, baris: 2 }, { k: 'jenis', label: 'Jenis', tipe: 'select', opsi: ['Jurnal', 'Prosiding', 'Bab Buku', 'Lainnya'], wajib: 1, setengah: 1 }, { k: 'tahun', label: 'Tahun', tipe: 'number', wajib: 1, setengah: 1, ph: String(new Date().getFullYear()) },
        { k: 'penulis', label: 'Penulis', ph: 'Nama penulis, dipisah koma' }, { k: 'penerbit', label: 'Jurnal / penerbit', ph: 'Nama jurnal atau prosiding' },
        { k: 'tautan_jurnal', label: 'Tautan jurnal', tipe: 'url', wajib: 1, ph: 'https://…', bantuan: 'Judul di portal akan membuka tautan ini.' },
        { k: 'doi', label: 'DOI (opsional)', ph: '10.xxxx/xxxxx', setengah: 1 }, { k: 'sitasi', label: 'Jumlah sitasi', tipe: 'number', ph: '0', setengah: 1 }, { k: 'topik', label: 'Topik / kata kunci', ph: 'AI, Pendidikan' }, STATUS_TAYANG] },
    buku: { tabel: 'Buku', judul: 'Buku', tunggal: 'Buku', ikon: 'bukuTutup', tayang: true, cari: ['judul', 'penulis', 'isbn', 'penerbit'],
      kolom: [{ k: 'judul', label: 'Judul', utama: 1, sub: function (r) { return r.penulis; } }, { k: 'penerbit', label: 'Penerbit' }, { k: 'tahun', label: 'Tahun' }, { k: 'tautan', label: 'Tautan', tautan: 1 }],
      isian: [{ k: 'judul', label: 'Judul buku', wajib: 1 }, { k: 'penulis', label: 'Penulis', setengah: 1 }, { k: 'tahun', label: 'Tahun', tipe: 'number', wajib: 1, setengah: 1 }, { k: 'penerbit', label: 'Penerbit', setengah: 1 }, { k: 'isbn', label: 'ISBN', setengah: 1 },
        { k: 'deskripsi', label: 'Deskripsi', tipe: 'textarea' }, { k: 'tautan', label: 'Tautan buku', tipe: 'tautan', folder: 'sampul', bantuan: 'Tempel tautan (Google Books, toko, PDF) atau unggah berkas.' },
        { k: 'sampul', label: 'Gambar sampul', tipe: 'tautan', folder: 'sampul', gambar: 1, bantuan: 'Opsional. Unggah gambar sampul atau tempel tautannya.' }, { k: 'topik', label: 'Topik' }, STATUS_TAYANG] },
    hki: { tabel: 'HKI', judul: 'HKI', tunggal: 'HKI', ikon: 'lencanaCek', tayang: true, cari: ['judul', 'nomor_pendaftaran', 'deskripsi'],
      filter: { k: 'jenis', label: 'Semua jenis', opsi: ['Hak Cipta', 'Paten', 'Paten Sederhana', 'Merek', 'Desain Industri'] },
      kolom: [{ k: 'judul', label: 'Judul', utama: 1, sub: function (r) { return r.nomor_pendaftaran ? 'No. ' + r.nomor_pendaftaran : ''; } }, { k: 'jenis', label: 'Jenis', lencana: 1 }, { k: 'status', label: 'Status', pil: 1 }, { k: 'tahun', label: 'Tahun' }],
      isian: [{ k: 'jenis', label: 'Jenis', tipe: 'select', opsi: ['Hak Cipta', 'Paten', 'Paten Sederhana', 'Merek', 'Desain Industri'], wajib: 1, setengah: 1 }, { k: 'status', label: 'Status', tipe: 'select', opsi: ['Terdaftar', 'Granted', 'Dalam Proses'], setengah: 1 },
        { k: 'judul', label: 'Judul karya', wajib: 1 }, { k: 'nomor_pendaftaran', label: 'Nomor pendaftaran', setengah: 1, ph: 'EC00202…' }, { k: 'tahun', label: 'Tahun', tipe: 'number', wajib: 1, setengah: 1 },
        { k: 'tautan', label: 'Sertifikat', tipe: 'tautan', folder: 'sertifikat', bantuan: 'Tempel tautan sertifikat/PDKI atau unggah PDF sertifikat.' }, { k: 'deskripsi', label: 'Deskripsi', tipe: 'textarea' }, { k: 'topik', label: 'Topik' }, STATUS_TAYANG] },
    aplikasi: { tabel: 'Aplikasi', judul: 'Aplikasi', tunggal: 'Aplikasi', ikon: 'aplikasi', tayang: true, cari: ['nama', 'deskripsi', 'teknologi'],
      kolom: [{ k: 'nama', label: 'Aplikasi', utama: 1, sub: function (r) { return r.teknologi; } }, { k: 'tahun', label: 'Tahun' }, { k: 'tautan_demo', label: 'Demo', tautan: 1 }],
      isian: [{ k: 'nama', label: 'Nama aplikasi', wajib: 1 }, { k: 'deskripsi', label: 'Deskripsi', tipe: 'textarea' }, { k: 'tautan_demo', label: 'Tautan demo', tipe: 'url', wajib: 1, ph: 'https://…' },
        { k: 'teknologi', label: 'Teknologi', ph: 'Apps Script, JavaScript, Google Sheets', setengah: 1 }, { k: 'tahun', label: 'Tahun', tipe: 'number', setengah: 1 },
        { k: 'gambar', label: 'Tangkapan layar', tipe: 'tautan', folder: 'aplikasi', gambar: 1, bantuan: 'Unggah gambar tangkapan layar atau tempel tautannya.' },
        { k: 'kode_qr', label: 'Gambar kode QR (opsional)', tipe: 'tautan', folder: 'aplikasi', gambar: 1, bantuan: 'Kosongkan: kode QR dibuat otomatis dari tautan demo.' }, { k: 'topik', label: 'Topik' }, STATUS_TAYANG] },
    pengguna: { tabel: 'Pengguna', judul: 'Pengguna', tunggal: 'Pengguna', ikon: 'pengguna', cari: ['nama', 'email', 'nim', 'no_wa'],
      filter: { k: 'peran', label: 'Semua peran', opsi: ['admin', 'mahasiswa'] },
      urut: function (a, b) { return String(b.terakhir_masuk || '').localeCompare(String(a.terakhir_masuk || '')); },
      kolom: [{ k: 'nama', label: 'Nama', utama: 1, sub: function (r) { return r.email; } }, { k: 'peran', label: 'Peran', lencana: 1 }, { k: 'status', label: 'Status', pil: 1 }, { k: 'terakhir_masuk', label: 'Terakhir masuk', rel: 1 }],
      isian: [{ k: 'email', label: 'Email (akun Google)', tipe: 'email', wajib: 1, ph: 'nama@kampus.ac.id' }, { k: 'nama', label: 'Nama' }, { k: 'peran', label: 'Peran', tipe: 'select', opsi: ['mahasiswa', 'admin'], wajib: 1, setengah: 1 }, { k: 'status', label: 'Status', tipe: 'select', opsi: ['Aktif', 'Diblokir'], setengah: 1 },
        { k: 'nim', label: 'NIM', setengah: 1 }, { k: 'no_wa', label: 'No. WhatsApp', tipe: 'tel', setengah: 1, ph: '0812…' }] },
    kontak: { tabel: 'CRM_Kontak', judul: 'Kontak', tunggal: 'Kontak', ikon: 'pengguna', cari: ['nama', 'email', 'no_wa', 'tag', 'catatan'],
      isian: [{ k: 'nama', label: 'Nama', wajib: 1 }, { k: 'no_wa', label: 'No. WhatsApp', tipe: 'tel', setengah: 1, ph: '0812…' }, { k: 'email', label: 'Email', tipe: 'email', setengah: 1 },
        { k: 'segmen', label: 'Segmen', tipe: 'select', opsi: ['Mahasiswa', 'Kolaborator', 'Alumni', 'Mitra', 'Admin', 'Lainnya'], setengah: 1 }, { k: 'tag', label: 'Tag (pisah koma)', setengah: 1, ph: 'riset, seminar' },
        { k: 'opt_out', label: 'Status pesan massal', tipe: 'select', opsi: [['', 'Boleh menerima blast'], ['YA', 'Opt-out (jangan dikirimi blast)']] }, { k: 'catatan', label: 'Catatan', tipe: 'textarea' }] }
  };

  /* ---------- formulir generik dalam laci */
  function relasi(rows, kol) { var m = {}; (rows || []).forEach(function (r) { m[r[kol || 'id']] = r; }); return m; }
  function isianHtml(f, nilai, rel) {
    var v = nilai == null ? '' : nilai, id = 'f_' + f.k, wajib = f.wajib ? ' <span class="wajib">*</span>' : '', bantu = f.bantuan ? '<span class="bantuan">' + esc(f.bantuan) + '</span>' : '';
    var gaya = f.setengah ? '' : ' style="grid-column:1/-1"';
    if (f.tipe === 'tayang') return '<div class="baris-saklar"' + gaya + '><div><div class="tebal">' + esc(f.label) + '</div>' + bantu + '</div><label class="saklar"><input type="checkbox" name="' + f.k + '"' + (v === '' || /tayang/i.test(v) ? ' checked' : '') + ' aria-label="' + esc(f.label) + '"><span></span></label></div>';
    var input;
    if (f.tipe === 'textarea') input = '<textarea class="textarea" id="' + id + '" name="' + f.k + '" rows="' + (f.baris || 4) + '"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + '>' + esc(v) + '</textarea>';
    else if (f.tipe === 'select') input = '<select class="select" id="' + id + '" name="' + f.k + '">' + (f.wajib ? '' : '<option value="">—</option>') + f.opsi.map(function (o) { var val = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(val) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>';
    else if (f.tipe === 'relasi') { var src = rel[f.dari] || {}; input = '<select class="select" id="' + id + '" name="' + f.k + '"><option value="">— Pilih —</option>' + Object.keys(src).map(function (k) { return '<option value="' + esc(k) + '"' + (String(v) === k ? ' selected' : '') + '>' + esc(f.teks(src[k], rel)) + '</option>'; }).join('') + '</select>'; }
    else if (f.tipe === 'tautan') {
      input = '<div class="tumpuk" style="gap:8px"><div class="grup-input"><input class="input" id="' + id + '" name="' + f.k + '" value="' + esc(v) + '" placeholder="Tempel tautan https://…" inputmode="url" autocomplete="off"><button type="button" class="btn btn-garis" data-aksi="pilih-berkas" data-k="' + f.k + '">' + ik('unggah', 'ik-sm') + '<span>Unggah</span></button></div>' +
        '<input type="file" hidden data-berkas="' + f.k + '" data-folder="' + f.folder + '" accept="' + (f.gambar ? 'image/*' : 'application/pdf,image/*,.pptx,.ppt,.docx,.doc,.xlsx') + '">' +
        '<div class="zona-unggah" data-zona="' + f.k + '">' + ik('awanUnggah') + '<div>Seret berkas ke sini atau klik <b>Unggah</b></div><div class="mini">Maksimal 10 MB · tersimpan di Google Drive Anda</div></div>' +
        '<div data-status="' + f.k + '"></div>' + (f.gambar && v ? '<img src="' + esc(A.gambarUrl(v, 400)) + '" alt="" style="max-height:120px;border-radius:10px;object-fit:cover" referrerpolicy="no-referrer" data-pratinjau="' + f.k + '">' : '') + '</div>';
    }
    else if (f.tipe === 'opsi') {
      var ops = []; try { ops = JSON.parse(v || '[]'); } catch (e) { ops = String(v || '').split('|').filter(Boolean); }
      if (ops.length < 2) ops = ops.concat(['', '', '', '']).slice(0, Math.max(4, ops.length));
      var jb = Number(nilai == null ? 0 : (f._jb == null ? 0 : f._jb));
      input = '<div class="opsi-editor" data-opsi>' + ops.map(function (o, i) { return opsiBaris(o, i, i === jb); }).join('') + '</div><button type="button" class="btn btn-hantu btn-kecil" data-aksi="opsi-tambah" style="justify-self:start">' + ik('tambah', 'ik-sm') + 'Tambah pilihan</button>';
    }
    else input = '<input class="input" id="' + id + '" name="' + f.k + '" type="' + (f.tipe === 'number' ? 'number' : f.tipe === 'date' ? 'date' : f.tipe === 'url' ? 'url' : f.tipe === 'email' ? 'email' : f.tipe === 'tel' ? 'tel' : 'text') + '" value="' + esc(f.tipe === 'date' ? String(v).slice(0, 10) : v) + '"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + (f.tipe === 'number' ? ' inputmode="numeric"' : '') + '>';
    return '<div class="isian"' + gaya + '><label for="' + id + '">' + esc(f.label) + wajib + '</label>' + input + (f.tipe === 'tautan' ? '' : bantu) + (f.tipe === 'tautan' ? bantu : '') + '</div>';
  }
  function opsiBaris(o, i, benar) { return '<div class="opsi-baris"><input type="radio" name="__jb" value="' + i + '"' + (benar ? ' checked' : '') + ' aria-label="Jawaban benar"><span class="lencana">' + String.fromCharCode(65 + i) + '</span><input class="input" data-opsi-isi value="' + esc(o) + '" placeholder="Pilihan ' + String.fromCharCode(65 + i) + '"><button type="button" class="btn-ikon" data-aksi="opsi-hapus" aria-label="Hapus pilihan">' + ik('x', 'ik-sm') + '</button></div>'; }

  function bukaForm(cfg, row, rel, saatSimpan) {
    var baru = !row, nilai = row || {};
    if (cfg.tabel === 'Kuis' && row) cfg.isian.forEach(function (f) { if (f.tipe === 'opsi') f._jb = Number(row.jawaban_benar) || 0; });
    if (baru && cfg.filterAktif && cfg.filter && cfg.filter.dari) nilai = {};
    var awal = baru ? Object.assign({}, cfg.bawaan || {}, cfg._awal || {}) : nilai;
    var l = UI.buka('<div class="laci-kepala"><h3 class="judul-bag">' + (baru ? 'Tambah ' : 'Ubah ') + esc(cfg.tunggal) + '</h3><button class="btn-ikon" data-tutup aria-label="Tutup">' + ik('x') + '</button></div>' +
      '<form class="laci-isi grid-isian" data-kirim="simpan-form" novalidate>' + cfg.isian.map(function (f) { return isianHtml(f, awal[f.k], rel); }).join('') + '</form>' +
      '<div class="laci-kaki"><button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim-form">' + ik('cek', 'ik-sm') + 'Simpan</button></div>', { tipe: 'laci', fokus: true });
    var form = l.el.querySelector('form');
    pasangUnggah(l.el);
    UI.aksiLapis['kirim-form'] = function () { form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); };
    UI.aksiLapis['opsi-tambah'] = function () { var w = form.querySelector('[data-opsi]'), n = w.children.length; if (n >= 8) return toast('Maksimal 8 pilihan', 'info'); w.insertAdjacentHTML('beforeend', opsiBaris('', n, false)); w.lastChild.querySelector('[data-opsi-isi]').focus(); };
    UI.aksiLapis['opsi-hapus'] = function (b) { var w = form.querySelector('[data-opsi]'); if (w.children.length <= 2) return toast('Minimal 2 pilihan', 'info'); b.closest('.opsi-baris').remove(); A.$$('.opsi-baris', w).forEach(function (r, i) { r.querySelector('.lencana').textContent = String.fromCharCode(65 + i); r.querySelector('input[type=radio]').value = i; }); };
    UI.aksiLapis['simpan-form'] = function () {
      var d = UI.bacaForm(form), btn = l.el.querySelector('[data-aksi="kirim-form"]');
      delete d.__jb;
      cfg.isian.forEach(function (f) {
        if (f.tipe === 'tayang') d[f.k] = form.querySelector('[name="' + f.k + '"]').checked ? 'Tayang' : 'Draf';
        if (f.tipe === 'opsi') {
          var isi = A.$$('[data-opsi-isi]', form).map(function (x) { return x.value.trim(); }), pilih = form.querySelector('input[name="__jb"]:checked'), jb = pilih ? Number(pilih.value) : 0;
          var bersih = [], petaJb = -1; isi.forEach(function (x, i) { if (x) { if (i === jb) petaJb = bersih.length; bersih.push(x); } });
          d.opsi = bersih; d.jawaban_benar = petaJb;
        }
      });
      if (!baru) d.id = row.id;
      UI.sibuk(btn, true);
      T('admin.simpan', { tabel: cfg.tabel, data: d }, { sesudah: [['admin.tabel', { tabel: cfg.tabel }]], pengaruh: pengaruhTabel(cfg.tabel) }).then(function (hasil) {
        toast('Data berhasil disimpan', 'sukses'); l.tutup(); if (saatSimpan) saatSimpan(hasil); Router.tampilkan({ diam: true });
      }, function (er) {
        UI.sibuk(btn, false);
        var f = er.fields || {}; if (f.jawaban_benar && !form.querySelector('[name=jawaban_benar]')) f.opsi = f.opsi || f.jawaban_benar;
        var fx = {}; Object.keys(f).forEach(function (k) { fx[k === 'opsi' ? '__jb' : k] = f[k]; });
        UI.galatIsian(form, fx); toast(er.message, 'galat');
      });
    };
    return l;
  }

  /* ---------- unggah berkas (kompres gambar di peramban, kirim base64 ke Drive) */
  function bacaDataUrl(file) { return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = gagal; r.readAsDataURL(file); }); }
  function kompres(file) {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type) || file.size < 350000) return bacaDataUrl(file).then(function (u) { return { data: u, mime: file.type, nama: file.name }; });
    return bacaDataUrl(file).then(function (u) {
      return new Promise(function (ok) {
        var img = new Image(); img.onload = function () {
          var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          ok({ data: c.toDataURL('image/jpeg', .85), mime: 'image/jpeg', nama: file.name.replace(/\.\w+$/, '') + '.jpg' });
        }; img.onerror = function () { ok({ data: u, mime: file.type, nama: file.name }); }; img.src = u;
      });
    });
  }
  function unggah(file, folder, wadah, input) {
    if (file.size > 10 * 1024 * 1024) { toast('Ukuran berkas maksimal 10 MB', 'galat'); return; }
    var st = wadah.querySelector('[data-status="' + input.name + '"]'), mb = (file.size / 1048576).toFixed(1).replace('.', ',');
    st.innerHTML = '<div class="berkas-baris">' + ik('dokumen', 'ik-sm') + '<div style="flex:1;min-width:0"><div class="baris-antara"><span class="potong tebal">' + esc(file.name) + '</span><span class="mini muted" data-persen>0%</span></div><div class="progres" style="margin-top:6px"><i style="width:4%"></i></div></div></div>';
    var bar = st.querySelector('.progres i'), persen = st.querySelector('[data-persen]'), p = 4, t = setInterval(function () { p = Math.min(92, p + (95 - p) * .08); bar.style.width = p + '%'; persen.textContent = Math.round(p) + '% · ' + mb + ' MB'; }, 250);
    return kompres(file).then(function (k) {
      return T('berkas.unggah', { nama: k.nama, mime: k.mime, data: k.data, folder: folder }, { pengaruh: [], batasMs: 120000 });
    }).then(function (h) {
      clearInterval(t); bar.style.width = '100%'; persen.textContent = '100%';
      input.value = h.url; input.dispatchEvent(new Event('input', { bubbles: true }));
      st.innerHTML = '<div class="catatan sukses">' + ik('cekBulat', 'ik-sm') + '<span>' + esc(h.nama) + ' tersimpan di Drive' + (h.publik ? '' : ' (berbagi tautan dibatasi domain — periksa izin berbagi di Drive)') + '.</span></div>';
      var pv = wadah.querySelector('[data-pratinjau="' + input.name + '"]');
      if (/^image\//.test(file.type)) { if (!pv) { input.closest('.tumpuk').insertAdjacentHTML('beforeend', '<img alt="" style="max-height:120px;border-radius:10px;object-fit:cover" referrerpolicy="no-referrer" data-pratinjau="' + input.name + '">'); pv = wadah.querySelector('[data-pratinjau="' + input.name + '"]'); } pv.src = h.thumb; }
    }, function (er) { clearInterval(t); st.innerHTML = '<div class="catatan bahaya">' + ik('awas', 'ik-sm') + '<span>' + esc(er.message) + '</span></div>'; });
  }
  function pasangUnggah(akar) {
    A.$$('[data-berkas]', akar).forEach(function (fi) {
      var k = fi.getAttribute('data-berkas'), input = akar.querySelector('[name="' + k + '"]'), zona = akar.querySelector('[data-zona="' + k + '"]'), folder = fi.getAttribute('data-folder');
      fi.addEventListener('change', function () { if (fi.files[0]) unggah(fi.files[0], folder, akar, input); fi.value = ''; });
      zona.addEventListener('click', function () { fi.click(); });
      ['dragenter', 'dragover'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add('seret'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.remove('seret'); }); });
      zona.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) unggah(f, folder, akar, input); });
    });
    UI.aksiLapis['pilih-berkas'] = function (b) { var fi = akar.querySelector('[data-berkas="' + b.getAttribute('data-k') + '"]'); if (fi) fi.click(); };
  }

  /* ---------- halaman daftar CRUD generik */
  var PER_HAL = 10;
  function sel(c, r, rel) {
    var v = r[c.k];
    if (c.utama) return '<td class="judul-sel"><a href="#" data-aksi="ubah" data-id="' + esc(r.id) + '" style="color:inherit">' + esc(v || '(tanpa judul)') + '</a>' + (c.sub ? '<small>' + esc(c.sub(r, rel) || '') + '</small>' : '') + '</td>';
    if (c.lencana) return '<td>' + (v ? UI.jenisLencana(v) : '') + '</td>';
    if (c.pil) return '<td>' + (v ? UI.pil(v) : '') + '</td>';
    if (c.tautan) return '<td>' + (v ? '<a class="btn-ikon" href="' + esc(A.urlAman(v)) + '" target="_blank" rel="noopener" aria-label="Buka tautan" style="width:34px;height:34px;background:var(--primer-muda);color:var(--primer)">' + ik('keluar', 'ik-sm') + '</a>' : '<span class="muted">—</span>') + '</td>';
    if (c.tgl) return '<td class="mini">' + esc(A.tglPendek(v)) + '</td>';
    if (c.rel) return '<td class="mini muted">' + esc(v ? A.relatif(v) : 'belum pernah') + '</td>';
    return '<td>' + esc(c.fmt ? c.fmt(v) : v) + '</td>';
  }
  function halamanCrud(key) {
    var cfg = TABEL[key];
    hal(key, {
      judul: cfg.judul, nav: 'admin', kerangka: 'tabel',
      muat: function () { return [['admin.tabel', { tabel: cfg.tabel }]].concat((cfg.butuh || []).map(function (t) { return ['admin.tabel', { tabel: t }]; })); },
      render: function (ctx) {
        return Promise.all(this.muat().map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
          if (ctx.basi()) return;
          var st = ctx.st, rows = h[0].rows.slice(), rel = {};
          (cfg.butuh || []).forEach(function (t, i) { rel[t] = relasi(h[i + 1].rows); });
          st.rows = rows; st.rel = rel;
          if (ctx.q.filter && cfg.filter) st.filter = ctx.q.filter;
          var q = A.norm(st.q || ''), list = rows.filter(function (r) {
            if (cfg.filter && st.filter && String(r[cfg.filter.k]) !== st.filter) return false;
            if (st.status === 'tayang' && !/tayang/i.test(r.status_tayang)) return false;
            if (st.status === 'draf' && /tayang/i.test(r.status_tayang)) return false;
            return !q || A.norm((cfg.cari || []).map(function (k) { return r[k]; }).join(' ')).indexOf(q) >= 0;
          });
          list.sort(cfg.urut || function (a, b) { return String(b.diubah || b.dibuat || '').localeCompare(String(a.diubah || a.dibuat || '')); });
          var jHal = Math.max(1, Math.ceil(list.length / PER_HAL)); st.hal = Math.min(st.hal || 1, jHal);
          var potong = list.slice((st.hal - 1) * PER_HAL, st.hal * PER_HAL);
          var filterOpsi = cfg.filter ? (cfg.filter.dari ? Object.keys(rel[cfg.filter.dari] || {}).map(function (k) { return [k, cfg.filter.teks(rel[cfg.filter.dari][k], rel)]; }) : cfg.filter.opsi.map(function (o) { return [o, o]; })) : [];
          var html = '<div class="kepala-admin"><h1>' + esc(cfg.judul) + ' <span class="lencana">' + rows.length + '</span></h1><div class="alat">' +
            '<label class="input-ikon" style="min-width:min(260px,100%)">' + ik('cari') + '<input class="input" type="search" placeholder="Cari…" value="' + esc(st.q || '') + '" data-input="cari" aria-label="Cari"></label>' +
            (cfg.filter ? '<select class="select" style="width:auto;max-width:240px" data-change="filter" aria-label="Filter"><option value="">' + esc(cfg.filter.label) + '</option>' + filterOpsi.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (st.filter === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' : '') +
            (cfg.tayang ? '<select class="select" style="width:auto" data-change="status" aria-label="Status"><option value="">Semua status</option><option value="tayang"' + (st.status === 'tayang' ? ' selected' : '') + '>Tayang</option><option value="draf"' + (st.status === 'draf' ? ' selected' : '') + '>Draf</option></select>' : '') +
            '<button class="btn btn-primer" data-aksi="tambah">' + ik('tambah', 'ik-sm') + 'Tambah</button></div></div>';
          if (key === 'pengguna') html += '<div class="catatan" style="margin-bottom:14px">' + ik('info') + '<span>Mode akses mahasiswa: <b>' + esc((Sesi.boot && Sesi.boot.akses) || 'bebas') + '</b>. Ubah di <a href="#/admin/pengaturan?tab=login">Pengaturan → Login &amp; Akses</a>. Memblokir atau mengubah peran langsung mengakhiri sesi pengguna tersebut.</span></div>';
          if (!rows.length) { ctx.el.innerHTML = html + '<div class="kartu">' + UI.kosong({ ikon: cfg.ikon, judul: 'Belum ada ' + cfg.tunggal.toLowerCase(), teks: 'Tambahkan data pertama Anda.', tombol: '<button class="btn btn-primer" data-aksi="tambah">' + ik('tambah', 'ik-sm') + 'Tambah ' + esc(cfg.tunggal) + '</button>' }) + '</div>'; return; }
          html += '<div class="kartu kartu-pad-0"><div class="admin-tabel-wadah hanya-desktop"><table class="tabel"><thead><tr>' + cfg.kolom.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join('') + (cfg.tayang ? '<th>Status</th>' : '') + '<th style="text-align:right">Aksi</th></tr></thead><tbody>' +
            potong.map(function (r) { return '<tr>' + cfg.kolom.map(function (c) { return sel(c, r, rel); }).join('') + (cfg.tayang ? '<td>' + UI.pil(/tayang/i.test(r.status_tayang) ? 'Tayang' : 'Draf') + '</td>' : '') + '<td class="aksi-sel">' + tombolAksi(cfg, r) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
            '<div class="hanya-hp">' + potong.map(function (r) {
              var u = cfg.kolom[0];
              return '<div class="kartu-admin-baris"><div style="flex:1;min-width:0" data-aksi="ubah" data-id="' + esc(r.id) + '"><div class="tebal potong-2">' + esc(r[u.k] || '(tanpa judul)') + '</div><div class="mini muted potong">' + esc(u.sub ? u.sub(r, rel) || '' : '') + '</div><div class="baris bungkus" style="margin-top:6px">' + (cfg.tayang ? UI.pil(/tayang/i.test(r.status_tayang) ? 'Tayang' : 'Draf') : '') + cfg.kolom.slice(1).filter(function (c) { return (c.lencana || c.pil) && r[c.k]; }).map(function (c) { return c.pil ? UI.pil(r[c.k]) : UI.jenisLencana(r[c.k]); }).join('') + '</div></div><div class="baris">' + tombolAksi(cfg, r) + '</div></div>';
            }).join('') + (potong.length ? '' : '<div style="padding:20px" class="muted tengah">Tidak ada yang cocok.</div>') + '</div>' +
            (potong.length ? '' : '<div class="hanya-desktop muted tengah" style="padding:24px">Tidak ada yang cocok dengan pencarian/filter.</div>') +
            '<div class="halaman-nav"><span>Menampilkan ' + (list.length ? ((st.hal - 1) * PER_HAL + 1) + '–' + Math.min(list.length, st.hal * PER_HAL) : 0) + ' dari ' + list.length + '</span><div class="baris">' +
            '<button class="btn-ikon" data-aksi="hal" data-v="' + (st.hal - 1) + '"' + (st.hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">' + ik('chevKiri', 'ik-sm') + '</button>' +
            Array.from({ length: jHal }, function (_, i) { return i + 1; }).filter(function (i) { return jHal <= 7 || Math.abs(i - st.hal) <= 2 || i === 1 || i === jHal; }).map(function (i) { return '<button class="btn-ikon' + (i === st.hal ? ' aktif' : '') + '" data-aksi="hal" data-v="' + i + '">' + i + '</button>'; }).join('') +
            '<button class="btn-ikon" data-aksi="hal" data-v="' + (st.hal + 1) + '"' + (st.hal >= jHal ? ' disabled' : '') + ' aria-label="Berikutnya">' + ik('chevKanan', 'ik-sm') + '</button></div></div></div>';
          ctx.el.innerHTML = html;
          if (ctx.q.ubah) { var r0 = rows.filter(function (r) { return r.id === ctx.q.ubah; })[0]; history.replaceState(null, '', '#/admin/' + key); if (r0) ctx.nanti(function () { bukaForm(cfg, r0, rel); }); }
          if (ctx.q.baru) { history.replaceState(null, '', '#/admin/' + key); ctx.nanti(function () { cfg._awal = st.filter && cfg.filter && cfg.filter.dari ? (function () { var o = {}; o[cfg.filter.k] = st.filter; return o; })() : {}; bukaForm(cfg, null, rel); }); }
        });
      },
      aksi: {
        cari: A.debounce(function (el, e, ctx) { ctx.st.q = el.value; ctx.st.hal = 1; Router.tampilkan({ diam: true }).then(function () { var i = document.querySelector('[data-input="cari"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); }, 200),
        filter: function (el, e, ctx) { ctx.st.filter = el.value; ctx.st.hal = 1; Router.tampilkan({ diam: true }); },
        status: function (el, e, ctx) { ctx.st.status = el.value; ctx.st.hal = 1; Router.tampilkan({ diam: true }); },
        hal: function (el, e, ctx) { ctx.st.hal = Number(el.getAttribute('data-v')); Router.tampilkan({ diam: true }); window.scrollTo(0, 0); },
        tambah: function (el, e, ctx) { cfg._awal = {}; if (ctx.st.filter && cfg.filter && cfg.filter.dari) cfg._awal[cfg.filter.k] = ctx.st.filter; bukaForm(cfg, null, ctx.st.rel); },
        ubah: function (el, e, ctx) { var r = ctx.st.rows.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (r) bukaForm(cfg, r, ctx.st.rel); },
        tayang: function (el, e, ctx) { togelTayang(cfg.tabel, el.getAttribute('data-id'), el.getAttribute('data-tayang') !== '1'); },
        hapus: function (el, e, ctx) {
          var r = ctx.st.rows.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!r) return;
          UI.konfirmasi({ judul: 'Hapus ' + cfg.tunggal.toLowerCase() + '?', teks: '"' + (r.judul || r.nama || r.pertanyaan || r.email) + '" akan dihapus permanen dari spreadsheet.' + (cfg.tabel === 'Materi' ? ' Soal kuis materi ini ikut terhapus.' : ''), ya: 'Hapus', bahaya: true }).then(function (y) {
            if (!y) return;
            T('admin.hapus', { tabel: cfg.tabel, id: r.id }, { sesudah: [['admin.tabel', { tabel: cfg.tabel }]], pengaruh: pengaruhTabel(cfg.tabel) }).then(function () { toast('Data dihapus', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { toast(er.message, 'galat', 6000); });
          });
        }
      }
    });
  }
  function tombolAksi(cfg, r) {
    var t = /tayang/i.test(r.status_tayang);
    return '<button class="btn-ikon" data-aksi="ubah" data-id="' + esc(r.id) + '" aria-label="Ubah">' + ik('pensil', 'ik-sm') + '</button>' +
      (cfg.tayang ? '<button class="btn-ikon" data-aksi="tayang" data-id="' + esc(r.id) + '" data-tayang="' + (t ? 1 : 0) + '" aria-label="' + (t ? 'Sembunyikan' : 'Tayangkan') + '" title="' + (t ? 'Sembunyikan dari portal' : 'Tayangkan di portal') + '">' + ik(t ? 'mata' : 'mataTutup', 'ik-sm') + '</button>' : '') +
      '<button class="btn-ikon" data-aksi="hapus" data-id="' + esc(r.id) + '" aria-label="Hapus" style="color:var(--bahaya)">' + ik('sampah', 'ik-sm') + '</button>';
  }
  function togelTayang(tabel, id, tayang) {
    var ubah = function (d, nilai) { (d.rows || []).forEach(function (r) { if (r.id === id) r.status_tayang = nilai; }); };
    Data.ubahLokal('admin.tabel', { tabel: tabel }, function (d) { ubah(d, tayang ? 'Tayang' : 'Draf'); });
    Data.ubahLokal('admin.ringkas', {}, function (d) { (d.terbaru || []).forEach(function (r) { if (r.id === id) r.status = tayang ? 'Tayang' : 'Draf'; }); });
    Router.tampilkan({ diam: true });
    T('admin.tayang', { tabel: tabel, id: id, tayang: tayang }, { diam: true, pengaruh: ['katalog.publik', 'belajar.katalog', 'materi.detail', 'komentar.saya', 'admin.ringkas', 'app.boot'] }).then(function () {
      toast(tayang ? 'Ditayangkan di portal' : 'Disembunyikan dari portal', 'sukses', 1800);
    }, function (er) { Data.ubahLokal('admin.tabel', { tabel: tabel }, function (d) { ubah(d, tayang ? 'Draf' : 'Tayang'); }); Router.tampilkan({ diam: true }); toast(er.message, 'galat'); });
  }
  ['mata-kuliah', 'materi', 'kuis', 'publikasi', 'buku', 'hki', 'aplikasi', 'pengguna'].forEach(halamanCrud);

  /* =====================================================================
   * RINGKASAN
   * =================================================================== */
  var PETA_HAL = { Materi: 'materi', Publikasi: 'publikasi', Buku: 'buku', HKI: 'hki', Aplikasi: 'aplikasi', Mata_Kuliah: 'mata-kuliah' };
  hal('ringkasan', {
    judul: 'Dashboard Admin', nav: 'admin', kerangka: 'tabel',
    muat: function () { return [['admin.ringkas', {}]]; },
    render: function (ctx) {
      return Q('admin.ringkas', {}).then(function (d) {
        if (ctx.basi()) return;
        var j = d.jumlah, karya = j.Publikasi.total + j.Buku.total + j.HKI.total + j.Aplikasi.total, draf = ['Mata_Kuliah', 'Materi', 'Publikasi', 'Buku', 'HKI', 'Aplikasi'].reduce(function (a, k) { return a + j[k].draf; }, 0);
        var tren = d.kunjunganBulanLalu ? Math.round((d.kunjunganBulanIni - d.kunjunganBulanLalu) / d.kunjunganBulanLalu * 100) : null;
        var kartu = function (judul, nilai, ikon, kaki, aksen, href) { return '<a class="kartu kartu-klik stat-admin" href="' + href + '"><div class="baris-antara"><span class="muted kecil">' + judul + '</span><span class="stat-ikon' + (aksen ? ' aksen' : '') + '">' + ik(ikon) + '</span></div><div class="baris-antara" style="align-items:flex-end"><span class="angka-besar">' + nilai + '</span>' + kaki + '</div></a>'; };
        var html = '';
        if (d.adaContoh) html += '<div class="catatan peringatan" style="margin-bottom:16px;align-items:center">' + ik('info') + '<span style="flex:1">Data contoh (berlabel <b>[Contoh]</b>) masih tampil di portal publik.</span><button class="btn btn-garis btn-kecil" data-aksi="hapus-contoh">' + ik('sampah', 'ik-sm') + 'Hapus data contoh</button></div>';
        if (Sesi.me && Sesi.me.darurat && !(Sesi.boot && Sesi.boot.clientId)) html += '<div class="catatan" style="margin-bottom:16px;align-items:center">' + ik('kunci') + '<span style="flex:1">Login Google belum aktif. Isi <b>Client ID</b> agar mahasiswa dan Anda bisa masuk dengan akun Google.</span><a class="btn btn-primer btn-kecil" href="#/admin/pengaturan?tab=login">Atur sekarang</a></div>';
        html += '<div class="stat-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));margin-bottom:16px">' +
          kartu('Total karya', angka(karya), 'rak', '<span class="mini muted">' + j.Materi.total + ' materi · ' + j.Kuis.total + ' soal</span>', 0, '#/admin/publikasi') +
          kartu('Konten belum tayang', angka(draf), 'pensil', draf ? '<span class="lencana aksen">' + draf + ' draf</span>' : '<span class="mini muted">Semua tayang</span>', 0, '#/admin/materi') +
          kartu('Komentar menunggu', angka(d.komentarMenunggu), 'diskusi', d.komentarMenunggu ? '<span class="mini tebal" style="color:var(--aksen-teks)">Perlu tinjauan</span>' : '<span class="mini muted">Bersih</span>', 1, '#/admin/komentar') +
          kartu('Kunjungan bulan ini', angka(d.kunjunganBulanIni), 'tren', tren == null ? '<span class="mini muted">' + d.pengguna + ' pengguna</span>' : '<span class="mini tebal" style="color:' + (tren >= 0 ? 'var(--sukses)' : 'var(--bahaya)') + '">' + (tren >= 0 ? '+' : '') + tren + '%</span>', 0, '#/admin/pengguna') + '</div>';
        var bl = d.aktivitas.map(function (a) { return A.BULAN[Number(a.bulan.slice(5)) - 1]; });
        html += '<div class="kartu" style="margin-bottom:16px"><div class="baris-antara bungkus" style="margin-bottom:12px"><div><h3 class="judul-bag">Aktivitas per bulan</h3><p class="mini muted">Kunjungan portal dan akses materi (perkiraan) 12 bulan terakhir</p></div><div class="baris mini"><span class="baris" style="gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:var(--grafik-1)"></i>Kunjungan</span><span class="baris" style="gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:var(--grafik-2)"></i>Akses materi</span></div></div>' +
          A.Grafik.garis({ label: bl, tinggi: 260, lebar: 980, seri: [{ nama: 'Kunjungan', data: d.aktivitas.map(function (a) { return a.kunjungan; }), warna: 'var(--grafik-1)', area: true }, { nama: 'Akses materi', data: d.aktivitas.map(function (a) { return a.akses_materi; }), warna: 'var(--grafik-2)' }] }) + '</div>';
        html += '<div class="dua-kolom"><div class="kartu kartu-pad-0"><div class="baris-antara" style="padding:16px"><h3 class="judul-bag">Konten & karya terbaru</h3><a class="tautan-aksi" href="#/admin/materi">Lihat semua</a></div>' +
          (d.terbaru.length ? '<div class="admin-tabel-wadah"><table class="tabel"><thead><tr><th>Judul</th><th>Jenis</th><th>Diubah</th><th>Status</th><th style="text-align:right">Aksi</th></tr></thead><tbody>' + d.terbaru.map(function (r) {
            return '<tr><td class="judul-sel">' + esc(r.judul) + '</td><td class="muted">' + esc(r.label) + '</td><td class="mini muted">' + esc(A.relatif(r.tanggal)) + '</td><td>' + UI.pil(r.status) + '</td><td class="aksi-sel"><a class="btn-ikon" href="#/admin/' + PETA_HAL[r.tabel] + '?ubah=' + encodeURIComponent(r.id) + '" aria-label="Ubah">' + ik('pensil', 'ik-sm') + '</a><button class="btn-ikon" data-aksi="tayang" data-tabel="' + r.tabel + '" data-id="' + esc(r.id) + '" data-tayang="' + (r.status === 'Tayang' ? 1 : 0) + '" aria-label="Ganti status tayang">' + ik(r.status === 'Tayang' ? 'mata' : 'mataTutup', 'ik-sm') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong({ judul: 'Belum ada konten' })) + '</div>' +
          '<div class="tumpuk"><div class="kartu tumpuk"><h3 class="judul-kartu">Tambah cepat</h3><div class="grid-2">' + [['materi', 'Materi', 'folder'], ['publikasi', 'Publikasi', 'dokumen'], ['kuis', 'Soal kuis', 'kuis'], ['buku', 'Buku', 'bukuTutup'], ['hki', 'HKI', 'lencanaCek'], ['aplikasi', 'Aplikasi', 'aplikasi']].map(function (x) { return '<a class="btn btn-sekunder" href="#/admin/' + x[0] + '?baru=1">' + ik(x[2], 'ik-sm') + x[1] + '</a>'; }).join('') + '</div></div>' +
          '<a class="kartu kartu-klik baris" href="#/admin/notifikasi?tab=antrean"><span class="stat-ikon">' + ik('wa') + '</span><div style="flex:1"><div class="tebal">Antrean notifikasi</div><div class="mini muted">' + d.notif.antri + ' menunggu · ' + d.notif.gagal + ' gagal</div></div>' + ik('chevKanan') + '</a>' +
          '<div class="kartu kecil muted">' + ik('info', 'ik-sm') + ' Data di Google Sheets yang diubah langsung akan terlihat dalam ≤ 1 jam, atau segera setelah <a href="#/admin/pengaturan?tab=data">Segarkan cache</a>.</div></div></div>';
        ctx.el.innerHTML = html;
        Data.prefetch([['admin.tabel', { tabel: 'Materi' }], ['admin.tabel', { tabel: 'Mata_Kuliah' }], ['admin.tabel', { tabel: 'Publikasi' }], ['admin.tabel', { tabel: 'Komentar' }], ['pengaturan.ambil', {}]]);   // menu teratas admin, saat idle
      });
    },
    aksi: {
      tayang: function (el) { togelTayang(el.getAttribute('data-tabel'), el.getAttribute('data-id'), el.getAttribute('data-tayang') !== '1'); },
      'hapus-contoh': function (el) {
        UI.konfirmasi({ judul: 'Hapus semua data contoh?', teks: 'Semua baris berlabel [Contoh] (mata kuliah, materi, kuis, publikasi, buku, HKI, aplikasi) dihapus dari spreadsheet. Data milik Anda tidak tersentuh.', ya: 'Hapus data contoh', bahaya: true }).then(function (y) {
          if (!y) return; UI.sibuk(el, true);
          T('contoh.hapus', {}, { sesudah: [['admin.ringkas', {}]] }).then(function (h) { toast(h.dihapus + ' baris data contoh dihapus', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); });
        });
      }
    }
  });

  /* =====================================================================
   * MODERASI KOMENTAR
   * =================================================================== */
  hal('komentar', {
    judul: 'Moderasi Komentar', nav: 'admin', kerangka: 'tabel',
    muat: function () { return [['admin.tabel', { tabel: 'Komentar' }], ['admin.tabel', { tabel: 'Materi' }], ['admin.tabel', { tabel: 'Mata_Kuliah' }]]; },
    render: function (ctx) {
      return Promise.all(this.muat().map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
        if (ctx.basi()) return;
        var st = ctx.st, tab = ctx.q.tab || 'Menunggu', mat = relasi(h[1].rows), mk = relasi(h[2].rows), semua = h[0].rows;
        st.pilih = st.pilih || {}; st.rows = semua;
        var hitung = function (s) { return semua.filter(function (k) { return k.status_moderasi === s; }).length; };
        var list = semua.filter(function (k) { return k.status_moderasi === tab; }).sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); }).slice(0, 100);
        var nPilih = list.filter(function (k) { return st.pilih[k.id]; }).length;
        var html = '<div class="kepala-admin"><div><h1>Moderasi Komentar</h1><p class="muted kecil">Tinjau komentar mahasiswa sebelum tampil untuk umum.</p></div></div>' +
          '<div class="tab-bar" style="margin-bottom:16px">' + ['Menunggu', 'Disetujui', 'Ditolak'].map(function (s) { return '<a class="tab' + (tab === s ? ' aktif' : '') + '" href="#/admin/komentar' + (s === 'Menunggu' ? '' : '?tab=' + s) + '">' + s + ' <span class="lencana' + (s === 'Menunggu' && hitung(s) ? ' aksen' : '') + '">' + hitung(s) + '</span></a>'; }).join('') + '</div>';
        if (list.length) html += '<div class="baris-antara" style="margin-bottom:10px"><label class="cek"><input type="checkbox" data-change="pilih-semua"' + (nPilih === list.length ? ' checked' : '') + '> Pilih semua (' + list.length + ')</label>' + (nPilih ? '<div class="baris">' + (tab !== 'Disetujui' ? '<button class="btn btn-primer btn-kecil" data-aksi="massal" data-st="Disetujui">' + ik('cek', 'ik-sm') + 'Setujui ' + nPilih + '</button>' : '') + (tab !== 'Ditolak' ? '<button class="btn btn-bahaya-garis btn-kecil" data-aksi="massal" data-st="Ditolak">Tolak ' + nPilih + '</button>' : '') + '</div>' : '') + '</div>';
        html += list.length ? '<div class="kartu kartu-pad-0">' + list.map(function (k) {
          var m = mat[k.id_materi] || {}, c = mk[m.id_mata_kuliah] || {}, induk = k.id_induk ? semua.filter(function (x) { return x.id === k.id_induk; })[0] : null;
          return '<div class="kartu-admin-baris" style="align-items:flex-start;gap:14px"><input type="checkbox" class="cek" style="width:18px;height:18px;margin-top:12px;accent-color:var(--primer)" data-change="pilih" data-id="' + esc(k.id) + '"' + (st.pilih[k.id] ? ' checked' : '') + ' aria-label="Pilih komentar">' + UI.avatar(k.nama, '', 'sm') +
            '<div style="flex:1;min-width:0"><div class="baris bungkus"><b>' + esc(k.nama) + '</b>' + (k.peran === 'admin' ? '<span class="lencana aksen">Dosen</span>' : '') + '<a class="lencana primer" href="#/belajar/' + encodeURIComponent(k.id_materi) + '?tab=komentar" target="_blank">' + esc((c.kode ? c.kode + ' • ' : '') + (m.judul || 'materi terhapus')) + '</a></div>' +
            (induk ? '<div class="mini muted" style="margin-top:4px">' + ik('balas', 'ik-sm') + ' membalas ' + esc(induk.nama) + ': “' + esc(String(induk.pesan).slice(0, 80)) + '”</div>' : '') +
            '<p style="margin-top:6px;white-space:pre-wrap;overflow-wrap:anywhere">' + esc(k.pesan) + '</p><div class="mini muted" style="margin-top:4px">' + esc(A.relatif(k.tanggal)) + ' · ' + esc(k.email) + '</div></div>' +
            '<div class="baris bungkus" style="justify-content:flex-end;max-width:240px">' + (tab !== 'Disetujui' ? '<button class="btn btn-primer btn-kecil" data-aksi="satu" data-id="' + esc(k.id) + '" data-st="Disetujui">Setujui</button>' : '') + (tab !== 'Ditolak' ? '<button class="btn btn-bahaya-garis btn-kecil" data-aksi="satu" data-id="' + esc(k.id) + '" data-st="Ditolak">Tolak</button>' : '') +
            '<button class="btn btn-garis btn-kecil" data-aksi="balas" data-id="' + esc(k.id) + '">' + ik('balas', 'ik-sm') + 'Balas</button></div></div>';
        }).join('') + '</div>' : '<div class="kartu">' + UI.kosong({ ikon: 'cekBulat', judul: tab === 'Menunggu' ? 'Semua komentar sudah ditinjau' : 'Tidak ada komentar ' + tab.toLowerCase(), teks: tab === 'Menunggu' ? 'Komentar baru dari mahasiswa akan muncul di sini.' : '' }) + '</div>';
        ctx.el.innerHTML = html;
      });
    },
    aksi: {
      pilih: function (el, e, ctx) { ctx.st.pilih[el.getAttribute('data-id')] = el.checked; Router.tampilkan({ diam: true }); },
      'pilih-semua': function (el, e, ctx) { var tab = ctx.q.tab || 'Menunggu'; ctx.st.rows.forEach(function (k) { if (k.status_moderasi === tab) ctx.st.pilih[k.id] = el.checked; }); Router.tampilkan({ diam: true }); },
      satu: function (el) { moderasi([el.getAttribute('data-id')], el.getAttribute('data-st')); },
      massal: function (el, e, ctx) { var tab = ctx.q.tab || 'Menunggu', ids = ctx.st.rows.filter(function (k) { return k.status_moderasi === tab && ctx.st.pilih[k.id]; }).map(function (k) { return k.id; }); ctx.st.pilih = {}; moderasi(ids, el.getAttribute('data-st')); },
      balas: function (el, e, ctx) {
        var k = ctx.st.rows.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!k) return;
        var l = UI.buka('<form class="tumpuk" data-kirim="kirim-balas"><h3 class="judul-bag">Balas ' + esc(k.nama) + '</h3><div class="catatan">' + esc(String(k.pesan).slice(0, 300)) + '</div><div class="isian"><label for="bp">Balasan Anda (tampil sebagai Dosen)</label><textarea class="textarea" id="bp" name="pesan" rows="4" required maxlength="1500"></textarea></div>' +
          (k.status_moderasi === 'Menunggu' ? '<label class="cek"><input type="checkbox" name="setujui" checked> Setujui juga komentar ini</label>' : '') + '<div class="baris" style="justify-content:flex-end"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" type="submit">' + ik('kirim', 'ik-sm') + 'Kirim balasan</button></div></form>', { tipe: 'tengah' });
        UI.aksiLapis['kirim-balas'] = function (form) {
          var v = UI.bacaForm(form), btn = form.querySelector('[type=submit]'); if (v.pesan.length < 2) return form.pesan.focus();
          UI.sibuk(btn, true);
          var langkah = v.setujui ? T('admin.moderasi', { ids: [k.id], status: 'Disetujui' }, { diam: true }) : Promise.resolve();
          langkah.then(function () { return T('komentar.kirim', { id_materi: k.id_materi, id_induk: k.id_induk || k.id, pesan: v.pesan }, { sesudah: [['admin.tabel', { tabel: 'Komentar' }], ['app.boot', {}]] }); }).then(function () {
            l.tutup(); toast('Balasan terkirim', 'sukses'); var b = Data.ada('app.boot', {}); if (b) Sesi.terapkanBoot(b); Router.tampilkan({ diam: true });
          }, function (er) { UI.sibuk(btn, false); toast(er.message, 'galat'); });
        };
      }
    }
  });
  function moderasi(ids, status) {
    if (!ids.length) return;
    Data.ubahLokal('admin.tabel', { tabel: 'Komentar' }, function (d) { d.rows.forEach(function (k) { if (ids.indexOf(k.id) >= 0) k.status_moderasi = status; }); });
    if (Sesi.boot && Sesi.boot.badge) { Sesi.boot.badge.moderasi = Math.max(0, (Sesi.boot.badge.moderasi || 0) - (status === 'Menunggu' ? 0 : ids.length)); A.Shell.perbarui(); }
    Router.tampilkan({ diam: true });
    T('admin.moderasi', { ids: ids, status: status }, { diam: true, pengaruh: ['materi.detail', 'komentar.saya', 'admin.ringkas', 'app.boot'], sesudah: [['app.boot', {}]] }).then(function () {
      toast(ids.length + ' komentar ' + status.toLowerCase(), 'sukses', 1800); var b = Data.ada('app.boot', {}); if (b) Sesi.terapkanBoot(b);
    }, function (er) { toast(er.message, 'galat'); Data.setelahTulis(null, null, ['admin.tabel']); Router.tampilkan({ diam: true }); });
  }

  /* =====================================================================
   * NOTIFIKASI & CRM
   * =================================================================== */
  hal('notifikasi', {
    judul: 'Notifikasi & CRM', nav: 'admin', kerangka: 'tabel',
    muat: function (ctx) {
      var t = (ctx && ctx.q && ctx.q.tab) || 'pengaturan';
      return t === 'blast' ? [['admin.tabel', { tabel: 'BlastWA' }], ['admin.tabel', { tabel: 'CRM_Kontak' }]] : t === 'kontak' ? [['admin.tabel', { tabel: 'CRM_Kontak' }]] : t === 'antrean' ? [['admin.tabel', { tabel: 'AntrianNotif' }]] : [['pengaturan.ambil', {}]];
    },
    render: function (ctx) {
      var tab = ctx.q.tab || 'pengaturan', st = ctx.st;
      return Promise.all(this.muat(ctx).map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
        if (ctx.basi()) return;
        var html = '<div class="kepala-admin"><div><h1>Notifikasi & CRM</h1><p class="muted kecil">WhatsApp lewat Fonnte, email lewat Gmail akun Anda. Semua pengiriman lewat antrean sehingga aplikasi tetap cepat.</p></div></div>' +
          '<div class="tab-bar" style="margin-bottom:16px">' + [['pengaturan', 'Pengaturan'], ['blast', 'Blast WA'], ['kontak', 'Kontak CRM'], ['antrean', 'Antrean']].map(function (t) { return '<a class="tab' + (tab === t[0] ? ' aktif' : '') + '" href="#/admin/notifikasi' + (t[0] === 'pengaturan' ? '' : '?tab=' + t[0]) + '">' + t[1] + '</a>'; }).join('') + '</div>';
        if (tab === 'pengaturan') {
          var p = h[0], n = p.nilai, rh = p.rahasia.FONNTE_TOKEN;
          html += '<div class="dua-kolom"><form class="kartu tumpuk" data-kirim="simpan-notif"><h3 class="judul-bag">Saklar & kejadian</h3>' +
            '<div class="baris-saklar"><div><div class="tebal">' + ik('wa', 'ik-sm') + ' WhatsApp (Fonnte)</div><div class="mini muted">' + (rh.ada ? 'Token tersimpan' : 'Isi token Fonnte dulu') + '</div></div><label class="saklar"><input type="checkbox" name="wa"' + (n.NOTIF_WA_AKTIF.nilai === 'ya' ? ' checked' : '') + '><span></span></label></div>' +
            '<div class="baris-saklar"><div><div class="tebal">' + ik('surel', 'ik-sm') + ' Email (Gmail)</div><div class="mini muted">Kuota akun Gmail biasa ±100 penerima/hari</div></div><label class="saklar"><input type="checkbox" name="email"' + (n.NOTIF_EMAIL_AKTIF.nilai === 'ya' ? ' checked' : '') + '><span></span></label></div>' +
            p.notif.events.map(function (e) {
              return '<details class="kartu" style="padding:12px 14px;box-shadow:none"><summary class="baris-antara" style="cursor:pointer;list-style:none"><span class="tebal kecil">' + esc(e.label) + '</span><span class="baris"><label class="cek mini"><input type="checkbox" name="wa_' + e.kode + '"' + (e.wa ? ' checked' : '') + '>WA</label><label class="cek mini"><input type="checkbox" name="email_' + e.kode + '"' + (e.email ? ' checked' : '') + '>Email</label></span></summary>' +
                '<div class="tumpuk" style="margin-top:10px"><div class="isian"><label>Subjek email</label><input class="input" name="subjek_' + e.kode + '" value="' + esc(e.subjek) + '"></div><div class="isian"><label>Isi pesan</label><textarea class="textarea" name="pesan_' + e.kode + '" rows="5">' + esc(e.pesan) + '</textarea><span class="bantuan">Variabel: {nama} {judul} {mata_kuliah} {link} {dosen} {pengirim} {cuplikan} · *tebal* untuk WhatsApp</span></div></div></details>';
            }).join('') + '<button class="btn btn-primer" type="submit">Simpan pengaturan notifikasi</button></form>' +
            '<div class="tumpuk"><form class="kartu tumpuk" data-kirim="simpan-token"><h3 class="judul-kartu">' + ik('kunci', 'ik-sm') + ' Token Fonnte</h3><p class="mini muted">Tersimpan di Script Properties (bukan di Sheets atau kode). Ambil token di dashboard fonnte.com → Device.</p>' +
            (rh.ada ? '<div class="catatan sukses">' + ik('cekBulat', 'ik-sm') + '<span>Tersimpan: <span class="kode">' + esc(rh.tampil) + '</span></span></div>' : '') +
            '<input class="input" name="nilai" type="password" autocomplete="off" placeholder="' + (rh.ada ? 'Kosongkan bila tidak diganti' : 'Tempel token Fonnte') + '"><div class="baris"><button class="btn btn-primer" type="submit">Simpan token</button>' + (rh.ada ? '<button type="button" class="btn btn-bahaya-garis" data-aksi="hapus-token">Hapus</button>' : '') + '</div></form>' +
            '<form class="kartu tumpuk" data-kirim="uji"><h3 class="judul-kartu">Uji kirim</h3><div class="segmen"><button type="button" class="' + (st.ujiKanal !== 'EMAIL' ? 'aktif' : '') + '" data-aksi="uji-kanal" data-v="WA">WhatsApp</button><button type="button" class="' + (st.ujiKanal === 'EMAIL' ? 'aktif' : '') + '" data-aksi="uji-kanal" data-v="EMAIL">Email</button></div>' +
            '<div class="isian"><input class="input" name="tujuan" placeholder="' + (st.ujiKanal === 'EMAIL' ? 'email@contoh.com' : '081234567890') + '" inputmode="' + (st.ujiKanal === 'EMAIL' ? 'email' : 'tel') + '"></div><button class="btn btn-garis" type="submit">' + ik('kirim', 'ik-sm') + 'Kirim pesan uji</button></form></div></div>';
        } else if (tab === 'blast') {
          var blast = h[0].rows.slice().sort(function (a, b) { return String(b.dibuat).localeCompare(String(a.dibuat)); }), kontak = h[1].rows, seg = {}, tag = {};
          kontak.forEach(function (k) { if (k.segmen) seg[k.segmen] = 1; String(k.tag || '').split(/\s*,\s*/).forEach(function (t) { if (t) tag[t] = 1; }); });
          html += '<div class="dua-kolom"><form class="kartu tumpuk" data-kirim="kirim-blast"><h3 class="judul-bag">Blast WhatsApp baru</h3>' +
            (kontak.length ? '' : '<div class="catatan peringatan">' + ik('info') + '<span>Belum ada kontak. Buka tab <a href="#/admin/notifikasi?tab=kontak">Kontak CRM</a> lalu tekan <b>Sinkron dari Pengguna</b>.</span></div>') +
            '<div class="isian"><label>Judul (internal)</label><input class="input" name="judul" placeholder="Undangan seminar riset" required></div>' +
            '<div class="isian"><label>Pesan</label><textarea class="textarea" name="pesan" rows="6" placeholder="Halo {nama}, …" required></textarea><span class="bantuan">{nama} diganti nama penerima · *teks* untuk tebal</span></div>' +
            '<div class="grid-2"><div class="isian"><label>Segmen</label><select class="select" name="segmen" data-change="hitung"><option>Semua</option>' + Object.keys(seg).map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></div><div class="isian"><label>Tag</label><select class="select" name="tag" data-change="hitung"><option value="">Semua tag</option>' + Object.keys(tag).map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
            '<div class="isian"><label>Pesan per menit</label><select class="select" name="ukuranBatch"><option>10</option><option selected>20</option><option>50</option></select></div><div class="isian"><label>Jeda antarpesan</label><select class="select" name="jeda"><option value="3-8" selected>3–8 detik (disarankan)</option><option value="5-12">5–12 detik (lebih aman)</option><option value="2-5">2–5 detik</option></select></div></div>' +
            '<label class="cek"><input type="checkbox" name="hanyaTerdaftar" data-change="hitung"> Hanya nomor yang sudah dicek terdaftar WA</label>' +
            '<div class="catatan" id="hitungBlast">' + ik('pengguna', 'ik-sm') + '<span>Menghitung penerima…</span></div><p class="mini muted">Kontak dengan status opt-out tidak dikirimi. Blast diproses pemicu tiap menit di latar.</p>' +
            '<button class="btn btn-primer" type="submit">' + ik('toa', 'ik-sm') + 'Mulai blast</button></form>' +
            '<div class="kartu kartu-pad-0"><div style="padding:16px"><h3 class="judul-kartu">Riwayat blast</h3></div>' + (blast.length ? blast.map(function (b) {
              var p = b.total ? Math.round((Number(b.terkirim) + Number(b.gagal)) / b.total * 100) : 0;
              return '<div class="kartu-admin-baris" style="display:block"><div class="baris-antara"><b class="potong">' + esc(b.judul) + '</b>' + UI.pil(b.status) + '</div><div class="mini muted" style="margin:4px 0 8px">' + esc(A.relatif(b.dibuat)) + ' · ' + b.terkirim + ' terkirim · ' + b.gagal + ' gagal · ' + b.total + ' total</div><div class="progres"><i style="width:' + p + '%"></i></div>' + (b.status === 'Berjalan' ? '<button class="btn btn-bahaya-garis btn-kecil" style="margin-top:8px" data-aksi="stop-blast" data-id="' + esc(b.id) + '">Hentikan</button>' : '') + '</div>';
            }).join('') : '<div style="padding:0 16px 16px" class="muted kecil">Belum ada blast.</div>') + '</div></div>';
          ctx.nanti(function () { hitungBlast(); });
        } else if (tab === 'kontak') {
          var rows = h[0].rows, q = A.norm(st.q || ''), segf = st.seg || '';
          st.rows = rows; st.pilih = st.pilih || {};
          var list = rows.filter(function (k) { return (!segf || k.segmen === segf) && (!q || A.norm([k.nama, k.email, k.no_wa, k.tag, k.catatan].join(' ')).indexOf(q) >= 0); }).sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama)); });
          var nPilih = list.filter(function (k) { return st.pilih[k.id]; }).length, segs = {}; rows.forEach(function (k) { if (k.segmen) segs[k.segmen] = 1; });
          html += '<div class="kepala-admin" style="margin-top:-4px"><label class="input-ikon" style="min-width:min(260px,100%)">' + ik('cari') + '<input class="input" type="search" placeholder="Cari kontak…" value="' + esc(st.q || '') + '" data-input="cari-kontak"></label>' +
            '<select class="select" style="width:auto" data-change="seg"><option value="">Semua segmen</option>' + Object.keys(segs).map(function (s) { return '<option' + (segf === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>' +
            '<div class="alat"><button class="btn btn-garis" data-aksi="sinkron">' + ik('segarkan', 'ik-sm') + 'Sinkron dari Pengguna</button>' + (nPilih ? '<button class="btn btn-garis" data-aksi="cekwa">' + ik('wa', 'ik-sm') + 'Cek WA (' + nPilih + ')</button>' : '') + '<button class="btn btn-primer" data-aksi="tambah-kontak">' + ik('tambah', 'ik-sm') + 'Kontak</button></div></div>';
          html += list.length ? '<div class="kartu kartu-pad-0"><div class="admin-tabel-wadah"><table class="tabel"><thead><tr><th><input type="checkbox" data-change="pilih-semua-kontak" aria-label="Pilih semua"' + (nPilih && nPilih === list.length ? ' checked' : '') + '></th><th>Nama</th><th>WhatsApp</th><th>Segmen</th><th>Status WA</th><th>Pesan</th><th style="text-align:right">Aksi</th></tr></thead><tbody>' +
            list.slice(0, 200).map(function (k) {
              return '<tr><td><input type="checkbox" data-change="pilih-kontak" data-id="' + esc(k.id) + '"' + (st.pilih[k.id] ? ' checked' : '') + ' aria-label="Pilih"></td><td class="judul-sel">' + esc(k.nama) + '<small>' + esc(k.email || '') + (k.tag ? ' · ' + esc(k.tag) : '') + '</small></td><td class="angka">' + esc(k.no_wa || '—') + '</td><td>' + esc(k.segmen || '') + (String(k.opt_out).toUpperCase() === 'YA' ? ' ' + UI.pil('Ditolak', 'Opt-out') : '') + '</td><td>' + (k.status_wa ? UI.pil(k.status_wa) : '<span class="mini muted">belum dicek</span>') + '</td><td class="mini muted">' + (Number(k.jumlah_pesan) || 0) + (k.terakhir_dihubungi ? ' · ' + esc(A.relatif(k.terakhir_dihubungi)) : '') + '</td>' +
                '<td class="aksi-sel"><button class="btn-ikon" data-aksi="interaksi" data-id="' + esc(k.id) + '" aria-label="Riwayat interaksi">' + ik('riwayat', 'ik-sm') + '</button><button class="btn-ikon" data-aksi="ubah-kontak" data-id="' + esc(k.id) + '" aria-label="Ubah">' + ik('pensil', 'ik-sm') + '</button><button class="btn-ikon" data-aksi="hapus-kontak" data-id="' + esc(k.id) + '" style="color:var(--bahaya)" aria-label="Hapus">' + ik('sampah', 'ik-sm') + '</button></td></tr>';
            }).join('') + '</tbody></table></div><div class="halaman-nav"><span>' + list.length + ' kontak' + (list.length > 200 ? ' (200 pertama ditampilkan — gunakan pencarian)' : '') + '</span></div></div>'
            : '<div class="kartu">' + UI.kosong({ ikon: 'pengguna', judul: 'Belum ada kontak', teks: 'Tekan Sinkron dari Pengguna untuk menarik mahasiswa yang sudah login, atau tambah kontak manual (kolaborator, mitra, alumni).' }) + '</div>';
        } else {
          var an = h[0].rows, sf = st.status || '', ls = an.filter(function (r) { return !sf || r.status === sf; });
          var hit = function (s) { return an.filter(function (r) { return r.status === s; }).length; };
          html += '<div class="kepala-admin" style="margin-top:-4px"><div class="chip-baris" style="margin:0;padding:0">' + [['', 'Semua'], ['Antri', 'Antri'], ['Proses', 'Proses'], ['Terkirim', 'Terkirim'], ['Gagal', 'Gagal'], ['Batal', 'Batal']].map(function (s) { return '<button class="chip' + (sf === s[0] ? ' aktif' : '') + '" data-aksi="st-antrean" data-v="' + s[0] + '">' + s[1] + (s[0] ? ' · ' + hit(s[0]) : '') + '</button>'; }).join('') + '</div>' +
            '<div class="alat"><button class="btn btn-garis" data-aksi="ulang-gagal"' + (hit('Gagal') ? '' : ' disabled') + '>' + ik('segarkan', 'ik-sm') + 'Ulangi yang gagal</button><button class="btn btn-primer" data-aksi="proses">' + ik('kirim', 'ik-sm') + 'Proses sekarang</button></div></div>';
          html += ls.length ? '<div class="kartu kartu-pad-0"><div class="admin-tabel-wadah"><table class="tabel"><thead><tr><th>Waktu</th><th>Kanal</th><th>Penerima</th><th>Kejadian</th><th>Status</th><th>Respons</th></tr></thead><tbody>' + ls.map(function (r) {
            return '<tr><td class="mini muted">' + esc(A.relatif(r.dibuat)) + '</td><td>' + ik(r.kanal === 'WA' ? 'wa' : 'surel', 'ik-sm') + ' ' + esc(r.kanal) + '</td><td class="judul-sel" style="font-weight:500">' + esc(r.nama_penerima || '') + '<small>' + esc(r.tujuan) + '</small></td><td class="mini">' + esc(r.event) + '</td><td>' + UI.pil(r.status) + (Number(r.percobaan) > 1 ? ' <span class="mini muted">×' + r.percobaan + '</span>' : '') + '</td><td class="mini muted" style="max-width:240px">' + esc(r.respon || '') + '</td></tr>';
          }).join('') + '</tbody></table></div><div class="halaman-nav"><span>300 entri terbaru</span></div></div>' : '<div class="kartu">' + UI.kosong({ ikon: 'wa', judul: 'Antrean kosong', teks: 'Notifikasi yang dikirim aplikasi akan tercatat di sini.' }) + '</div>';
        }
        ctx.el.innerHTML = html;
      });
    },
    aksi: {
      'simpan-notif': function (form) {
        var v = UI.bacaForm(form), btn = form.querySelector('[type=submit]'), ev = Data.ada('pengaturan.ambil', {}).notif.events.map(function (e) { return { kode: e.kode, wa: v['wa_' + e.kode], email: v['email_' + e.kode], subjek: v['subjek_' + e.kode], pesan: v['pesan_' + e.kode] }; });
        UI.sibuk(btn, true);
        T('notif.simpan', { wa: v.wa, email: v.email, events: ev }, { sesudah: [['pengaturan.ambil', {}]] }).then(function () { toast('Pengaturan notifikasi disimpan', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(btn, false); toast(er.message, 'galat'); });
      },
      'simpan-token': function (form) { simpanRahasia('FONNTE_TOKEN', form.nilai.value.trim(), form.querySelector('[type=submit]')); },
      'hapus-token': function () { UI.konfirmasi({ judul: 'Hapus token Fonnte?', teks: 'Notifikasi WhatsApp berhenti sampai token diisi lagi.', ya: 'Hapus', bahaya: true }).then(function (y) { if (y) simpanRahasia('FONNTE_TOKEN', '__HAPUS__'); }); },
      'uji-kanal': function (el, e, ctx) { ctx.st.ujiKanal = el.getAttribute('data-v'); Router.tampilkan({ diam: true }); },
      uji: function (form, e, ctx) {
        var btn = form.querySelector('[type=submit]'); UI.sibuk(btn, true);
        T('notif.uji', { kanal: ctx.st.ujiKanal === 'EMAIL' ? 'EMAIL' : 'WA', tujuan: form.tujuan.value.trim() }, { pengaruh: [] }).then(function () { UI.sibuk(btn, false); toast('Pesan uji terkirim. Periksa ' + (ctx.st.ujiKanal === 'EMAIL' ? 'kotak masuk' : 'WhatsApp') + ' tujuan.', 'sukses'); }, function (er) { UI.sibuk(btn, false); UI.galatIsian(form, er.fields); toast(er.message, 'galat', 6000); });
      },
      hitung: function () { hitungBlast(); },
      'kirim-blast': function (form) {
        var v = UI.bacaForm(form), btn = form.querySelector('[type=submit]');
        UI.konfirmasi({ judul: 'Mulai blast WhatsApp?', teks: 'Pesan "' + v.judul + '" akan dikirim bertahap ke penerima yang sesuai sasaran. Anda bisa menghentikannya kapan saja.', ya: 'Mulai blast' }).then(function (y) {
          if (!y) return; UI.sibuk(btn, true);
          T('blast.buat', { judul: v.judul, pesan: v.pesan, sasaran: { segmen: v.segmen, tag: v.tag, hanyaTerdaftar: v.hanyaTerdaftar }, ukuranBatch: Number(v.ukuranBatch), jeda: v.jeda }, { sesudah: [['admin.tabel', { tabel: 'BlastWA' }]] }).then(function (h) {
            toast('Blast dimulai: ' + h.total + ' penerima (±' + h.perkiraanMenit + ' menit)', 'sukses', 5000); Router.tampilkan({ diam: true });
          }, function (er) { UI.sibuk(btn, false); UI.galatIsian(form, er.fields); toast(er.message, 'galat', 6000); });
        });
      },
      'stop-blast': function (el) { UI.sibuk(el, true); T('blast.hentikan', { id: el.getAttribute('data-id') }, { sesudah: [['admin.tabel', { tabel: 'BlastWA' }]] }).then(function () { toast('Blast dihentikan', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); }); },
      'cari-kontak': A.debounce(function (el, e, ctx) { ctx.st.q = el.value; Router.tampilkan({ diam: true }).then(function () { var i = document.querySelector('[data-input="cari-kontak"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); }, 200),
      seg: function (el, e, ctx) { ctx.st.seg = el.value; Router.tampilkan({ diam: true }); },
      'pilih-kontak': function (el, e, ctx) { ctx.st.pilih[el.getAttribute('data-id')] = el.checked; Router.tampilkan({ diam: true }); },
      'pilih-semua-kontak': function (el, e, ctx) { A.$$('[data-change="pilih-kontak"]').forEach(function (c) { ctx.st.pilih[c.getAttribute('data-id')] = el.checked; }); Router.tampilkan({ diam: true }); },
      sinkron: function (el) { UI.sibuk(el, true); T('crm.sinkron', {}, { sesudah: [['admin.tabel', { tabel: 'CRM_Kontak' }]] }).then(function (h) { toast(h.tambah + ' kontak baru · ' + h.ubah + ' diperbarui', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); }); },
      cekwa: function (el, e, ctx) {
        var ids = Object.keys(ctx.st.pilih).filter(function (k) { return ctx.st.pilih[k]; }).slice(0, 50); UI.sibuk(el, true);
        T('crm.cekwa', { ids: ids }, { sesudah: [['admin.tabel', { tabel: 'CRM_Kontak' }]] }).then(function (h) { ctx.st.pilih = {}; toast(h.terdaftar + ' terdaftar · ' + h.tidak + ' tidak terdaftar', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat', 6000); });
      },
      'tambah-kontak': function () { TABEL.kontak._awal = { segmen: 'Kolaborator' }; bukaForm(TABEL.kontak, null, {}); },
      'ubah-kontak': function (el, e, ctx) { var r = ctx.st.rows.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (r) bukaForm(TABEL.kontak, r, {}); },
      'hapus-kontak': function (el, e, ctx) {
        var r = ctx.st.rows.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
        UI.konfirmasi({ judul: 'Hapus kontak?', teks: (r ? r.nama : '') + ' dihapus dari CRM.', ya: 'Hapus', bahaya: true }).then(function (y) { if (y) T('admin.hapus', { tabel: 'CRM_Kontak', id: r.id }, { sesudah: [['admin.tabel', { tabel: 'CRM_Kontak' }]] }).then(function () { toast('Kontak dihapus', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { toast(er.message, 'galat'); }); });
      },
      interaksi: function (el, e, ctx) {
        var k = ctx.st.rows.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!k) return;
        Q('admin.tabel', { tabel: 'CRM_Interaksi' }).then(function (d) {
          var list = d.rows.filter(function (r) { return r.id_kontak === k.id; });
          var l = UI.buka('<div class="laci-kepala"><h3 class="judul-bag">' + esc(k.nama) + '</h3><button class="btn-ikon" data-tutup aria-label="Tutup">' + ik('x') + '</button></div><div class="laci-isi">' +
            '<form class="kartu tumpuk" data-kirim="tambah-interaksi" style="box-shadow:none"><div class="grid-2"><select class="select" name="kanal"><option>Telepon</option><option>WA</option><option>Email</option><option>Kunjungan</option><option>Catatan</option></select><select class="select" name="arah"><option>Keluar</option><option>Masuk</option></select></div><textarea class="textarea" name="ringkasan" rows="3" placeholder="Ringkasan interaksi…" required></textarea><button class="btn btn-primer btn-kecil" type="submit">Catat interaksi</button></form>' +
            (list.length ? list.map(function (r) { return '<div class="kartu" style="box-shadow:none;padding:12px"><div class="baris-antara mini"><span class="lencana">' + esc(r.kanal) + ' · ' + esc(r.arah) + '</span><span class="muted">' + esc(A.relatif(r.tanggal)) + '</span></div><p class="kecil" style="margin-top:6px;white-space:pre-wrap">' + esc(r.ringkasan) + '</p><p class="mini muted">' + esc(r.oleh) + '</p></div>'; }).join('') : '<p class="muted kecil tengah">Belum ada interaksi tercatat.</p>') + '</div>', { tipe: 'laci' });
          UI.aksiLapis['tambah-interaksi'] = function (form) {
            var v = UI.bacaForm(form); if (!v.ringkasan) return form.ringkasan.focus();
            T('crm.interaksi', { id_kontak: k.id, kanal: v.kanal, arah: v.arah, ringkasan: v.ringkasan }, { pengaruh: ['admin.tabel'] }).then(function () { l.tutup(); toast('Interaksi dicatat', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { toast(er.message, 'galat'); });
          };
        });
      },
      'st-antrean': function (el, e, ctx) { ctx.st.status = el.getAttribute('data-v'); Router.tampilkan({ diam: true }); },
      'ulang-gagal': function (el) { var d = Data.ada('admin.tabel', { tabel: 'AntrianNotif' }), ids = d ? d.rows.filter(function (r) { return r.status === 'Gagal'; }).map(function (r) { return r.id; }) : []; UI.sibuk(el, true); T('antrean.ulang', { ids: ids }, { sesudah: [['admin.tabel', { tabel: 'AntrianNotif' }]] }).then(function (h) { toast(h.diulang + ' pesan diantrekan ulang', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); }); },
      proses: function (el) { UI.sibuk(el, true); T('antrean.proses', {}, { pengaruh: ['admin.tabel', 'admin.ringkas'] }).then(function (h) { toast('Diproses ' + (h.diproses || 0) + ' · terkirim ' + (h.terkirim || 0) + ' · gagal ' + (h.gagal || 0), 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); }); }
    }
  });
  var hitungBlast = A.debounce(function () {
    var f = document.querySelector('[data-kirim="kirim-blast"]'), w = document.getElementById('hitungBlast'); if (!f || !w) return;
    var v = UI.bacaForm(f);
    Q('blast.hitung', { sasaran: { segmen: v.segmen, tag: v.tag, hanyaTerdaftar: v.hanyaTerdaftar } }, { ttl: 5000 }).then(function (h) { if (w.isConnected) w.innerHTML = ik('pengguna', 'ik-sm') + '<span><b>' + h.total + '</b> penerima sesuai sasaran (tanpa opt-out & nomor tidak valid).</span>'; }, function () { });
  }, 250);
  function simpanRahasia(kunci, nilai, btn) {
    if (!nilai) { toast('Isi nilainya dulu', 'info'); return; }
    if (btn) UI.sibuk(btn, true);
    T('rahasia.simpan', { kunci: kunci, nilai: nilai }, { pengaruh: ['pengaturan.ambil', 'app.boot'] }).then(function (h) {
      toast(h.ada ? 'Tersimpan aman di Script Properties' : 'Dihapus', 'sukses');
      if (kunci === 'GOOGLE_CLIENT_ID') Q('app.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); });
      Router.tampilkan({ diam: true });
    }, function (er) { if (btn) UI.sibuk(btn, false); toast(er.message, 'galat', 6000); });
  }

  /* =====================================================================
   * PENGATURAN
   * =================================================================== */
  hal('pengaturan', {
    judul: 'Pengaturan', nav: 'admin', kerangka: 'detail',
    muat: function () { return [['pengaturan.ambil', {}]]; },
    render: function (ctx) {
      var tab = ctx.q.tab || 'profil', st = ctx.st;
      return Q('pengaturan.ambil', {}).then(function (p) {
        if (ctx.basi()) return;
        var n = p.nilai, v = function (k) { return n[k] ? n[k].nilai : ''; };
        var html = '<div class="kepala-admin"><h1>Pengaturan</h1></div><div class="tab-bar" style="margin-bottom:16px">' + [['profil', 'Profil dosen'], ['login', 'Login & akses'], ['keamanan', 'Keamanan'], ['data', 'Data & migrasi']].map(function (t) { return '<a class="tab' + (tab === t[0] ? ' aktif' : '') + '" href="#/admin/pengaturan' + (t[0] === 'profil' ? '' : '?tab=' + t[0]) + '">' + t[1] + '</a>'; }).join('') + '</div>';
        if (tab === 'profil') {
          var f = [['NAMA_DOSEN', 'Nama lengkap & gelar'], ['JABATAN', 'Jabatan / bidang'], ['INSTITUSI', 'Institusi'], ['EMAIL_KONTAK', 'Email kontak (tampil publik)']];
          html += '<form class="kartu grid-isian" data-kirim="simpan-set" style="max-width:860px">' + f.map(function (x) { return '<div class="isian"><label>' + x[1] + '</label><input class="input" name="' + x[0] + '" value="' + esc(v(x[0])) + '"></div>'; }).join('') +
            isianHtml({ k: 'FOTO_PROFIL', label: 'Foto profil', tipe: 'tautan', folder: 'profil', gambar: 1, bantuan: 'Unggah foto atau tempel tautan gambar.' }, v('FOTO_PROFIL'), {}) +
            (n.FOTO_TENTANG ? isianHtml({ k: 'FOTO_TENTANG', label: 'Foto bagian Tentang', tipe: 'tautan', folder: 'profil', gambar: 1, bantuan: 'Foto kedua di Beranda, misalnya saat mengajar. Kosongkan untuk memakai foto profil.' }, v('FOTO_TENTANG'), {}) : '') +
            (n.SLOGAN ? '<div class="isian"><label>Tulisan tangan di Beranda</label><input class="input" name="SLOGAN" maxlength="40" value="' + esc(v('SLOGAN')) + '"><span class="bantuan">Tampil miring di samping foto. Isi tanda - untuk menyembunyikan.</span></div>' : '') +
            '<div class="isian" style="grid-column:1/-1"><label>Bio singkat</label><textarea class="textarea" name="BIO" rows="4">' + esc(v('BIO')) + '</textarea></div>' +
            [['TAUTAN_SCHOLAR', 'Google Scholar'], ['TAUTAN_SINTA', 'SINTA'], ['TAUTAN_ORCID', 'ORCID']].map(function (x) { return '<div class="isian"><label>' + x[1] + '</label><input class="input" name="' + x[0] + '" type="url" value="' + esc(v(x[0])) + '" placeholder="https://…"></div>'; }).join('') +
            '<div style="grid-column:1/-1"><button class="btn btn-primer" type="submit">Simpan profil</button></div></form>';
        } else if (tab === 'login') {
          var cid = p.rahasia.GOOGLE_CLIENT_ID, origin = location.origin, appUrl = v('APP_URL') || (location.origin + location.pathname).replace(/index\.html$/, '');
          html += '<div class="dua-kolom"><div class="tumpuk"><form class="kartu tumpuk" data-kirim="simpan-cid"><h3 class="judul-bag">' + ik('kunci', 'ik-sm') + ' Google OAuth Client ID</h3>' +
            (cid.ada ? '<div class="catatan sukses">' + ik('cekBulat', 'ik-sm') + '<span>Login Google aktif.<br><span class="kode">' + esc(cid.tampil) + '</span></span></div>' : '<div class="catatan peringatan">' + ik('info', 'ik-sm') + '<span>Login Google belum aktif. Mahasiswa belum bisa masuk.</span></div>') +
            '<div class="isian"><label>Client ID baru</label><input class="input" name="nilai" placeholder="1234567890-xxxx.apps.googleusercontent.com" autocomplete="off" spellcheck="false"></div><div class="baris"><button class="btn btn-primer" type="submit">Simpan Client ID</button>' + (cid.ada ? '<button type="button" class="btn btn-bahaya-garis" data-aksi="hapus-cid">Nonaktifkan</button>' : '') + '</div>' +
            '<div class="catatan">' + ik('info', 'ik-sm') + '<span>Di Google Cloud Console → Clients, tambahkan alamat ini ke <b>Authorized JavaScript origins</b>: <span class="kode">' + esc(origin) + '</span> <button type="button" class="btn btn-hantu btn-kecil" data-aksi="salin" data-v="' + esc(origin) + '">' + ik('salin', 'ik-sm') + 'Salin</button></span></div></form></div>' +
            '<form class="kartu tumpuk" data-kirim="simpan-set"><h3 class="judul-bag">Akses mahasiswa & komentar</h3>' + [['bebas', 'Semua akun Google', 'Siapa pun yang masuk otomatis terdaftar sebagai mahasiswa (dapat Anda blokir).'], ['domain', 'Hanya email kampus', 'Email harus berakhiran domain tertentu.'], ['daftar', 'Hanya yang terdaftar', 'Hanya email yang Anda tambahkan di menu Pengguna.']].map(function (o) {
              return '<label class="tema-pilih' + (v('AKSES_MAHASISWA') === o[0] ? ' aktif' : '') + '" style="cursor:pointer"><input type="radio" name="AKSES_MAHASISWA" value="' + o[0] + '"' + (v('AKSES_MAHASISWA') === o[0] ? ' checked' : '') + ' style="accent-color:var(--primer);width:18px;height:18px"><span><span class="tebal">' + o[1] + '</span><br><span class="mini muted">' + o[2] + '</span></span></label>';
            }).join('') + '<div class="isian"><label>Domain email kampus</label><input class="input" name="DOMAIN_MAHASISWA" value="' + esc(v('DOMAIN_MAHASISWA')) + '" placeholder="student.kampus.ac.id"></div>' +
            '<div class="baris-saklar"><div><div class="tebal">Moderasi komentar</div><div class="mini muted">Komentar mahasiswa tampil setelah Anda setujui</div></div><label class="saklar"><input type="checkbox" name="MODERASI_KOMENTAR"' + (v('MODERASI_KOMENTAR') === 'ya' ? ' checked' : '') + '><span></span></label></div>' +
            '<div class="isian"><label>Alamat situs portal (untuk tautan di notifikasi)</label><input class="input" name="APP_URL" type="url" value="' + esc(appUrl) + '"><span class="bantuan">Biasanya: ' + esc((location.origin + location.pathname).replace(/index\.html$/, '')) + '</span></div><button class="btn btn-primer" type="submit">Simpan</button></form></div>';
        } else if (tab === 'keamanan') {
          html += '<div class="dua-kolom"><form class="kartu tumpuk" data-kirim="ganti-sandi"><h3 class="judul-bag">' + ik('perisai', 'ik-sm') + ' Sandi akses darurat</h3><p class="muted kecil">Akses darurat (nama pengguna <span class="kode">' + esc(p.darurat.user) + '</span>) dipakai saat login Google belum aktif atau bermasalah. Sandi disimpan sebagai hash + salt di Script Properties.</p>' +
            (p.darurat.terkunci ? '<div class="catatan bahaya">' + ik('gembok', 'ik-sm') + '<span>Akses darurat sedang terkunci 15 menit karena 5× gagal.</span></div>' : '') +
            '<div class="isian"><label>Sandi baru</label><input class="input" name="baru" type="password" autocomplete="new-password" minlength="10" required><span class="bantuan">Minimal 10 karakter, berisi huruf dan angka.</span></div><div class="isian"><label>Ulangi sandi baru</label><input class="input" name="ulang" type="password" autocomplete="new-password" required></div><button class="btn btn-primer" type="submit">Ganti sandi darurat</button></form>' +
            '<div class="kartu tumpuk"><h3 class="judul-kartu">Praktik keamanan yang sudah aktif</h3><ul class="kecil muted" style="margin:0;padding-left:18px;display:grid;gap:6px"><li>Token, sandi, dan ID spreadsheet hanya di Script Properties.</li><li>Sesi login memakai token HMAC yang ditandatangani server (admin 12 jam, mahasiswa 7 hari, diperpanjang otomatis).</li><li>Login Google diverifikasi ulang di server (audience = Client ID).</li><li>5× salah sandi darurat → dikunci 15 menit.</li><li>Memblokir pengguna atau mengubah peran langsung mengakhiri sesinya.</li><li>Isian diamankan dari formula injection di Sheets.</li></ul>' +
            '<p class="mini muted">Lupa sandi darurat? Di editor Apps Script jalankan <span class="kode">resetAksesDarurat</span>. Ingin mengakhiri semua sesi di semua perangkat? Jalankan <span class="kode">rotasiSecretSesi</span>.</p></div></div>';
        } else {
          html += '<div class="dua-kolom"><div class="tumpuk"><div class="kartu tumpuk"><h3 class="judul-bag">' + ik('database', 'ik-sm') + ' Penyimpanan</h3><div class="baris bungkus">' + (p.tautan.spreadsheet ? '<a class="btn btn-garis" href="' + esc(p.tautan.spreadsheet) + '" target="_blank" rel="noopener">' + ik('daftar', 'ik-sm') + 'Buka spreadsheet</a>' : '') + (p.tautan.folder ? '<a class="btn btn-garis" href="' + esc(p.tautan.folder) + '" target="_blank" rel="noopener">' + ik('folder', 'ik-sm') + 'Buka folder Drive</a>' : '') + '</div>' +
            '<div class="baris-saklar"><div><div class="tebal">Segarkan cache</div><div class="mini muted">Pakai setelah mengubah data langsung di Google Sheets</div></div><button class="btn btn-garis btn-kecil" data-aksi="segarkan-cache">' + ik('segarkan', 'ik-sm') + 'Segarkan</button></div>' +
            '<div class="baris-saklar"><div><div class="tebal">Data contoh</div><div class="mini muted">Hapus semua baris berlabel [Contoh]</div></div><button class="btn btn-bahaya-garis btn-kecil" data-aksi="hapus-contoh">Hapus</button></div><p class="mini muted">Versi server ' + esc(p.versi) + '</p></div></div>' +
            '<div class="kartu tumpuk"><h3 class="judul-bag">' + ik('impor', 'ik-sm') + ' Impor dari spreadsheet lama</h3><p class="muted kecil">Tarik daftar publikasi, buku, HKI, aplikasi, mata kuliah, materi, atau pengguna dari spreadsheet yang sudah Anda punya. Spreadsheet lama <b>hanya dibaca</b>, kolom dicocokkan berdasarkan nama (mis. <i>Title</i>, <i>Judul</i>, <i>Year</i>), dan impor aman diulang tanpa data ganda.</p>' +
            '<form class="tumpuk" data-kirim="pindai"><div class="isian"><label>ID atau tautan spreadsheet lama</label><input class="input" name="sumber" value="' + esc(st.sumber || '') + '" placeholder="https://docs.google.com/spreadsheets/d/…" required><span class="bantuan">Harus milik akun Google yang sama dengan pemilik aplikasi ini.</span></div><button class="btn btn-garis" type="submit">' + ik('cari', 'ik-sm') + 'Pindai (tanpa menulis)</button></form>' +
            (st.pindai ? '<div class="tumpuk"><div class="label-kecil">Hasil pindai · ' + esc(st.pindai.sumber) + '</div><form class="tumpuk" data-kirim="impor">' + st.pindai.hasil.map(function (r) {
              return '<label class="baris-saklar" style="align-items:flex-start;cursor:' + (r.ada ? 'pointer' : 'default') + ';opacity:' + (r.ada ? 1 : .55) + '"><input type="checkbox" name="t_' + r.tabel + '"' + (r.ada && (r.tambah || r.ubah) ? ' checked' : '') + (r.ada ? '' : ' disabled') + ' style="width:18px;height:18px;accent-color:var(--primer);margin-top:3px"><span style="flex:1"><span class="tebal">' + esc(r.tabel.replace('_', ' ')) + '</span>' +
                (r.ada ? '<span class="mini muted"> · tab "' + esc(r.tabSumber) + '" · ' + r.baris + ' baris</span><br><span class="baris bungkus" style="margin-top:6px"><span class="lencana hijau">+' + r.tambah + ' baru</span><span class="lencana biru">' + r.ubah + ' diperbarui</span><span class="lencana">' + r.lewati + ' dilewati</span></span><br><span class="mini muted">Kolom cocok: ' + esc(r.kolomCocok.join(', ') || '—') + (r.kolomTakCocok.length ? ' · diabaikan: ' + esc(r.kolomTakCocok.join(', ')) : '') + '</span>' : '<br><span class="mini muted">Tab tidak ditemukan di spreadsheet lama</span>') + '</span></label>';
            }).join('') + '<label class="cek"><input type="checkbox" name="tayangkan" checked> Langsung tayangkan data baru</label><button class="btn btn-primer" type="submit">' + ik('impor', 'ik-sm') + 'Impor yang dipilih</button></form></div>' : '') +
            (st.impor ? '<div class="catatan sukses">' + ik('cekBulat', 'ik-sm') + '<span>Impor selesai: ' + st.impor.hasil.filter(function (r) { return r.ada; }).map(function (r) { return esc(r.tabel) + ' +' + r.tambah + '/' + r.ubah + ' diperbarui'; }).join(' · ') + '. Menjalankan impor lagi aman (tidak membuat data ganda).</span></div>' : '') + '</div></div>';
        }
        ctx.el.innerHTML = html;
        ctx.nanti(function (el) { pasangUnggah(el); });
      });
    },
    aksi: {
      'simpan-set': function (form) {
        var v = UI.bacaForm(form), btn = form.querySelector('[type=submit]'), nilai = {};
        Object.keys(v).forEach(function (k) { if (/^[A-Z_]+$/.test(k)) nilai[k] = typeof v[k] === 'boolean' ? (v[k] ? 'ya' : 'tidak') : v[k]; });
        UI.sibuk(btn, true);
        T('pengaturan.simpan', { nilai: nilai }, { sesudah: [['pengaturan.ambil', {}], ['app.boot', {}]] }).then(function () {
          toast('Pengaturan disimpan', 'sukses'); var b = Data.ada('app.boot', {}); if (b) Sesi.terapkanBoot(b); Router.tampilkan({ diam: true });
        }, function (er) { UI.sibuk(btn, false); UI.galatIsian(form, er.fields); toast(er.message, 'galat'); });
      },
      'simpan-cid': function (form) { simpanRahasia('GOOGLE_CLIENT_ID', form.nilai.value.trim(), form.querySelector('[type=submit]')); },
      'hapus-cid': function () { UI.konfirmasi({ judul: 'Nonaktifkan login Google?', teks: 'Mahasiswa tidak bisa masuk sampai Client ID diisi lagi. Admin tetap bisa masuk dengan akses darurat.', ya: 'Nonaktifkan', bahaya: true }).then(function (y) { if (y) simpanRahasia('GOOGLE_CLIENT_ID', '__HAPUS__'); }); },
      salin: function (el) { UI.salin(el.getAttribute('data-v')); },
      'ganti-sandi': function (form) {
        var v = UI.bacaForm(form), btn = form.querySelector('[type=submit]');
        if (v.baru !== v.ulang) return UI.galatIsian(form, { ulang: 'Sandi tidak sama.' });
        UI.sibuk(btn, true);
        T('darurat.ganti', { baru: v.baru }, { pengaruh: ['pengaturan.ambil'] }).then(function () { UI.sibuk(btn, false); form.reset(); toast('Sandi darurat diganti. Simpan di tempat aman.', 'sukses', 5000); }, function (er) { UI.sibuk(btn, false); UI.galatIsian(form, er.fields); toast(er.message, 'galat'); });
      },
      'segarkan-cache': function (el) {
        UI.sibuk(el, true);
        T('cache.bersihkan', {}, {}).then(function () { Data.hapusSemua(); toast('Cache server & perangkat dibersihkan', 'sukses'); Router.tampilkan({ diam: true }); Q('app.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); }); }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); });
      },
      'hapus-contoh': function (el) {
        UI.konfirmasi({ judul: 'Hapus semua data contoh?', teks: 'Baris berlabel [Contoh] dihapus permanen. Data milik Anda tidak tersentuh.', ya: 'Hapus', bahaya: true }).then(function (y) {
          if (!y) return; UI.sibuk(el, true);
          T('contoh.hapus', {}, {}).then(function (h) { UI.sibuk(el, false); toast(h.dihapus + ' baris data contoh dihapus', 'sukses'); }, function (er) { UI.sibuk(el, false); toast(er.message, 'galat'); });
        });
      },
      pindai: function (form, e, ctx) {
        var btn = form.querySelector('[type=submit]'); ctx.st.sumber = form.sumber.value.trim(); ctx.st.impor = null; UI.sibuk(btn, true);
        T('migrasi.pindai', { sumber: ctx.st.sumber }, { pengaruh: [], batasMs: 120000 }).then(function (h) { ctx.st.pindai = h; Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(btn, false); UI.galatIsian(form, er.fields); toast(er.message, 'galat', 6000); });
      },
      impor: function (form, e, ctx) {
        var v = UI.bacaForm(form), tabel = Object.keys(v).filter(function (k) { return k.indexOf('t_') === 0 && v[k]; }).map(function (k) { return k.slice(2); }), btn = form.querySelector('[type=submit]');
        if (!tabel.length) return toast('Pilih minimal satu tabel', 'info');
        UI.sibuk(btn, true);
        T('migrasi.impor', { sumber: ctx.st.sumber, tabel: tabel, tayangkan: v.tayangkan }, { batasMs: 300000 }).then(function (h) { ctx.st.impor = h; ctx.st.pindai = null; toast('Impor selesai', 'sukses'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibuk(btn, false); toast(er.message, 'galat', 7000); });
      }
    }
  });

  window.ADMIN_SIAP = true;
})();
