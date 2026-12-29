/* =====================================================================
 * AGENDAGURU — BACKEND (Google Apps Script + Google Sheets)
 *
 * Tampilan aplikasi (frontend) di-host di GitHub Pages dan selalu versi terbaru.
 * File ini hanya API + database. Cara pasang (untuk tiap guru):
 *  1. Buat Google Spreadsheet baru -> Ekstensi -> Apps Script.
 *  2. Tempel seluruh isi file ini ke Code.gs, simpan.
 *  3. Terapkan -> Deployment baru -> Jenis: Aplikasi web.
 *     Jalankan sebagai: Saya.  Yang memiliki akses: Siapa saja.
 *  4. Buka URL Aplikasi web, klik "Buka AgendaGuru", lalu daftar akun.
 * ===================================================================== */

// ---- PENGATURAN PEMILIK APLIKASI (isi sekali sebelum file ini dibagikan) ----
const FRONTEND_URL = 'https://restinovika123-stack.github.io/agendaguru_/';
// Halaman panduan pemasangan untuk pembeli (landing page di Vercel)
const GUIDE_URL = 'https://agendaguru-id.vercel.app';
// Nomor WhatsApp penjual untuk meminta kode lisensi & bantuan (format internasional, tanpa +)
const SUPPORT_WA = '6285788408882';
// Naikkan angka ini jika fungsi API berubah, supaya frontend bisa memberi tahu guru
// yang masih memakai Code.gs lama untuk memperbaruinya.
// v2: koleksi tambahan otomatis (sheet "X_..."), dipakai Pengolah Nilai.
// v3: lisensi (kode lisensi diverifikasi ke server lisensi penjual).
// v4: lupa password (kode lewat email / menu Spreadsheet) dan penguncian fungsi perawatan.
// v5: panel "Cek Pemasangan & Alamat Aplikasi" di menu Spreadsheet dan halaman ?halaman=cek.
const API_VERSION = 5;
// Alamat Aplikasi Web server lisensi milik penjual (berakhiran /exec).
const LICENSE_SERVER_URL = 'https://script.google.com/macros/s/AKfycbzyQBF32jM2Gwr5ShNV1Ga2O3X3XqFed9OdPt8jgtparnbIMVozwZW2PJ2RiAJcS-7uTg/exec';

/** Halaman pembuka: mengarahkan guru ke frontend GitHub sambil membawa alamat API ini. */
/* =====================================================================
 * SALINAN TEMPLATE
 * Pembeli memakai "Buat salinan" dari template Spreadsheet milik penjual.
 * Jika properti akun/sesi/lisensi ikut tersalin dari Spreadsheet lain,
 * hapus agar pembeli memulai dengan akun & lisensinya sendiri.
 * ===================================================================== */
function guardCopiedProject_() {
  const p = PropertiesService.getScriptProperties();
  const sid = ScriptApp.getScriptId();
  const tercatat = p.getProperty('PROJECT_SCRIPT_ID');
  if (tercatat === sid) return;
  if (tercatat) {
    const all = p.getProperties();
    Object.keys(all).forEach(k => { if (/^(AUTH_|SESS_|LICENSE_)/.test(k)) p.deleteProperty(k); });
  }
  p.setProperty('PROJECT_SCRIPT_ID', sid);
}

/* =====================================================================
 * MENU SPREADSHEET & PANDUAN PEMASANGAN
 * Menu "Cek Pemasangan & Alamat Aplikasi" membuka panel yang memeriksa
 *  1) izin Google (semua kotak harus dicentang), 2) Aplikasi Web sudah di-deploy,
 *  3) aplikasi bisa diakses dari internet dengan versi Code.gs terbaru.
 * Langkah yang belum beres ditandai ❌ beserta cara memperbaikinya; jika semua ✅,
 * tombol "Buka AgendaGuru" muncul. Halaman yang sama: <alamat>/exec?halaman=cek
 * ===================================================================== */
// Catatan: dari menu Spreadsheet, ScriptApp.getService().getUrl() sering TIDAK mengembalikan alamat /exec.
// Karena itu panduan utama meminta guru menyalin & membuka link "Aplikasi web" dari jendela deploy.
// Saat link itu dibuka (doGet), alamatnya dicatat di APP_URL agar menu ini bisa menampilkannya.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('AgendaGuru')
    .addItem('🔧 Cek Pemasangan & Alamat Aplikasi', 'menuPasangBuka')
    .addSeparator()
    .addItem('Atur Ulang Password Login', 'menuAturUlangPassword')
    .addToUi();
}
// Nama lama (dipakai Spreadsheet yang menunya belum dimuat ulang)
function menuBukaAplikasi() { menuPasangBuka(); }
function menuCaraAktifkan() { menuPasangBuka(); }

function menuPasangBuka() {
  const html = HtmlService.createHtmlOutput(halamanPemasangan_('dialog')).setWidth(600).setHeight(620);
  SpreadsheetApp.getUi().showModalDialog(html, 'Cek Pemasangan AgendaGuru');
}

/**
 * Alamat /exec aplikasi. PENTING: ScriptApp.getService().getUrl() bisa mengembalikan alamat
 * deployment yang SALAH (terbukti 28-11-2026: alamatnya berbeda dari URL "Penerapan berhasil" dan
 * membalas 404). Karena itu alamat yang dipercaya hanya APP_URL_OK, yang disimpan setelah lolos uji
 * (scriptId cocok). getUrl() hanya dipakai sebagai tebakan yang masih harus diuji.
 */
function alamatAplikasi_() {
  const pasti = PropertiesService.getScriptProperties().getProperty('APP_URL_OK') || '';
  if (pasti) return { url: pasti, pasti: true };
  let tebak = '';
  try { const u = ScriptApp.getService().getUrl() || ''; if (/\/exec$/.test(u)) tebak = u; } catch (e) { }
  return { url: tebak, pasti: false };
}
/**
 * Menguji alamat Aplikasi Web dari server Google tanpa login, persis seperti perangkat lain
 * membuka aplikasi. Hanya menerima alamat script.google.com/.../exec.
 */
function ujiAlamatAplikasi(u) {
  u = String(u || '').trim().replace(/\?.*$/, '');
  if (!/^https:\/\/script\.google\.com\/(a\/macros\/[^\/]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/.test(u)) return { ok: false, pesan: 'Alamat tidak valid' };
  try {
    const r = UrlFetchApp.fetch(u, {
      method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({ fn: 'getServerInfo', args: [] })
    });
    const kode = r.getResponseCode(), teks = r.getContentText();
    let j = null;
    try { j = JSON.parse(teks); } catch (e) { }
    if (j && j.ok) return { ok: true, info: j.result || {} };
    if (j && !j.ok) return { ok: false, pesan: String(j.error || 'error') };
    const minta = /accounts\.google\.com|ServiceLogin|signin/i.test(teks) ? ' — Google meminta login (akses bukan "Siapa saja")' : '';
    return { ok: false, pesan: 'HTTP ' + kode + minta };
  } catch (e) {
    return { ok: false, pesan: String((e && e.message) || e) };
  }
}

/**
 * Menyimpan alamat aplikasi HANYA jika alamat itu benar-benar membuka Apps Script milik
 * Spreadsheet ini (diuji dari server, scriptId harus sama). Dipakai panel dan aplikasi.
 */
function simpanAlamatAplikasi(u) {
  u = String(u || '').trim().replace(/\?.*$/, '');
  const p = PropertiesService.getScriptProperties();
  if (p.getProperty('APP_URL_OK') === u) return true;
  const r = ujiAlamatAplikasi(u);
  if (!r.ok || String((r.info || {}).scriptId || '') !== ScriptApp.getScriptId()) return false;
  p.setProperty('APP_URL_OK', u);
  return true;
}
/** Dipanggil aplikasi (lewat doPost / google.script.run) untuk mencatat alamat yang sedang dipakai. */
function catatAlamatAplikasi(u) {
  try { return simpanAlamatAplikasi(u); } catch (e) { return false; }
}

/** Memeriksa izin, deployment, dan akun. Aman: tidak mengubah data. */
function statusPemasangan_() {
  const hasil = { izin: [], izinLengkap: true, authUrl: '', url: '', email: '', akunSekolah: false, apiVersion: API_VERSION, scriptId: '' };
  try { hasil.scriptId = ScriptApp.getScriptId(); } catch (e) { }
  try {
    const info = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL);
    hasil.authUrl = info.getAuthorizationUrl() || '';
    if (info.getAuthorizationStatus() === ScriptApp.AuthorizationStatus.REQUIRED) hasil.izinLengkap = false;
  } catch (e) { }
  const uji = (nama, guna, fn) => {
    try { fn(); hasil.izin.push({ nama: nama, guna: guna, ok: true }); }
    catch (e) { hasil.izinLengkap = false; hasil.izin.push({ nama: nama, guna: guna, ok: false, pesan: String((e && e.message) || e) }); }
  };
  uji('Google Spreadsheet', 'menyimpan semua data', () => SpreadsheetApp.getActiveSpreadsheet().getId());
  uji('Koneksi internet', 'memuat aplikasi & memeriksa kode lisensi', () => UrlFetchApp.fetch(FRONTEND_URL + 'version.txt', { muteHttpExceptions: true }));
  uji('Kirim email', 'kode lupa password', () => MailApp.getRemainingDailyQuota());
  uji('Google Drive', 'menyimpan foto/bukti jurnal', () => DriveApp.getRootFolder().getId());
  uji('Google Kalender', 'sinkron jadwal', () => CalendarApp.getDefaultCalendar().getId());
  try { hasil.email = Session.getEffectiveUser().getEmail() || ''; } catch (e) { }
  hasil.akunSekolah = !!hasil.email && !/@(gmail|googlemail)\.com$/i.test(hasil.email);
  const al = alamatAplikasi_();
  hasil.url = al.url; hasil.urlPasti = al.pasti;
  return hasil;
}

/** HTML panel pemasangan. mode: 'dialog' (menu Spreadsheet) atau 'web' (alamat ?halaman=cek). */
function halamanPemasangan_(mode) {
  const st = statusPemasangan_();
  // Halaman ?halaman=cek bisa dibuka siapa pun yang tahu alamatnya: jangan tampilkan email lengkap pemilik.
  if (mode === 'web' && st.email) st.email = st.email.replace(/^[^@]+/, '•••');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ok = b => b ? '✅' : '❌';
  const waUrl = 'https://wa.me/' + SUPPORT_WA + '?text=' + encodeURIComponent('Halo, saya butuh bantuan memasang AgendaGuru.\nEmail Google: ' + st.email);
  const ulang = mode === 'dialog'
    ? '<button class="btn2" onclick="this.disabled=true;this.textContent=\'Memeriksa...\';google.script.run.menuPasangBuka()">🔄 Periksa lagi</button>'
    : '<button class="btn2" onclick="location.reload()">🔄 Periksa lagi</button>';

  // Langkah 1 — izin Google
  const izinGagal = st.izin.filter(x => !x.ok);
  let l1 = '<div class="step"><div class="h">' + ok(st.izinLengkap) + ' Langkah 1 — Izin Google</div>';
  if (st.izinLengkap) {
    l1 += '<p>Semua izin sudah diberikan.</p>';
  } else {
    l1 += '<p>Ada izin yang <b>belum diberikan</b>' + (izinGagal.length ? ': ' + izinGagal.map(x => '<b>' + esc(x.nama) + '</b> (' + esc(x.guna) + ')').join(', ') : '') + '.</p>' +
      '<ol><li>Klik tombol <b>Berikan izin lengkap</b>, pilih akun Google Anda.</li>' +
      '<li>Jika muncul "Google belum memverifikasi aplikasi ini": klik <b>Lanjutan</b> → <b>Buka … (tidak aman)</b>.</li>' +
      '<li><b>Centang SEMUA kotak</b> (atau klik <b>Pilih semua</b>), lalu <b>Lanjutkan</b>.</li>' +
      '<li>Tutup tab izin, kembali ke sini, klik <b>Periksa lagi</b>.</li></ol>' +
      (st.authUrl ? '<a class="btn" href="' + esc(st.authUrl) + '" target="_blank" rel="noopener">🔑 Berikan izin lengkap ↗</a>' : '') + ulang +
      '<p class="muted">Peringatan "belum diverifikasi" wajar karena aplikasi berjalan di akun Anda sendiri. Aplikasi hanya memakai Spreadsheet ini, folder foto bukti di Drive, kalender (jika sinkron dipakai), email kode lupa password, dan server lisensi.</p>';
  }
  l1 += '</div>';

  // Langkah 2 — Aplikasi Web. Alamat /exec tidak selalu terbaca dari menu, jadi guru bisa menempelnya.
  let l2 = '<div class="step"><div class="h"><span id="l2-ikon">' + (st.urlPasti ? '✅' : st.url ? '⏳' : '❓') + '</span> Langkah 2 — Alamat Aplikasi Web</div>';
  if (st.urlPasti) {
    l2 += '<p>Alamat aplikasi sudah tercatat dan terbukti benar.</p>';
  } else if (st.url) {
    l2 += '<p id="l2-isi">Mencoba alamat yang terdeteksi otomatis… Jika gagal, Anda cukup menempel URL dari jendela "Penerapan berhasil".</p>';
  } else {
    l2 += '<p><b>Belum deploy?</b> Lakukan sekali saja:</p><ol>' +
      '<li>Klik menu <b>Ekstensi → Apps Script</b>.</li>' +
      '<li>Klik tombol biru <b>Terapkan → Deployment baru</b> (kanan atas).</li>' +
      '<li>Klik ⚙ di samping "Pilih jenis" → <b>Aplikasi web</b>.</li>' +
      '<li>Isi <b>Jalankan sebagai: Saya</b> dan <b>Yang memiliki akses: Siapa saja</b> (bukan "…yang memiliki Akun Google"), lalu <b>Terapkan</b>. Jika diminta izin, centang semua kotak.</li>' +
      '<li>Di jendela "Penerapan berhasil", pada bagian <b>Aplikasi web</b>, klik <b>Salin</b> untuk menyalin URL (berakhiran <code>/exec</code>).</li></ol>' +
      '<p><b>Sudah deploy?</b> Tempel URL Aplikasi web di sini untuk diuji. (Lupa URL-nya? Apps Script → <b>Terapkan → Kelola deployment</b> → salin URL Aplikasi web.)</p>' +
      '<input id="tempel-url" placeholder="https://script.google.com/macros/s/.../exec">' +
      '<button class="btn" onclick="ujiTempel()">Uji alamat ini</button><div id="tempel-msg" class="muted"></div>';
  }
  l2 += '</div>';

  // Langkah 3 — uji koneksi dari browser, persis seperti aplikasi menghubungi server
  const l3 = '<div class="step"><div class="h"><span id="l3-ikon">' + (st.url ? '⏳' : '⬜') + '</span> Langkah 3 — Uji koneksi aplikasi</div>' +
    '<div id="l3-isi"><p>' + (st.url ? 'Menguji…' : 'Menunggu alamat Aplikasi Web (langkah 2).') + '</p></div></div>';

  const akun = st.akunSekolah
    ? '<div class="warn">⚠️ Anda memakai akun <b>' + esc(st.email) + '</b>, bukan Gmail pribadi. Akun sekolah/belajar.id sering dibatasi admin sehingga pilihan "Siapa saja" tidak tersedia atau aplikasi diblokir. Jika langkah 2–3 gagal, pasang ulang memakai <b>akun Gmail pribadi</b>.</div>'
    : '';

  const selesai = '<div class="done" id="selesai" style="display:none"><div class="h">🎉 Semua siap!</div>' +
    '<p>Klik tombol di bawah. Pertama kali: <b>daftar akun</b> memakai <b>Kode Lisensi</b> dari penjual. Berikutnya cukup masuk.</p>' +
    '<a class="btnbig" id="buka-app" href="#" target="_blank" rel="noopener">Buka AgendaGuru ↗</a>' +
    '<p class="muted" style="margin-top:10px">Alamat aplikasi Anda (bookmark, buka juga di HP):</p><input readonly id="alamat-app" onclick="this.select()"></div>';

  const css = '<style>body{font-family:system-ui,-apple-system,sans-serif;color:#172B4D;font-size:14px;line-height:1.55;' + (mode === 'web' ? 'max-width:620px;margin:0 auto;padding:24px 16px' : 'margin:0;padding:4px 6px') + '}' +
    '.step{border:1px solid #DFE3EA;border-radius:12px;padding:12px 14px;margin:0 0 10px}.h{font-weight:800;margin-bottom:4px}' +
    '.step p{margin:4px 0}.step ol{margin:6px 0;padding-left:20px}.muted{color:#5E6C84;font-size:12px}' +
    '.btn,.btn2,.btnbig{display:inline-block;border:0;border-radius:10px;padding:9px 16px;font-weight:700;text-decoration:none;cursor:pointer;font-size:14px;margin:6px 6px 0 0;font-family:inherit}' +
    '.btn{background:#159A9C;color:#fff}.btn2{background:#EEF1F5;color:#172B4D}.btnbig{background:#159A9C;color:#fff;font-size:16px;padding:12px 22px}' +
    '.warn{background:#FFF7E6;border:1px solid #F5D9A8;border-radius:12px;padding:10px 14px;margin:0 0 10px}' +
    '.done{background:#E6F6F6;border:1px solid #B6E3E4;border-radius:12px;padding:14px;margin:0 0 10px}' +
    'input{width:100%;padding:8px;border:1px solid #ccd;border-radius:8px;font-size:12px;box-sizing:border-box;margin-top:6px}code{background:#F1F3F6;padding:1px 5px;border-radius:5px}</style>';

  const langkahDeploy = '<ol><li>Ekstensi → Apps Script → <b>Terapkan → Kelola deployment</b>.</li>' +
    '<li>Klik ✏️ <b>Edit</b>. Pastikan <b>Jalankan sebagai: Saya</b> dan <b>Yang memiliki akses: Siapa saja</b>.</li>' +
    '<li>Pada <b>Versi</b> pilih <b>Versi baru</b>, lalu <b>Terapkan</b>. Jika diminta izin, centang semua kotak.</li>' +
    '<li>Kembali ke sini, klik <b>Periksa lagi</b>.</li></ol>';
  const kotakTempel = '<div style="background:#F6F8FB;border-radius:10px;padding:10px 12px;margin:8px 0">' +
    '<b>Tempel URL Aplikasi web yang benar</b><br><span class="muted">Ambil dari jendela "Penerapan berhasil", atau Apps Script → <b>Terapkan → Kelola deployment</b> → salin URL <b>Aplikasi web</b>. ' +
    'Alamat yang terdeteksi otomatis oleh Google kadang salah.</span>' +
    '<input id="tempel-url" placeholder="https://script.google.com/macros/s/.../exec">' +
    '<button class="btn" onclick="ujiTempel()">Uji alamat ini</button><div id="tempel-msg" class="muted"></div></div>';
  const script = '<script>(function(){' +
    'var URL_APP=' + JSON.stringify(st.url) + ',PASTI=' + !!st.urlPasti + ',VERSI=' + Number(st.apiVersion) + ',SID=' + JSON.stringify(st.scriptId) + ',DEPLOY=' + JSON.stringify(langkahDeploy) + ',ULANG=' + JSON.stringify('<p>' + ulang + '</p>') + ',TEMPEL=' + JSON.stringify(kotakTempel) + ';' +
    'var ikon=document.getElementById("l3-ikon"),isi=document.getElementById("l3-isi");' +
    // Saat gagal, selalu sediakan kotak untuk menempel URL yang benar dari jendela "Penerapan berhasil".
    'function gagal(h){ikon.textContent="❌";var l2=document.getElementById("l2-ikon");if(l2&&!PASTI)l2.textContent="❓";' +
    'isi.innerHTML=h+(document.getElementById("tempel-url")?"":TEMPEL)+ULANG;}' +
    'function bersih(s){return String(s).replace(/[<>&]/g,"");}' +
    'function uji(url,simpan){ikon.textContent="⏳";isi.innerHTML="<p>Menguji…</p>";' +
    // Diuji dari server Google (UrlFetch, tanpa login) — sama seperti HP/laptop lain membuka aplikasi.
    // Uji langsung dari dialog Spreadsheet tidak andal (sandbox dialog bisa membalas 404 walau aplikasi normal).
    'return new Promise(function(ok,no){google.script.run.withSuccessHandler(ok).withFailureHandler(no).ujiAlamatAplikasi(url);})' +
    '.then(function(h){if(!h||!h.ok)throw new Error((h&&h.pesan)||"gagal");var i=h.info||{};' +
    'if(i.scriptId&&SID&&i.scriptId!==SID)return gagal("<p>Alamat ini milik Spreadsheet lain. Salin URL dari Apps Script Spreadsheet <b>ini</b>.</p>");' +
    'if(Number(i.apiVersion||0)<VERSI)return gagal("<p>Aplikasi Web masih memakai <b>versi Code.gs lama</b>. Perbarui deployment:</p>"+DEPLOY);' +
    'ikon.textContent="✅";isi.innerHTML="<p>Aplikasi bisa dibuka dari HP maupun laptop.</p>";' +
    'if(simpan||!PASTI){try{google.script.run.simpanAlamatAplikasi(url);}catch(e){}}' +
    'var l2=document.getElementById("l2-ikon");if(l2)l2.textContent="✅";var l2i=document.getElementById("l2-isi");if(l2i)l2i.textContent="Alamat aplikasi terbukti benar dan sudah dicatat.";' +
    'document.getElementById("buka-app").href=url;document.getElementById("alamat-app").value=url;' +
    'var s=document.getElementById("selesai");s.style.display="block";s.scrollIntoView();})' +
    '.catch(function(e){var m=String(e&&e.message||e);' +
    'if(/permission|izin|otorisasi|Authorization/i.test(m))gagal("<p>Aplikasi Web aktif, tetapi <b>izin Google belum lengkap</b>. Selesaikan Langkah 1, lalu perbarui deployment:</p>"+DEPLOY+"<p class=\\"muted\\">Pesan teknis: "+bersih(m)+"<br>Alamat diuji: "+bersih(url)+"</p>");' +
    'else gagal("<p>Aplikasi Web <b>belum bisa diakses dari internet</b>. Hampir selalu karena pengaturan <b>Yang memiliki akses</b> bukan <b>Siapa saja</b>, atau izin deployment belum diberikan. Perbaiki:</p>"+DEPLOY+"<p class=\\"muted\\">Pesan teknis: "+bersih(m)+"<br>Alamat diuji: "+bersih(url)+"</p>");});}' +
    'window.ujiTempel=function(){var el=document.getElementById("tempel-url"),msg=document.getElementById("tempel-msg");' +
    'var u=String(el.value||"").trim().replace(/[?#].*$/,"");' +
    'if(!/^https:\\/\\/script\\.google\\.com\\/(a\\/macros\\/[^\\/]+|macros)\\/s\\/[A-Za-z0-9_-]+\\/exec$/.test(u)){msg.style.color="#C44747";msg.textContent="Alamat harus berawalan https://script.google.com/ dan berakhiran /exec (bukan /dev).";return;}' +
    'msg.textContent="";uji(u,true);};' +
    'if(URL_APP)uji(URL_APP,false);' +
    '})();</script>';

  const bantuan = '<p class="muted">Masih gagal? Kirim tangkapan layar halaman ini ke penjual: <a href="' + esc(waUrl) + '" target="_blank" rel="noopener">WhatsApp bantuan</a> · <a href="' + esc(GUIDE_URL) + '" target="_blank" rel="noopener">Panduan lengkap</a></p>';
  const judul = mode === 'web' ? '<h2 style="margin:0 0 12px">Cek Pemasangan AgendaGuru</h2>' : '';
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + css + '</head><body>' +
    judul + akun + selesai + l1 + l2 + l3 + bantuan + script + '</body></html>';
}

/**
 * KHUSUS PENJUAL: jalankan sekali di Spreadsheet TEMPLATE sebelum dibagikan.
 * Menghapus semua akun, sesi, lisensi, dan isi data, sehingga setiap salinan
 * pembeli bersih. Jangan dijalankan di Spreadsheet yang dipakai mengajar.
 */
function bersihkanTemplate() {
  hanyaPemilik_();
  const p = PropertiesService.getScriptProperties();
  p.deleteAllProperties();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const keep = ss.insertSheet('Petunjuk_' + Date.now());
  sheets.forEach(sh => ss.deleteSheet(sh));
  keep.setName('Petunjuk');
  keep.getRange(1, 1, 4, 1).setValues([
    ['AgendaGuru — salinan Anda sendiri'],
    ['1. Ikuti panduan pemasangan: Ekstensi → Apps Script → Terapkan → Deployment baru → Aplikasi web (Saya / Siapa saja), centang semua izin.'],
    ['2. Di jendela Penerapan berhasil, salin URL Aplikasi web (/exec) lalu klik link-nya untuk membuka aplikasi. Jika gagal: menu AgendaGuru → Cek Pemasangan & Alamat Aplikasi.'],
    ['Data kelas, siswa, dan nilai akan tersimpan otomatis di Spreadsheet ini.']
  ]);
  keep.getRange(1, 1).setFontWeight('bold').setFontSize(14);
  keep.setColumnWidth(1, 720);
  console.log('Template bersih. Bagikan dengan akses "Siapa saja yang memiliki link: Pelihat" lalu kirim link .../copy ke pembeli.');
}

/**
 * Mengambil tampilan aplikasi terbaru (index.html di GitHub) di sisi server, sehingga
 * link /exec milik guru langsung membuka aplikasi. Disimpan di cache 5 menit agar cepat.
 * Mengembalikan null bila gagal (halaman pembuka biasa dipakai sebagai cadangan).
 */
function loadFrontendHtml_() {
  const cache = CacheService.getScriptCache();
  const CHUNK = 90000, KEY = 'FE_HTML_';
  try {
    const n = Number(cache.get(KEY + 'N'));
    if (n > 0) {
      const parts = cache.getAll(Array.from({ length: n }, (_, i) => KEY + i));
      const html = Array.from({ length: n }, (_, i) => parts[KEY + i]).join('');
      if (html && html.indexOf('</html>') > 0) return html;
    }
  } catch (e) { }
  try {
    const stamp = Math.floor(Date.now() / 300000);
    const res = UrlFetchApp.fetch(FRONTEND_URL + 'index.html?t=' + stamp, { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) return null;
    let html = res.getContentText('UTF-8');
    if (html.indexOf('api.js') < 0 || html.indexOf('app.js') < 0) return null;
    // File pendukung (api.js, app.js) dimuat dari alamat frontend
    html = html.replace('<head>', '<head><base href="' + FRONTEND_URL + '" target="_self">');
    try {
      const items = {}; let i = 0;
      for (let p = 0; p < html.length; p += CHUNK, i++) items[KEY + i] = html.slice(p, p + CHUNK);
      items[KEY + 'N'] = String(i);
      cache.putAll(items, 300);
    } catch (e) { }
    return html;
  } catch (e) {
    return null;
  }
}

function doGet(e) {
  guardCopiedProject_();
  // Link /exec langsung membuka aplikasi. Tambahkan ?halaman=info untuk halaman pembuka lama.
  const minta = (e && e.parameter && e.parameter.halaman) || '';
  if (minta === 'cek') {
    return HtmlService.createHtmlOutput(halamanPemasangan_('web'))
      .setTitle('Cek Pemasangan AgendaGuru')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  if (minta !== 'info' && FRONTEND_URL.indexOf('USERNAME') === -1) {
    const app = loadFrontendHtml_();
    if (app) {
      return HtmlService.createHtmlOutput(app)
        .setTitle('AgendaGuru - Manajemen Kelas Digital')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1');
    }
  }
  // Halaman cadangan (bila tampilan aplikasi gagal dimuat): pakai alamat yang terbukti benar bila ada
  const apiUrl = alamatAplikasi_().url || ScriptApp.getService().getUrl();
  const configured = FRONTEND_URL.indexOf('USERNAME') === -1;
  const target = FRONTEND_URL + (FRONTEND_URL.indexOf('?') >= 0 ? '&' : '?') + 'api=' + encodeURIComponent(apiUrl);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  // Pemberitahuan kode lisensi hanya untuk Spreadsheet yang belum berlisensi
  const belumBerlisensi = !PropertiesService.getScriptProperties().getProperty('LICENSE_KEY');
  const waText = 'Halo Admin, saya ingin meminta Kode Lisensi AgendaGuru.\n\nNama: \nSekolah: \n\nBukti pembayaran saya lampirkan setelah pesan ini.';
  const waUrl = 'https://wa.me/' + SUPPORT_WA + '?text=' + encodeURIComponent(waText);
  const noticeLisensi = belumBerlisensi
    ? '<div class="lic">' +
      '<div class="lic-title">🔑 Siapkan Kode Lisensi</div>' +
      '<p>Saat membuat akun, aplikasi akan meminta <b>Kode Lisensi</b> (format <code>AG-XXXX-XXXX-XXXX</code>). ' +
      'Belum punya atau belum menerima kodenya? Minta ke penjual lewat WhatsApp: isi nama dan sekolah, lalu kirim foto bukti pembayaran.</p>' +
      '<a class="btn-wa" href="' + esc(waUrl) + '" target="_blank" rel="noopener">💬 Minta Kode Lisensi via WhatsApp</a>' +
      '</div>'
    : '';
  const body = configured
    ? '<h2>AgendaGuru siap dipakai</h2>' +
      '<p>Database Anda ada di Google Spreadsheet ini. Klik tombol di bawah untuk membuka aplikasi.</p>' +
      noticeLisensi +
      '<p><a class="btn" href="' + esc(target) + '" target="_top">Buka AgendaGuru</a></p>' +
      '<p class="muted">Simpan (bookmark) halaman ini. Jika diminta alamat Apps Script di aplikasi, tempel alamat berikut:</p>' +
      '<input readonly value="' + esc(apiUrl) + '" onclick="this.select()">'
    : '<h2>Pengaturan belum lengkap</h2><p>Pemilik aplikasi perlu mengisi <b>FRONTEND_URL</b> di bagian atas Code.gs.</p>';
  const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>body{font-family:system-ui,sans-serif;max-width:520px;margin:40px auto;padding:0 16px;color:#172B4D}' +
    '.btn{display:inline-block;background:#159A9C;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700}' +
    '.muted{color:#6b778c;font-size:14px}input{width:100%;padding:10px;border:1px solid #ccd;border-radius:8px;font-size:13px}' +
    '.lic{background:#FFF7E6;border:1px solid #F5D9A8;border-radius:12px;padding:14px 16px;margin:18px 0}' +
    '.lic-title{font-weight:800;margin-bottom:4px}.lic p{margin:0 0 12px;font-size:14px;line-height:1.5}' +
    '.lic code{background:#fff;padding:1px 6px;border-radius:6px;border:1px solid #F5D9A8;white-space:nowrap}' +
    '.btn-wa{display:inline-block;background:#25D366;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700}</style>' +
    '</head><body>' + body + '</body></html>';
  return HtmlService.createHtmlOutput(html)
    .setTitle('AgendaGuru')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * API untuk frontend GitHub. Permintaan: POST body JSON {fn, args}.
 * Hanya fungsi di daftar ini yang bisa dipanggil dari luar.
 */
function doPost(e) {
  const api = {
    getServerInfo: getServerInfo,
    getAuthStatus: getAuthStatus,
    registerAccount: registerAccount,
    loginAccount: loginAccount,
    logoutAccount: logoutAccount,
    changePassword: changePassword,
    mintaKodeResetPassword: mintaKodeResetPassword,
    resetPasswordDenganKode: resetPasswordDenganKode,
    getAllData: getAllData,
    saveAllData: saveAllData,
    uploadFileToDrive: uploadFileToDrive,
    syncToCalendar: syncToCalendar,
    activateLicense: activateLicense,
    catatAlamatAplikasi: catatAlamatAplikasi
  };
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fn = Object.prototype.hasOwnProperty.call(api, req.fn) ? api[req.fn] : null;
    if (!fn) throw new Error('Fungsi tidak dikenal: ' + req.fn);
    guardCopiedProject_();
    ensureDatabase_();
    out = { ok: true, result: fn.apply(null, Array.isArray(req.args) ? req.args : []) };
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function getServerInfo() {
  // Hanya alamat yang sudah terbukti benar yang dikirim (lihat alamatAplikasi_): alamat dari
  // getService().getUrl() bisa salah dan membuat aplikasi terpasang gagal terhubung.
  let al = { url: '', pasti: false };
  try { al = alamatAplikasi_(); } catch (e) { }
  return { app: 'AgendaGuru', apiVersion: API_VERSION, registered: isRegistered_(), scriptId: ScriptApp.getScriptId(), url: al.pasti ? al.url : '', urlPasti: al.pasti };
}

/* =====================================================================
 * LISENSI
 * Kode lisensi diverifikasi ke server lisensi penjual. Server membalas "izin"
 * bertanda tangan digital (berlaku 14 hari) yang diperiksa oleh aplikasi.
 * Izin diperbarui otomatis sebelum habis selama kodenya masih aktif.
 * ===================================================================== */
const LICENSE_RENEW_BEFORE_MS = 7 * 24 * 3600 * 1000; // perbarui jika sisa < 7 hari

function verifyLicenseRemote_(key, email) {
  if (!LICENSE_SERVER_URL) return { ok: false, network: true, message: 'Server lisensi belum diatur oleh penjual.' };
  try {
    const res = UrlFetchApp.fetch(LICENSE_SERVER_URL, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({
        action: 'verify', key: String(key || '').trim().toUpperCase(), scriptId: ScriptApp.getScriptId(),
        email: email || props_().getProperty('AUTH_EMAIL') || '', app: 'AgendaGuru', version: API_VERSION
      })
    });
    const out = JSON.parse(res.getContentText());
    return out && out.ok ? out : { ok: false, network: true, message: 'Server lisensi tidak merespons dengan benar.' };
  } catch (e) {
    return { ok: false, network: true, message: 'Tidak dapat menghubungi server lisensi: ' + e.message };
  }
}

function storeLicense_(key, license) {
  props_().setProperties({ LICENSE_KEY: String(key).trim().toUpperCase(), LICENSE_PAYLOAD: license.payload, LICENSE_SIG: license.sig });
}

function clearLicense_() {
  ['LICENSE_PAYLOAD', 'LICENSE_SIG'].forEach(k => props_().deleteProperty(k));
}

/** Izin lisensi saat ini, diperbarui otomatis bila hampir habis. */
function currentLicense_() {
  const p = props_();
  const key = p.getProperty('LICENSE_KEY');
  let payload = p.getProperty('LICENSE_PAYLOAD'), sig = p.getProperty('LICENSE_SIG');
  let exp = 0;
  try { exp = Number(JSON.parse(payload || '{}').exp) || 0; } catch (e) { }
  if (key && (!payload || exp - Date.now() < LICENSE_RENEW_BEFORE_MS)) {
    const r = verifyLicenseRemote_(key);
    if (r.ok && r.valid) { storeLicense_(key, r.license); payload = r.license.payload; sig = r.license.sig; }
    else if (r.ok && !r.valid) { clearLicense_(); payload = null; sig = null; return { payload: null, sig: null, scriptId: ScriptApp.getScriptId(), reason: r.reason, message: r.message }; }
    // gangguan jaringan: tetap pakai izin lama sampai masa berlakunya habis
  }
  return { payload: payload || null, sig: sig || null, scriptId: ScriptApp.getScriptId(), hasKey: !!key };
}

function withLicense_(data) {
  data._license = currentLicense_();
  return data;
}

/** Mengaktifkan kode lisensi untuk akun yang sudah login (mis. instalasi lama). */
function activateLicense(token, key) {
  if (!isValidToken_(token)) return { ok: false, authError: true };
  const r = verifyLicenseRemote_(key);
  if (!r.ok) return { ok: false, message: r.message || 'Tidak dapat menghubungi server lisensi.' };
  if (!r.valid) return { ok: false, reason: r.reason, message: r.message || 'Kode lisensi tidak valid.' };
  storeLicense_(key, r.license);
  return { ok: true, license: currentLicense_() };
}

/** Buat sheet otomatis saat pertama dipakai, jadi guru tidak perlu menjalankan setupDatabase. */
function ensureDatabase_() {
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Config')) setupDatabase_();
}

// Kolom TahunPelajaran supaya absensi/nilai bulan yang sama di tahun berbeda tidak saling menimpa.
// Kolom Semester di Grades sebelumnya tidak ikut tersimpan ke sheet, sekarang disimpan.
const ATTENDANCE_HEADERS = ['RecordID', 'ClassID', 'MonthYear', 'DatesData', 'AttendanceData', 'TahunPelajaran'];
const GRADES_HEADERS = ['RecordID', 'ClassID', 'Subject', 'Type', 'MonthYear', 'DatesData', 'Cakupan', 'GradesData', 'Semester', 'TahunPelajaran'];

/* =====================================================================
 * AUTENTIKASI (dicek di server, bukan di browser)
 * - Password disimpan sebagai hash + salt di Script Properties, tidak pernah
 *   dikirim ke browser dan tidak lagi ditulis di sheet Config.
 * - Setelah login, browser memegang token sesi. Semua fungsi data mewajibkan token.
 * ===================================================================== */
const SESSION_DAYS = 30;
const MAX_LOGIN_FAILS = 5;       // batas percobaan login gagal ...
const LOGIN_LOCK_SECONDS = 600;  // ... dalam 10 menit

function props_() { return PropertiesService.getScriptProperties(); }

function hashPassword_(password, salt) {
  let h = salt + '|' + password;
  for (let i = 0; i < 500; i++) {
    const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8);
    h = bytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
  }
  return h;
}

function newRandomToken_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
}

function setPassword_(email, password) {
  const salt = newRandomToken_();
  props_().setProperties({
    AUTH_EMAIL: String(email).trim().toLowerCase(),
    AUTH_SALT: salt,
    AUTH_HASH: hashPassword_(password, salt)
  });
}

/** Pindahkan password lama (teks biasa di sheet Config) ke hash, lalu hapus dari sheet. */
function migrateLegacyAuth_() {
  if (props_().getProperty('AUTH_HASH')) return;
  const config = {};
  cleanData_('Config').forEach(row => { config[row.Key] = row.Value; });
  if (!config.registeredEmail || !config.registeredPassword) return;
  setPassword_(config.registeredEmail, String(config.registeredPassword));
  delete config.registeredPassword;
  const arr = Object.keys(config).map(k => ({Key: k, Value: config[k]}));
  writeSheet_(SpreadsheetApp.getActiveSpreadsheet(), 'Config', ['Key', 'Value'], arr);
}

function isRegistered_() {
  migrateLegacyAuth_();
  return !!props_().getProperty('AUTH_HASH');
}

function createSession_() {
  const p = props_();
  const now = Date.now();
  // Bersihkan sesi kedaluwarsa
  const all = p.getProperties();
  Object.keys(all).forEach(k => {
    if (k.indexOf('SESS_') === 0 && Number(all[k]) < now) p.deleteProperty(k);
  });
  const token = newRandomToken_();
  p.setProperty('SESS_' + token, String(now + SESSION_DAYS * 24 * 3600 * 1000));
  return token;
}

function isValidToken_(token) {
  if (!token || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return false;
  const exp = Number(props_().getProperty('SESS_' + token));
  return !!exp && exp > Date.now();
}

/** Status awal untuk layar login: sudah ada akun atau belum. */
function getAuthStatus() {
  return { registered: isRegistered_() };
}

function registerAccount(name, email, password, licenseKey) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (isRegistered_()) return { ok: false, message: 'Aplikasi ini sudah memiliki akun. Silakan masuk.' };
    email = String(email || '').trim().toLowerCase();
    name = String(name || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Format email tidak valid.' };
    if (String(password || '').length < 6) return { ok: false, message: 'Password minimal 6 karakter.' };
    // Kode lisensi wajib dan dicek ke server lisensi sebelum akun dibuat
    if (!String(licenseKey || '').trim()) return { ok: false, message: 'Kode lisensi wajib diisi.' };
    const lic = verifyLicenseRemote_(licenseKey, email);
    if (!lic.ok) return { ok: false, message: lic.message || 'Tidak dapat menghubungi server lisensi. Coba lagi.' };
    if (!lic.valid) return { ok: false, message: lic.message || 'Kode lisensi tidak valid.' };
    storeLicense_(licenseKey, lic.license);
    setPassword_(email, String(password));

    const config = {};
    cleanData_('Config').forEach(row => { config[row.Key] = row.Value; });
    delete config.registeredPassword;
    config.registeredEmail = email;
    config.userName = name || config.userName || 'Guru';
    config.userSchool = config.userSchool || 'Sekolah Saya';
    writeSheet_(SpreadsheetApp.getActiveSpreadsheet(), 'Config', ['Key', 'Value'],
      Object.keys(config).map(k => ({Key: k, Value: config[k]})));
  } finally {
    lock.releaseLock();
  }
  return { ok: true, token: createSession_(), data: withLicense_(readAllData_()) };
}

function loginAccount(email, password) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('LOGIN_FAILS')) || 0;
  if (fails >= MAX_LOGIN_FAILS) {
    return { ok: false, message: 'Terlalu banyak percobaan gagal. Coba lagi dalam 10 menit.' };
  }
  if (!isRegistered_()) return { ok: false, notRegistered: true, message: 'Belum ada akun terdaftar.' };

  const p = props_();
  const emailOk = String(email || '').trim().toLowerCase() === p.getProperty('AUTH_EMAIL');
  const passOk = hashPassword_(String(password || ''), p.getProperty('AUTH_SALT')) === p.getProperty('AUTH_HASH');
  if (!emailOk || !passOk) {
    cache.put('LOGIN_FAILS', String(fails + 1), LOGIN_LOCK_SECONDS);
    return { ok: false, message: 'Email atau password salah.' };
  }
  cache.remove('LOGIN_FAILS');
  return { ok: true, token: createSession_(), data: withLicense_(readAllData_()) };
}

function logoutAccount(token) {
  if (token && typeof token === 'string') props_().deleteProperty('SESS_' + token);
  return true;
}

/** Ganti password dari menu profil (wajib password lama). */
function changePassword(token, oldPassword, newPassword) {
  if (!isValidToken_(token)) return { ok: false, authError: true };
  const p = props_();
  if (hashPassword_(String(oldPassword || ''), p.getProperty('AUTH_SALT')) !== p.getProperty('AUTH_HASH')) {
    return { ok: false, message: 'Password lama salah.' };
  }
  if (String(newPassword || '').length < 6) return { ok: false, message: 'Password baru minimal 6 karakter.' };
  setPassword_(p.getProperty('AUTH_EMAIL'), String(newPassword));
  return { ok: true };
}

/**
 * LUPA PASSWORD: jalankan fungsi ini sekali dari editor Apps Script (pilih lalu klik Run).
 * Akun login dan semua sesi dihapus, DATA TIDAK DIHAPUS. Setelah itu buka aplikasi
 * dan daftar ulang dengan email/password baru.
 */
function resetAkunLogin() {
  hanyaPemilik_();
  const p = props_();
  const all = p.getProperties();
  Object.keys(all).forEach(k => {
    if (k.indexOf('SESS_') === 0 || k.indexOf('AUTH_') === 0) p.deleteProperty(k);
  });
  // Pastikan password lama (format lama) tidak ikut termigrasi ulang
  const config = {};
  cleanData_('Config').forEach(row => { config[row.Key] = row.Value; });
  delete config.registeredPassword;
  delete config.registeredEmail;
  writeSheet_(SpreadsheetApp.getActiveSpreadsheet(), 'Config', ['Key', 'Value'],
    Object.keys(config).map(k => ({Key: k, Value: config[k]})));
  console.log('Akun login direset. Buka aplikasi lalu daftar ulang. Data kelas/siswa/nilai tetap ada.');
}

/* =====================================================================
 * LUPA PASSWORD
 * 1) Dari halaman login: kode 6 angka dikirim ke email akun terdaftar
 *    (dikirim lewat Gmail pemilik Spreadsheet), lalu guru membuat password baru.
 * 2) Dari Spreadsheet: menu AgendaGuru → Atur Ulang Password Login.
 * Data tidak pernah dihapus. Semua perangkat yang masih masuk akan keluar.
 * ===================================================================== */
const RESET_BERLAKU_MENIT = 15;
const RESET_MAKS_COBA = 5;       // salah kode lebih dari ini: kode hangus
const RESET_MAKS_KIRIM_HARIAN = 5;

function samarkanEmail_(email) {
  const m = String(email || '').match(/^([^@]+)@(.+)$/);
  if (!m) return '';
  const nama = m[1];
  const awal = nama.slice(0, Math.min(2, nama.length - 1 || 1));
  return awal + '*'.repeat(Math.max(3, nama.length - awal.length)) + '@' + m[2];
}

function hapusSemuaSesi_() {
  const p = props_(), all = p.getProperties();
  Object.keys(all).forEach(k => { if (k.indexOf('SESS_') === 0) p.deleteProperty(k); });
}

function hapusKodeReset_() {
  const p = props_();
  ['RESET_HASH', 'RESET_SALT', 'RESET_EXP', 'RESET_TRY'].forEach(k => p.deleteProperty(k));
}

/** Kirim kode atur ulang password ke email akun terdaftar. */
function mintaKodeResetPassword() {
  if (!isRegistered_()) return { ok: false, notRegistered: true, message: 'Belum ada akun terdaftar. Silakan daftar akun baru.' };
  const cache = CacheService.getScriptCache();
  if (cache.get('RESET_JEDA')) return { ok: false, message: 'Kode baru saja dikirim. Tunggu 1 menit sebelum meminta kode lagi.' };
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const p = props_();
    const hari = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
    const catatan = String(p.getProperty('RESET_HARIAN') || '').split('|');
    const jumlah = catatan[0] === hari ? Number(catatan[1]) || 0 : 0;
    if (jumlah >= RESET_MAKS_KIRIM_HARIAN) {
      return { ok: false, message: 'Batas permintaan kode hari ini sudah tercapai. Coba lagi besok, atau atur ulang password lewat menu AgendaGuru di Spreadsheet Anda.' };
    }
    const email = p.getProperty('AUTH_EMAIL');
    const acak = parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16);
    const kode = String(acak % 1000000).padStart(6, '0');
    const salt = newRandomToken_();
    p.setProperties({
      RESET_SALT: salt,
      RESET_HASH: hashPassword_(kode, salt),
      RESET_EXP: String(Date.now() + RESET_BERLAKU_MENIT * 60 * 1000),
      RESET_TRY: '0',
      RESET_HARIAN: hari + '|' + (jumlah + 1)
    });
    MailApp.sendEmail({
      to: email,
      name: 'AgendaGuru',
      subject: 'Kode atur ulang password AgendaGuru: ' + kode,
      body: 'Kode atur ulang password AgendaGuru Anda: ' + kode + '\n\nKode berlaku ' + RESET_BERLAKU_MENIT +
        ' menit. Jika Anda tidak meminta kode ini, abaikan email ini; password Anda tidak berubah.',
      htmlBody: '<div style="font-family:Arial,sans-serif;color:#172B4D;max-width:480px">' +
        '<h2 style="margin:0 0 8px">Atur Ulang Password AgendaGuru</h2>' +
        '<p>Masukkan kode berikut di halaman login AgendaGuru:</p>' +
        '<div style="font-size:30px;font-weight:700;letter-spacing:8px;background:#E5F6F5;color:#0E7778;padding:14px 18px;border-radius:10px;text-align:center">' + kode + '</div>' +
        '<p style="color:#5E6C84;font-size:13px">Kode berlaku ' + RESET_BERLAKU_MENIT + ' menit. Jika Anda tidak meminta kode ini, abaikan email ini; password Anda tidak berubah dan data Anda tetap aman.</p></div>'
    });
    cache.put('RESET_JEDA', '1', 60);
    return { ok: true, email: samarkanEmail_(email), menit: RESET_BERLAKU_MENIT };
  } finally {
    lock.releaseLock();
  }
}

/** Buat password baru dengan kode dari email. Berhasil: langsung masuk. */
function resetPasswordDenganKode(kode, passwordBaru) {
  kode = String(kode || '').replace(/\D/g, '');
  passwordBaru = String(passwordBaru || '');
  if (passwordBaru.length < 6) return { ok: false, message: 'Password baru minimal 6 karakter.' };
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const p = props_();
    const hash = p.getProperty('RESET_HASH');
    if (!hash || Number(p.getProperty('RESET_EXP')) < Date.now()) {
      hapusKodeReset_();
      return { ok: false, kodeHangus: true, message: 'Kode sudah tidak berlaku. Minta kode baru.' };
    }
    if (hashPassword_(kode, p.getProperty('RESET_SALT')) !== hash) {
      const coba = (Number(p.getProperty('RESET_TRY')) || 0) + 1;
      if (coba >= RESET_MAKS_COBA) {
        hapusKodeReset_();
        return { ok: false, kodeHangus: true, message: 'Kode salah terlalu sering. Minta kode baru.' };
      }
      p.setProperty('RESET_TRY', String(coba));
      return { ok: false, message: 'Kode salah. Sisa percobaan: ' + (RESET_MAKS_COBA - coba) + '.' };
    }
    setPassword_(p.getProperty('AUTH_EMAIL'), passwordBaru);
    hapusKodeReset_();
    hapusSemuaSesi_();
    CacheService.getScriptCache().remove('LOGIN_FAILS');
  } finally {
    lock.releaseLock();
  }
  return { ok: true, token: createSession_(), data: withLicense_(readAllData_()) };
}

/** Menu Spreadsheet: atur ulang password tanpa email (hanya bisa oleh pemilik Spreadsheet). */
function menuAturUlangPassword() {
  const ui = SpreadsheetApp.getUi();
  if (!isRegistered_()) {
    ui.alert('Atur Ulang Password', 'Belum ada akun terdaftar. Buka aplikasi lalu daftar akun baru.', ui.ButtonSet.OK);
    return;
  }
  const email = props_().getProperty('AUTH_EMAIL');
  const r1 = ui.prompt('Atur Ulang Password Login',
    'Email login Anda: ' + email + '\n\nKetik password baru (minimal 6 karakter):', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  const baru = r1.getResponseText();
  if (String(baru).length < 6) { ui.alert('Password minimal 6 karakter. Silakan ulangi.'); return; }
  const r2 = ui.prompt('Atur Ulang Password Login', 'Ketik ulang password baru:', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  if (r2.getResponseText() !== baru) { ui.alert('Kedua password tidak sama. Silakan ulangi.'); return; }
  setPassword_(email, baru);
  hapusKodeReset_();
  hapusSemuaSesi_();
  CacheService.getScriptCache().remove('LOGIN_FAILS');
  ui.alert('Berhasil', 'Password sudah diganti. Masuk ke aplikasi dengan email ' + email +
    ' dan password baru. Perangkat lain yang masih masuk perlu login ulang.', ui.ButtonSet.OK);
}

/**
 * IZIN BARU: jalankan sekali dari editor setelah memperbarui Code.gs (pilih izinkanAkses lalu klik Jalankan,
 * kemudian Izinkan). Aman: tidak mengubah data, hanya mengaktifkan izin kirim email kode lupa password.
 */
function izinkanAkses() {
  Session.getActiveUser().getEmail();
  const st = statusPemasangan_();
  st.izin.forEach(x => console.log((x.ok ? 'OK    ' : 'GAGAL ') + x.nama + (x.ok ? '' : ' — ' + x.pesan)));
  if (st.izinLengkap) console.log('Semua izin aktif untuk ' + st.email + '. Sekarang buat versi deployment baru (Terapkan → Kelola deployment → Edit → Versi baru).');
  else console.log('Masih ada izin yang belum diberikan. Jalankan lagi dan centang SEMUA kotak izin, atau buka Spreadsheet → menu AgendaGuru → Cek Pemasangan & Alamat Aplikasi.');
}

/**
 * Fungsi perawatan (dijalankan dari editor) tidak boleh dipanggil orang lain lewat link aplikasi.
 * Lolos hanya jika yang menjalankan adalah pemilik skrip.
 */
function hanyaPemilik_() {
  let aktif = '', efektif = '';
  try { aktif = Session.getActiveUser().getEmail(); } catch (e) { }
  try { efektif = Session.getEffectiveUser().getEmail(); } catch (e) { }
  if (!aktif || aktif !== efektif) {
    throw new Error('Fungsi ini hanya bisa dijalankan pemilik Spreadsheet dari editor Apps Script.');
  }
}

/**
 * Jalankan fungsi ini pertama kali untuk membuat struktur database (Sheets).
 * Aman dijalankan ulang kapan saja: hanya membuat sheet yang belum ada,
 * dan memastikan seluruh kolom data diformat sebagai Teks (lihat catatan di writeSheet_).
 */
function setupDatabase() {
  hanyaPemilik_();
  setupDatabase_();
}

function setupDatabase_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = [
    {name: 'Config', headers: ['Key', 'Value']},
    {name: 'Classes', headers: ['ClassID', 'ClassName']},
    {name: 'Students', headers: ['StudentID', 'ClassID', 'StudentName', 'NIS', 'NISN', 'TempatLahir', 'TanggalLahir', 'JenisKelamin', 'Agama', 'Alamat', 'NamaAyah', 'NamaIbu', 'NamaWali', 'ParentPhone']},
    {name: 'Attendance', headers: ATTENDANCE_HEADERS},
    {name: 'Grades', headers: GRADES_HEADERS},
    {name: 'Koku', headers: ['RecordID', 'ClassID', 'Tanggal', 'Jenis', 'Projek', 'Deskripsi', 'Dimensi', 'KokuData']},
    {name: 'Ekskul', headers: ['EkskulID', 'ClassID', 'StudentID', 'StudentName', 'Semester', 'TahunPelajaran', 'NamaEkskul', 'Predikat', 'Keterangan']},
    {name: 'Journal', headers: ['RecordID', 'Date', 'ClassID', 'Subject', 'Content', 'AttachmentUrl']},
    {name: 'Schedule', headers: ['RecordID', 'Day', 'TimeStart', 'TimeEnd', 'Subject', 'ClassID']},
    {name: 'Subjects', headers: ['SubjectName']},
    {name: 'Poin', headers: ['RecordID', 'StudentID', 'ClassID', 'Tanggal', 'PoinReward', 'PoinPelanggaran', 'Keterangan']},
    {name: 'TPBank', headers: ['TPID', 'Subject', 'GradeLevel', 'Code', 'Desc']},
    {name: 'RaporNotes', headers: ['RecordID', 'StudentID', 'ClassID', 'Semester', 'TahunPelajaran', 'CatatanWali', 'Keputusan']}
  ];

  sheets.forEach(s => {
    let sheet = ss.getSheetByName(s.name);
    if (!sheet) {
      sheet = ss.insertSheet(s.name);
      sheet.appendRow(s.headers);
      sheet.getRange(1, 1, 1, s.headers.length).setFontWeight('bold').setBackground('#f4f7f6');
      sheet.setFrozenRows(1);
    }
    // PENTING: paksa seluruh kolom data (baris di bawah header) sebagai format Teks.
    // Tanpa ini, Google Sheets otomatis mengubah tipe data saat ditulis lewat setValues(),
    // misalnya string "07" (bulan Juli) menjadi angka 7, atau "2026-07-11" menjadi objek Date.
    // Akibatnya pencocokan data di aplikasi (yang membandingkan string persis, mis. filter bulan)
    // gagal menemukan data tersebut walau datanya benar-benar ada di spreadsheet.
    const maxRows = sheet.getMaxRows();
    if (maxRows > 1) {
      sheet.getRange(2, 1, maxRows - 1, s.headers.length).setNumberFormat('@');
    }
  });
}

/**
 * Helper function untuk membaca Sheet menjadi array of object
 */
function cleanData_(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) return [];

  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return []; // Kosong atau hanya header

  const headers = data[0];
  const result = [];

  for (let i = 1; i < data.length; i++) {
    let obj = {};
    for (let j = 0; j < headers.length; j++) {
      let val = data[i][j];
      // Jaga-jaga jika ada sel lama yang masih tersimpan sebagai Date/Number akibat bug lama
      // (sebelum kolom diformat Teks) supaya tetap terbaca benar oleh frontend.
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
      obj[headers[j]] = val;
    }
    result.push(obj);
  }
  return result;
}

/**
 * Mengambil semua data dari spreadsheet ke frontend. Wajib token sesi yang valid.
 */
function getAllData(token) {
  if (!isValidToken_(token)) return { authError: true, registered: isRegistered_() };
  return withLicense_(readAllData_());
}

function readAllData_() {
  const configData = cleanData_('Config');
  let configObj = {};
  configData.forEach(row => { configObj[row.Key] = row.Value; });
  delete configObj.registeredPassword; // jangan pernah kirim password ke browser
  configObj.registeredEmail = props_().getProperty('AUTH_EMAIL') || configObj.registeredEmail || '';
  configObj._rev = Number(configObj._rev) || 0;

  const subjectsData = cleanData_('Subjects').map(row => row.SubjectName);

  const result = {
    config: configObj,
    classes: cleanData_('Classes'),
    students: cleanData_('Students'),
    attendance: cleanData_('Attendance'),
    grades: cleanData_('Grades'),
    koku: cleanData_('Koku'),
    ekskul: cleanData_('Ekskul'),
    journal: cleanData_('Journal'),
    schedule: cleanData_('Schedule'),
    subjects: subjectsData,
    poin: cleanData_('Poin'),
    tpBank: cleanData_('TPBank'),
    raporNotes: cleanData_('RaporNotes')
  };
  // Koleksi tambahan dari fitur baru (sheet berawalan "X_"), mis. X_nilaiAkhir -> result.nilaiAkhir
  SpreadsheetApp.getActiveSpreadsheet().getSheets().forEach(sh => {
    const name = sh.getName();
    if (name.indexOf(EXTRA_PREFIX) === 0) result[name.slice(EXTRA_PREFIX.length)] = cleanData_(name);
  });
  return result;
}

/* =====================================================================
 * KOLEKSI TAMBAHAN (agar fitur baru di frontend tidak perlu update Code.gs lagi)
 * Setiap array data di luar daftar inti disimpan otomatis ke sheet "X_<nama>".
 * ===================================================================== */
const EXTRA_PREFIX = 'X_';
const CORE_COLLECTIONS = ['config', 'classes', 'students', 'attendance', 'grades', 'koku', 'ekskul',
  'journal', 'schedule', 'subjects', 'poin', 'tpBank', 'raporNotes'];

function writeExtraCollections_(ss, db) {
  Object.keys(db).forEach(key => {
    if (CORE_COLLECTIONS.indexOf(key) >= 0) return;
    if (!/^[A-Za-z][A-Za-z0-9]{0,40}$/.test(key) || !Array.isArray(db[key])) return;
    const rows = db[key].filter(r => r && typeof r === 'object' && !Array.isArray(r));
    const headers = [];
    rows.forEach(r => Object.keys(r).forEach(h => { if (headers.indexOf(h) < 0) headers.push(h); }));
    const name = EXTRA_PREFIX + key;
    let sheet = ss.getSheetByName(name);
    if (!sheet) sheet = ss.insertSheet(name);
    sheet.clear(); // kolom bisa berubah antar versi, jadi tulis ulang header + isi
    if (headers.length === 0) return;
    const values = [headers].concat(rows.map(r => headers.map(h => {
      const v = r[h];
      if (v === undefined || v === null) return '';
      return typeof v === 'object' ? JSON.stringify(v) : String(v);
    })));
    const range = sheet.getRange(1, 1, values.length, headers.length);
    range.setNumberFormat('@');
    range.setValues(values);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f4f7f6');
    sheet.setFrozenRows(1);
  });
}

function writeSheet_(ss, sheetName, headers, dataArray) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f4f7f6');
    sheet.setFrozenRows(1);
  } else {
    // Pastikan header selalu mencakup seluruh kolom terbaru jika ada penambahan kolom
    const lastCol = sheet.getLastColumn();
    if (lastCol < headers.length) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f4f7f6');
      sheet.setFrozenRows(1);
    }
  }

  // Hapus data lama, pertahankan header
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(sheet.getLastColumn(), headers.length)).clearContent();
  }

  if (dataArray && dataArray.length > 0) {
    const rows = dataArray.map(obj => headers.map(h => {
      let val = obj[h];
      if (val === undefined || val === null) return '';
      // Jika nilai adalah array/objek (seperti data nilai/absen), ubah ke string
      if (typeof val === 'object') return JSON.stringify(val);
      return String(val);
    }));
    const range = sheet.getRange(2, 1, rows.length, headers.length);
    // PENTING: format sebagai Teks SEBELUM menulis nilai. Ini mencegah Google Sheets
    // otomatis mengonversi string seperti "07" menjadi angka 7, atau "2026-07-11"
    // menjadi objek Date — akar penyebab data "hilang" dari aplikasi meski ada di spreadsheet.
    range.setNumberFormat('@');
    range.setValues(rows);
  }
}

/**
 * Menyimpan seluruh data JSON dari frontend ke masing-masing Sheet.
 * Dibungkus LockService agar dua proses simpan tidak berjalan bersamaan dan saling
 * menimpa/merusak data (mis. dua tab/perangkat menyimpan pada waktu yang hampir sama).
 */
function saveAllData(dbString, token, baseRev, force) {
  if (!isValidToken_(token)) return { ok: false, authError: true };
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000); // tunggu maks 30 detik jika ada proses simpan lain yang sedang berjalan
  } catch (e) {
    throw new Error('Server sedang sibuk menyimpan data lain, silakan coba lagi beberapa saat.');
  }

  try {
    const db = JSON.parse(dbString);
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // PENTING untuk keamanan multi-perangkat (HP/Tablet/Laptop dengan akun sama):
    // nomor revisi (_rev) TIDAK dipercaya dari client, melainkan SELALU dibaca ulang dan
    // dinaikkan di sini, di server, sehingga menjadi satu penghitung tunggal yang sama-sama
    // dipakai oleh semua perangkat — tidak peduli perangkat mana yang terakhir menyimpan.
    const currentConfig = {};
    cleanData_('Config').forEach(row => { currentConfig[row.Key] = row.Value; });
    const currentRev = Number(currentConfig._rev) || 0;

    // CEGAH DATA TERTIMPA: perangkat hanya boleh menyimpan jika data yang dia ubah
    // berasal dari revisi terbaru di server. Jika perangkat lain sudah menyimpan lebih dulu,
    // tolak dan minta perangkat ini memuat data terbaru (kecuali user memilih menimpa).
    if (!force && Number(baseRev) !== currentRev) {
      return { ok: false, conflict: true, rev: currentRev };
    }

    const newRev = currentRev + 1;
    db.config = db.config || {};
    db.config._rev = newRev;
    delete db.config.registeredPassword;
    db.config.registeredEmail = props_().getProperty('AUTH_EMAIL') || db.config.registeredEmail || '';

    const configArr = [];
    for (let key in db.config) {
      configArr.push({Key: key, Value: db.config[key]});
    }

    writeSheet_(ss, 'Config', ['Key', 'Value'], configArr);
    writeSheet_(ss, 'Classes', ['ClassID', 'ClassName'], db.classes);
    writeSheet_(ss, 'Students', ['StudentID', 'ClassID', 'StudentName', 'NIS', 'NISN', 'TempatLahir', 'TanggalLahir', 'JenisKelamin', 'Agama', 'Alamat', 'NamaAyah', 'NamaIbu', 'NamaWali', 'ParentPhone'], db.students);
    writeSheet_(ss, 'Attendance', ATTENDANCE_HEADERS, db.attendance);
    writeSheet_(ss, 'Grades', GRADES_HEADERS, db.grades);
    writeSheet_(ss, 'Koku', ['RecordID', 'ClassID', 'Tanggal', 'Jenis', 'Projek', 'Deskripsi', 'Dimensi', 'KokuData'], db.koku);
    writeSheet_(ss, 'Ekskul', ['EkskulID', 'ClassID', 'StudentID', 'StudentName', 'Semester', 'TahunPelajaran', 'NamaEkskul', 'Predikat', 'Keterangan'], db.ekskul || []);
    writeSheet_(ss, 'Journal', ['RecordID', 'Date', 'ClassID', 'Subject', 'Content', 'AttachmentUrl'], db.journal);
    writeSheet_(ss, 'Schedule', ['RecordID', 'Day', 'TimeStart', 'TimeEnd', 'Subject', 'ClassID'], db.schedule);
    writeSheet_(ss, 'Poin', ['RecordID', 'StudentID', 'ClassID', 'Tanggal', 'PoinReward', 'PoinPelanggaran', 'Keterangan'], db.poin);
    writeSheet_(ss, 'RaporNotes', ['RecordID', 'StudentID', 'ClassID', 'Semester', 'TahunPelajaran', 'CatatanWali', 'Keputusan'], db.raporNotes || []);

    const subjArr = (db.subjects || []).map(s => ({SubjectName: s}));
    writeSheet_(ss, 'Subjects', ['SubjectName'], subjArr);
    writeSheet_(ss, 'TPBank', ['TPID', 'Subject', 'GradeLevel', 'Code', 'Desc'], db.tpBank || []);
    writeExtraCollections_(ss, db);

    return { ok: true, rev: newRev };
  } finally {
    lock.releaseLock();
  }
}

/**
 * JALANKAN SEKALI SAJA secara manual dari editor Apps Script (pilih fungsi ini lalu klik Run)
 * untuk memperbaiki data yang SUDAH TERLANJUR rusak akibat bug lama:
 *  - Kolom MonthYear di Attendance/Grades yang berubah dari "07" menjadi angka 7 (kehilangan
 *    angka nol di depan), sehingga data absensi/nilai bulan Jan-Sep tidak muncul di aplikasi.
 *  - Kolom Date di Journal yang berubah dari teks "2026-07-11" menjadi objek Date.
 * Aman dijalankan berkali-kali (idempotent) — tidak akan merusak data yang sudah benar.
 *
 * SETELAH menjalankan ini, buka aplikasi lalu klik "Segarkan Data dari Spreadsheet"
 * (di menu profil) di SETIAP perangkat/browser yang pernah dipakai, supaya cache lama di
 * perangkat tersebut tidak menimpa balik data yang baru saja diperbaiki ini.
 */
function repairLegacyDataTypes() {
  hanyaPemilik_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  function fixMonthYearColumn(sheetName, colIndex) {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet || sheet.getLastRow() <= 1) return;
    const range = sheet.getRange(2, colIndex, sheet.getLastRow() - 1, 1);
    const values = range.getValues();
    const fixed = values.map(row => {
      let v = row[0];
      if (v === '' || v === null || v === undefined) return [v];
      let num = Number(v);
      if (!isNaN(num) && String(v).trim() !== '') return [String(num).padStart(2, '0')];
      return [v];
    });
    range.setNumberFormat('@');
    range.setValues(fixed);
  }

  function fixDateColumn(sheetName, colIndex) {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet || sheet.getLastRow() <= 1) return;
    const range = sheet.getRange(2, colIndex, sheet.getLastRow() - 1, 1);
    const values = range.getValues();
    const fixed = values.map(row => {
      let v = row[0];
      if (v instanceof Date) return [Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd')];
      return [v];
    });
    range.setNumberFormat('@');
    range.setValues(fixed);
  }

  fixMonthYearColumn('Attendance', 3); // kolom C = MonthYear
  fixMonthYearColumn('Grades', 5);     // kolom E = MonthYear
  fixDateColumn('Journal', 2);         // kolom B = Date

  SpreadsheetApp.getUi().alert('Perbaikan data selesai. Sekarang buka aplikasi lalu klik "Segarkan Data dari Spreadsheet" di menu profil pada setiap perangkat yang pernah dipakai.');
}

/**
 * JALANKAN SEKALI SAJA secara manual dari editor Apps Script untuk memperbaiki fitur
 * Nilai Kokurikuler: sheet 'Koku' versi lama hanya punya kolom [Siswa, Kategori, Narasi]
 * tanpa ClassID sama sekali, sehingga aplikasi tidak pernah bisa menampilkan ulang nilai
 * yang sudah diinput per kelas. Fungsi ini mengubah skema sheet 'Koku' menjadi
 * [RecordID, ClassID, Tanggal, Jenis, Projek, Deskripsi, Dimensi, KokuData], memetakan
 * data lama ke kelasnya masing-masing (berdasarkan nama siswa yang cocok dengan sheet
 * Students saat ini), dan mencadangkan data lama apa adanya ke sheet 'Koku_Backup_Lama'
 * sebelum ditimpa. Aman dijalankan berkali-kali (idempotent) — kalau skema sudah baru,
 * fungsi ini tidak melakukan apa-apa.
 *
 * SETELAH menjalankan ini, buka aplikasi lalu klik "Segarkan Data dari Spreadsheet"
 * (di menu profil) di setiap perangkat yang pernah dipakai.
 */
function migrateKokuSchema() {
  hanyaPemilik_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Koku');
  if (!sheet) { setupDatabase_(); return; }

  const newHeaders = ['RecordID', 'ClassID', 'Tanggal', 'Jenis', 'Projek', 'Deskripsi', 'Dimensi', 'KokuData'];
  const currentHeaders = sheet.getLastColumn() > 0 ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0] : [];

  if (currentHeaders.length === newHeaders.length && currentHeaders.every((h, i) => h === newHeaders[i])) {
    SpreadsheetApp.getUi().alert('Sheet Koku sudah memakai skema baru. Tidak ada yang perlu dimigrasikan.');
    return;
  }

  // Baca data lama (format lama: Siswa, Kategori, Narasi) SEBELUM header ditimpa
  const oldRows = cleanData_('Koku');

  // Cadangkan data lama apa adanya, untuk jaga-jaga
  if (oldRows.length > 0) {
    let backupSheet = ss.getSheetByName('Koku_Backup_Lama');
    if (!backupSheet) backupSheet = ss.insertSheet('Koku_Backup_Lama');
    backupSheet.clearContents();
    const oldHeaders = Object.keys(oldRows[0]);
    backupSheet.appendRow(oldHeaders);
    backupSheet.getRange(2, 1, oldRows.length, oldHeaders.length)
      .setValues(oldRows.map(r => oldHeaders.map(h => r[h])));
  }

  // Petakan nama siswa -> ClassID memakai data Siswa saat ini, lalu kelompokkan nilai lama per kelas
  const students = cleanData_('Students');
  const nameToStudent = {};
  students.forEach(s => { nameToStudent[s.StudentName] = s; });

  const grouped = {}; // ClassID -> { StudentID: {Kategori, Narasi} }
  let skipped = 0;
  oldRows.forEach(row => {
    const student = nameToStudent[row.Siswa];
    if (!student) { skipped++; return; }
    if (!grouped[student.ClassID]) grouped[student.ClassID] = {};
    grouped[student.ClassID][student.StudentID] = { Kategori: row.Kategori, Narasi: row.Narasi };
  });

  const newRows = Object.keys(grouped).map((cid, i) => ({
    RecordID: 'K' + Date.now() + i,
    ClassID: cid, Tanggal: '', Jenis: 'LintasMapel',
    Projek: 'Data Lama (Migrasi Otomatis)', Deskripsi: '', Dimensi: '[]',
    KokuData: JSON.stringify(grouped[cid])
  }));

  sheet.clear();
  sheet.getRange(1, 1, 1, newHeaders.length).setValues([newHeaders]);
  sheet.getRange(1, 1, 1, newHeaders.length).setFontWeight('bold').setBackground('#f4f7f6');
  sheet.setFrozenRows(1);
  const maxRows = sheet.getMaxRows();
  if (maxRows > 1) sheet.getRange(2, 1, maxRows - 1, newHeaders.length).setNumberFormat('@');

  if (newRows.length > 0) {
    const rows = newRows.map(r => newHeaders.map(h => r[h]));
    sheet.getRange(2, 1, rows.length, newHeaders.length).setValues(rows);
  }

  SpreadsheetApp.getUi().alert(
    'Migrasi sheet Koku selesai.\n' +
    newRows.length + ' kelas berhasil dimigrasikan ke format baru.\n' +
    (skipped > 0 ? skipped + ' data lama dilewati karena nama siswanya tidak ditemukan di data Siswa saat ini (sudah dicadangkan di sheet "Koku_Backup_Lama").' : 'Semua data berhasil dimigrasikan.')
  );
}

/**
 * JALANKAN SEKALI dari editor Apps Script untuk menutup akses publik pada folder bukti lama
 * beserta file di dalamnya (yang dulu dibagikan "siapa saja yang memiliki link").
 */
function jadikanFolderBuktiPrivat() {
  hanyaPemilik_();
  var folders = DriveApp.getFoldersByName("AgendaGuru_Bukti");
  var count = 0;
  while (folders.hasNext()) {
    var folder = folders.next();
    folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    var files = folder.getFiles();
    while (files.hasNext()) {
      var f = files.next();
      if (f.getSharingAccess() !== DriveApp.Access.PRIVATE) {
        f.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
        count++;
      }
    }
  }
  console.log('Selesai. ' + count + ' file bukti diubah menjadi privat.');
}

/**
 * --- FITUR BARU: UPLOAD KE GOOGLE DRIVE ---
 */
function uploadFileToDrive(base64Data, filename, mimeType, token) {
  if (!isValidToken_(token)) return "";
  try {
    var folder;
    var folders = DriveApp.getFoldersByName("AgendaGuru_Bukti");
    if (folders.hasNext()) { folder = folders.next(); }
    else { folder = DriveApp.createFolder("AgendaGuru_Bukti"); }
    // Folder bukti berisi foto siswa: harus PRIVAT (hanya pemilik akun).
    // Ini juga menutup akses publik pada folder lama yang dulu dibuat "siapa saja yang punya link".
    try {
      if (folder.getSharingAccess() !== DriveApp.Access.PRIVATE) {
        folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      }
    } catch (shareErr) { /* mis. folder di Shared Drive: biarkan, upload tetap jalan */ }

    var base64 = base64Data.split(',')[1];
    var blob = Utilities.newBlob(Utilities.base64Decode(base64), mimeType, filename);
    var file = folder.createFile(blob);
    return file.getUrl();
  } catch (e) {
    return "";
  }
}

/**
 * --- FITUR BARU: SINKRONISASI KE GOOGLE CALENDAR ---
 */
function syncToCalendar(type, data, token) {
  if (!isValidToken_(token)) return false;
  try {
    var cal = CalendarApp.getDefaultCalendar();

    if(type === 'jurnal') {
      // Buat event 1 hari penuh untuk Jurnal Harian
      var title = "Tugas Mengajar: " + data.subject + " (" + data.className + ")";
      cal.createAllDayEvent(title, new Date(data.date), {description: data.content});
      return true;

    } else if (type === 'schedule') {
      // Buat event rutinan mingguan (recurring)
      var daysMap = { 'Minggu': CalendarApp.Weekday.SUNDAY, 'Senin': CalendarApp.Weekday.MONDAY, 'Selasa': CalendarApp.Weekday.TUESDAY, 'Rabu': CalendarApp.Weekday.WEDNESDAY, 'Kamis': CalendarApp.Weekday.THURSDAY, 'Jumat': CalendarApp.Weekday.FRIDAY, 'Sabtu': CalendarApp.Weekday.SATURDAY };
      var targetDayObj = {'Minggu': 0, 'Senin': 1, 'Selasa': 2, 'Rabu': 3, 'Kamis': 4, 'Jumat': 5, 'Sabtu': 6};
      var targetDay = targetDayObj[data.day];

      // Cari tanggal terdekat dari hari yang dipilih
      var d = new Date();
      d.setDate(d.getDate() + (targetDay + 7 - d.getDay()) % 7);

      var startT = data.start.split(':');
      var endT = data.end.split(':');
      var startDateTime = new Date(d.getFullYear(), d.getMonth(), d.getDate(), startT[0], startT[1]);
      var endDateTime = new Date(d.getFullYear(), d.getMonth(), d.getDate(), endT[0], endT[1]);

      var recurrence = CalendarApp.newRecurrence().addWeeklyRule().onlyOnWeekday(daysMap[data.day]);
      var titleSch = "Jadwal: " + data.subject + " (" + data.className + ")";
      cal.createEventSeries(titleSch, startDateTime, endDateTime, recurrence);
      return true;
    }
  } catch (e) {
    return false;
  }
}
