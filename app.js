window.AGENDA_GURU_LOADED = true;
    // =====================================================================
    // DIAGNOSA KONEKSI — mengubah error teknis dari Apps Script/browser menjadi
    // penyebab + langkah perbaikan yang jelas untuk guru. Dipakai layar awal, login,
    // dan layar "Hubungkan ke Apps Script" (api.js).
    // =====================================================================
    (function () {
        const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const MENU = '<b>Buka Spreadsheet AgendaGuru Anda → menu <u>AgendaGuru</u> → <u>Cek Pemasangan &amp; Alamat Aplikasi</u></b>, lalu ikuti tanda ❌ yang muncul.';
        const MENU_LAMA = 'Jika menu itu belum ada (Code.gs versi lama): Ekstensi → Apps Script → pilih fungsi <code>izinkanAkses</code> → ▶ Jalankan → Tinjau izin → <b>centang semua kotak / Pilih semua</b> → Izinkan. Lalu Terapkan → Kelola deployment → ✏️ Edit → Versi: <b>Versi baru</b> → Terapkan.';
        function teks(err) { return String((err && err.message) || err || ''); }
        // Pesan izin bisa berbahasa Inggris atau Indonesia (mengikuti bahasa akun Google)
        function izin(err) {
            return /permission to call|Required permissions|Authorization is required|not have permission|izin untuk memanggil|tidak memiliki izin|izin yang diperlukan|otorisasi diperlukan|memerlukan otorisasi|perlu otorisasi/i.test(teks(err));
        }
        function linkCek() {
            const u = String(window.AGENDA_API_URL || '');
            return /^https:\/\/script\.google\.com\/.+\/exec$/.test(u) ? u + '?halaman=cek' : '';
        }
        window.agIzinBelumDiberikan = izin;
        window.AG_LANGKAH_IZIN = 'Buka Spreadsheet AgendaGuru Anda → menu AgendaGuru → Cek Pemasangan & Alamat Aplikasi, lalu ikuti petunjuknya (centang SEMUA kotak izin). Jika menu itu belum ada: Ekstensi → Apps Script → pilih izinkanAkses → ▶ Jalankan → centang semua izin → Izinkan, lalu Terapkan → Kelola deployment → Edit → Versi baru → Terapkan.';
        // Mengembalikan { judul, html, jenis } untuk ditampilkan di Swal atau layar hubungkan.
        window.agDiagnosaKoneksi = function (err) {
            const t = teks(err), cek = linkCek();
            const tombolCek = cek ? `<p class="mt-2 mb-0"><a href="${esc(cek)}" target="_blank" rel="noopener" style="font-weight:700;color:#159A9C">🔍 Buka halaman Cek Pemasangan ↗</a></p>` : '';
            const detail = t ? `<div style="margin-top:10px;font-size:11px;color:#8993A4">Pesan teknis: ${esc(t)}</div>` : '';
            if (izin(t)) return {
                jenis: 'izin', judul: 'Izin Google belum lengkap',
                html: `<div class="text-start small">Alamat aplikasi sudah benar, tetapi Apps Script belum mendapat <b>semua</b> izin yang dibutuhkan. Ini sering terjadi bila ada kotak izin yang tidak dicentang.<br><br><b>Cara memperbaiki (±2 menit):</b><br>${MENU}<br><br><span class="text-muted">${MENU_LAMA}</span>${tombolCek}${detail}</div>`
            };
            if (typeof navigator !== 'undefined' && navigator.onLine === false) return {
                jenis: 'offline', judul: 'Perangkat sedang offline',
                html: '<div class="small">Periksa sambungan internet (data seluler / Wi-Fi), lalu muat ulang halaman.</div>'
            };
            if (/HTTP 404/.test(t)) return {
                jenis: 'alamat', judul: 'Alamat aplikasi tidak ditemukan',
                html: `<div class="text-start small">Alamat Apps Script yang tersimpan sudah tidak berlaku (deployment dihapus/diarsipkan, atau alamatnya salah salin).<br><br><b>Cara memperbaiki:</b> ${MENU} Salin alamat aplikasi yang ditampilkan di sana.${detail}</div>`
            };
            if (/Failed to fetch|NetworkError|Load failed|network|tidak valid|HTTP \d/i.test(t)) return {
                jenis: 'akses', judul: 'Aplikasi Web belum bisa diakses',
                html: `<div class="text-start small">Internet Anda tersambung, tetapi Google menolak membuka Apps Script Anda. Penyebab paling sering:
                    <ol style="padding-left:18px;margin:8px 0">
                        <li>Pengaturan <b>Yang memiliki akses</b> bukan <b>Siapa saja</b> (misalnya "Siapa saja yang memiliki Akun Google").</li>
                        <li><b>Jalankan sebagai</b> bukan <b>Saya</b>.</li>
                        <li>Izin Google belum diberikan / ada kotak izin yang tidak dicentang.</li>
                        <li>Memakai <b>akun sekolah (belajar.id)</b> yang dibatasi admin. Gunakan Gmail pribadi.</li>
                    </ol>
                    <b>Cara termudah:</b> ${MENU}<br><span class="text-muted">Setelah mengubah pengaturan deployment, pilih <b>Versi baru</b> lalu Terapkan.</span>${tombolCek}${detail}</div>`
            };
            return {
                jenis: 'lain', judul: 'Tidak dapat terhubung ke server',
                html: `<div class="text-start small">Terjadi kendala saat menghubungi Apps Script Anda.<br><br>${MENU}${tombolCek}${detail}</div>`
            };
        };
        // Tampilkan hasil diagnosa sebagai dialog (dipanggil dari mana saja).
        window.agTampilGagalServer = function (err, judulDepan) {
            const d = window.agDiagnosaKoneksi(err);
            if (typeof Swal === 'undefined') { alert(d.judul + '\n\n' + teks(err)); return; }
            return Swal.fire({ icon: d.jenis === 'offline' ? 'info' : 'warning', title: (judulDepan ? judulDepan + ': ' : '') + d.judul, html: d.html, confirmButtonText: 'Mengerti', width: 560 });
        };
    })();
    // --- Lazy-load library besar (xlsx, jsPDF) hanya saat dibutuhkan ---
    // PENTING: library ini SENGAJA tidak dimuat otomatis lewat <script src> di head lagi.
    // Salah satu dari library besar ini memicu pelanggaran Content Security Policy sandbox
    // Google Apps Script (CSP memblokir eval()), yang membuat SELURUH script aplikasi ini
    // gagal berjalan sama sekali (halaman jadi blank putih). Dengan dimuat belakangan
    // (baru saat tombol Export Excel/PDF benar-benar diklik), aplikasi utama tetap jalan
    // normal terlepas dari masalah itu.
    const _loadedScripts = {};
    function loadScriptOnce(url) {
        if (_loadedScripts[url]) return _loadedScripts[url];
        _loadedScripts[url] = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = url;
            s.onload = () => resolve();
            s.onerror = () => { delete _loadedScripts[url]; reject(new Error('Gagal memuat ' + url)); };
            document.head.appendChild(s);
        });
        return _loadedScripts[url];
    }
    let _xlsxLoaded = false, _pdfLoaded = false;
    async function ensureXLSX() {
        if (!_xlsxLoaded) { await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'); _xlsxLoaded = true; }
    }
    async function ensurePDF() {
        if (!_pdfLoaded) {
            await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
            await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js');
            _pdfLoaded = true;
        }
    }

    const MASTER_DB_ID = 'AGENDA_GURU_MASTER_DB';

    // Dummy/Fallback Data for Simulation
    let db = { classes: [], students: [], attendance: [], grades: [], koku: [], journal: [], schedule: [], poin: [], subjects: [], tpBank: [], config: {} };
    let chartHadir, chartPrestasi, chartAbsensiObj;
    let editingScheduleId = null;
    let editingJournalId = null;
    let editingKokuId = null;
    let editingPoinId = null;

    // Tanggal hari ini menurut jam perangkat (bukan UTC). toISOString() memberi tanggal
    // kemarin jika dipakai sebelum pukul 07.00 WIB.
    function tanggalHariIni() {
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function toggleSidebar() {
        document.getElementById('sidebar-menu').classList.toggle('show');
        document.getElementById('sidebar-overlay').classList.toggle('show');
    }

    // --- Mode & Sesi Login ---
    // IS_GAS: aplikasi dibuka lewat Google Apps Script (ada server). Jika tidak, berjalan
    // sebagai mode simulasi/demo lokal di browser.
    const IS_GAS = (typeof google !== 'undefined' && !!google.script && !!google.script.run);
    const TOKEN_KEY = 'agendaGuru_token';      // token sesi dari server (bukan password)
    const DIRTY_KEY = 'agendaGuru_unsynced';   // '1' jika ada perubahan yang belum diterima server
    function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
    function setToken(t) { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) { } }
    function setDirty(v) { try { if (v) localStorage.setItem(DIRTY_KEY, '1'); else localStorage.removeItem(DIRTY_KEY); } catch (e) { } }
    function isDirty() { try { return localStorage.getItem(DIRTY_KEY) === '1'; } catch (e) { return false; } }

    // --- Tahun Pelajaran (TP) ---
    // Absensi & nilai disimpan per bulan; tanpa tahun pelajaran, bulan Juli tahun ini dan
    // Juli tahun depan akan saling menimpa. Setiap record kini membawa TahunPelajaran.
    function getDefaultTapel(date) {
        const d = date || new Date(); const y = d.getFullYear();
        return (d.getMonth() + 1) >= 7 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
    }
    function getActiveTapel() {
        let t = ''; try { t = localStorage.getItem('agendaGuru_activeTapel') || ''; } catch (e) { }
        return /^\d{4}\/\d{4}$/.test(t) ? t : getDefaultTapel();
    }
    function setActiveTapel(t) {
        try { localStorage.setItem('agendaGuru_activeTapel', t); } catch (e) { }
        const sel = document.getElementById('global-tapel');
        if (sel && sel.value !== t) { if (![...sel.options].some(o => o.value === t)) populateTapelSelect(); sel.value = t; }
        const raporTapel = document.getElementById('rapor-tapel');
        if (raporTapel) raporTapel.value = t;
        const ekskulTapel = document.getElementById('ekskul-tapel');
        if (ekskulTapel) ekskulTapel.value = t;
        updateTapelSelectStyle();
        const active = document.querySelector('.view-section.active');
        if (active) switchView(active.id.replace('view-', ''));
    }
    // Pilihan TP diberi warna peringatan jika yang dibuka bukan TP berjalan,
    // supaya guru sadar sedang mengisi data untuk tahun pelajaran lain.
    function updateTapelSelectStyle() {
        const el = document.getElementById('global-tapel'); if (!el) return;
        const current = getDefaultTapel();
        const other = getActiveTapel() !== current;
        ['border-warning', 'bg-warning-subtle', 'text-warning-emphasis'].forEach(c => el.classList.toggle(c, other));
        el.title = other
            ? `Perhatian: Anda sedang membuka TP ${getActiveTapel()}, bukan TP berjalan (${current}).`
            : 'Tahun Pelajaran aktif untuk absensi, nilai, dan rapor';
    }

    // --- Peringatan tanggal vs TP ---
    // Saat guru mengisi tanggal di kolom absensi/nilai yang termasuk TP lain dari TP yang
    // sedang dibuka, tampilkan peringatan dan tawarkan memindahkan data ke TP yang benar.
    const tapelWarnDismissed = {};
    function findTableRecordInTapel(kind, tapel) {
        const same = r => String(r.TahunPelajaran || '').replace(/\s+/g, '') === String(tapel).replace(/\s+/g, '');
        if (kind === 'absen') {
            const cid = document.getElementById('absen-kelas').value, month = absenBulanAktif();
            return db.attendance.find(a => String(a.ClassID) === String(cid) && String(a.MonthYear) === String(month) && same(a));
        }
        const cid = document.getElementById('nilai-kelas').value, mapel = document.getElementById('nilai-mapel').value,
            jenis = document.getElementById('nilai-jenis').value, bulan = nilaiPilih ? nilaiPilih.m : '';
        if (jenis !== 'Formatif' || !bulan) return null;
        return db.grades.find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(mapel) &&
            String(g.Type) === 'Formatif' && String(g.MonthYear) === String(bulan) && same(g));
    }
    function moveTableToTapel(kind, from, to) {
        const rec = findTableRecordInTapel(kind, from);
        if (!rec) return;
        if (findTableRecordInTapel(kind, to)) {
            return Swal.fire('Tidak Bisa Dipindahkan', `TP ${to} sudah memiliki data untuk kelas dan bulan yang sama. Data di TP ${from} tidak diubah. Buka TP ${to} untuk memeriksanya.`, 'info');
        }
        rec.TahunPelajaran = to;
        setActiveTapel(to);
        syncDB();
        Swal.fire({ icon: 'success', title: 'Dipindahkan', text: `Data dipindahkan ke TP ${to}.`, timer: 1800, showConfirmButton: false });
    }
    function warnTapelMismatch(kind, dateStr) {
        const dateTapel = inferTapelFromDates([dateStr]);
        const active = getActiveTapel();
        if (!dateTapel || dateTapel === active || tapelWarnDismissed[active + '>' + dateTapel]) return;
        const tgl = typeof formatTanggalIndo === 'function' ? formatTanggalIndo(dateStr) : dateStr;
        Swal.fire({
            icon: 'warning',
            title: 'Tahun Pelajaran tidak cocok',
            html: `Tanggal <b>${escapeHtml(tgl)}</b> termasuk <b>TP ${dateTapel}</b>, tetapi Anda sedang membuka <b>TP ${active}</b>.<br><br>` +
                `Jika tetap di TP ${active}, data ini tidak akan muncul di rapor TP ${dateTapel}.`,
            showCancelButton: true,
            confirmButtonText: `Pindahkan ke TP ${dateTapel}`,
            cancelButtonText: `Tetap di TP ${active}`
        }).then(r => {
            if (r.isConfirmed) moveTableToTapel(kind, active, dateTapel);
            else tapelWarnDismissed[active + '>' + dateTapel] = true; // jangan tanya lagi di sesi ini
        });
    }
    // Didaftarkan di document: berjalan SETELAH onchange kolom (yang menyimpan datanya lebih dulu)
    document.addEventListener('change', e => {
        const el = e.target;
        if (!el || !el.classList || !el.value) return;
        if (el.classList.contains('date-absen-col')) warnTapelMismatch('absen', el.value);
        else if (el.classList.contains('date-nilai-col')) warnTapelMismatch('nilai', el.value);
    });
    function inferTapelFromDates(datesData) {
        let dates = [];
        try { dates = typeof datesData === 'string' ? JSON.parse(datesData) : (datesData || []); } catch (e) { }
        const first = (Array.isArray(dates) ? dates : []).find(d => /^\d{4}-\d{2}-\d{2}$/.test(String(d)));
        if (!first) return '';
        const parts = String(first).split('-').map(Number);
        return parts[1] >= 7 ? `${parts[0]}/${parts[0] + 1}` : `${parts[0] - 1}/${parts[0]}`;
    }
    // Record tanpa TahunPelajaran (data lama yang belum dimigrasi) dianggap cocok dengan TP mana pun.
    // tapel kosong = tanpa filter.
    function matchTapel(rec, tapel) {
        if (!tapel) return true;
        const norm = v => String(v).replace(/\s+/g, '');
        const rt = rec && rec.TahunPelajaran ? norm(rec.TahunPelajaran) : '';
        return !rt || rt === norm(tapel);
    }
    // Beri TahunPelajaran pada data lama: dari tanggal di kolomnya bila ada; jika tidak ada,
    // pakai TP saat migrasi pertama (disimpan di config agar konsisten di semua perangkat).
    function migrateTapelFields() {
        let changed = false;
        const legacyTapel = () => {
            if (!db.config.legacyTapel) db.config.legacyTapel = getDefaultTapel();
            return db.config.legacyTapel;
        };
        [db.attendance || [], db.grades || []].forEach(list => list.forEach(r => {
            if (!r.TahunPelajaran) { r.TahunPelajaran = inferTapelFromDates(r.DatesData) || legacyTapel(); changed = true; }
        }));
        return changed;
    }
    function populateTapelSelect() {
        const el = document.getElementById('global-tapel'); if (!el) return;
        const active = getActiveTapel();
        const def = Number(getDefaultTapel().split('/')[0]);
        const years = new Set([active, `${def - 1}/${def}`, `${def}/${def + 1}`, `${def + 1}/${def + 2}`]);
        [...(db.attendance || []), ...(db.grades || [])].forEach(r => { if (/^\d{4}\/\d{4}$/.test(String(r.TahunPelajaran || ''))) years.add(String(r.TahunPelajaran)); });
        getCustomTapels().forEach(t => years.add(t));
        const current = getDefaultTapel();
        el.innerHTML = [...years].sort().reverse().map(t => `<option value="${t}" ${t === active ? 'selected' : ''}>TP ${t}${t === current ? ' (berjalan)' : ''}</option>`).join('') +
            '<option value="__add__">+ Tambah TP lain...</option>';
        updateTapelSelectStyle();
    }

    // TP tambahan buatan guru disimpan di config (ikut tersinkron ke semua perangkat)
    function normalizeTapel(v) {
        const m = /^\s*(\d{4})\s*\/\s*(\d{4})\s*$/.exec(String(v || ''));
        return m && Number(m[2]) === Number(m[1]) + 1 ? `${m[1]}/${m[2]}` : '';
    }
    function getCustomTapels() {
        return String((db.config && db.config.customTapels) || '').split(',').map(normalizeTapel).filter(Boolean);
    }
    async function onTapelSelectChange(sel) {
        if (sel.value !== '__add__') return setActiveTapel(sel.value);
        sel.value = getActiveTapel(); // kembalikan pilihan selama dialog terbuka
        const start = Number(getDefaultTapel().split('/')[0]) + 2;
        const r = await Swal.fire({
            title: 'Tambah Tahun Pelajaran',
            input: 'text',
            inputLabel: 'Format: TTTT/TTTT, contoh 2028/2029',
            inputValue: `${start}/${start + 1}`,
            showCancelButton: true, confirmButtonText: 'Tambah & Buka', cancelButtonText: 'Batal',
            inputValidator: v => {
                if (!/^\s*\d{4}\s*\/\s*\d{4}\s*$/.test(v || '')) return 'Gunakan format TTTT/TTTT, contoh 2028/2029';
                if (!normalizeTapel(v)) return 'Tahun kedua harus satu tahun setelah tahun pertama (contoh 2028/2029)';
                const y = Number(String(v).trim().slice(0, 4));
                if (y < 2000 || y > 2100) return 'Tahun di luar rentang yang wajar';
            }
        });
        if (!r.isConfirmed) return;
        const t = normalizeTapel(r.value);
        const list = getCustomTapels();
        if (!list.includes(t)) { list.push(t); db.config.customTapels = list.join(','); syncDB(); }
        try { localStorage.setItem('agendaGuru_activeTapel', t); } catch (e) { }
        populateTapelSelect();
        setActiveTapel(t);
    }

    // --- Core Sync Logic ---
    // Antrean simpan: pengiriman ke Apps Script berurutan (tidak tumpang tindih) dan hanya
    // mengirim versi data terbaru. Server menolak simpanan yang berasal dari data lama
    // (perangkat lain sudah menyimpan lebih dulu) supaya data tidak saling menimpa.
    let syncQueue = Promise.resolve();
    let pendingSyncCount = 0;
    let lastSaveFailed = false;
    // true jika data yang ditampilkan berasal dari cache lokal (perangkat offline).
    let isOfflineMode = false;
    let serverRev = 0;        // revisi server yang menjadi dasar data di perangkat ini
    let localChangeSeq = 0;   // bertambah setiap ada perubahan lokal
    let savedChangeSeq = 0;   // perubahan terakhir yang sudah diterima server
    let conflictPending = false;
    let retryTimer = null;

    function updateSyncIndicator() {
        const el = document.getElementById('sync-indicator');
        if (!el) return;
        el.onclick = null; el.style.cursor = '';
        if (conflictPending) {
            el.style.display = 'inline-flex'; el.style.cursor = 'pointer'; el.onclick = showConflictDialog;
            el.innerHTML = '<i class="bi bi-exclamation-triangle-fill text-danger"></i> <span class="text-danger">Data bentrok, klik untuk memilih</span>';
        } else if (pendingSyncCount > 0) {
            el.style.display = 'inline-flex';
            el.innerHTML = '<i class="bi bi-cloud-arrow-up-fill text-primary"></i> <span class="text-primary">Menyimpan...</span>';
        } else if (lastSaveFailed) {
            el.style.display = 'inline-flex';
            el.innerHTML = '<i class="bi bi-cloud-slash-fill text-danger"></i> <span class="text-danger">Gagal sinkron, mencoba lagi...</span>';
        } else if (isOfflineMode) {
            el.style.display = 'inline-flex';
            el.innerHTML = '<i class="bi bi-wifi-off text-warning"></i> <span class="text-warning">Mode Offline (data cache)</span>';
        } else {
            el.style.display = 'none';
        }
    }

    async function persistLocal() {
        const s = JSON.stringify(db);
        try { if (typeof localforage !== 'undefined' && localforage) await localforage.setItem(MASTER_DB_ID, s); } catch (e) { console.error("Gagal menyimpan ke memori lokal", e); }
        try { localStorage.setItem(MASTER_DB_ID, s); } catch (e) { }
    }

    async function syncDB() {
        db.config._revTime = Date.now();
        localChangeSeq++;
        if (IS_GAS) setDirty(true);
        await persistLocal();
        if (IS_GAS) queueServerSave(false);
    }

    function scheduleRetry() {
        if (retryTimer) return;
        retryTimer = setTimeout(() => { retryTimer = null; queueServerSave(false); }, 8000);
    }

    function queueServerSave(force) {
        if (!IS_GAS) return;
        if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
        pendingSyncCount++; updateSyncIndicator();
        syncQueue = syncQueue.then(() => new Promise(resolve => {
            const done = () => { pendingSyncCount = Math.max(0, pendingSyncCount - 1); updateSyncIndicator(); resolve(); };
            // Lewati jika sedang bentrok (menunggu pilihan user) atau versi terbaru sudah terkirim
            if ((conflictPending && !force) || (!force && localChangeSeq === savedChangeSeq)) return done();
            const seq = localChangeSeq;
            db.config._rev = serverRev;
            tpBankCerminkan();
            const payload = JSON.stringify(db);
            google.script.run
                .withSuccessHandler(result => {
                    if (result && result.authError) { done(); handleSessionExpired(); return; }
                    if (result && result.conflict) { conflictPending = true; done(); showConflictDialog(); return; }
                    if (!result || !result.ok) { lastSaveFailed = true; done(); scheduleRetry(); return; }
                    serverRev = Number(result.rev) || serverRev;
                    db.config._rev = serverRev;
                    savedChangeSeq = seq;
                    lastSaveFailed = false; isOfflineMode = false; conflictPending = false;
                    if (savedChangeSeq === localChangeSeq) setDirty(false);
                    persistLocal();
                    done();
                })
                .withFailureHandler(err => {
                    console.error("Gagal menyimpan ke spreadsheet:", err);
                    lastSaveFailed = true; done(); scheduleRetry();
                })
                .saveAllData(payload, getToken(), serverRev, !!force);
        }));
    }

    let conflictDialogOpen = false;
    function showConflictDialog() {
        if (conflictDialogOpen || typeof Swal === 'undefined') return;
        conflictDialogOpen = true;
        Swal.fire({
            icon: 'warning',
            title: 'Data diubah di perangkat lain',
            html: 'Data di Spreadsheet sudah diperbarui dari perangkat atau tab lain.<br><br>Supaya tidak saling menimpa, perubahan dari perangkat ini <b>belum dikirim</b>. Pilih tindakan:',
            showDenyButton: true, showCancelButton: true,
            confirmButtonText: 'Muat data terbaru',
            denyButtonText: 'Timpa dengan data perangkat ini',
            cancelButtonText: 'Unduh cadangan dulu',
            allowOutsideClick: false, allowEscapeKey: false
        }).then(r => {
            conflictDialogOpen = false;
            if (r.isConfirmed) {
                forceRefreshFromServer();
            } else if (r.isDenied) {
                Swal.fire({
                    icon: 'warning', title: 'Yakin menimpa?',
                    text: 'Perubahan yang dibuat di perangkat lain akan hilang dan diganti dengan data dari perangkat ini.',
                    showCancelButton: true, confirmButtonText: 'Ya, timpa', cancelButtonText: 'Batal', confirmButtonColor: '#C44747'
                }).then(c => {
                    if (c.isConfirmed) { conflictPending = false; queueServerSave(true); }
                    else showConflictDialog();
                });
            } else {
                downloadLocalBackup();
                setTimeout(showConflictDialog, 800);
            }
        });
    }

    function downloadLocalBackup() {
        const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'AgendaGuru_cadangan_' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    }

    function handleSessionExpired() {
        setToken('');
        showAuthScreen(true);
        Swal.fire({ icon: 'info', title: 'Sesi berakhir', text: 'Silakan masuk kembali. Perubahan yang belum terkirim tetap tersimpan di perangkat ini dan akan dikirim setelah Anda masuk.' });
    }

    // Peringatkan user jika masih ada data yang belum tersimpan ke server saat menutup halaman.
    window.addEventListener('beforeunload', (e) => {
        if (pendingSyncCount > 0 || conflictPending || (IS_GAS && isDirty())) {
            e.preventDefault();
            e.returnValue = '';
        }
    });

    // Ambil ulang data langsung dari Spreadsheet dan TIMPA data di perangkat ini.
    function forceRefreshFromServer() {
        if (!IS_GAS) { return Swal.fire('Info', 'Fitur ini hanya berjalan saat aplikasi diakses melalui Google Apps Script.', 'info'); }
        Swal.fire({ title: 'Menyegarkan data...', text: 'Mengambil data terbaru dari Spreadsheet.', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        google.script.run
            .withSuccessHandler(async res => {
                if (res && res.authError) { Swal.close(); handleSessionExpired(); return; }
                if (res && res.config) {
                    delete res._license;
                    db = res;
                    setDirty(false); conflictPending = false;
                    await persistLocal();
                    try { closeModal('modalProfile'); } catch (e) { }
                    Swal.fire('Berhasil', 'Data terbaru dari Spreadsheet berhasil dimuat.', 'success').then(() => location.reload());
                } else {
                    Swal.fire('Gagal', 'Tidak bisa mengambil data dari server.', 'error');
                }
            })
            .withFailureHandler(err => agTampilGagalServer(err))
            .getAllData(getToken());
    }

    async function getLocalFallbackDb() {
        let localDataStr = null;
        try {
            if (typeof localforage !== 'undefined' && localforage) {
                localDataStr = await localforage.getItem(MASTER_DB_ID);
            }
        } catch (e) {
            console.warn("localforage tidak dapat diakses:", e);
        }
        if (!localDataStr) {
            try {
                localDataStr = localStorage.getItem(MASTER_DB_ID);
            } catch (e) {
                console.warn("localStorage tidak dapat diakses:", e);
            }
        }
        try {
            return localDataStr ? JSON.parse(localDataStr) : null;
        } catch (e) {
            return null;
        }
    }

    // Data dari server diterima (setelah buka aplikasi atau login).
    // Jika perangkat ini masih punya perubahan yang belum terkirim, jangan dibuang:
    // - server belum berubah sejak itu  -> pakai data perangkat ini lalu kirim;
    // - server sudah berubah            -> tampilkan pilihan (bentrok).
    async function applyServerData(res) {
        isOfflineMode = false;
        const lic = res ? res._license : null;
        if (res) delete res._license; // bukan bagian dari data guru
        if (!(await licenseGate(lic, false))) return;
        const localDb = isDirty() ? await getLocalFallbackDb() : null;
        if (localDb && localDb.config) {
            processLoadedData(localDb);
            if (Number(localDb.config._rev || 0) === Number((res.config && res.config._rev) || 0)) {
                localChangeSeq++;
                queueServerSave(false);
            } else {
                conflictPending = true;
                updateSyncIndicator();
                showConflictDialog();
            }
            return;
        }
        db = res;
        await persistLocal();
        processLoadedData(res);
    }

    async function useOfflineCache(err) {
        console.error("Gagal mengambil data dari server, memakai cache lokal:", err);
        const localDb = await getLocalFallbackDb();
        if (getToken() && localDb && localDb.config && localDb.config.registeredEmail) {
            if (!(await licenseGate(null, true))) return;
            isOfflineMode = true;
            processLoadedData(localDb);
            updateSyncIndicator();
        } else {
            showAuthScreen(true);
            if (err === 'timeout') Swal.fire('Server lambat merespons', 'Apps Script belum membalas setelah 20 detik. Periksa internet, lalu muat ulang halaman. Jika terus terjadi, buka menu AgendaGuru → Cek Pemasangan & Alamat Aplikasi di Spreadsheet Anda.', 'warning');
            else agTampilGagalServer(err);
        }
    }

    function showAuthScreen(registered) {
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.display = 'none';
        document.getElementById('app-view').style.display = 'none';
        document.getElementById('login-view').style.display = 'block';
        document.getElementById('form-login').style.display = registered ? 'block' : 'none';
        document.getElementById('form-register').style.display = registered ? 'none' : 'block';
    }

    // --- Initial Load Logic ---
    // Mode GAS: data hanya diambil dari server dengan token sesi yang valid.
    // Cache lokal hanya dipakai jika perangkat offline (dan pernah login di perangkat ini).
    async function initAgendaGuru() {
        if (window._agendaGuruHasInitialized) return;
        window._agendaGuruHasInitialized = true;

        let initDone = false;
        const finish = fn => { if (initDone) return; initDone = true; fn(); };

        // Safety timeout — jangan biarkan loading overlay menggantung jika ada kendala
        setTimeout(() => {
            let loadingEl = document.getElementById('loading-overlay');
            if (!loadingEl || loadingEl.style.display === 'none') return;
            if (IS_GAS) {
                finish(() => { if (getToken()) useOfflineCache('timeout'); else showAuthScreen(true); });
                return;
            }
            loadingEl.style.display = 'none';
            let isLogged = false;
            try { isLogged = localStorage.getItem('agendaGuru_isLogged') === 'true'; } catch (e) { }
            if (isLogged) {
                showApp();
            } else {
                let lv = document.getElementById('login-view');
                if (lv) lv.style.display = 'block';
            }
        }, IS_GAS ? 20000 : 3000);

        try {
            let topbarDate = document.getElementById('topbar-date');
            if (topbarDate) {
                topbarDate.innerText = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
            }
        } catch (e) { }

        let loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) loadingOverlay.style.display = 'flex';

        if (IS_GAS) {
            const token = getToken();
            if (!token) {
                google.script.run
                    .withSuccessHandler(st => finish(() => showAuthScreen(!!(st && st.registered))))
                    .withFailureHandler(err => finish(() => {
                        showAuthScreen(true);
                        const d = agDiagnosaKoneksi(err);
                        Swal.fire({
                            icon: d.jenis === 'offline' ? 'info' : 'warning', title: d.judul, html: d.html, width: 560, confirmButtonText: 'Mengerti',
                            footer: typeof agendaGuruShowConnect === 'function' && !window.AGENDA_NATIVE_GAS ? '<a href="javascript:void(0)" onclick="Swal.close();agendaGuruShowConnect()">Ganti alamat Apps Script</a>' : undefined
                        });
                    }))
                    .getAuthStatus();
                return;
            }
            google.script.run
                .withSuccessHandler(res => finish(() => {
                    if (res && res.authError) { setToken(''); showAuthScreen(!!res.registered); return; }
                    applyServerData(res);
                }))
                .withFailureHandler(err => finish(() => useOfflineCache(err)))
                .getAllData(token);
        } else {
            // Simulation Mode (Canvas / Browser Local) — tidak ada server GAS untuk dihubungi
            if (window.AGENDA_DEMO) { await muatDataDemo(); return; }
            try {
                const localDb = await getLocalFallbackDb();
                if (localDb && localDb.config && localDb.config.registeredEmail) {
                    processLoadedData(localDb);
                } else {
                    const dummyDB = {
                        config: { registeredEmail: "guru@sekolah.id", registeredPassword: "123", userName: "Ahmad Guru, M.Pd.", userSchool: "SDN 1 Dummy" },
                        classes: [{ ClassID: "C1", ClassName: "Kelas 5A" }, { ClassID: "C2", ClassName: "Kelas 5B" }],
                        students: [
                            { StudentID: "S1", ClassID: "C1", StudentName: "Andi Saputra", ParentPhone: "08123456789" },
                            { StudentID: "S2", ClassID: "C1", StudentName: "Budi Santoso", ParentPhone: "08129876543" },
                            { StudentID: "S3", ClassID: "C1", StudentName: "Citra Kirana", ParentPhone: "08120000111" }
                        ],
                        subjects: ["Matematika", "IPA", "Bahasa Indonesia"],
                        attendance: [], grades: [], koku: [], journal: [], schedule: [], poin: []
                    };
                    let dummyStr = JSON.stringify(dummyDB);
                    try { if (typeof localforage !== 'undefined') await localforage.setItem(MASTER_DB_ID, dummyStr); } catch (e) { }
                    try { localStorage.setItem(MASTER_DB_ID, dummyStr); } catch (e) { }
                    processLoadedData(dummyDB);
                }
            } catch (err) {
                console.error("Simulation mode error:", err);
                processLoadedData(null);
            }
        }
    }

    // --- Mode Demo (halaman coba gratis untuk calon pembeli) ---
    // Tidak ada server: data contoh dibuat di browser, perubahan hanya tersimpan di browser pengunjung.
    const DEMO_VERSI = 'demo-1';
    function buatDbDemo() {
        const d = buatDataContoh_();
        return {
            classes: d.classes, students: d.students, attendance: d.attendance, grades: d.grades, koku: d.koku, ekskul: d.ekskul,
            journal: d.journal, schedule: d.schedule, poin: d.poin, raporNotes: d.raporNotes, nilaiAkhir: d.nilaiAkhir, subjects: d.subjects, jadwalGuru: [],
            tpBank: JSON.parse(JSON.stringify(DEFAULT_TP_BANK)),
            config: Object.assign({}, d.config, {
                registeredEmail: 'demo@agendaguru.id', userName: 'Guru Demo, S.Pd.', demoVersi: DEMO_VERSI, demoTapel: d.tapel, formatRapor: 'panduan', jenjang: 'SD'
            })
        };
    }
    async function muatDataDemo() {
        let data = null;
        try { data = await getLocalFallbackDb(); } catch (e) { }
        // Buat ulang data contoh jika belum ada, versi berubah, atau tahun pelajaran sudah berganti
        if (!data || !data.config || data.config.demoVersi !== DEMO_VERSI || data.config.demoTapel !== getDefaultTapel()) {
            data = buatDbDemo();
            try { setActiveTapel(getDefaultTapel()); } catch (e) { }
            const s = JSON.stringify(data);
            try { if (typeof localforage !== 'undefined') await localforage.setItem(MASTER_DB_ID, s); } catch (e) { }
            try { localStorage.setItem(MASTER_DB_ID, s); } catch (e) { }
        }
        try { localStorage.setItem('agendaGuru_isLogged', 'true'); } catch (e) { }
        processLoadedData(data);
    }
    async function aturUlangDemo(tanya) {
        if (tanya !== false) {
            const r = await Swal.fire({ icon: 'question', title: 'Atur ulang data demo?', text: 'Semua perubahan yang Anda buat di demo ini akan dihapus dan data contoh dikembalikan.', showCancelButton: true, confirmButtonText: 'Ya, atur ulang', cancelButtonText: 'Batal' });
            if (!r.isConfirmed) return;
        }
        try { if (typeof localforage !== 'undefined') await localforage.removeItem(MASTER_DB_ID); } catch (e) { }
        try { localStorage.removeItem(MASTER_DB_ID); } catch (e) { }
        location.reload();
    }
    function tampilkanBannerDemo() {
        if (!window.AGENDA_DEMO || document.getElementById('demo-banner')) return;
        const wa = 'https://wa.me/6285788408882?text=' + encodeURIComponent('Halo, saya sudah mencoba demo AgendaGuru dan ingin membeli.');
        const b = document.createElement('div');
        b.id = 'demo-banner';
        b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Informasi mode demo');
        b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:1040;background:#172B4D;color:#fff;padding:8px 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;font:600 13px "Plus Jakarta Sans",system-ui,sans-serif;box-shadow:0 -4px 14px rgba(0,0,0,.18)';
        b.innerHTML = '<span><i class="bi bi-eye"></i> <b style="color:#5EEAD4">MODE DEMO</b> &middot; Data contoh &middot; perubahan hanya tersimpan di browser ini</span>' +
            '<button type="button" class="btn btn-sm btn-outline-light py-0" onclick="aturUlangDemo()"><i class="bi bi-arrow-counterclockwise"></i> Atur Ulang</button>' +
            '<a class="btn btn-sm py-0" style="background:#25D366;color:#fff" target="_blank" rel="noopener" href="' + wa + '"><i class="bi bi-whatsapp"></i> Beli Sekarang</a>';
        document.body.appendChild(b);
        document.body.style.paddingBottom = (b.offsetHeight + 8) + 'px';
        const sb = document.getElementById('sidebar-menu'); // agar kredit di bawah menu tidak tertutup banner
        if (sb) sb.style.paddingBottom = (b.offsetHeight + 30) + 'px';
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAgendaGuru);
    } else {
        initAgendaGuru();
    }

    function processLoadedData(res) {
        document.getElementById('loading-overlay').style.display = 'none';
        if (res && res.config && res.config.registeredEmail) {
            db = res;
            db.config = db.config || {};
            db.subjects = db.subjects || [];
            if (!db.attendance) db.attendance = [];
            if (!db.grades) db.grades = [];
            if (!db.schedule) db.schedule = [];
            if (!db.poin) db.poin = [];
            if (!db.ekskul) db.ekskul = [];
            if (!db.raporNotes) db.raporNotes = [];
            if (!db.nilaiAkhir) db.nilaiAkhir = []; // hasil Pengolah Nilai
            if (!db.jadwalGuru) db.jadwalGuru = []; // guru pengampu per jadwal (sheet X_jadwalGuru)
            if (!Array.isArray(db.bankSoal)) db.bankSoal = [];   // Bank Soal (sheet X_bankSoal)
            if (!Array.isArray(db.paketSoal)) db.paketSoal = []; // Paket Soal (sheet X_paketSoal)
            if (window.AGENDA_DEMO && !db.config.bsContohDemo) bsIsiContohDemo();
            if (db.config && !db.config.formatRapor) db.config.formatRapor = ((db.students || []).length || (db.grades || []).length) ? 'lama' : 'panduan';
            if (!db.students) db.students = [];

            // Pastikan atribut identitas siswa selalu terdefinisi dengan aman (dan bertipe teks)
            db.students.forEach(s => {
                s.StudentName = s.StudentName !== undefined && s.StudentName !== null ? String(s.StudentName) : '';
                s.NIS = s.NIS !== undefined && s.NIS !== null ? String(s.NIS) : '';
                s.NISN = s.NISN !== undefined && s.NISN !== null ? String(s.NISN) : '';
                s.TempatLahir = s.TempatLahir || '';
                s.TanggalLahir = s.TanggalLahir || '';
                s.JenisKelamin = s.JenisKelamin || 'L';
                s.Agama = s.Agama || 'Islam';
                s.Alamat = s.Alamat || '';
                s.NamaAyah = s.NamaAyah || '';
                s.NamaIbu = s.NamaIbu || '';
                s.NamaWali = s.NamaWali || '';
                s.ParentPhone = s.ParentPhone ? String(s.ParentPhone) : '';
            });

            tpBankNormalisasi();

            serverRev = Number(db.config._rev) || 0;
            const migrated = migrateTapelFields() | bersihkanDataContohRapor();

            let isLogged = IS_GAS; // mode GAS: data hanya sampai ke sini jika token sesi valid
            if (!IS_GAS) { try { isLogged = localStorage.getItem('agendaGuru_isLogged') === 'true'; } catch (e) { } }
            if (isLogged) {
                showApp();
            } else {
                document.getElementById('login-view').style.display = 'block';
                document.getElementById('form-login').style.display = 'block';
                document.getElementById('form-register').style.display = 'none';
            }
            if (migrated) syncDB();
        } else {
            db = { classes: [], students: [], attendance: [], grades: [], koku: [], ekskul: [], journal: [], schedule: [], poin: [], subjects: [], tpBank: JSON.parse(JSON.stringify(DEFAULT_TP_BANK)), raporNotes: [], config: {} };
            document.getElementById('login-view').style.display = 'block';
            document.getElementById('form-login').style.display = 'none';
            document.getElementById('form-register').style.display = 'block';
        }
    }

    // --- Auth Logic ---
    function handleAuth(e, mode) {
        e.preventDefault();
        if (IS_GAS) return handleAuthServer(mode);

        // Mode simulasi/demo lokal (tanpa server)
        if (mode === 'login') {
            let email = document.getElementById('loginUser').value.trim();
            let pass = document.getElementById('loginPass').value;
            if (!db.config.registeredEmail) return Swal.fire('Akses Ditolak', 'Belum ada akun terdaftar.', 'warning');
            if (email !== db.config.registeredEmail || pass !== db.config.registeredPassword) return Swal.fire('Gagal Masuk', 'Email atau Password salah.', 'error');
            localStorage.setItem('agendaGuru_isLogged', 'true');
            showApp();
        } else if (mode === 'register') {
            let name = document.getElementById('regName').value.trim();
            let email = document.getElementById('regEmail').value.trim();
            let pass = document.getElementById('regPass').value;
            if (db.config.registeredEmail) return Swal.fire('Pendaftaran Ditolak', 'Aplikasi ini sudah memiliki pengguna.', 'error');

            db.config.registeredEmail = email; db.config.registeredPassword = pass; db.config.userName = name; db.config.userSchool = "Sekolah Saya";
            const waLokal = normalWa((document.getElementById('regWa') || {}).value); if (waLokal) db.config.waGuru = waLokal;
            syncDB(); localStorage.setItem('agendaGuru_isLogged', 'true');
            Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Akun berhasil dibuat!', timer: 1500, showConfirmButton: false });
            showApp();
        }
    }

    // Login/daftar di mode GAS: password dicek di server, browser hanya menerima token sesi.
    function setAuthBusy(busy) {
        document.querySelectorAll('#form-login button[type=submit], #form-register button[type=submit]').forEach(b => { b.disabled = busy; });
    }
    function handleAuthServer(mode) {
        const onResult = res => {
            setAuthBusy(false);
            if (!res || !res.ok) {
                if (res && res.notRegistered) toggleAuthMode('register');
                return Swal.fire(mode === 'login' ? 'Gagal Masuk' : 'Pendaftaran Gagal', (res && res.message) || 'Terjadi kesalahan.', 'error');
            }
            setToken(res.token);
            ['loginPass', 'regPass'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
            applyServerData(res.data);
            if (mode === 'register') Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Akun berhasil dibuat!', timer: 1500, showConfirmButton: false });
        };
        const onFail = err => {
            setAuthBusy(false);
            agTampilGagalServer(err);
        };
        setAuthBusy(true);
        if (mode === 'login') {
            const email = document.getElementById('loginUser').value.trim();
            const pass = document.getElementById('loginPass').value;
            google.script.run.withSuccessHandler(onResult).withFailureHandler(onFail).loginAccount(email, pass);
        } else {
            const name = document.getElementById('regName').value.trim();
            const email = document.getElementById('regEmail').value.trim();
            const pass = document.getElementById('regPass').value;
            if (pass.length < 6) { setAuthBusy(false); return Swal.fire('Password Terlalu Pendek', 'Password minimal 6 karakter.', 'warning'); }
            const lisensiEl = document.getElementById('regLicense');
            const licenseKey = normalizeLicenseKey(lisensiEl ? lisensiEl.value : '');
            if (!LICENSE_KEY_RE.test(licenseKey)) { setAuthBusy(false); return Swal.fire('Kode Lisensi', 'Masukkan kode lisensi dari penjual (format AG-XXXX-XXXX-XXXX).', 'warning'); }
            const waEl = document.getElementById('regWa');
            const waDaftar = normalWa(waEl ? waEl.value : '');
            if (waEl && !waDaftar) { setAuthBusy(false); return Swal.fire('Nomor WhatsApp', 'Masukkan nomor WhatsApp yang aktif, contoh: 0812-3456-7890.', 'warning'); }
            try { if (waDaftar) localStorage.setItem(WA_DAFTAR_KEY, waDaftar); } catch (e) { }
            google.script.run.withSuccessHandler(onResult).withFailureHandler(onFail).registerAccount(name, email, pass, licenseKey);
        }
    }

    // --- Tombol mata: tampilkan / sembunyikan password ---
    function pasangTombolMata(akar) {
        (akar || document).querySelectorAll('input[type="password"]:not([data-mata])').forEach(inp => {
            inp.setAttribute('data-mata', '1');
            // Kolom di dialog: pertahankan lebar asli agar sejajar dengan kolom lain
            if (inp.classList.contains('swal2-input') && inp.offsetWidth) inp.style.width = inp.offsetWidth + 'px';
            const bungkus = document.createElement('div');
            bungkus.className = 'mata-bungkus' + (inp.classList.contains('swal2-input') ? ' mata-swal' : '');
            inp.parentNode.insertBefore(bungkus, inp);
            bungkus.appendChild(inp);
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'mata-tombol';
            b.setAttribute('aria-label', 'Tampilkan password');
            b.title = 'Tampilkan password';
            b.innerHTML = '<i class="bi bi-eye"></i>';
            b.addEventListener('click', () => {
                const lihat = inp.type === 'password';
                inp.type = lihat ? 'text' : 'password';
                b.innerHTML = '<i class="bi bi-eye' + (lihat ? '-slash' : '') + '"></i>';
                b.title = lihat ? 'Sembunyikan password' : 'Tampilkan password';
                b.setAttribute('aria-label', b.title);
                inp.focus();
            });
            bungkus.appendChild(b);
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => pasangTombolMata());
    else setTimeout(() => pasangTombolMata(), 0);

    // --- Lupa password (Code.gs v4) ---
    // Kode 6 angka dikirim ke email akun terdaftar, lalu guru membuat password baru dan langsung masuk.
    const VERSI_LUPA_PASSWORD = 4;
    const WA_BANTUAN = 'https://wa.me/6285788408882?text=' + encodeURIComponent('Halo, saya lupa password AgendaGuru dan butuh bantuan.');
    function serverJanji(fn, args) {
        return new Promise((ok, gagal) => google.script.run.withSuccessHandler(ok).withFailureHandler(gagal)[fn](...(args || [])));
    }
    const pesanGagalServer = err => { const d = agDiagnosaKoneksi(err); return d.judul + (d.jenis === 'offline' ? '.' : '. Di Spreadsheet, buka menu AgendaGuru → Cek Pemasangan & Alamat Aplikasi untuk memperbaikinya.'); };
    const CARA_LEWAT_SPREADSHEET = '<div class="small text-start mt-3 p-2 rounded" style="background:#F5F7FA;line-height:1.5">' +
        '<b>Tidak menerima email?</b> Buka Google Spreadsheet AgendaGuru Anda, lalu klik menu <b>AgendaGuru → Atur Ulang Password Login</b>.</div>';

    async function lupaPassword() {
        if (!IS_GAS) {
            return Swal.fire({ icon: 'info', title: 'Lupa Password', html: 'Di aplikasi asli, guru cukup meminta <b>kode 6 angka</b> yang dikirim ke email terdaftar, lalu membuat password baru. Data tidak terhapus.' });
        }
        const info = window.AGENDA_SERVER_INFO;
        if (info && Number(info.apiVersion || 0) < VERSI_LUPA_PASSWORD) {
            const r = await Swal.fire({
                icon: 'info', title: 'Perbarui Code.gs Dulu',
                html: 'Fitur lupa password memerlukan Code.gs terbaru. <a href="' + LINK_PANDUAN_UPDATE + '" target="_blank" rel="noopener">Lihat cara memperbarui</a> (data tetap aman), atau hubungi kami lewat WhatsApp.',
                showCancelButton: true, confirmButtonText: '<i class="bi bi-whatsapp"></i> Hubungi WhatsApp', cancelButtonText: 'Tutup'
            });
            if (r.isConfirmed) window.open(WA_BANTUAN, '_blank', 'noopener');
            return;
        }
        const r = await Swal.fire({
            icon: 'question', title: 'Lupa Password?',
            html: '<p class="mb-0">Kami akan mengirim <b>kode 6 angka</b> ke email yang terdaftar di aplikasi ini. Data Anda tidak akan terhapus.</p>' + CARA_LEWAT_SPREADSHEET,
            showCancelButton: true, confirmButtonText: 'Kirim Kode ke Email', cancelButtonText: 'Batal',
            showLoaderOnConfirm: true, allowOutsideClick: () => !Swal.isLoading(),
            preConfirm: () => serverJanji('mintaKodeResetPassword').then(res => {
                if (res && res.ok) return res;
                if (res && res.notRegistered) { Swal.close(); toggleAuthMode('register'); return false; }
                Swal.showValidationMessage((res && res.message) || 'Kode gagal dikirim.');
                return false;
            }, err => { Swal.showValidationMessage(pesanGagalServer(err)); return false; })
        });
        if (r.isConfirmed && r.value) formKodeResetPassword(r.value);
    }

    async function formKodeResetPassword(kirim) {
        const r = await Swal.fire({
            title: 'Buat Password Baru',
            html: `<p class="small text-muted mb-1">Kode dikirim ke <b>${escapeHtml(kirim.email || 'email terdaftar')}</b>. Berlaku ${Number(kirim.menit) || 15} menit. Cek juga folder <b>Spam</b>.</p>
                <input id="rp-kode" class="swal2-input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="Kode 6 angka">
                <input id="rp-pass" type="password" class="swal2-input" autocomplete="new-password" placeholder="Password baru (min. 6 karakter)">
                <input id="rp-pass2" type="password" class="swal2-input" autocomplete="new-password" placeholder="Ulangi password baru">
                <div class="mt-2"><button type="button" id="rp-ulang" class="btn btn-link btn-sm text-decoration-none">Kirim ulang kode</button></div>`,
            showCancelButton: true, confirmButtonText: 'Simpan &amp; Masuk', cancelButtonText: 'Batal',
            showLoaderOnConfirm: true, allowOutsideClick: false,
            didOpen: () => {
                pasangTombolMata(Swal.getHtmlContainer());
                const kode = document.getElementById('rp-kode');
                kode.addEventListener('input', () => { kode.value = kode.value.replace(/\D/g, '').slice(0, 6); });
                kode.focus();
                const ulang = document.getElementById('rp-ulang');
                ulang.addEventListener('click', () => {
                    ulang.disabled = true; ulang.textContent = 'Mengirim...';
                    serverJanji('mintaKodeResetPassword').then(res => {
                        Swal.resetValidationMessage();
                        if (res && res.ok) ulang.textContent = 'Kode baru sudah dikirim';
                        else { Swal.showValidationMessage((res && res.message) || 'Kode gagal dikirim.'); ulang.textContent = 'Kirim ulang kode'; }
                        setTimeout(() => { ulang.disabled = false; ulang.textContent = 'Kirim ulang kode'; }, 60000);
                    }, err => { Swal.showValidationMessage(pesanGagalServer(err)); ulang.disabled = false; ulang.textContent = 'Kirim ulang kode'; });
                });
            },
            preConfirm: () => {
                const kode = document.getElementById('rp-kode').value.trim();
                const p1 = document.getElementById('rp-pass').value, p2 = document.getElementById('rp-pass2').value;
                if (!/^\d{6}$/.test(kode)) return Swal.showValidationMessage('Masukkan kode 6 angka dari email.'), false;
                if (p1.length < 6) return Swal.showValidationMessage('Password baru minimal 6 karakter.'), false;
                if (p1 !== p2) return Swal.showValidationMessage('Kedua password baru tidak sama.'), false;
                return serverJanji('resetPasswordDenganKode', [kode, p1]).then(res => {
                    if (res && res.ok) return res;
                    Swal.showValidationMessage((res && res.message) || 'Password gagal diganti.');
                    return false;
                }, err => { Swal.showValidationMessage(pesanGagalServer(err)); return false; });
            }
        });
        if (!r.isConfirmed || !r.value) return;
        setToken(r.value.token);
        ['loginPass', 'regPass'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        await applyServerData(r.value.data);
        Swal.fire({ icon: 'success', title: 'Password Berhasil Diganti', text: 'Anda sudah masuk. Gunakan password baru saat login berikutnya.', timer: 2500, showConfirmButton: false });
    }

    // Ganti password (mode GAS) dari menu profil
    async function changePasswordPrompt() {
        if (!IS_GAS) return Swal.fire('Info', 'Fitur ini hanya berjalan saat aplikasi diakses melalui Google Apps Script.', 'info');
        const r = await Swal.fire({
            title: 'Ganti Password',
            html: '<input type="password" id="cp-old" class="swal2-input" placeholder="Password lama">' +
                '<input type="password" id="cp-new" class="swal2-input" placeholder="Password baru (min. 6 karakter)">' +
                '<input type="password" id="cp-new2" class="swal2-input" placeholder="Ulangi password baru">',
            showCancelButton: true, confirmButtonText: 'Simpan', cancelButtonText: 'Batal', focusConfirm: false,
            didOpen: () => pasangTombolMata(Swal.getHtmlContainer()),
            preConfirm: () => {
                const o = document.getElementById('cp-old').value, n = document.getElementById('cp-new').value, n2 = document.getElementById('cp-new2').value;
                if (!o || !n) { Swal.showValidationMessage('Semua kolom wajib diisi'); return false; }
                if (n.length < 6) { Swal.showValidationMessage('Password baru minimal 6 karakter'); return false; }
                if (n !== n2) { Swal.showValidationMessage('Ulangan password baru tidak sama'); return false; }
                return { o, n };
            }
        });
        if (!r.isConfirmed) return;
        Swal.fire({ title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        google.script.run
            .withSuccessHandler(res => {
                if (res && res.authError) return handleSessionExpired();
                if (res && res.ok) Swal.fire('Berhasil', 'Password berhasil diganti.', 'success');
                else Swal.fire('Gagal', (res && res.message) || 'Password gagal diganti.', 'error');
            })
            .withFailureHandler(err => agTampilGagalServer(err))
            .changePassword(getToken(), r.value.o, r.value.n);
    }

    function showApp() {
        document.getElementById('login-view').style.display = 'none';
        document.getElementById('app-view').style.display = 'block';
        populateTapelSelect();
        populateClassSelects();
        populateMapelSelects();
        updateProfileUI();
        switchView('beranda');
        aturMenuPasangAplikasi();
        if (window.AGENDA_DEMO) tampilkanBannerDemo();
        else {
            setTimeout(() => cekPembaruanCodeGs(0), 1000); // pembaruan penting didahulukan dari ajakan instal
            setTimeout(() => prosesWaGuru(0), 9000); // nomor WA untuk kabar pembaruan (sekali, bisa ditunda)
            setTimeout(() => tawarkanInstalAplikasi(MINTA_INSTAL), MINTA_INSTAL ? 800 : 2500);
        }
        setTimeout(() => mulaiTurOtomatis(0), MINTA_INSTAL ? 2500 : 900); // tur pengguna baru; ajakan instal menunggu tur selesai
    }

    // --- Tur panduan untuk pengguna baru ---
    // Tampil otomatis sekali saat pertama masuk (belum ada kelas, atau di mode demo).
    // Bisa diulang kapan saja dari tombol (?) di bilah atas atau menu Profil.
    const TUR_KEY = 'agendaGuru_tur_v1';
    const turMenu = v => `#sidebar-menu a[onclick="switchView('${v}')"]`;
    const TUR_LANGKAH = [
        { judul: 'Selamat datang di AgendaGuru! 👋', isi: 'Tur singkat ini menunjukkan menu utama dan urutan memakainya. Hanya sekitar 1 menit.' },
        { el: turMenu('profil'), judul: 'Profil Sekolah & Guru', isi: 'Isi pertama kali: nama sekolah, kota, kepala sekolah, NIP, dan logo. Data ini otomatis tercetak di kop dan tanda tangan semua dokumen yang diunduh.' },
        { el: turMenu('kelas'), judul: 'Manajemen Kelas', isi: 'Buat kelas, lalu tambahkan siswa satu per satu atau impor sekaligus dari file Excel.' },
        { el: turMenu('jadwal'), judul: 'Jadwal Pelajaran', isi: 'Masukkan jadwal mengajar Anda per hari supaya mudah dilihat setiap pagi.' },
        { el: turMenu('absensi'), judul: 'Absensi Siswa', isi: 'Isi kehadiran setiap pertemuan. Kolom baru otomatis terisi H (Hadir), tinggal ubah siswa yang sakit, izin, atau alpa. Rekap bisa diunduh ke Excel atau dikirim ke WhatsApp orang tua.' },
        { el: turMenu('nilai'), judul: 'Data Nilai', isi: 'Masukkan nilai harian (PH), PTS, dan PAS. Hasilnya bisa diunduh dalam format Excel sekolah yang siap dicetak.' },
        { el: turMenu('jurnal'), judul: 'Jurnal Harian', isi: 'Catat materi dan kegiatan mengajar setiap hari sebagai jurnal guru.' },
        { el: turMenu('poin'), judul: 'Poin Siswa', isi: 'Catat prestasi dan pelanggaran siswa. Data poin ini juga dipakai untuk membuat catatan wali kelas di rapor secara otomatis.' },
        { el: turMenu('kokurikuler'), judul: 'Menu Pelengkap', isi: 'Nilai Kokurikuler, Nilai Ekstrakurikuler, Pengolah Nilai, dan Rekap Laporan melengkapi administrasi Anda di akhir semester.' },
        { el: turMenu('rapor'), judul: 'Cetak Rapor Siswa', isi: 'Rapor tersusun otomatis dari nilai, absensi, dan catatan. Atur fase dan tanggal rapor, lalu cetak langsung atau unduh PDF.' },
        { el: '#global-tapel', judul: 'Tahun Pelajaran', isi: 'Pilih tahun pelajaran yang aktif di sini. Absensi, nilai, dan rapor mengikuti pilihan ini.' },
        { el: '#btn-tur-panduan', judul: 'Ulangi Tur Kapan Saja', isi: 'Klik tombol ini untuk melihat tur lagi. Klik foto profil di sebelahnya untuk ganti password atau memasang aplikasi di HP dan laptop.' },
        { akhir: true, judul: 'Siap Digunakan! 🎉', isi: 'Mulailah dari <b>Profil Sekolah &amp; Guru</b>, lalu <b>Manajemen Kelas</b>. Selamat bekerja!' }
    ];
    let turIdx = -1, turSesudah = null, turTimer = null;

    function turAktif() { return turIdx >= 0; }
    function turSudahDilihat() { try { return !!localStorage.getItem(TUR_KEY); } catch (e) { return false; } }
    function perluTurOtomatis() { return !turSudahDilihat() && (!!window.AGENDA_DEMO || !(db.classes || []).length); }

    // Dipanggil sesudah aplikasi tampil; menunggu bila ada pemberitahuan lain yang sedang terbuka.
    function mulaiTurOtomatis(percobaan) {
        if (!perluTurOtomatis() || turAktif()) return;
        const sibuk = (typeof Swal !== 'undefined' && Swal.isVisible()) || document.querySelector('.modal.show');
        if (sibuk) { if ((percobaan || 0) < 20) setTimeout(() => mulaiTurOtomatis((percobaan || 0) + 1), 2000); return; }
        mulaiTur();
    }

    function mulaiTur() {
        if (turAktif()) return;
        if (typeof Swal !== 'undefined' && Swal.isVisible()) Swal.close();
        document.querySelectorAll('.modal.show').forEach(m => { const x = window.bootstrap && bootstrap.Modal.getInstance(m); if (x) x.hide(); });
        const buat = (id) => { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); return d; };
        buat('tur-lapis');
        buat('tur-sorot');
        const k = buat('tur-kartu');
        k.setAttribute('role', 'dialog'); k.setAttribute('aria-live', 'polite');
        turIdx = 0;
        window.addEventListener('resize', posisiTur);
        document.addEventListener('scroll', posisiTur, true); // menu samping bergulir halus
        document.addEventListener('keydown', tombolTur);
        tampilkanLangkahTur();
    }

    function tombolTur(e) {
        if (!turAktif()) return;
        if (e.key === 'Escape') akhiriTur();
        else if (e.key === 'ArrowRight') langkahTur(1);
        else if (e.key === 'ArrowLeft') langkahTur(-1);
    }

    function langkahTur(arah) {
        const n = turIdx + arah;
        if (n < 0) return;
        if (n >= TUR_LANGKAH.length) return akhiriTur();
        turIdx = n; tampilkanLangkahTur();
    }

    function tampilkanLangkahTur() {
        const L = TUR_LANGKAH[turIdx], total = TUR_LANGKAH.length;
        const k = document.getElementById('tur-kartu');
        if (!k) return;
        // Di HP/tablet menu samping tersembunyi: buka saat langkah menyorot menu
        const kecil = window.innerWidth < 992, sb = document.getElementById('sidebar-menu');
        let tunggu = 0;
        if (kecil && sb) {
            const diMenu = !!(L.el && L.el.indexOf('#sidebar-menu') === 0);
            if (diMenu !== sb.classList.contains('show')) tunggu = 330;
            sb.classList.toggle('show', diMenu);
            document.getElementById('sidebar-overlay')?.classList.remove('show');
        }
        const kurang = (L.akhir && typeof profilKurang === 'function') ? profilKurang().length > 0 : false;
        const titik = TUR_LANGKAH.map((_, i) => `<span class="${i === turIdx ? 'aktif' : ''}"></span>`).join('');
        const kiri = turIdx === 0
            ? '<button type="button" class="btn btn-link btn-sm text-muted px-0" onclick="akhiriTur()">Lewati tur</button>'
            : '<button type="button" class="btn btn-outline-secondary btn-sm" onclick="langkahTur(-1)">Kembali</button>';
        const kanan = (L.akhir && kurang)
            ? `<button type="button" class="btn btn-primary btn-sm" onclick="akhiriTur(); switchView('profil')">Isi Profil Sekolah</button>`
            : `<button type="button" class="btn btn-primary btn-sm" onclick="langkahTur(1)">${turIdx === 0 ? 'Mulai Tur' : (L.akhir ? 'Selesai' : 'Lanjut')}</button>`;
        k.innerHTML = `
            <div class="tur-kepala"><span>Langkah ${turIdx + 1} dari ${total}</span>
                <button type="button" class="tur-tutup" aria-label="Tutup tur" onclick="akhiriTur()">&times;</button></div>
            <h6>${L.judul}</h6>
            <p>${L.isi}</p>
            <div class="tur-titik">${titik}</div>
            <div class="tur-aksi">${kiri}${kanan}</div>`;
        k.style.visibility = 'hidden';
        clearTimeout(turTimer);
        turTimer = setTimeout(() => {
            const el = L.el && document.querySelector(L.el);
            if (el && el.scrollIntoView) el.scrollIntoView({ block: L.el.indexOf('#sidebar-menu') === 0 ? 'center' : 'nearest' });
            posisiTur();
            setTimeout(posisiTur, 450); // setelah guliran halus selesai
            k.style.visibility = 'visible';
            const b = k.querySelector('.tur-aksi .btn-primary'); if (b) b.focus({ preventScroll: true });
        }, tunggu);
    }

    function posisiTur() {
        if (!turAktif()) return;
        const L = TUR_LANGKAH[turIdx];
        const lapis = document.getElementById('tur-lapis'), sorot = document.getElementById('tur-sorot'), k = document.getElementById('tur-kartu');
        if (!lapis || !sorot || !k) return;
        const el = L.el && document.querySelector(L.el);
        const r = el && el.getBoundingClientRect();
        const ada = !!(r && r.width > 0 && r.height > 0);
        const W = window.innerWidth, H = window.innerHeight, p = 6, m = 12;
        lapis.classList.toggle('gelap', !ada);
        sorot.style.display = ada ? 'block' : 'none';
        if (ada) {
            sorot.style.left = (r.left - p) + 'px'; sorot.style.top = (r.top - p) + 'px';
            sorot.style.width = (r.width + p * 2) + 'px'; sorot.style.height = (r.height + p * 2) + 'px';
        }
        const kw = Math.min(340, W - m * 2);
        k.style.width = kw + 'px';
        const kh = k.offsetHeight;
        const batas = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
        let x, y;
        if (!ada) { x = (W - kw) / 2; y = Math.max(m, (H - kh) / 2); }
        else if (r.right + 16 + kw <= W - m) { x = r.right + 16; y = batas(r.top + r.height / 2 - kh / 2, m, H - kh - m); }
        else {
            x = batas(r.left + r.width / 2 - kw / 2, m, W - kw - m);
            if (r.bottom + 14 + kh <= H - m) y = r.bottom + 14;
            else if (r.top - 14 - kh >= m) y = r.top - 14 - kh;
            else y = H - kh - m;
        }
        k.style.left = x + 'px'; k.style.top = y + 'px';
    }

    function akhiriTur() {
        if (!turAktif()) return;
        turIdx = -1;
        clearTimeout(turTimer);
        ['tur-lapis', 'tur-sorot', 'tur-kartu'].forEach(id => document.getElementById(id)?.remove());
        window.removeEventListener('resize', posisiTur);
        document.removeEventListener('scroll', posisiTur, true);
        document.removeEventListener('keydown', tombolTur);
        if (window.innerWidth < 992) {
            document.getElementById('sidebar-menu')?.classList.remove('show');
            document.getElementById('sidebar-overlay')?.classList.remove('show');
        }
        try { localStorage.setItem(TUR_KEY, String(Date.now())); } catch (e) { }
        const f = turSesudah; turSesudah = null;
        if (f) setTimeout(f, 600);
    }

    // --- Pasang aplikasi (PWA) di HP, tablet, laptop ---
    // Aplikasi yang bisa dipasang ada di alamat frontend (GitHub Pages). Dari link /exec (di dalam
    // bingkai Google) tombol Instal browser tidak tersedia, jadi pengguna diarahkan ke halaman pemasangan
    // yang otomatis terhubung ke Apps Script miliknya.
    function perangkatApple() {
        const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
        return /iPad|iPhone|iPod|Macintosh/.test(ua);
    }
    // Perangkat Apple memakai kunci baru: status lama bisa salah tersimpan "terpasang" (lihat dibukaSebagaiAplikasi)
    const INSTALL_KEY = perangkatApple() ? 'agendaGuru_install_apple' : 'agendaGuru_install';
    let installPromptEvent = null;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPromptEvent = e; });
    window.addEventListener('appinstalled', () => { setInstallState('terpasang'); installPromptEvent = null; });

    function getInstallState() { try { return JSON.parse(localStorage.getItem(INSTALL_KEY) || '{}'); } catch (e) { return {}; } }
    function setInstallState(status) { try { localStorage.setItem(INSTALL_KEY, JSON.stringify({ status, at: Date.now() })); } catch (e) { } }

    function dibukaSebagaiAplikasi() {
        if (window.navigator.standalone === true) return true; // iPhone/iPad dari ikon Layar Utama
        // "fullscreen" tidak dipakai: browser layar penuh (mis. Mac/F11) bukan berarti aplikasi terpasang.
        // Di dalam bingkai Google (link /exec), Safari tidak bisa diandalkan, jadi diabaikan di perangkat Apple.
        const dalamBingkai = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
        if (perangkatApple() && dalamBingkai) return false;
        try {
            return ['standalone', 'minimal-ui', 'window-controls-overlay'].some(m => window.matchMedia('(display-mode: ' + m + ')').matches);
        } catch (e) { return false; }
    }

    function jenisPerangkat() {
        const ua = navigator.userAgent || '';
        if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
        if (/Android/i.test(ua)) return 'android';
        if (/Edg\//.test(ua)) return 'edge';
        if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Firefox|FxiOS|OPR\//.test(ua)) return 'mac-safari';
        return 'desktop';
    }

    function alamatPemasangan() {
        let base;
        try { base = new URL('./', document.baseURI).href; } catch (e) { base = './'; }
        const exec = (window.AGENDA_SERVER_INFO && window.AGENDA_SERVER_INFO.url) || '';
        const p = new URLSearchParams();
        if (/\/exec$/.test(exec)) p.set('api', exec);
        p.set('instal', '1');
        return base + '?' + p.toString();
    }

    function langkahInstal(jenis) {
        const chip = t => `<span style="display:inline-block;background:#EEF1F5;border:1px solid #DFE3EA;border-radius:6px;padding:0 7px;font-weight:700">${t}</span>`;
        if (jenis === 'ios') return { judul: 'iPhone / iPad (Safari)', langkah: [`Ketuk tombol Bagikan ${chip('<i class="bi bi-box-arrow-up"></i>')} (di bawah layar iPhone, atau di kanan atas iPad).`, `Gulir lalu pilih ${chip('Tambahkan ke Layar Utama')}.`, `Ketuk ${chip('Tambah')}. Ikon AgendaGuru muncul di layar utama.`, `<span class="text-muted">Memakai Chrome di iPhone? Ketuk ikon Bagikan di bilah alamat, lalu pilih yang sama.</span>`] };
        if (jenis === 'mac-safari') return { judul: 'MacBook / iMac (Safari)', langkah: [`Di bilah menu atas, klik ${chip('Arsip')} (File).`, `Pilih ${chip('Tambahkan ke Dock')} (Add to Dock), lalu klik ${chip('Tambah')}.`, `AgendaGuru muncul di Dock dan Launchpad.`, `<span class="text-muted">Menu ini ada di macOS Sonoma (Safari 17) ke atas. Versi lebih lama: buka dengan Google Chrome lalu ikuti langkah Chrome.</span>`] };
        if (jenis === 'android') return { judul: 'HP / Tablet Android (Chrome)', langkah: [`Ketuk menu ${chip('⋮')} di kanan atas.`, `Pilih ${chip('Instal aplikasi')} atau ${chip('Tambahkan ke layar utama')}.`, `Ketuk ${chip('Instal')}.`] };
        if (jenis === 'edge') return { judul: 'Laptop / Komputer (Edge)', langkah: [`Klik ikon instal ${chip('<i class="bi bi-plus-square"></i>')} di ujung kanan bilah alamat, atau menu ${chip('⋯')} → ${chip('Aplikasi')} → ${chip('Instal AgendaGuru')}.`, `Klik ${chip('Instal')}.`] };
        return { judul: 'Laptop / Komputer (Chrome)', langkah: [`Klik ikon instal ${chip('<i class="bi bi-download"></i>')} di ujung kanan bilah alamat, atau menu ${chip('⋮')} → ${chip('Transmisikan, simpan, dan bagikan')} → ${chip('Instal AgendaGuru')}.`, `Klik ${chip('Instal')}.`] };
    }

    // Menu "Pasang Aplikasi" di sidebar: selalu bisa dibuka (tidak bergantung pada pemberitahuan otomatis).
    function bukaMenuPasangAplikasi() {
        if (window.innerWidth < 992) {
            document.getElementById('sidebar-menu')?.classList.remove('show');
            document.getElementById('sidebar-overlay')?.classList.remove('show');
        }
        setTimeout(() => tawarkanInstalAplikasi(true), 150);
    }
    // Sembunyikan menu bila aplikasi sudah dibuka sebagai aplikasi terpasang
    function aturMenuPasangAplikasi() {
        const li = document.getElementById('menu-pasang-aplikasi');
        if (li && dibukaSebagaiAplikasi()) li.style.display = 'none';
    }

    // paksa=true: dibuka dari menu Profil atau halaman pemasangan (selalu tampil).
    function tawarkanInstalAplikasi(paksa) {
        if (typeof Swal === 'undefined') return;
        if (dibukaSebagaiAplikasi()) {
            if (paksa) Swal.fire('Sudah Terpasang', 'AgendaGuru sudah berjalan sebagai aplikasi di perangkat ini.', 'success');
            return;
        }
        if (!paksa) {
            const st = getInstallState();
            if (st.status === 'terpasang') return;
            if (st.status === 'nanti' && Date.now() - (st.at || 0) < 7 * 864e5) return;
        }
        if (!paksa && turAktif()) { turSesudah = () => tawarkanInstalAplikasi(paksa); return; }
        if (Swal.isVisible()) return setTimeout(() => tawarkanInstalAplikasi(paksa), 3000);

        const native = !!window.AGENDA_NATIVE_GAS;
        const jenis = jenisPerangkat();
        const info = langkahInstal(jenis);
        const daftar = l => '<ol style="text-align:left;margin:6px 0 0;padding-left:20px;line-height:1.9">' + l.map(x => `<li>${x}</li>`).join('') + '</ol>';
        const kotak = (x, ikon) => `<div style="background:#E6F6F6;border-radius:10px;padding:12px 14px;text-align:left"><b><i class="bi bi-${ikon}"></i> ${x.judul}</b>${daftar(x.langkah)}</div>`;
        const lain = ['android', 'ios', 'mac-safari', jenis === 'edge' ? 'edge' : 'desktop'].filter(j => j !== jenis);
        const caraLain = `<details style="text-align:left;margin-top:10px"><summary style="cursor:pointer;font-weight:600">Cara untuk perangkat lain</summary>${lain.map(j => { const x = langkahInstal(j); return `<div style="margin-top:8px"><b>${x.judul}</b>${daftar(x.langkah)}</div>`; }).join('')}</details>`;

        let isi;
        // Alamat /exec yang terbukti benar (Code.gs v5+). Tanpa itu aplikasi terpasang bisa memakai
        // alamat server yang salah dan gagal terhubung, jadi guru diminta menempel alamat dari bilah alamat.
        const execPasti = !!(window.AGENDA_SERVER_INFO && window.AGENDA_SERVER_INFO.urlPasti && /\/exec$/.test(window.AGENDA_SERVER_INFO.url || ''));
        const tombolInstal = () => `<a id="btn-buka-instal" href="${alamatPemasangan()}" target="_blank" rel="noopener" class="btn btn-primary w-100 mb-2"><i class="bi bi-download"></i> Buka Halaman Pemasangan</a>
                <div class="small text-muted text-start">Halaman baru akan terbuka. Masuk dengan email &amp; password Anda, lalu ikuti tombol <b>Instal</b> yang muncul.</div>`;
        if (native && !execPasti) {
            isi = `<p class="text-muted mb-3">Pasang AgendaGuru sebagai aplikasi agar bisa dibuka dari ikon di layar HP, tablet, atau laptop, layar penuh tanpa bilah alamat.</p>
                <div id="instal-alamat" class="text-start small" style="background:#F6F8FB;border-radius:10px;padding:12px 14px">
                    <b>Langkah sekali saja:</b> salin alamat halaman ini dari <b>bilah alamat browser</b> di bagian paling atas (berawalan <code>https://script.google.com/macros/s/</code> dan berakhiran <code>/exec</code>), lalu tempel di sini.
                    <input id="instal-url" class="form-control mt-2" placeholder="https://script.google.com/macros/s/.../exec" autocomplete="off">
                    <div id="instal-msg" class="mt-1" style="min-height:18px"></div>
                    <button type="button" id="btn-instal-cek" class="btn btn-primary w-100 mt-1">Lanjutkan</button>
                </div>`;
        } else if (native) {
            // Dari link /exec: buka halaman pemasangan (otomatis terhubung ke Apps Script ini)
            isi = `<p class="text-muted mb-3">Pasang AgendaGuru sebagai aplikasi agar bisa dibuka dari ikon di layar HP, tablet, atau laptop, layar penuh tanpa bilah alamat.</p>
                ${tombolInstal()}`;
        } else if (installPromptEvent) {
            isi = `<p class="text-muted mb-3">Pasang AgendaGuru agar bisa dibuka dari ikon di layar, layar penuh seperti aplikasi biasa.</p>
                <button type="button" id="btn-instal-asli" class="btn btn-primary w-100 mb-2"><i class="bi bi-download"></i> Instal Sekarang</button>`;
        } else {
            isi = `<p class="text-muted mb-2">Pasang AgendaGuru agar bisa dibuka dari ikon di layar, layar penuh seperti aplikasi biasa.</p>
                ${kotak(info, jenis === 'ios' || jenis === 'android' ? 'phone' : 'laptop')}${caraLain}`;
        }

        Swal.fire({
            title: 'Pasang Aplikasi AgendaGuru',
            imageUrl: 'icon-192.png', imageWidth: 72, imageHeight: 72, imageAlt: 'AgendaGuru',
            width: 540,
            html: isi,
            showConfirmButton: !native && !installPromptEvent,
            confirmButtonText: 'Sudah saya pasang',
            showCancelButton: true,
            cancelButtonText: 'Nanti saja',
            reverseButtons: true,
            didOpen: () => {
                const b = document.getElementById('btn-instal-asli');
                if (b) b.onclick = async () => {
                    const ev = installPromptEvent; if (!ev) return;
                    try {
                        ev.prompt();
                        const r = await ev.userChoice;
                        installPromptEvent = null;
                        if (r && r.outcome === 'accepted') { setInstallState('terpasang'); Swal.fire('Berhasil', 'AgendaGuru terpasang. Buka dari ikon di layar atau menu aplikasi.', 'success'); }
                    } catch (e) { }
                };
                const l = document.getElementById('btn-buka-instal');
                if (l) l.addEventListener('click', () => { setInstallState('nanti'); setTimeout(() => Swal.close(), 300); });
                const cek = document.getElementById('btn-instal-cek');
                if (cek) cek.onclick = () => {
                    const msg = document.getElementById('instal-msg');
                    const u = String(document.getElementById('instal-url').value || '').trim().replace(/[?#].*$/, '');
                    if (!/^https:\/\/script\.google\.com\/(a\/macros\/[^\/]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/.test(u)) {
                        msg.className = 'mt-1 text-danger'; msg.textContent = 'Alamat harus berawalan https://script.google.com/ dan berakhiran /exec.'; return;
                    }
                    cek.disabled = true; msg.className = 'mt-1 text-muted'; msg.textContent = 'Memeriksa alamat…';
                    const pakai = () => {
                        window.AGENDA_SERVER_INFO = Object.assign({}, window.AGENDA_SERVER_INFO, { url: u, urlPasti: true });
                        document.getElementById('instal-alamat').outerHTML = tombolInstal();
                        document.getElementById('btn-buka-instal').addEventListener('click', () => { setInstallState('nanti'); setTimeout(() => Swal.close(), 300); });
                    };
                    google.script.run
                        .withSuccessHandler(ok => {
                            if (ok) return pakai();
                            cek.disabled = false; msg.className = 'mt-1 text-danger';
                            msg.textContent = 'Alamat ini tidak membuka AgendaGuru milik Anda. Salin ulang dari bilah alamat browser.';
                        })
                        // Code.gs lama belum punya pemeriksa alamat: alamat dari bilah alamat dipakai apa adanya
                        .withFailureHandler(() => pakai())
                        .catatAlamatAplikasi(u);
                };
            }
        }).then(r => {
            if (r.isConfirmed) setInstallState('terpasang');
            else if (r.dismiss === Swal.DismissReason.cancel || r.dismiss === Swal.DismissReason.backdrop || r.dismiss === Swal.DismissReason.close || r.dismiss === Swal.DismissReason.esc) setInstallState('nanti');
        });
    }

    // --- Pemberitahuan pembaruan Code.gs ---
    // Saat merilis Code.gs baru: naikkan API_VERSION di Code.gs DAN angka di bawah ini, isi catatannya,
    // lalu push. Pembeli dengan Code.gs lebih lama mendapat pemberitahuan (aplikasi tetap bisa dipakai).
    const VERSI_CODEGS_TERBARU = 4;
    const CATATAN_PEMBARUAN = 'Pembaruan ini menambahkan fitur Lupa Password di halaman login dan pengamanan tambahan untuk data Anda.';
    const LINK_PANDUAN_UPDATE = 'https://agendaguru-id.vercel.app/#update';
    const UPDATE_NANTI_KEY = 'agendaGuru_updateNanti';

    function cekPembaruanCodeGs(percobaan) {
        if (!IS_GAS || window.AGENDA_DEMO || typeof Swal === 'undefined') return;
        const info = window.AGENDA_SERVER_INFO;
        if (!info) { if ((percobaan || 0) < 15) setTimeout(() => cekPembaruanCodeGs((percobaan || 0) + 1), 1000); return; } // tunggu info server
        const versi = Number(info.apiVersion || 0);
        if (versi >= VERSI_CODEGS_TERBARU) return;
        if (versi < Number(window.AGENDA_MIN_API_VERSION || 0)) return; // versi terlalu lama: sudah ada peringatan wajib dari api.js
        try {
            const n = JSON.parse(localStorage.getItem(UPDATE_NANTI_KEY) || '{}');
            if (n.versi === VERSI_CODEGS_TERBARU && Date.now() - (n.at || 0) < 3 * 864e5) return; // ditunda 3 hari
        } catch (e) { }
        if (Swal.isVisible() || turAktif()) return setTimeout(() => cekPembaruanCodeGs(percobaan), 4000);
        Swal.fire({
            icon: 'info',
            title: 'Pembaruan AgendaGuru Tersedia',
            html: `<p class="mb-2">${escapeHtml(CATATAN_PEMBARUAN)}</p>
                <div class="text-start small" style="background:#E6F6F6;border-radius:10px;padding:10px 12px">
                    <b>✅ Data Anda aman.</b> Memperbarui Code.gs tidak menghapus data siswa, nilai, absensi, maupun akun Anda. Waktunya sekitar 2 menit.
                </div>
                <div class="small text-muted mt-2">Versi Code.gs Anda: ${versi} &middot; Terbaru: ${VERSI_CODEGS_TERBARU}</div>`,
            showCancelButton: true,
            confirmButtonText: '<i class="bi bi-box-arrow-up-right"></i> Lihat Cara Memperbarui',
            cancelButtonText: 'Nanti saja',
            reverseButtons: true
        }).then(r => {
            if (r.isConfirmed) window.open(LINK_PANDUAN_UPDATE, '_blank', 'noopener');
            try { localStorage.setItem(UPDATE_NANTI_KEY, JSON.stringify({ versi: VERSI_CODEGS_TERBARU, at: Date.now() })); } catch (e) { }
        });
    }

    // --- Nomor WhatsApp guru: dicatat di Spreadsheet Lisensi penjual untuk kabar pembaruan ---
    // Dikirim langsung ke server lisensi bersama izin lisensi bertanda tangan (bukan lewat Code.gs),
    // jadi berlaku juga untuk pengguna Code.gs lama.
    const WA_LISENSI_URL = 'https://script.google.com/macros/s/AKfycbzXOjkGaErlPIyjOrQmAXE01O4XN9kDnGwVAvUdR6HTwguAGtdtzB-eFTNoNdpNca7qaQ/exec';
    const WA_DAFTAR_KEY = 'agendaGuru_waDaftar', WA_NANTI_KEY = 'agendaGuru_waNanti';

    function normalWa(v) {
        let d = String(v || '').replace(/\D/g, '');
        if (d.startsWith('0')) d = '62' + d.slice(1); else if (d.startsWith('8')) d = '62' + d;
        return /^62\d{8,13}$/.test(d) ? d : '';
    }
    function tampilNomorWa(wa) { wa = normalWa(wa); return wa ? '0' + wa.slice(2) : ''; }

    function kirimWaLisensi() {
        if (!IS_GAS || window.AGENDA_DEMO || !db || !db.config) return;
        const wa = normalWa(db.config.waGuru);
        if (!wa || db.config.waTerkirim === wa) return;
        let lic = null;
        try { lic = JSON.parse(localStorage.getItem(LICENSE_CACHE_KEY) || 'null'); } catch (e) { }
        if (!lic || !lic.payload || !lic.sig) return;
        fetch(WA_LISENSI_URL, {
            method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'kontak', payload: lic.payload, sig: lic.sig, wa: wa })
        }).then(r => r.json()).then(j => {
            if (j && j.ok) { db.config.waTerkirim = wa; syncDB(); }
        }).catch(() => { }); // gagal kirim: dicoba lagi saat aplikasi dibuka berikutnya
    }

    function prosesWaGuru(percobaan) {
        if (!IS_GAS || window.AGENDA_DEMO || !db || !db.config) return;
        let dariDaftar = '';
        try { dariDaftar = localStorage.getItem(WA_DAFTAR_KEY) || ''; } catch (e) { }
        if (dariDaftar) {
            try { localStorage.removeItem(WA_DAFTAR_KEY); } catch (e) { }
            if (!db.config.waGuru) { db.config.waGuru = dariDaftar; syncDB(); }
        }
        if (db.config.waGuru) return kirimWaLisensi();
        try { if (Date.now() - Number(localStorage.getItem(WA_NANTI_KEY) || 0) < 7 * 864e5) return; } catch (e) { } // ditunda 7 hari
        if (typeof Swal === 'undefined') return;
        if (Swal.isVisible() || turAktif()) { if ((percobaan || 0) < 24) setTimeout(() => prosesWaGuru((percobaan || 0) + 1), 5000); return; }
        mintaNomorWa();
    }

    function mintaNomorWa() {
        Swal.fire({
            title: 'Nomor WhatsApp Anda',
            html: '<p class="mb-0 small">Agar Anda mendapat kabar <b>pembaruan AgendaGuru</b> dan bantuan dari penjual lewat WhatsApp. Nomor hanya dipakai untuk itu.</p>',
            input: 'tel', inputPlaceholder: 'Contoh: 0812-3456-7890',
            inputAttributes: { inputmode: 'tel', autocomplete: 'tel', 'aria-label': 'Nomor WhatsApp' },
            showCancelButton: true, confirmButtonText: 'Simpan', cancelButtonText: 'Nanti saja', reverseButtons: true,
            preConfirm: v => { const wa = normalWa(v); if (!wa) { Swal.showValidationMessage('Nomor belum benar. Contoh: 0812-3456-7890'); return false; } return wa; }
        }).then(r => {
            if (r.isConfirmed) {
                db.config.waGuru = r.value; syncDB(); kirimWaLisensi();
                Swal.fire({ icon: 'success', title: 'Tersimpan', text: 'Terima kasih! Nomor bisa diubah kapan saja di Profil.', timer: 1800, showConfirmButton: false });
            } else {
                try { localStorage.setItem(WA_NANTI_KEY, String(Date.now())); } catch (e) { }
            }
        });
    }

    // Dibuka dari "Buka Halaman Pemasangan" (?instal=1): tampilkan pemasangan setelah masuk
    function mintaInstalDariAlamat() {
        try {
            const p = new URLSearchParams(location.search);
            if (p.get('instal') !== '1') return false;
            p.delete('instal');
            const rest = p.toString();
            history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
            return true;
        } catch (e) { return false; }
    }
    var MINTA_INSTAL = mintaInstalDariAlamat();

    function toggleAuthMode(mode) {
        if (mode === 'register') {
            document.getElementById('form-login').style.display = 'none'; document.getElementById('form-register').style.display = 'block';
        } else {
            document.getElementById('form-login').style.display = 'block'; document.getElementById('form-register').style.display = 'none';
        }
    }

    function logout() {
        if (window.AGENDA_DEMO) return aturUlangDemo(); // akun demo: "keluar" = kembali ke data contoh
        if (IS_GAS) {
            if (pendingSyncCount > 0 || conflictPending || isDirty()) {
                return Swal.fire('Tunggu Sebentar', 'Masih ada perubahan yang belum tersimpan ke Spreadsheet. Pastikan internet tersambung, tunggu indikator "Menyimpan..." hilang, lalu coba keluar lagi.', 'warning');
            }
            const t = getToken();
            setToken('');
            // Hapus salinan data di perangkat ini (penting untuk komputer/HP yang dipakai bersama)
            const clearAndReload = async () => {
                try { localStorage.removeItem(MASTER_DB_ID); } catch (e) { }
                try { if (typeof localforage !== 'undefined') await localforage.removeItem(MASTER_DB_ID); } catch (e) { }
                try { localStorage.removeItem(LICENSE_CACHE_KEY); } catch (e) { }
                location.reload();
            };
            google.script.run.withSuccessHandler(clearAndReload).withFailureHandler(clearAndReload).logoutAccount(t);
            return;
        }

        localStorage.removeItem('agendaGuru_isLogged');
        document.getElementById('app-view').style.display = 'none'; document.getElementById('login-view').style.display = 'block';
        document.getElementById('form-login').style.display = 'block'; document.getElementById('form-register').style.display = 'none';
        document.getElementById('loginUser').value = ''; document.getElementById('loginPass').value = '';

        // Mereset UI kembali ke beranda tanpa melakukan reload paksa
        switchView('beranda');
    }

    // --- Navigation ---
    function switchView(viewId) {
        document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
        const targetView = document.getElementById('view-' + viewId);
        if (targetView) targetView.classList.add('active');

        document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
        const activeLink = document.querySelector(`.nav-link[onclick*="switchView('${viewId}')"]`);
        if (activeLink) activeLink.classList.add('active');

        let titles = { beranda: "Beranda", profil: "Profil Sekolah & Guru", kelas: "Manajemen Kelas", absensi: "Absensi Siswa", nilai: "Data Nilai", banksoal: "Bank Soal", kokurikuler: "Nilai Kokurikuler", ekstrakurikuler: "Nilai Ekstrakurikuler", jurnal: "Jurnal Harian", jadwal: "Jadwal Pelajaran", poin: "Poin Siswa", pengolah: "Pengolah Nilai", rapor: "Cetak Rapor Siswa", rekap: "Rekap Laporan" };
        document.getElementById('topbar-title').innerText = titles[viewId] || "AgendaGuru";

        if (viewId === 'beranda') renderBeranda();
        if (viewId === 'kelas') switchKelasTab('siswa');
        if (viewId === 'absensi') loadAbsensiData();
        if (viewId === 'nilai') loadNilaiData();
        if (viewId === 'banksoal') renderBankSoal();
        if (viewId === 'kokurikuler') { switchKokuTab('input'); loadKokuHistory(); }
        if (viewId === 'ekstrakurikuler') { loadEkskulData(); switchEkskulTab('input'); }
        if (viewId === 'jurnal') { switchJurnalTab('input'); renderJurnal(); }
        if (viewId === 'jadwal') renderSchedule();
        if (viewId === 'poin') { if (document.getElementById('poin-tanggal') && !document.getElementById('poin-tanggal').value) document.getElementById('poin-tanggal').value = tanggalHariIni(); switchPoinTab('input'); }
        if (viewId === 'rapor') loadRaporViewData();
        if (viewId === 'pengolah') loadPengolahView();
        if (viewId === 'rekap') loadRekapView();
        if (viewId === 'profil') loadProfilView();

        if (window.innerWidth < 992) { document.getElementById('sidebar-menu').classList.remove('show'); document.getElementById('sidebar-overlay').classList.remove('show'); }
    }

    // --- Data Population Helpers ---
    const KELAS_INGAT_KEY = 'agendaGuru_kelasTerakhir';
    document.addEventListener('change', e => {
        const id = e.target && e.target.id;
        if (['absen-kelas', 'nilai-kelas', 'koku-kelas', 'koku-riwayat-kelas', 'poin-kelas', 'ekskul-kelas', 'filter-sched-class'].includes(id) && e.target.value && e.target.value !== 'All') {
            try { localStorage.setItem(KELAS_INGAT_KEY, e.target.value); } catch (err) { }
        }
    });
    function populateClassSelects() {
        // Untuk pilihan Manajemen Kelas yang hanya menampilkan kelas spesifik (tanpa "Semua Kelas")
        let optsManajemen = '<option value="">-- Pilih Kelas --</option>';
        db.classes.forEach(c => optsManajemen += `<option value="${escapeHtml(c.ClassID)}">${escapeHtml(c.ClassName)}</option>`);
        const elManajemen = document.getElementById('select-kelas-manajemen');
        if (elManajemen) {
            let currentVal = elManajemen.value;
            elManajemen.innerHTML = optsManajemen;
            if (currentVal && currentVal !== 'All') elManajemen.value = currentVal;
        }

        // Pilihan kelas untuk Cetak Rapor Siswa (hanya kelas nyata tanpa "Semua Kelas")
        const elRapor = document.getElementById('rapor-kelas');
        if (elRapor) {
            let curRaporVal = elRapor.value;
            elRapor.innerHTML = db.classes.map(c => `<option value="${c.ClassID}">${escapeHtml(c.ClassName)}</option>`).join('');
            if (curRaporVal && db.classes.some(c => String(c.ClassID) === String(curRaporVal))) {
                elRapor.value = curRaporVal;
            } else if (db.classes[0]) {
                elRapor.value = db.classes[0].ClassID;
            }
        }

        // Pilihan kelas untuk form Ekstrakurikuler (hanya kelas nyata)
        const elEkskul = document.getElementById('ekskul-kelas');
        if (elEkskul) {
            let curEkskulVal = elEkskul.value;
            elEkskul.innerHTML = '<option value="">-- Pilih Kelas --</option>' + db.classes.map(c => `<option value="${c.ClassID}">${escapeHtml(c.ClassName)}</option>`).join('');
            if (curEkskulVal && db.classes.some(c => String(c.ClassID) === String(curEkskulVal))) {
                elEkskul.value = curEkskulVal;
            } else if (db.classes[0]) {
                elEkskul.value = db.classes[0].ClassID;
            }
        }

        // Untuk pilihan filter di menu lainnya (dengan tambahan opsi "Semua Kelas")
        const selects = ['sched-class', 'filter-sched-class', 'jurnal-kelas', 'filter-jurnal-kelas', 'filter-poin-kelas', 'ekskul-riwayat-kelas'];
        let optsAll = '<option value="">-- Pilih Kelas --</option><option value="All">Semua Kelas</option>';
        db.classes.forEach(c => optsAll += `<option value="${escapeHtml(c.ClassID)}">${escapeHtml(c.ClassName)}</option>`);
        selects.forEach(id => {
            let el = document.getElementById(id);
            if (el) {
                let val = el.value;
                el.innerHTML = optsAll;
                if (val) el.value = val;
            }
        });

        // Menu yang datanya selalu per kelas (absensi, nilai, kokurikuler, input poin): tanpa "Semua Kelas"
        const kelasIngat = (() => { try { return localStorage.getItem(KELAS_INGAT_KEY) || ''; } catch (e) { return ''; } })();
        const kelasAwal = db.classes.some(c => String(c.ClassID) === kelasIngat) ? kelasIngat : (db.classes[0] ? String(db.classes[0].ClassID) : '');
        ['absen-kelas', 'nilai-kelas', 'koku-kelas', 'koku-riwayat-kelas', 'poin-kelas'].forEach(id => {
            let el = document.getElementById(id);
            if (el) {
                let val = el.value;
                el.innerHTML = optsManajemen;
                if (val && val !== 'All') el.value = val;
                if (!el.value && kelasAwal) el.value = kelasAwal;
            }
        });
        const elEk = document.getElementById('ekskul-kelas');
        if (elEk && kelasIngat && db.classes.some(c => String(c.ClassID) === kelasIngat) && !elEk.dataset.diingat) { elEk.value = kelasIngat; elEk.dataset.diingat = '1'; }
    }

    function populateMapelSelects() {
        const selects = ['nilai-mapel', 'jurnal-mapel', 'sched-subject'];
        let opts = '<option value="">-- Pilih Mapel --</option>';
        if (db.subjects) {
            db.subjects.forEach(m => opts += `<option value="${m}">${m}</option>`);
        }
        selects.forEach(id => {
            let el = document.getElementById(id);
            if (el) {
                let val = el.value;
                el.innerHTML = opts;
                if (val && db.subjects.includes(val)) el.value = val;
            }
        });

        // Sinkronkan juga filter dropdown mata pelajaran di Modal Bank TP
        const elBankTP = document.getElementById('bank-tp-filter-mapel');
        if (elBankTP && db.subjects && db.subjects.length > 0) {
            let curVal = elBankTP.value;
            let tpOpts = db.subjects.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
            elBankTP.innerHTML = tpOpts;
            if (curVal && db.subjects.includes(curVal)) {
                elBankTP.value = curVal;
            } else {
                elBankTP.value = db.subjects[0];
            }
        }
    }

    function showAddMapelModal() {
        Swal.fire({
            title: 'Tambah Mata Pelajaran', input: 'text', inputPlaceholder: 'Cth: Matematika / IPAS',
            showCancelButton: true, confirmButtonText: 'Simpan', cancelButtonText: 'Batal'
        }).then((result) => {
            if (result.isConfirmed && result.value) {
                let newMapel = result.value.trim();
                if (!db.subjects) db.subjects = [];
                if (!db.subjects.includes(newMapel)) {
                    db.subjects.push(newMapel); populateMapelSelects(); syncDB();
                    Swal.fire('Tersimpan!', `Mata Pelajaran ${newMapel} berhasil ditambahkan.`, 'success');
                } else { Swal.fire('Info', 'Mata Pelajaran tersebut sudah ada di daftar.', 'info'); }
            }
        });
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function showManageMapelModal() {
        if (!db.subjects) db.subjects = [];
        let listHtml;
        if (db.subjects.length === 0) {
            listHtml = '<p class="text-muted text-center mb-0">Belum ada mata pelajaran.</p>';
        } else {
            listHtml = '<ul class="list-group text-start">' + db.subjects.map(m => `
                    <li class="list-group-item d-flex justify-content-between align-items-center">
                        <span>${escapeHtml(m)}</span>
                        <span class="text-nowrap">
                            <button class="btn btn-sm btn-outline-primary me-1" onclick="renameMapel('${encodeURIComponent(m)}')" title="Edit Nama"><i class="bi bi-pencil-square"></i></button>
                            <button class="btn btn-sm btn-outline-danger" onclick="deleteMapel('${encodeURIComponent(m)}')" title="Hapus"><i class="bi bi-trash"></i></button>
                        </span>
                    </li>`).join('') + '</ul>';
        }
        Swal.fire({
            title: 'Kelola Mata Pelajaran',
            html: `<div style="max-height:320px; overflow-y:auto;">${listHtml}</div>`,
            showCancelButton: false,
            confirmButtonText: 'Tutup'
        });
    }

    function renameMapel(encodedOldName) {
        const oldName = decodeURIComponent(encodedOldName);
        Swal.fire({
            title: 'Edit Nama Mata Pelajaran', input: 'text', inputValue: oldName,
            showCancelButton: true, confirmButtonText: 'Simpan', cancelButtonText: 'Batal'
        }).then((result) => {
            if (!result.isConfirmed || !result.value) return;
            const newName = result.value.trim();
            if (!newName || newName === oldName) return showManageMapelModal();
            if (db.subjects.includes(newName)) { Swal.fire('Gagal', 'Nama mata pelajaran tersebut sudah ada.', 'error').then(showManageMapelModal); return; }

            const idx = db.subjects.indexOf(oldName);
            if (idx > -1) db.subjects[idx] = newName;

            // Perbarui juga seluruh data (Nilai, Pengolah Nilai, Jurnal, Jadwal, Bank TP, Bank Soal)
            // supaya riwayat data yang sudah diinput tidak terlepas dari mata pelajaran barunya.
            gantiNamaDataMapel(oldName, newName);

            populateMapelSelects(); syncDB();
            renderManajemenMapelTable();

            // Render ulang tampilan yang mungkin sedang menampilkan data mapel ini
            if (document.getElementById('view-nilai').classList.contains('active')) loadNilaiData();
            if (document.getElementById('view-jurnal').classList.contains('active')) renderJurnal();
            if (document.getElementById('view-jadwal').classList.contains('active')) renderSchedule();

            Swal.fire('Tersimpan!', `Mata Pelajaran berhasil diubah menjadi "${newName}".`, 'success');
        });
    }

    // ===== Mapel & data yang terhubung =====
    // Mapel yang dihapus tidak boleh muncul lagi di rapor/leger. Jika daftar mapel kosong (data lama),
    // semua mapel dari data nilai tetap dipakai seperti sebelumnya.
    function mapelTerdaftar(nama) { const s = db.subjects || []; return !s.length || s.includes(String(nama || '')); }
    function mapelSama(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }

    // Jumlah data yang terhubung ke satu mapel (dipakai di konfirmasi hapus)
    function hitungDataMapel(nama) {
        const sch = (db.schedule || []).filter(s => s.Subject === nama);
        return {
            nilai: (db.grades || []).filter(g => g.Subject === nama).length,
            olah: (db.nilaiAkhir || []).filter(r => r.Subject === nama).length,
            jurnal: (db.journal || []).filter(j => j.Subject === nama).length,
            jadwal: sch.length,
            tp: (db.tpBank || []).filter(t => t && mapelSama(t.subject, nama)).length,
            soal: (db.bankSoal || []).filter(s => s && mapelSama(s.Mapel, nama)).length,
            paket: (db.paketSoal || []).filter(p => p && mapelSama(p.Mapel, nama)).length
        };
    }

    function hapusDataMapel(nama) {
        const idJadwal = (db.schedule || []).filter(s => s.Subject === nama).map(s => String(s.RecordID));
        db.subjects = (db.subjects || []).filter(m => m !== nama);
        db.grades = (db.grades || []).filter(g => g.Subject !== nama);
        db.nilaiAkhir = (db.nilaiAkhir || []).filter(r => r.Subject !== nama);
        db.journal = (db.journal || []).filter(j => j.Subject !== nama);
        db.schedule = (db.schedule || []).filter(s => s.Subject !== nama);
        db.jadwalGuru = (db.jadwalGuru || []).filter(x => idJadwal.indexOf(String(x.RecordID)) < 0);
        // Bank TP: hanya TP mapel ini yang dihapus
        db.tpBank = (db.tpBank || []).filter(t => !(t && mapelSama(t.subject, nama)));
        const soalHapus = (db.bankSoal || []).filter(s => s && mapelSama(s.Mapel, nama)).map(s => String(s.SoalID));
        db.bankSoal = (db.bankSoal || []).filter(s => !(s && mapelSama(s.Mapel, nama)));
        db.paketSoal = (db.paketSoal || []).filter(p => !(p && mapelSama(p.Mapel, nama)));
        if (soalHapus.length && db.paketSoal.length) {
            db.paketSoal.forEach(p => {
                try { const ids = JSON.parse(p.SoalIDs || '[]'); const sisa = ids.filter(id => soalHapus.indexOf(String(id)) < 0); if (sisa.length !== ids.length) p.SoalIDs = JSON.stringify(sisa); } catch (e) { }
            });
        }
        if (db.config) {
            if (db.config.cpData) delete db.config.cpData[nama];
            if (db.config.kelompokMapel) delete db.config.kelompokMapel[nama];
        }
    }

    function gantiNamaDataMapel(lama, baru) {
        (db.grades || []).forEach(g => { if (g.Subject === lama) g.Subject = baru; });
        (db.journal || []).forEach(j => { if (j.Subject === lama) j.Subject = baru; });
        (db.schedule || []).forEach(s => { if (s.Subject === lama) s.Subject = baru; });
        (db.nilaiAkhir || []).forEach(r => { if (r.Subject === lama) r.Subject = baru; });
        (db.tpBank || []).forEach(t => { if (t && t.subject === lama) t.subject = baru; });
        (db.bankSoal || []).forEach(s => { if (s && s.Mapel === lama) s.Mapel = baru; });
        (db.paketSoal || []).forEach(p => { if (p && p.Mapel === lama) p.Mapel = baru; });
        ['cpData', 'kelompokMapel'].forEach(k => {
            const o = db.config && db.config[k];
            if (o && Object.prototype.hasOwnProperty.call(o, lama)) { if (!(baru in o)) o[baru] = o[lama]; delete o[lama]; }
        });
    }

    // Mapel yang sudah tidak ada di daftar tetapi datanya masih tersimpan (terhapus sebelum perbaikan ini)
    function mapelTertinggal() {
        if (!(db.subjects || []).length) return [];
        const set = [];
        [db.grades, db.nilaiAkhir, db.journal, db.schedule].forEach(arr => (arr || []).forEach(r => {
            const m = r && r.Subject;
            if (m && !db.subjects.includes(m) && set.indexOf(m) < 0) set.push(m);
        }));
        return set;
    }

    function deleteMapel(encodedName, tertinggal) {
        const name = decodeURIComponent(encodedName);
        const c = hitungDataMapel(name);
        const rincian = [
            [c.nilai, 'data Nilai (formatif, PTS, PAS)'], [c.olah, 'hasil Pengolah Nilai'], [c.jurnal, 'catatan Jurnal Harian'],
            [c.jadwal, 'jadwal pelajaran'], [c.tp, 'Tujuan Pembelajaran (Bank TP)'], [c.soal, 'soal di Bank Soal'], [c.paket, 'paket soal']
        ].filter(x => x[0] > 0);
        const ada = rincian.length > 0;
        const html = ada
            ? `<div class="text-start" style="font-size:.92rem">
                 <p class="mb-2">Semua data mata pelajaran ini <b>ikut terhapus</b> dan <b>tidak muncul lagi di rapor</b>:</p>
                 <ul class="mb-2">${rincian.map(x => `<li><b>${x[0]}</b> ${x[1]}</li>`).join('')}</ul>
                 <p class="mb-2 text-danger fw-semibold">Data yang terhapus tidak bisa dikembalikan.</p>
                 <button type="button" class="btn btn-sm btn-outline-secondary" onclick="downloadLocalBackup()"><i class="bi bi-download"></i> Unduh cadangan dulu (opsional)</button>
               </div>`
            : (tertinggal ? 'Data mata pelajaran ini sudah tidak ada.' : 'Mata pelajaran ini belum dipakai di data mana pun dan akan dihapus dari daftar.');

        Swal.fire({
            title: tertinggal ? `Hapus data "${escapeHtml(name)}"?` : `Hapus "${escapeHtml(name)}"?`, html, icon: 'warning',
            input: ada ? 'checkbox' : undefined, inputValue: 0,
            inputPlaceholder: 'Saya mengerti, hapus mapel beserta seluruh datanya',
            inputValidator: ada ? (v => v ? undefined : 'Centang dulu kotak persetujuan.') : undefined,
            showCancelButton: true, confirmButtonColor: '#C44747', confirmButtonText: 'Ya, Hapus', cancelButtonText: 'Batal'
        }).then((result) => {
            if (!result.isConfirmed) return;
            hapusDataMapel(name);
            populateMapelSelects(); syncDB();
            renderManajemenMapelTable();
            ['nilai', 'jurnal', 'jadwal', 'rapor', 'pengolah', 'banksoal'].forEach(v => {
                if (!document.getElementById('view-' + v)?.classList.contains('active')) return;
                try {
                    if (v === 'nilai') loadNilaiData(); else if (v === 'jurnal') renderJurnal(); else if (v === 'jadwal') renderSchedule();
                    else if (v === 'banksoal') renderBankSoal(); else switchView(v);
                } catch (e) { }
            });
            Swal.fire('Terhapus!', `Mata pelajaran "${name}"${ada ? ' beserta seluruh datanya' : ''} sudah dihapus.`, 'success');
        });
    }

    // --- Dashboard / Beranda ---
    let dashboardTimer;
    function renderBeranda() {
        const pa = document.getElementById("beranda-profil-alert");
        if (pa) {
            const k = profilKurang();
            pa.classList.toggle("d-none", !k.length); pa.classList.toggle("d-flex", !!k.length);
            if (k.length) pa.innerHTML = `<div><i class="bi bi-building me-1"></i> Lengkapi <b>Profil Sekolah & Guru</b> agar kop dan tanda tangan di rapor & dokumen unduhan terisi. Belum diisi: ${escapeHtml(k.join(", "))}.</div><button type="button" class="btn btn-sm btn-warning fw-semibold" onclick="bukaProfilSekolah()">Lengkapi Sekarang</button>`;
        }
        document.getElementById('stat-siswa').innerText = db.students.length;
        document.getElementById('stat-kelas').innerText = db.classes.length;
        let tH = 0, tS = 0, tI = 0, tA = 0;
        db.attendance.filter(rec => matchTapel(rec, getActiveTapel())).forEach(rec => {
            try {
                let attData = typeof rec.AttendanceData === 'string' ? JSON.parse(rec.AttendanceData) : rec.AttendanceData;
                for (let key in attData) { attData[key].forEach(val => { if (val === 'H') tH++; else if (val === 'S') tS++; else if (val === 'I') tI++; else if (val === 'A') tA++; }); }
            } catch (e) { }
        });
        let totalAtt = tH + tS + tI + tA;
        document.getElementById('stat-hadir').innerText = (totalAtt > 0 ? Math.round((tH / totalAtt) * 100) : 0) + "%";

        function updateLiveSchedule() {
            const daysIndo = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], todayStr = daysIndo[new Date().getDay()];
            let todaySchedules = db.schedule.filter(s => s.Day === todayStr).sort((a, b) => a.TimeStart.localeCompare(b.TimeStart));
            const dashboardJadwal = document.getElementById('dashboard-jadwal');
            if (todaySchedules.length === 0) { dashboardJadwal.innerHTML = `<li class="list-group-item text-center text-muted py-3">Tidak ada jadwal hari ini (${todayStr})</li>`; }
            else {
                let htmlJadwal = ''; const now = new Date(), currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
                todaySchedules.forEach(s => {
                    let className = s.ClassID === 'All' ? 'Semua Kelas' : (db.classes.find(c => c.ClassID === s.ClassID)?.ClassName || s.ClassID);
                    let statusBadge = currentTime > s.TimeEnd ? `<span class="badge bg-secondary rounded-pill">Selesai</span>` : (currentTime >= s.TimeStart && currentTime <= s.TimeEnd ? `<span class="badge bg-success rounded-pill placeholder-glow"><span class="placeholder col-12 px-2">Berlangsung</span></span>` : `<span class="badge bg-primary rounded-pill">Akan Datang</span>`);
                    htmlJadwal += `<li class="list-group-item d-flex justify-content-between align-items-center py-3"><div><span class="text-warning fw-bold me-2 fs-5"><i class="bi bi-clock"></i> ${s.TimeStart}</span> <span class="fw-bold">${escapeHtml(s.Subject)}</span> <small class="text-muted ms-1">(${escapeHtml(className)})</small></div>${statusBadge}</li>`;
                });
                dashboardJadwal.innerHTML = htmlJadwal;
            }
        }
        updateLiveSchedule();
        if (dashboardTimer) clearInterval(dashboardTimer);
        dashboardTimer = setInterval(updateLiveSchedule, 60000);

        if (chartHadir) chartHadir.destroy();
        chartHadir = new Chart(document.getElementById('chartKehadiran').getContext('2d'), {
            type: 'doughnut', data: { labels: ['Hadir', 'Sakit', 'Izin', 'Alpha'], datasets: [{ data: totalAtt > 0 ? [tH, tS, tI, tA] : [1, 0, 0, 0], backgroundColor: ['#21865B', '#315E91', '#B7791F', '#C44747'] }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }
        });
    }

    // --- Class & Student Management ---
    function showAddClassModal() {
        Swal.fire({ title: 'Tambah Kelas Baru', input: 'text', inputPlaceholder: 'Nama Kelas (cth: Kelas 10-C)', showCancelButton: true, confirmButtonText: 'Simpan', cancelButtonText: 'Batal' }).then((result) => {
            if (result.isConfirmed && result.value) {
                // ID harus unik: setelah ada kelas yang dihapus, "C" + jumlah kelas bisa bentrok dengan ID yang masih dipakai
                let n = db.classes.length + 1;
                while (db.classes.some(c => String(c.ClassID) === 'C' + n)) n++;
                db.classes.push({ ClassID: "C" + n, ClassName: result.value }); populateClassSelects(); syncDB(); kelasPilih("C" + n);
                Swal.fire('Tersimpan!', `Kelas ${result.value} berhasil ditambahkan.`, 'success');
            }
        });
    }

    // Fungsi baru untuk menghapus Kelas beserta isinya
    function deleteClass() {
        const cid = document.getElementById('select-kelas-manajemen').value;
        if (!cid || cid === 'All') return Swal.fire('Peringatan', 'Pilih kelas yang valid untuk dihapus.', 'warning');

        const className = db.classes.find(c => c.ClassID === cid)?.ClassName || cid;

        Swal.fire({
            title: `Hapus Kelas ${className}?`,
            text: "Semua data siswa, absensi, dan nilai di kelas ini akan ikut terhapus secara permanen!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#C44747',
            confirmButtonText: 'Ya, Hapus Kelas!'
        }).then((result) => {
            if (result.isConfirmed) {
                // Hapus data kelas
                db.classes = db.classes.filter(c => c.ClassID !== cid);
                // Hapus semua siswa di kelas ini
                db.students = db.students.filter(s => s.ClassID !== cid);

                // Membersihkan data turunan secara permanen
                db.attendance = db.attendance.filter(a => a.ClassID !== cid);
                db.grades = db.grades.filter(g => g.ClassID !== cid);
                db.journal = db.journal.filter(j => j.ClassID !== cid);
                db.schedule = db.schedule.filter(s => s.ClassID !== cid);
                db.koku = db.koku.filter(k => k.ClassID !== cid);
                db.poin = db.poin.filter(p => p.ClassID !== cid);

                syncDB();
                populateClassSelects();

                // Reset tabel
                document.getElementById('select-kelas-manajemen').value = '';
                renderStudentsTable();

                Swal.fire('Terhapus!', `Kelas ${className} beserta data siswanya telah berhasil dihapus.`, 'success');
            }
        });
    }

    let activeStudentDetailId = null;

    function showAddStudentModal() {
        const cid = document.getElementById('select-kelas-manajemen').value;
        if (!cid || cid === 'All') return Swal.fire('Peringatan', 'Pilih kelas terlebih dahulu.', 'warning');

        const classSelect = document.getElementById('student-form-class');
        if (classSelect) {
            classSelect.innerHTML = db.classes.map(c => `<option value="${c.ClassID}">${escapeHtml(c.ClassName)}</option>`).join('');
            classSelect.value = cid;
        }

        document.getElementById('modalStudentTitle').innerText = 'Tambah Siswa Baru';
        document.getElementById('student-form-id').value = '';
        document.getElementById('student-form-name').value = '';
        document.getElementById('student-form-nis').value = '';
        document.getElementById('student-form-nisn').value = '';
        document.getElementById('student-form-jk').value = 'L';
        document.getElementById('student-form-agama').value = 'Islam';
        document.getElementById('student-form-tempat-lahir').value = '';
        document.getElementById('student-form-tanggal-lahir').value = '';
        document.getElementById('student-form-alamat').value = '';
        document.getElementById('student-form-ayah').value = '';
        document.getElementById('student-form-ibu').value = '';
        document.getElementById('student-form-wali').value = '';
        document.getElementById('student-form-phone').value = '';
        document.getElementById('student-form-masuk').value = '';

        const modalEl = document.getElementById('modalStudent');
        let modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (!modalInstance) modalInstance = new bootstrap.Modal(modalEl);
        modalInstance.show();
    }

    function editStudent(studentId) {
        const student = db.students.find(s => s.StudentID === studentId);
        if (!student) return;

        const classSelect = document.getElementById('student-form-class');
        if (classSelect) {
            classSelect.innerHTML = db.classes.map(c => `<option value="${c.ClassID}">${escapeHtml(c.ClassName)}</option>`).join('');
            classSelect.value = student.ClassID;
        }

        document.getElementById('modalStudentTitle').innerText = `Edit Data Siswa - ${student.StudentName}`;
        document.getElementById('student-form-id').value = student.StudentID;
        document.getElementById('student-form-name').value = student.StudentName || '';
        document.getElementById('student-form-nis').value = student.NIS !== undefined && student.NIS !== null ? String(student.NIS) : '';
        document.getElementById('student-form-nisn').value = student.NISN !== undefined && student.NISN !== null ? String(student.NISN) : '';
        document.getElementById('student-form-jk').value = student.JenisKelamin || 'L';
        document.getElementById('student-form-agama').value = student.Agama || 'Islam';
        document.getElementById('student-form-tempat-lahir').value = student.TempatLahir || '';
        document.getElementById('student-form-tanggal-lahir').value = student.TanggalLahir || '';
        document.getElementById('student-form-alamat').value = student.Alamat || '';
        document.getElementById('student-form-ayah').value = student.NamaAyah || '';
        document.getElementById('student-form-ibu').value = student.NamaIbu || '';
        document.getElementById('student-form-wali').value = student.NamaWali || '';
        document.getElementById('student-form-phone').value = student.ParentPhone || '';
        document.getElementById('student-form-masuk').value = siswaStatus(student.StudentID).masuk || '';

        const modalEl = document.getElementById('modalStudent');
        let modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (!modalInstance) modalInstance = new bootstrap.Modal(modalEl);
        modalInstance.show();
    }

    async function handleSaveStudent(e) {
        e.preventDefault();
        const studentId = document.getElementById('student-form-id').value;
        const cid = document.getElementById('student-form-class').value;
        const name = document.getElementById('student-form-name').value.trim();
        const nis = String(document.getElementById('student-form-nis').value || '').trim();
        const nisn = String(document.getElementById('student-form-nisn').value || '').trim();
        const jk = document.getElementById('student-form-jk').value;
        const agama = document.getElementById('student-form-agama').value;
        const tempatLahir = document.getElementById('student-form-tempat-lahir').value.trim();
        const tglLahir = document.getElementById('student-form-tanggal-lahir').value;
        const alamat = document.getElementById('student-form-alamat').value.trim();
        const ayah = document.getElementById('student-form-ayah').value.trim();
        const ibu = document.getElementById('student-form-ibu').value.trim();
        const wali = document.getElementById('student-form-wali').value.trim();
        let phone = document.getElementById('student-form-phone').value.trim();

        if (!name) return Swal.fire('Peringatan', 'Nama siswa wajib diisi.', 'warning');
        if (!cid) return Swal.fire('Peringatan', 'Kelas wajib dipilih.', 'warning');

        if (phone && !phone.startsWith('0') && !phone.startsWith('+') && !phone.startsWith('62')) {
            phone = '0' + phone;
        }

        const masuk = document.getElementById('student-form-masuk')?.value || '';
        let idBaru = studentId;
        if (studentId) {
            const idx = db.students.findIndex(s => s.StudentID === studentId);
            // Kelas diganti: tanyakan apakah ini pindah kelas (riwayat di kelas lama tetap) atau koreksi salah input
            if (idx > -1 && String(db.students[idx].ClassID) !== String(cid)) {
                const modalInst = bootstrap.Modal.getInstance(document.getElementById('modalStudent'));
                if (modalInst) modalInst.hide();   // tutup dulu agar kotak tanggal di dialog bisa diisi
                const r = await Swal.fire({
                    icon: 'question', title: 'Kelas siswa diganti',
                    html: `<p class="mb-2">Apakah <b>${escapeHtml(name)}</b> benar-benar <b>pindah kelas</b> di tengah tahun, atau tadi <b>salah memasukkan kelas</b>?</p>
                        <label class="d-block text-start small fw-bold">Tanggal pindah (jika pindah kelas)<input type="date" id="pindah-tgl" class="form-control mt-1" value="${agTglHariIni()}"></label>`,
                    showDenyButton: true, showCancelButton: true,
                    confirmButtonText: 'Pindah kelas', denyButtonText: 'Salah kelas, koreksi saja', cancelButtonText: 'Batal',
                    preConfirm: () => document.getElementById('pindah-tgl').value || agTglHariIni()
                });
                if (r.isDismissed) { if (modalInst) modalInst.show(); return; }
                if (r.isConfirmed) {
                    const tgl = r.value, lama = db.students[idx];
                    idBaru = 'S' + Date.now() + Math.floor(Math.random() * 1000);
                    db.students.push(Object.assign({}, lama, {
                        StudentID: idBaru, ClassID: cid, StudentName: name, NIS: nis, NISN: nisn, JenisKelamin: jk, Agama: agama, TempatLahir: tempatLahir,
                        TanggalLahir: tglLahir, Alamat: alamat, NamaAyah: ayah, NamaIbu: ibu, NamaWali: wali, ParentPhone: phone
                    }));
                    siswaSimpanStatus(studentId, Object.assign({}, siswaStatus(studentId), { keluar: tgl, alasan: 'Pindah kelas', tujuan: jadwalKelasNama(cid) }));
                    siswaSimpanStatus(idBaru, { masuk: tgl, asal: jadwalKelasNama(lama.ClassID) });
                    siswaBersihkanHadir(studentId);
                    kelasDetailId = idBaru;
                    selesaiSimpanSiswa();
                    Swal.fire({ icon: 'success', title: 'Siswa dipindahkan', html: `Nilai & absensi sampai ${escapeHtml(formatTanggalIndo(tgl))} tetap tercatat di ${escapeHtml(jadwalKelasNama(lama.ClassID))} (bagian "Siswa keluar/pindah").`, confirmButtonText: 'OK' });
                    return;
                }
            }
            if (idx > -1) {
                db.students[idx].ClassID = cid;
                db.students[idx].StudentName = name;
                db.students[idx].NIS = nis;
                db.students[idx].NISN = nisn;
                db.students[idx].JenisKelamin = jk;
                db.students[idx].Agama = agama;
                db.students[idx].TempatLahir = tempatLahir;
                db.students[idx].TanggalLahir = tglLahir;
                db.students[idx].Alamat = alamat;
                db.students[idx].NamaAyah = ayah;
                db.students[idx].NamaIbu = ibu;
                db.students[idx].NamaWali = wali;
                db.students[idx].ParentPhone = phone;
            }
        } else {
            const newId = "S" + Date.now() + Math.floor(Math.random() * 1000);
            idBaru = newId;
            db.students.push({
                StudentID: newId,
                ClassID: cid,
                StudentName: name,
                NIS: nis,
                NISN: nisn,
                JenisKelamin: jk,
                Agama: agama,
                TempatLahir: tempatLahir,
                TanggalLahir: tglLahir,
                Alamat: alamat,
                NamaAyah: ayah,
                NamaIbu: ibu,
                NamaWali: wali,
                ParentPhone: phone
            });
        }
        siswaSimpanStatus(idBaru, Object.assign({}, siswaStatus(idBaru), { masuk }));
        if (masuk) siswaBersihkanHadir(idBaru);
        selesaiSimpanSiswa(studentId ? 'Data siswa berhasil diperbarui.' : 'Siswa baru berhasil ditambahkan.');
    }
    function selesaiSimpanSiswa(pesan) {
        syncDB();
        renderStudentsTable();

        // Render ulang tabel modul lain jika sedang aktif
        if (document.getElementById('view-absensi')?.classList.contains('active')) loadAbsensiData();
        if (document.getElementById('view-nilai')?.classList.contains('active')) loadNilaiData();
        if (document.getElementById('view-rapor')?.classList.contains('active')) {
            onRaporKelasChange();
            previewRaporSiswa();
        }

        const modalEl = document.getElementById('modalStudent');
        if (modalEl) {
            let modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();
        }

        if (pesan) Swal.fire({ icon: 'success', title: 'Berhasil!', text: pesan, timer: 1500, showConfirmButton: false });
    }

    function viewStudentDetail(studentId) {
        const s = db.students.find(x => x.StudentID === studentId);
        if (!s) return;
        activeStudentDetailId = studentId;

        const className = db.classes.find(c => String(c.ClassID) === String(s.ClassID))?.ClassName || '-';
        const jkText = s.JenisKelamin === 'L' ? 'Laki-laki (L)' : (s.JenisKelamin === 'P' ? 'Perempuan (P)' : (s.JenisKelamin || '-'));
        const tglText = s.TanggalLahir ? formatTanggalIndo(s.TanggalLahir) : '-';
        const ttl = (s.TempatLahir ? s.TempatLahir + ', ' : '') + tglText;

        const bodyEl = document.getElementById('modalDetailStudentBody');
        if (bodyEl) {
            bodyEl.innerHTML = `
                <div class="text-center mb-3">
                    <div class="avatar-circle mx-auto mb-2" style="width: 60px; height: 60px; border-radius: 50%; background: var(--teal-light); color: var(--teal-accent); display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: bold;">
                        ${escapeHtml((s.StudentName || '?').charAt(0).toUpperCase())}
                    </div>
                    <h5 class="fw-bold mb-0 text-dark">${escapeHtml(s.StudentName)}</h5>
                    <span class="badge bg-primary mt-1">Kelas ${escapeHtml(className)}</span>
                </div>
                <div class="table-responsive">
                    <table class="table table-sm table-borderless mb-0" style="font-size: 0.9rem;">
                        <tbody>
                            <tr><td class="text-muted" width="40%">ID Internal:</td><td class="fw-semibold font-monospace">${escapeHtml(s.StudentID)}</td></tr>
                            <tr><td class="text-muted">NIS:</td><td class="fw-semibold">${escapeHtml(s.NIS || '-')}</td></tr>
                            <tr><td class="text-muted">NISN:</td><td class="fw-semibold">${escapeHtml(s.NISN || '-')}</td></tr>
                            <tr><td class="text-muted">Jenis Kelamin:</td><td class="fw-semibold">${escapeHtml(jkText)}</td></tr>
                            <tr><td class="text-muted">Agama:</td><td class="fw-semibold">${escapeHtml(s.Agama || '-')}</td></tr>
                            <tr><td class="text-muted">Tempat, Tgl Lahir:</td><td class="fw-semibold">${escapeHtml(ttl)}</td></tr>
                            <tr><td class="text-muted">Alamat:</td><td class="fw-semibold">${escapeHtml(s.Alamat || '-')}</td></tr>
                            <tr class="border-top"><td class="text-muted pt-2">Nama Ayah:</td><td class="fw-semibold pt-2">${escapeHtml(s.NamaAyah || '-')}</td></tr>
                            <tr><td class="text-muted">Nama Ibu:</td><td class="fw-semibold">${escapeHtml(s.NamaIbu || '-')}</td></tr>
                            <tr><td class="text-muted">Nama Wali:</td><td class="fw-semibold">${escapeHtml(s.NamaWali || '-')}</td></tr>
                            <tr><td class="text-muted">No. WhatsApp Ortu:</td><td class="fw-semibold text-success">${s.ParentPhone ? `<i class="bi bi-whatsapp"></i> ${escapeHtml(s.ParentPhone)}` : '<span class="text-muted">-</span>'}</td></tr>
                        </tbody>
                    </table>
                </div>
            `;
        }

        const modalEl = document.getElementById('modalDetailStudent');
        let modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (!modalInstance) modalInstance = new bootstrap.Modal(modalEl);
        modalInstance.show();
    }

    function openRaporFromDetail() {
        if (!activeStudentDetailId) return;
        const modalEl = document.getElementById('modalDetailStudent');
        if (modalEl) {
            let modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();
        }
        openRaporForStudent(activeStudentDetailId);
    }

    async function downloadTemplateExcel(btn) {
        let originalHtml = '';
        if (btn) {
            originalHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Menyiapkan...';
        }
        try {
            await ensureXLSX();
            const wb = XLSX.utils.book_new();
            const templateData = [
                ["No", "Nama Siswa", "NIS", "NISN", "Tempat Lahir", "Tanggal Lahir (YYYY-MM-DD)", "Jenis Kelamin (L/P)", "Agama", "Alamat", "Nama Ayah", "Nama Ibu", "Nama Wali", "No WhatsApp Ortu"],
                [1, "Ahmad Pratama", "2024001", "0081234567", "Bandung", "2010-05-14", "L", "Islam", "Jl. Merdeka No. 12", "Heri Pratama", "Siti Aminah", "", "081234567890"],
                [2, "Siti Nurhaliza", "2024002", "0082345678", "Jakarta", "2010-08-20", "P", "Islam", "Jl. Mawar No. 45", "Rahmat Hidayat", "Nurhasanah", "", "081298765432"],
                [3, "Budi Santoso", "2024003", "0083456789", "Surabaya", "2010-02-11", "L", "Kristen", "Jl. Melati No. 8", "Santoso Wijaya", "Maria Ulfah", "", "081311223344"]
            ];
            const ws = XLSX.utils.aoa_to_sheet(templateData);

            // Set lebar kolom agar sangat rapi dibuka di Excel
            ws['!cols'] = [
                { wch: 6 },
                { wch: 28 },
                { wch: 14 },
                { wch: 16 },
                { wch: 18 },
                { wch: 22 },
                { wch: 18 },
                { wch: 14 },
                { wch: 32 },
                { wch: 22 },
                { wch: 22 },
                { wch: 20 },
                { wch: 22 }
            ];

            // Pastikan seluruh sel NIS, NISN, Phone, dan Teks bertipe string agar angka 0 di depan tidak terpotong
            const range = XLSX.utils.decode_range(ws['!ref']);
            for (let R = 1; R <= range.e.r; ++R) {
                for (let C = 1; C <= range.e.c; ++C) {
                    const cellRef = XLSX.utils.encode_cell({ r: R, c: C });
                    if (ws[cellRef]) {
                        ws[cellRef].t = 's';
                        ws[cellRef].z = '@';
                    }
                }
            }

            XLSX.utils.book_append_sheet(wb, ws, "Data Siswa");
            XLSX.writeFile(wb, "Template_Data_Siswa_Lengkap.xlsx");

            if (btn) {
                btn.innerHTML = '<i class="bi bi-check-circle me-1"></i> Terunduh!';
                btn.classList.remove('btn-outline-success');
                btn.classList.add('btn-success');
                setTimeout(() => {
                    btn.disabled = false;
                    btn.classList.remove('btn-success');
                    btn.classList.add('btn-outline-success');
                    btn.innerHTML = originalHtml;
                }, 2000);
            }
        } catch (err) {
            console.error('Error saat download template Excel:', err);
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = originalHtml;
            }
            alert('Gagal mengunduh template Excel: ' + (err.message || err));
        }
    }

    function showUploadExcelModal() {
        const cid = document.getElementById('select-kelas-manajemen').value;
        if (!cid || cid === 'All') {
            return Swal.fire({
                icon: 'warning',
                title: 'Pilih Kelas Terlebih Dahulu',
                html: `
                    <div class="text-start">
                        <p class="text-muted small mb-3">Silakan pilih kelas terlebih dahulu sebelum mengupload data siswa.</p>
                        <div class="p-3 bg-light rounded border text-center">
                            <div class="small text-muted mb-2">Belum memiliki format file Excel? Unduh template di bawah:</div>
                            <button type="button" class="btn btn-sm btn-outline-success fw-bold" onclick="downloadTemplateExcel(this)">
                                <i class="bi bi-file-earmark-arrow-down me-1"></i> Download Template Excel Lengkap
                            </button>
                        </div>
                    </div>
                `,
                confirmButtonText: 'Tutup'
            });
        }
        const className = db.classes.find(c => c.ClassID === cid)?.ClassName || cid;
        Swal.fire({
            title: `Upload Siswa ke ${className}`,
            html: `
                <div class="text-start">
                    <div class="p-3 mb-3 bg-light rounded border">
                        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div>
                                <div class="fw-bold small text-dark"><i class="bi bi-file-earmark-excel text-success me-1"></i> Template Excel Siswa</div>
                                <div class="text-muted" style="font-size:0.75rem;">Unduh template lengkap resmi agar pemetaan kolom otomatis & akurat.</div>
                            </div>
                            <button type="button" class="btn btn-sm btn-outline-success fw-bold" onclick="downloadTemplateExcel(this)">
                                <i class="bi bi-file-earmark-arrow-down me-1"></i> Unduh Template
                            </button>
                        </div>
                    </div>
                    <div class="mb-3">
                        <p class="text-muted small mb-1">
                            <b>Ketentuan Kolom:</b><br>
                            &bull; Kolom wajib: <b>Nama Siswa</b>.<br>
                            &bull; Kolom pendukung: <b>NIS</b>, <b>NISN</b>, <b>Tempat Lahir</b>, <b>Tanggal Lahir</b>, <b>Jenis Kelamin</b>, <b>Agama</b>, <b>Alamat</b>, <b>Nama Ayah</b>, <b>Nama Ibu</b>, <b>Nama Wali</b>, <b>No WhatsApp</b>.<br>
                            &bull; Kompatibel dengan template versi lama maupun format Excel kustom.
                        </p>
                    </div>
                    <label class="form-label small fw-bold">Pilih File Excel (.xlsx, .xls):</label>
                    <input type="file" id="excel-file-upload" class="form-control" accept=".xlsx, .xls">
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Proses Upload',
            cancelButtonText: 'Batal',
            preConfirm: () => {
                const file = document.getElementById('excel-file-upload').files[0];
                if (!file) Swal.showValidationMessage('Pilih file Excel terlebih dahulu');
                return file;
            }
        }).then((result) => {
            if (result.isConfirmed && result.value) processExcelUpload(result.value, cid);
        });
    }

    async function processExcelUpload(file, classId) {
        await ensureXLSX();
        const reader = new FileReader();
        reader.onload = function (e) {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const json = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { raw: false });
                if (json.length === 0) return Swal.fire('Error', 'File kosong.', 'error');

                const keys = Object.keys(json[0]);
                const findKey = (patterns) => keys.find(k => patterns.some(p => k.toLowerCase().includes(p.toLowerCase())));

                const nameKey = findKey(['nama']);
                if (!nameKey) return Swal.fire('Error', 'Kolom "Nama Siswa" tidak ditemukan di file Excel.', 'error');

                const nisKey = findKey(['nis', 'nomor induk']);
                const nisnKey = findKey(['nisn']);
                const tmptKey = findKey(['tempat lahir', 'tempat_lahir', 'tmplahir', 'tempat']);
                const tglKey = findKey(['tanggal lahir', 'tanggal_lahir', 'tgllahir', 'tgl_lahir']);
                const jkKey = findKey(['jenis kelamin', 'gender', 'jk', 'kelamin']);
                const agamaKey = findKey(['agama']);
                const alamatKey = findKey(['alamat']);
                const ayahKey = findKey(['ayah', 'bapak']);
                const ibuKey = findKey(['ibu']);
                const waliKey = findKey(['wali']);
                const phoneKey = findKey(['hp', 'wa', 'telepon', 'whatsapp', 'phone', 'kontak']);

                let countAdded = 0;
                json.forEach((row, i) => {
                    const rawName = row[nameKey];
                    if (rawName && String(rawName).trim() !== '') {
                        let phoneVal = phoneKey && row[phoneKey] ? String(row[phoneKey]).trim() : '';
                        if (phoneVal && !phoneVal.startsWith('0') && !phoneVal.startsWith('+') && !phoneVal.startsWith('62')) {
                            phoneVal = '0' + phoneVal;
                        }

                        let rawJK = jkKey && row[jkKey] ? String(row[jkKey]).trim().toUpperCase() : 'L';
                        let jkVal = rawJK.startsWith('P') || rawJK.includes('PEREMPUAN') ? 'P' : 'L';

                        let rawTgl = tglKey && row[tglKey] ? String(row[tglKey]).trim() : '';
                        // Format YYYY-MM-DD jika tanggal numerik dari excel
                        if (/^\d{4}-\d{2}-\d{2}$/.test(rawTgl)) {
                            // Valid ISO format
                        } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(rawTgl)) {
                            const parts = rawTgl.split('/');
                            rawTgl = `${parts[2]}-${parts[1]}-${parts[0]}`;
                        }

                        db.students.push({
                            StudentID: "S" + Date.now() + countAdded + i,
                            ClassID: classId,
                            StudentName: String(rawName).trim(),
                            NIS: nisKey && row[nisKey] ? String(row[nisKey]).trim() : '',
                            NISN: nisnKey && row[nisnKey] ? String(row[nisnKey]).trim() : '',
                            TempatLahir: tmptKey && row[tmptKey] ? String(row[tmptKey]).trim() : '',
                            TanggalLahir: rawTgl,
                            JenisKelamin: jkVal,
                            Agama: agamaKey && row[agamaKey] ? String(row[agamaKey]).trim() : 'Islam',
                            Alamat: alamatKey && row[alamatKey] ? String(row[alamatKey]).trim() : '',
                            NamaAyah: ayahKey && row[ayahKey] ? String(row[ayahKey]).trim() : '',
                            NamaIbu: ibuKey && row[ibuKey] ? String(row[ibuKey]).trim() : '',
                            NamaWali: waliKey && row[waliKey] ? String(row[waliKey]).trim() : '',
                            ParentPhone: phoneVal
                        });
                        countAdded++;
                    }
                });

                syncDB();
                renderStudentsTable();
                Swal.fire('Berhasil!', `${countAdded} data siswa berhasil diimpor ke sistem.`, 'success');
            } catch (error) {
                console.error("Gagal membaca Excel:", error);
                Swal.fire('Error', 'Format file Excel tidak sesuai: ' + error.message, 'error');
            }
        };
        reader.readAsArrayBuffer(file);
    }

    // =====================================================================
    // MANAJEMEN KELAS — kartu kelas, daftar siswa yang bisa diketuk, panel detail berlabel.
    // Pilihan kelas tetap tersimpan di <select id="select-kelas-manajemen"> (tersembunyi) agar
    // fungsi lain (tambah siswa, impor Excel, hapus kelas) tetap bekerja seperti sebelumnya.
    // =====================================================================
    let kelasDetailId = null, kelasModePilih = false, kelasKeluarBuka = false;
    function kelasPilih(cid) {
        const sel = document.getElementById('select-kelas-manajemen'); if (!sel) return;
        sel.value = cid; kelasDetailId = null; kelasModePilih = false;
        try { localStorage.setItem(KELAS_INGAT_KEY, cid); } catch (e) { }
        renderStudentsTable();
    }
    function kelasRingkasSiswa(s) {
        const tp = getActiveTapel(); let h = 0, n = 0;
        db.attendance.filter(a => String(a.ClassID) === String(s.ClassID) && matchTapel(a, tp)).forEach(a => {
            const { dates, att } = absenBaca(a);
            (att[s.StudentID] || []).slice(0, dates.length).forEach(v => { if (['H', 'S', 'I', 'A'].includes(v)) { n++; if (v === 'H') h++; } });
        });
        const nums = [];
        db.grades.filter(g => String(g.ClassID) === String(s.ClassID) && matchTapel(g, tp)).forEach(g => {
            let gd = {}; try { gd = JSON.parse(g.GradesData || '{}'); } catch (e) { }
            (gd[s.StudentID] || []).forEach(v => { const x = parseFloat(v); if (agIsiNilai(v) && !isNaN(x)) nums.push(x); });
        });
        const poin = (db.poin || []).filter(p => String(p.StudentID) === String(s.StudentID)).reduce((t, p) => t + (Number(p.PoinReward) || 0) - (Number(p.PoinPelanggaran) || 0), 0);
        return { hadir: n ? Math.round(h / n * 100) + '%' : '-', nilai: nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1).replace('.', ',') : '-', poin: (poin > 0 ? '+' : '') + poin };
    }
    function renderStudentsTable() {
        const sel = document.getElementById('select-kelas-manajemen'), box = document.getElementById('kelas-konten'); if (!sel || !box) return;
        let cid = sel.value;
        if ((!cid || cid === 'All') && db.classes.length) {
            let ingat = ''; try { ingat = localStorage.getItem(KELAS_INGAT_KEY) || ''; } catch (e) { }
            cid = db.classes.some(c => String(c.ClassID) === ingat) ? ingat : String(db.classes[0].ClassID); sel.value = cid;
        }
        const jml = c => db.students.filter(s => String(s.ClassID) === String(c.ClassID) && !siswaSudahKeluar(s)).length;
        let html = `<div class="ag-classgrid">${db.classes.map(c => {
            const on = String(c.ClassID) === String(cid);
            return `<button type="button" class="ag-pcard ag-classcard${on ? ' on' : ''}" aria-pressed="${on}" onclick="kelasPilih('${escapeHtml(c.ClassID)}')"><b>${escapeHtml(c.ClassName)}</b><small>${jml(c)} siswa</small></button>`;
        }).join('')}<button type="button" class="ag-pcard ag-pcard-new" onclick="showAddClassModal()"><i class="bi bi-plus-lg"></i> Kelas baru</button></div>`;
        if (!cid) { box.innerHTML = html + '<div class="card-custom"><div class="card-body"><div class="ag-empty"><i class="bi bi-people"></i><p>Belum ada kelas. Buat kelas pertama Anda.</p></div></div></div>'; return; }
        const q = (document.getElementById('search-student-manajemen')?.value || '').toLowerCase().trim();
        const semua = db.students.filter(s => String(s.ClassID) === String(cid));
        const aktif = semua.filter(s => !siswaSudahKeluar(s)), keluar = semua.filter(s => siswaSudahKeluar(s));
        const cocok = s => !q || [s.StudentName, s.NIS, s.NISN, s.ParentPhone].some(v => v && String(v).toLowerCase().includes(q));
        const stds = aktif.filter(cocok), stdsKeluar = keluar.filter(cocok);
        const L = aktif.filter(s => s.JenisKelamin !== 'P').length;
        if (kelasDetailId && !semua.some(s => s.StudentID === kelasDetailId)) kelasDetailId = null;
        html += `<div class="ag-split"><div class="card-custom ag-split-main"><div class="card-body ag-panel">
            <div class="ag-toolbar">
                <label class="ag-search"><i class="bi bi-search"></i><span class="visually-hidden">Cari siswa</span>
                    <input type="search" id="search-student-manajemen" placeholder="Cari nama, NIS, atau no. HP" value="${escapeHtml(q)}" oninput="renderStudentsTable(); const el=document.getElementById('search-student-manajemen'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);"></label>
                <button type="button" class="ag-btn ag-btn-primary" onclick="showAddStudentModal()"><i class="bi bi-person-plus"></i> Tambah siswa</button>
                <button type="button" class="ag-btn" onclick="showUploadExcelModal()"><i class="bi bi-upload"></i> Impor dari Excel</button>
                <button type="button" class="ag-btn ag-btn-wa" onclick="kelasModePilih = !kelasModePilih; renderStudentsTable()" aria-pressed="${kelasModePilih}"><i class="bi bi-whatsapp"></i> ${kelasModePilih ? 'Batal pilih' : 'Kirim WA ke orang tua'}</button>
            </div>
            <div class="ag-steprow"><span class="ag-hint">${aktif.length} siswa · ${L} laki-laki · ${aktif.length - L} perempuan${keluar.length ? ` · ${keluar.length} keluar/pindah` : ''}</span>
                <button type="button" class="ag-linkbtn ag-danger" onclick="deleteClass()">Hapus kelas ini</button></div>`;
        if (kelasModePilih) {
            html += `<div class="ag-banner ag-banner-ok"><i class="bi bi-whatsapp"></i><span>Centang siswa yang orang tuanya akan dikirimi pesan (hanya yang punya no. HP).</span>
                <button type="button" class="ag-linkbtn" onclick="document.querySelectorAll('.chk-std:not(:disabled)').forEach(c => c.checked = true)">Pilih semua</button>
                <button type="button" class="ag-btn ag-btn-primary" onclick="openBroadcastModal()">Lanjut tulis pesan</button></div>`;
        }
        html += '<div class="ag-list" role="list">';
        if (!stds.length) html += `<p class="ag-empty mb-0">${q ? 'Tidak ada siswa yang cocok dengan pencarian.' : 'Belum ada siswa di kelas ini. Ketuk "Tambah siswa" atau "Impor dari Excel".'}</p>`;
        const barisSiswa = (s, bolehPilih) => {
            const on = s.StudentID === kelasDetailId, ortu = s.NamaAyah || s.NamaIbu || s.NamaWali || '-', sid = escapeHtml(s.StudentID);
            const ini = String(s.StudentName || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
            return `<div class="ag-studentrow${on ? ' on' : ''}" role="listitem">
                ${kelasModePilih && bolehPilih ? `<input type="checkbox" class="chk-std form-check-input" value="${sid}" aria-label="Pilih ${escapeHtml(s.StudentName)}" ${s.ParentPhone ? '' : 'disabled'}>` : ''}
                <button type="button" class="ag-studentbtn" onclick="kelasBukaDetail('${sid}')" aria-expanded="${on}">
                    <span class="ag-avatar ${s.JenisKelamin === 'P' ? 'p' : 'l'}">${escapeHtml(ini)}</span>
                    <span class="ag-studentmain"><b>${escapeHtml(s.StudentName)}${siswaLabelHtml(s)}</b><small>NIS ${escapeHtml(s.NIS || '-')} · ${s.JenisKelamin === 'P' ? 'Perempuan' : 'Laki-laki'}</small></span>
                    <span class="ag-studentortu">${escapeHtml(ortu)}${s.ParentPhone ? `<small><i class="bi bi-whatsapp"></i> ${escapeHtml(s.ParentPhone)}</small>` : '<small class="text-muted">Belum ada no. HP</small>'}</span>
                    <i class="bi bi-chevron-right ag-chev" aria-hidden="true"></i></button></div>`;
        };
        stds.forEach(s => { html += barisSiswa(s, true); });
        html += '</div>';
        if (stdsKeluar.length) {
            const bukaKeluar = kelasKeluarBuka || stdsKeluar.some(s => s.StudentID === kelasDetailId);
            html += `<details class="ag-keluarbox"${bukaKeluar ? ' open' : ''} ontoggle="kelasKeluarBuka=this.open">
                <summary><i class="bi bi-box-arrow-right"></i> Siswa keluar / pindah (${stdsKeluar.length})</summary>
                <p class="ag-hint mb-2">Tidak muncul lagi di absensi dan input nilai setelah tanggal keluar. Nilai & absensi sebelumnya tetap ada di rekap, ekspor, dan rapor.</p>
                <div class="ag-list" role="list">${stdsKeluar.map(s => barisSiswa(s, false)).join('')}</div></details>`;
        }
        html += '</div></div>';
        // Panel detail
        const d = semua.find(s => s.StudentID === kelasDetailId);
        html += `<div class="ag-detailpanel${d ? ' open' : ''}" id="kelas-detail">`;
        if (d) {
            const r = kelasRingkasSiswa(d), sid = escapeHtml(d.StudentID), st = siswaStatus(d.StudentID);
            const ttl = (d.TempatLahir ? d.TempatLahir + ', ' : '') + (d.TanggalLahir ? formatTanggalIndo(d.TanggalLahir) : '-');
            html += `<div class="card-custom"><div class="card-body ag-panel">
                <div class="ag-detailhead"><span class="ag-avatar lg ${d.JenisKelamin === 'P' ? 'p' : 'l'}">${escapeHtml(String(d.StudentName || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase())}</span>
                    <div class="flex-grow-1"><b>${escapeHtml(d.StudentName)}</b><small>${escapeHtml(jadwalKelasNama(d.ClassID))}</small></div>
                    <button type="button" class="ag-iconbtn ag-iconbtn-sm" onclick="kelasDetailId=null; renderStudentsTable()" aria-label="Tutup detail"><i class="bi bi-x-lg"></i></button></div>
                <dl class="ag-dl">
                    <dt>NIS / NISN</dt><dd>${escapeHtml(d.NIS || '-')} / ${escapeHtml(d.NISN || '-')}</dd>
                    <dt>Jenis kelamin</dt><dd>${d.JenisKelamin === 'P' ? 'Perempuan' : 'Laki-laki'}</dd>
                    <dt>Agama</dt><dd>${escapeHtml(d.Agama || '-')}</dd>
                    <dt>Tempat, tgl lahir</dt><dd>${escapeHtml(ttl)}</dd>
                    <dt>Alamat</dt><dd>${escapeHtml(d.Alamat || '-')}</dd>
                    <dt>Ayah / Ibu</dt><dd>${escapeHtml(d.NamaAyah || '-')} / ${escapeHtml(d.NamaIbu || '-')}</dd>
                    ${d.NamaWali ? `<dt>Wali</dt><dd>${escapeHtml(d.NamaWali)}</dd>` : ''}
                    <dt>No. HP ortu</dt><dd>${escapeHtml(d.ParentPhone || '-')}</dd>
                    ${st.masuk ? `<dt>Masuk kelas</dt><dd>${escapeHtml(formatTanggalIndo(st.masuk))}${st.asal ? ' · dari ' + escapeHtml(st.asal) : ''}</dd>` : ''}
                    ${st.keluar ? `<dt>${st.alasan === 'Pindah kelas' ? 'Pindah kelas' : 'Keluar'}</dt><dd>Mulai ${escapeHtml(formatTanggalIndo(st.keluar))}${st.alasan && st.alasan !== 'Pindah kelas' ? ' · ' + escapeHtml(st.alasan) : ''}${st.tujuan ? ' · ke ' + escapeHtml(st.tujuan) : ''}</dd>` : ''}
                </dl>
                <div class="ag-btngrid">
                    <button type="button" class="ag-btn ag-btn-primary" onclick="editStudent('${sid}')"><i class="bi bi-pencil-square"></i> Ubah data</button>
                    <button type="button" class="ag-btn" onclick="openRaporForStudent('${sid}')"><i class="bi bi-printer"></i> Buka rapor</button>
                    <button type="button" class="ag-btn ag-btn-wa" onclick="kelasWA('${sid}')"><i class="bi bi-whatsapp"></i> WhatsApp ortu</button>
                    ${st.keluar ? `<button type="button" class="ag-btn" onclick="siswaAktifkanLagi('${sid}')"><i class="bi bi-arrow-counterclockwise"></i> Aktifkan lagi</button>`
                        : `<button type="button" class="ag-btn" onclick="siswaTandaiKeluar('${sid}')"><i class="bi bi-box-arrow-right"></i> Keluar / pindah</button>`}
                    <button type="button" class="ag-btn ag-btn-danger-outline" onclick="deleteStudent('${sid}')"><i class="bi bi-trash"></i> Hapus siswa</button>
                </div>
                <div class="ag-sum3 ag-sum3-mini">
                    <div class="ag-sumbox st-H"><b>${r.hadir}</b><span>Kehadiran</span></div>
                    <div class="ag-sumbox st-S"><b>${r.nilai}</b><span>Rata-rata nilai</span></div>
                    <div class="ag-sumbox st-I"><b>${r.poin}</b><span>Poin</span></div>
                </div>
                <p class="ag-hint mb-0">Ringkasan TP ${escapeHtml(getActiveTapel())}.</p>
            </div></div>`;
        } else {
            html += `<div class="card-custom ag-detail-empty"><div class="card-body"><div class="ag-empty"><i class="bi bi-person-badge"></i><p>Ketuk nama siswa untuk melihat data lengkap dan tombol Ubah, Rapor, WhatsApp, atau Hapus.</p></div></div></div>`;
        }
        html += '</div></div>';
        box.innerHTML = html;
    }
    function kelasBukaDetail(sid) { kelasDetailId = kelasDetailId === sid ? null : sid; renderStudentsTable(); }
    function kelasWA(sid) {
        const s = db.students.find(x => x.StudentID === sid);
        if (!s || !s.ParentPhone) return Swal.fire('Nomor belum ada', 'Nomor HP orang tua belum diisi. Ketuk "Ubah data" untuk menambahkannya.', 'info');
        let phone = String(s.ParentPhone).replace(/\D/g, ''); if (phone.startsWith('0')) phone = '62' + phone.slice(1);
        const a = document.createElement('a'); a.target = '_blank'; a.rel = 'noopener'; a.href = 'https://api.whatsapp.com/send?phone=' + phone;
        document.body.appendChild(a); a.click(); a.remove();
    }
    async function siswaTandaiKeluar(sid) {
        const s = db.students.find(x => x.StudentID === sid); if (!s) return;
        const r = await Swal.fire({
            title: 'Tandai siswa keluar',
            html: `<p class="mb-3"><b>${escapeHtml(s.StudentName)}</b> tidak akan muncul lagi di absensi dan input nilai mulai tanggal di bawah.
                    Nilai & absensi sebelumnya <b>tetap tersimpan</b> dan tampil di rekap, ekspor, dan rapor.</p>
                <div class="text-start d-grid gap-2">
                    <label class="small fw-bold">Keluar mulai tanggal<input type="date" id="kel-tgl" class="form-control mt-1" value="${agTglHariIni()}"></label>
                    <label class="small fw-bold">Alasan<select id="kel-alasan" class="form-select mt-1">
                        <option>Pindah sekolah</option><option>Mutasi</option><option>Mengundurkan diri</option><option>Lainnya</option></select></label>
                    <label class="small fw-bold">Sekolah tujuan / keterangan <span class="fw-normal text-muted">(opsional)</span><input type="text" id="kel-tujuan" class="form-control mt-1" placeholder="Contoh: SDN 2 Sukamaju"></label>
                    <p class="small text-muted mb-0">Pindah ke kelas lain di sekolah ini? Tutup dialog ini, ketuk <b>Ubah data</b>, lalu ganti kelasnya.</p>
                </div>`,
            showCancelButton: true, confirmButtonText: 'Tandai keluar', cancelButtonText: 'Batal', focusConfirm: false,
            preConfirm: () => {
                const tgl = document.getElementById('kel-tgl').value;
                if (!tgl) { Swal.showValidationMessage('Pilih tanggal keluar.'); return false; }
                return { keluar: tgl, alasan: document.getElementById('kel-alasan').value, tujuan: document.getElementById('kel-tujuan').value.trim() };
            }
        });
        if (!r.isConfirmed) return;
        siswaSimpanStatus(sid, Object.assign({}, siswaStatus(sid), r.value));
        const dibersihkan = siswaBersihkanHadir(sid);
        syncDB(); renderStudentsTable();
        Swal.fire({
            icon: 'success', title: 'Ditandai keluar',
            text: (r.value.keluar > agTglHariIni() ? 'Siswa masih tampil sampai tanggal keluar.' : 'Siswa dipindah ke bagian "Siswa keluar / pindah".') +
                (dibersihkan ? ` ${dibersihkan} tanda Hadir otomatis sejak tanggal keluar dikosongkan.` : ''),
            timer: 3200, showConfirmButton: false
        });
    }
    function siswaAktifkanLagi(sid) {
        const st = Object.assign({}, siswaStatus(sid));
        delete st.keluar; delete st.alasan; delete st.tujuan;
        siswaSimpanStatus(sid, st);
        syncDB(); renderStudentsTable();
        Swal.fire({ icon: 'success', title: 'Siswa aktif lagi', timer: 1400, showConfirmButton: false });
    }
    function deleteStudent(studentId) {
        const s = db.students.find(x => x.StudentID === studentId);
        Swal.fire({
            title: 'Hapus siswa?', icon: 'warning',
            html: `<b>${escapeHtml(s ? s.StudentName : 'Siswa ini')}</b> akan dihapus. Nilai & absensinya <b>tidak akan tampil lagi</b> di rekap, ekspor, maupun rapor.<br><br>
                Hapus hanya untuk <b>salah input</b>. Jika siswa keluar atau pindah sekolah, pilih <b>Tandai keluar</b> agar datanya tetap ada.`,
            showCancelButton: true, showDenyButton: !siswaStatus(studentId).keluar,
            confirmButtonColor: '#C44747', confirmButtonText: 'Tetap hapus', denyButtonText: 'Tandai keluar', denyButtonColor: '#172B4D', cancelButtonText: 'Batal'
        }).then(result => {
            if (result.isDenied) return siswaTandaiKeluar(studentId);
            if (!result.isConfirmed) return;
            db.students = db.students.filter(x => x.StudentID !== studentId);
            siswaSimpanStatus(studentId, {});
            if (kelasDetailId === studentId) kelasDetailId = null;
            syncDB(); renderStudentsTable();
            Swal.fire({ icon: 'success', title: 'Terhapus', timer: 1200, showConfirmButton: false });
        });
    }

    // --- Absensi ---
    // =====================================================================
    // ABSENSI — "Input Harian" (satu tanggal, daftar ke bawah) + "Rekap Bulanan"
    // Struktur data TIDAK berubah: db.attendance per kelas + bulan + TP, berisi
    // DatesData [tanggal kolom] dan AttendanceData { StudentID: [status per kolom] }.
    // =====================================================================
    const AG_STATUS = [{ k: 'H', label: 'Hadir' }, { k: 'S', label: 'Sakit' }, { k: 'I', label: 'Izin' }, { k: 'A', label: 'Alpha' }];
    const AG_NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const AG_HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    function agTglHariIni() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function agGeserTgl(iso, n) {
        const p = String(iso).split('-').map(Number); const d = new Date(p[0], p[1] - 1, p[2] + n);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    // Tombol "Pilih tanggal": buka kalender bawaan browser dari klik di mana pun pada tombol.
    // Bila browser tidak mendukung showPicker, kotak tanggal ditampilkan agar bisa diisi langsung.
    function agBukaKalender(ev, el) {
        const inp = el.querySelector('input[type="date"]'); if (!inp || ev.target === inp) return;
        ev.preventDefault();
        try { if (typeof inp.showPicker === 'function') { inp.showPicker(); return; } } catch (e) { }
        el.classList.add('ag-datepick-manual'); inp.focus();
    }
    function agHariKe(iso) { const p = String(iso).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).getDay(); }
    function agTglPendek(iso) { if (!iso) return 'Tanpa tanggal'; const p = iso.split('-'); return Number(p[2]) + ' ' + AG_NAMA_BULAN[Number(p[1]) - 1].slice(0, 3); }
    function agIsiNilai(v) { return v !== undefined && v !== null && String(v).trim() !== ''; }

    let absenMode = 'harian';            // 'harian' | 'rekap'
    let absenTanggal = agTglHariIni();
    let absenCari = '';

    function absenSiswa(cid) { return db.students.filter(s => String(s.ClassID) === String(cid)); }

    // =====================================================================
    // STATUS SISWA — masuk / keluar / pindah kelas di tengah tahun pelajaran.
    // Disimpan di db.config.statusSiswa { StudentID: { masuk, keluar, alasan, tujuan, asal } }
    // (Code.gs & sheet Students tidak berubah). Siswa aktif pada tanggal t bila
    // (tanpa masuk atau t >= masuk) dan (tanpa keluar atau t < keluar).
    // Siswa keluar TIDAK dihapus: nilai/absensi sebelum tanggal keluar tetap tampil di rekap & rapor.
    // =====================================================================
    function siswaStatusSemua() {
        if (!db.config) db.config = {};
        let m = db.config.statusSiswa;
        if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { m = {}; } }
        if (!m || typeof m !== 'object' || Array.isArray(m)) m = {};
        db.config.statusSiswa = m;
        return m;
    }
    function siswaStatus(sid) { return siswaStatusSemua()[String(sid)] || {}; }
    function siswaSimpanStatus(sid, data) {
        const m = siswaStatusSemua(), bersih = {};
        Object.keys(data || {}).forEach(k => { if (data[k]) bersih[k] = String(data[k]).trim(); });
        if (Object.keys(bersih).length) m[String(sid)] = bersih; else delete m[String(sid)];
    }
    function siswaAktifRentang(s, dari, sampai) {
        const st = siswaStatus(s.StudentID);
        return (!st.masuk || !sampai || st.masuk <= sampai) && (!st.keluar || !dari || st.keluar > dari);
    }
    function siswaAktifTgl(s, tgl) { return siswaAktifRentang(s, tgl, tgl); }
    // Hapus tanda "H" otomatis pada tanggal di luar masa aktif siswa (sebelum masuk / sejak keluar).
    // S/I/A yang sengaja diisi guru dibiarkan. Mengembalikan jumlah yang dihapus.
    function siswaBersihkanHadir(sid) {
        const s = db.students.find(x => String(x.StudentID) === String(sid)); if (!s) return 0;
        let n = 0;
        db.attendance.filter(a => String(a.ClassID) === String(s.ClassID)).forEach(rec => {
            const { dates, att } = absenBaca(rec), row = att[s.StudentID]; if (!Array.isArray(row)) return;
            let ubah = false;
            dates.forEach((tgl, i) => { if (tgl && row[i] === 'H' && !siswaAktifTgl(s, tgl)) { row[i] = '-'; n++; ubah = true; } });
            if (ubah) absenTulis(rec, dates, att);
        });
        return n;
    }
    function absenSiswaTgl(cid, tgl) { return absenSiswa(cid).filter(s => siswaAktifTgl(s, tgl)); }
    function siswaSudahKeluar(s) { const k = siswaStatus(s.StudentID).keluar; return !!k && k <= agTglHariIni(); }
    function rentangSemester(sem, tapel) {
        const y = parseInt(String(tapel || getActiveTapel()).slice(0, 4), 10);
        if (isNaN(y)) return { dari: '', sampai: '' };
        return sem === 'genap' ? { dari: (y + 1) + '-01-01', sampai: (y + 1) + '-06-30' } : { dari: y + '-07-01', sampai: y + '-12-31' };
    }
    function rentangBulan(m, tapel) {
        const y = parseInt(String(tapel || getActiveTapel()).slice(0, 4), 10) + (Number(m) <= 6 ? 1 : 0);
        if (isNaN(y)) return { dari: '', sampai: '' };
        return { dari: `${y}-${m}-01`, sampai: `${y}-${m}-31` };
    }
    // Siswa sekelas yang aktif (setidaknya sebagian) pada semester itu; tanpa sem = semester hari ini.
    function siswaKelas(cid, sem, tapel) {
        const r = rentangSemester(sem || semesterDariTanggal(agTglHariIni()), tapel);
        return absenSiswa(cid).filter(s => siswaAktifRentang(s, r.dari, r.sampai));
    }
    // Label kecil di samping nama: "Keluar 12 Okt" / "Masuk 3 Nov" bila terjadi dalam rentang yang dilihat.
    function siswaLabel(s, dari, sampai) {
        const st = siswaStatus(s.StudentID);
        if (st.keluar && (!sampai || st.keluar <= sampai)) return (st.alasan === 'Pindah kelas' ? 'Pindah ' : 'Keluar ') + agTglPendek(st.keluar);
        if (st.masuk && (!dari || st.masuk >= dari)) return 'Masuk ' + agTglPendek(st.masuk);
        return '';
    }
    function siswaLabelHtml(s, dari, sampai) { const t = siswaLabel(s, dari, sampai); return t ? ` <span class="ag-badge ag-badge-xs b-kosong">${escapeHtml(t)}</span>` : ''; }
    function absenCariRec(cid, month) {
        return db.attendance.find(a => String(a.ClassID) === String(cid) && String(a.MonthYear) === String(month) && matchTapel(a, getActiveTapel()));
    }
    function absenBaca(rec) {
        let dates = [], att = {};
        if (rec) { try { dates = JSON.parse(rec.DatesData) || []; } catch (e) { } try { att = JSON.parse(rec.AttendanceData) || {}; } catch (e) { } }
        if (!Array.isArray(dates)) dates = [];
        if (!att || typeof att !== 'object') att = {};
        return { dates, att };
    }
    function absenTulis(rec, dates, att) {
        rec.DatesData = JSON.stringify(dates); rec.AttendanceData = JSON.stringify(att);
        rec.TahunPelajaran = rec.TahunPelajaran || getActiveTapel();
    }
    function absenBulanAktif() {
        return absenMode === 'rekap' ? document.getElementById('absen-bulan').value : absenTanggal.slice(5, 7);
    }
    // Pastikan ada kolom untuk tanggal ini (dibuat dengan semua siswa "H"). Kolom disisipkan urut tanggal.
    function absenPastikanKolom(cid, tgl) {
        const month = tgl.slice(5, 7);
        let rec = absenCariRec(cid, month);
        if (!rec) {
            rec = { RecordID: 'A' + Date.now(), ClassID: cid, MonthYear: month, TahunPelajaran: getActiveTapel(), DatesData: '[]', AttendanceData: '{}' };
            db.attendance.push(rec);
        }
        const { dates, att } = absenBaca(rec);
        let idx = dates.indexOf(tgl);
        if (idx >= 0) return { rec, idx };
        const n = dates.length;
        idx = dates.findIndex(d => !d || d > tgl); if (idx < 0) idx = n;
        dates.splice(idx, 0, tgl);
        const kelas = new Set(absenSiswaTgl(cid, tgl).map(s => String(s.StudentID)));
        new Set([...Object.keys(att), ...kelas]).forEach(sid => {
            const row = Array.isArray(att[sid]) ? att[sid].slice(0, n) : [];
            while (row.length < n) row.push('-');
            row.splice(idx, 0, kelas.has(String(sid)) ? 'H' : '-');
            att[sid] = row;
        });
        absenTulis(rec, dates, att);
        return { rec, idx };
    }
    function absenSetMode(m) { if (m === 'rekap' && absenMode !== 'rekap') document.getElementById('absen-bulan').value = absenTanggal.slice(5, 7); absenMode = m; loadAbsensiData(); }
    function absenKeTanggal(tgl) { if (!tgl) return; absenTanggal = tgl; absenMode = 'harian'; loadAbsensiData(); }
    function absenGeserHari(n) { absenKeTanggal(agGeserTgl(absenTanggal, n)); }

    function loadAbsensiData() {
        const cid = document.getElementById('absen-kelas').value;
        const box = document.getElementById('absen-konten');
        document.getElementById('absen-tab-harian').classList.toggle('active', absenMode === 'harian');
        document.getElementById('absen-tab-rekap').classList.toggle('active', absenMode === 'rekap');
        document.getElementById('absen-tab-harian').setAttribute('aria-selected', absenMode === 'harian');
        document.getElementById('absen-tab-rekap').setAttribute('aria-selected', absenMode === 'rekap');
        document.getElementById('absen-bulan-wrap').style.display = absenMode === 'rekap' ? '' : 'none';
        if (!cid) {
            box.innerHTML = '<div class="alert alert-secondary text-center mb-0">Pilih kelas terlebih dahulu.</div>';
            return;
        }
        if (!absenSiswa(cid).length) {
            box.innerHTML = '<div class="alert alert-secondary text-center mb-0">Belum ada siswa di kelas ini. Tambahkan siswa di menu Manajemen Kelas.</div>';
            return;
        }
        if (absenMode === 'rekap') renderAbsenRekap(cid); else renderAbsenHarian(cid);
        renderChartAbsensi();
    }

    function renderAbsenHarian(cid) {
        const tgl = absenTanggal, month = tgl.slice(5, 7);
        const rec = absenCariRec(cid, month), { dates, att } = absenBaca(rec);
        const idx = dates.indexOf(tgl), ada = idx >= 0;
        const stds = absenSiswaTgl(cid, tgl);
        const status = sid => ada ? ((att[sid] || [])[idx] || '-') : 'H';
        const hitung = { H: 0, S: 0, I: 0, A: 0 };
        stds.forEach(s => { const v = status(s.StudentID); if (hitung[v] !== undefined) hitung[v]++; });
        const hariIni = agTglHariIni();
        let tag = '', tagCls = '';
        if (tgl === hariIni) { tag = 'Hari ini'; tagCls = 'ag-tag-today'; }
        else if (tgl > hariIni) { tag = 'Tanggal mendatang'; tagCls = 'ag-tag-warn'; }
        if (agHariKe(tgl) === 0) { tag = (tag ? tag + ' · ' : '') + 'Hari Minggu'; tagCls = 'ag-tag-warn'; }
        const q = absenCari.trim().toLowerCase();

        let html = `
        <div class="ag-nav">
            <button type="button" class="ag-iconbtn" onclick="absenGeserHari(-1)" aria-label="Hari sebelumnya"><i class="bi bi-chevron-left"></i></button>
            <div class="ag-nav-mid">
                <div class="ag-nav-title">${escapeHtml(formatTanggalIndo(tgl))}</div>
                <div class="ag-nav-sub ${tagCls}">${tag ? escapeHtml(tag) : (ada ? 'Data tersimpan' : '&nbsp;')}</div>
            </div>
            <button type="button" class="ag-iconbtn" onclick="absenGeserHari(1)" aria-label="Hari berikutnya"><i class="bi bi-chevron-right"></i></button>
            <div class="ag-nav-tools">
                ${tgl !== hariIni ? '<button type="button" class="ag-btn" onclick="absenKeTanggal(agTglHariIni())">Hari ini</button>' : ''}
                <label class="ag-btn ag-datepick" title="Pilih tanggal" onclick="agBukaKalender(event, this)"><i class="bi bi-calendar3"></i><span>Pilih tanggal</span>
                    <input type="date" value="${tgl}" onchange="absenKeTanggal(this.value)" aria-label="Pilih tanggal absensi"></label>
            </div>
        </div>
        <div class="ag-sum4">
            ${AG_STATUS.map(st => `<div class="ag-sumbox st-${st.k}"><b>${hitung[st.k]}</b><span>${st.label}</span></div>`).join('')}
        </div>`;
        if (ada) {
            html += `<div class="ag-banner ag-banner-ok"><i class="bi bi-check2-circle"></i><span>Absensi tanggal ini tersimpan otomatis setiap kali Anda mengubah status.</span>
                <button type="button" class="ag-linkbtn ag-danger" onclick="absenHapusTanggal()">Hapus absensi tanggal ini</button></div>`;
        } else {
            html += `<div class="ag-banner ag-banner-warn"><i class="bi bi-info-circle"></i><span><b>Belum ada absensi untuk tanggal ini.</b> Semua siswa ditampilkan Hadir. Ketuk siswa yang tidak hadir (langsung tersimpan), atau simpan semua Hadir.</span>
                <button type="button" class="ag-btn ag-btn-primary" onclick="absenSemuaHadir()"><i class="bi bi-check2-all"></i> Simpan: semua Hadir</button></div>`;
        }
        html += `<div class="ag-toolbar">
            <label class="ag-search"><i class="bi bi-search"></i><span class="visually-hidden">Cari nama siswa</span>
                <input type="search" placeholder="Cari nama siswa" value="${escapeHtml(absenCari)}" oninput="absenCari=this.value; absenFilterNama()"></label>
            ${ada ? '<button type="button" class="ag-btn ag-btn-outline-success" onclick="absenSemuaHadir()"><i class="bi bi-check2-all"></i> Tandai semua Hadir</button>' : ''}
        </div>
        <div class="ag-list" role="list" id="absen-list">`;
        stds.forEach((s, i) => {
            const v = status(s.StudentID), sid = escapeHtml(s.StudentID);
            const tampil = !q || String(s.StudentName).toLowerCase().includes(q);
            html += `<div class="ag-row${v !== 'H' ? ' ag-row-mark' : ''}" role="listitem" data-nama="${escapeHtml(String(s.StudentName).toLowerCase())}"${tampil ? '' : ' hidden'}>
                <span class="ag-no">${i + 1}</span>
                <span class="ag-name">${escapeHtml(s.StudentName)}</span>
                <div class="ag-seg" role="group" aria-label="Kehadiran ${escapeHtml(s.StudentName)}">
                    ${AG_STATUS.map(st => `<button type="button" class="ag-st st-${st.k}${v === st.k ? ' on' : ''}" aria-pressed="${v === st.k}" aria-label="${st.label}" data-absen-btn="${sid}-${st.k}" onclick="absenSetStatus('${sid}','${st.k}')"><span class="ag-st-full">${st.label}</span><span class="ag-st-short">${st.k}</span></button>`).join('')}
                </div>
                <button type="button" class="ag-iconbtn ag-wa" onclick="sendWAAbsen('${sid}')" title="Kirim rekap ke WA orang tua" aria-label="Kirim rekap ke WA orang tua ${escapeHtml(s.StudentName)}"><i class="bi bi-whatsapp"></i></button>
            </div>`;
        });
        html += '</div>';
        document.getElementById('absen-konten').innerHTML = html;
    }
    function absenFilterNama() {
        const q = absenCari.trim().toLowerCase();
        document.querySelectorAll('#absen-list .ag-row').forEach(r => { r.hidden = !!q && !r.dataset.nama.includes(q); });
    }
    function absenSetStatus(sid, k) {
        const cid = document.getElementById('absen-kelas').value; if (!cid) return;
        const fokus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.absenBtn : null;
        const { rec, idx } = absenPastikanKolom(cid, absenTanggal);
        const { dates, att } = absenBaca(rec);
        const row = Array.isArray(att[sid]) ? att[sid] : [];
        while (row.length < dates.length) row.push('-');
        row[idx] = k; att[sid] = row;
        absenTulis(rec, dates, att); syncDB();
        renderAbsenHarian(cid); renderChartAbsensi();
        if (fokus) document.querySelector(`[data-absen-btn="${CSS.escape(sid + '-' + k)}"]`)?.focus({ preventScroll: true });
        warnTapelMismatch('absen', absenTanggal);
    }
    async function absenSemuaHadir() {
        const cid = document.getElementById('absen-kelas').value; if (!cid) return;
        const rec0 = absenCariRec(cid, absenTanggal.slice(5, 7)), b0 = absenBaca(rec0), i0 = b0.dates.indexOf(absenTanggal);
        if (i0 >= 0) {
            const adaLain = absenSiswaTgl(cid, absenTanggal).some(s => ((b0.att[s.StudentID] || [])[i0] || '-') !== 'H');
            if (adaLain) {
                const r = await Swal.fire({ icon: 'question', title: 'Tandai semua Hadir?', text: 'Status Sakit, Izin, dan Alpha pada tanggal ini akan diganti menjadi Hadir.', showCancelButton: true, confirmButtonText: 'Ya, semua Hadir', cancelButtonText: 'Batal' });
                if (!r.isConfirmed) return;
            }
        }
        const { rec, idx } = absenPastikanKolom(cid, absenTanggal);
        const { dates, att } = absenBaca(rec);
        absenSiswaTgl(cid, absenTanggal).forEach(s => { const row = Array.isArray(att[s.StudentID]) ? att[s.StudentID] : []; while (row.length < dates.length) row.push('-'); row[idx] = 'H'; att[s.StudentID] = row; });
        absenTulis(rec, dates, att); syncDB(); loadAbsensiData();
        warnTapelMismatch('absen', absenTanggal);
    }
    function absenHapusTanggal() {
        const cid = document.getElementById('absen-kelas').value; if (!cid) return;
        const rec = absenCariRec(cid, absenTanggal.slice(5, 7)); if (!rec) return;
        Swal.fire({
            title: 'Hapus absensi tanggal ini?', text: `Semua status kehadiran pada ${formatTanggalIndo(absenTanggal)} akan dihapus.`, icon: 'warning',
            showCancelButton: true, confirmButtonColor: '#C44747', confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal'
        }).then(r => {
            if (!r.isConfirmed) return;
            const { dates, att } = absenBaca(rec), idx = dates.indexOf(absenTanggal); if (idx < 0) return;
            dates.splice(idx, 1);
            Object.keys(att).forEach(sid => { if (Array.isArray(att[sid])) att[sid].splice(idx, 1); });
            absenTulis(rec, dates, att); syncDB(); loadAbsensiData();
            Swal.fire({ icon: 'success', title: 'Terhapus', timer: 1300, showConfirmButton: false });
        });
    }

    function renderAbsenRekap(cid) {
        const month = document.getElementById('absen-bulan').value;
        const rb = rentangBulan(month), rec = absenCariRec(cid, month), { dates, att } = absenBaca(rec), stds = absenSiswa(cid).filter(s => siswaAktifRentang(s, rb.dari, rb.sampai));
        const box = document.getElementById('absen-konten');
        if (!dates.length) {
            box.innerHTML = `<div class="ag-empty"><i class="bi bi-calendar-x"></i><p>Belum ada absensi di bulan ${AG_NAMA_BULAN[Number(month) - 1]}.</p>
                <button type="button" class="ag-btn ag-btn-primary" onclick="absenSetMode('harian')">Buka Input Harian</button></div>`;
            return;
        }
        let html = `<div class="ag-legend">
            ${AG_STATUS.map(st => `<span><span class="ag-cellmini st-${st.k}">${st.k}</span>${st.label}</span>`).join('')}
            <span class="ag-legend-note">Ketuk sel untuk mengganti status. Ketuk tanggal untuk membuka Input Harian.</span></div>
        <div class="ag-tablewrap"><table class="ag-table"><thead><tr><th scope="col" class="ag-stick-l">Nama siswa</th>`;
        dates.forEach((d, i) => {
            html += d
                ? `<th scope="col"><button type="button" class="ag-datehead" onclick="absenKeTanggal('${d}')" title="Buka ${escapeHtml(formatTanggalIndo(d))}"><small>${AG_HARI_PENDEK[agHariKe(d)]}</small><b>${Number(d.slice(8, 10))}</b></button></th>`
                : `<th scope="col"><input type="date" class="ag-dateinput" aria-label="Isi tanggal kolom ${i + 1}" onchange="absenIsiTanggalKosong(${i}, this.value)" title="Kolom ini belum bertanggal"></th>`;
        });
        html += '<th scope="col" class="ag-stick-r">H · S · I · A</th></tr></thead><tbody>';
        stds.forEach(s => {
            const row = att[s.StudentID] || [], sid = escapeHtml(s.StudentID), t = { H: 0, S: 0, I: 0, A: 0 };
            html += `<tr><th scope="row" class="ag-stick-l"><span class="ag-namecell"><span>${escapeHtml(s.StudentName)}${siswaLabelHtml(s, rb.dari, rb.sampai)}</span><button type="button" class="ag-wa-mini" onclick="sendWAAbsen('${sid}')" title="Kirim rekap bulan ini ke WA orang tua" aria-label="Kirim rekap ke WA orang tua ${escapeHtml(s.StudentName)}"><i class="bi bi-whatsapp"></i></button></span></th>`;
            dates.forEach((d, i) => {
                const v = row[i] || '-'; if (t[v] !== undefined) t[v]++;
                html += `<td><button type="button" class="ag-cell st-${v === '-' ? 'kosong' : v}" onclick="absenSiklus('${sid}', ${i})" aria-label="${escapeHtml(s.StudentName)}, ${escapeHtml(d ? formatTanggalIndo(d) : 'kolom ' + (i + 1))}: ${v}">${v}</button></td>`;
            });
            html += `<td class="ag-stick-r ag-total"><span class="t-H">${t.H}</span> · <span class="t-S">${t.S}</span> · <span class="t-I">${t.I}</span> · <span class="t-A">${t.A}</span></td></tr>`;
        });
        html += '</tbody></table></div>';
        box.innerHTML = html;
    }
    function absenSiklus(sid, i) {
        const cid = document.getElementById('absen-kelas').value, rec = absenCariRec(cid, document.getElementById('absen-bulan').value); if (!rec) return;
        const { dates, att } = absenBaca(rec), urut = ['H', 'S', 'I', 'A', '-'];
        const row = Array.isArray(att[sid]) ? att[sid] : []; while (row.length < dates.length) row.push('-');
        row[i] = urut[(urut.indexOf(row[i] || '-') + 1) % urut.length]; att[sid] = row;
        const wrap = document.querySelector('#absen-konten .ag-tablewrap'), sx = wrap ? wrap.scrollLeft : 0, sy = wrap ? wrap.scrollTop : 0;
        absenTulis(rec, dates, att); syncDB(); renderAbsenRekap(cid); renderChartAbsensi();
        const w2 = document.querySelector('#absen-konten .ag-tablewrap'); if (w2) { w2.scrollLeft = sx; w2.scrollTop = sy; }
    }
    function absenIsiTanggalKosong(i, tgl) {
        const cid = document.getElementById('absen-kelas').value, month = document.getElementById('absen-bulan').value, rec = absenCariRec(cid, month); if (!rec || !tgl) return;
        const { dates, att } = absenBaca(rec);
        if (tgl.slice(5, 7) !== month) return Swal.fire('Bulan tidak cocok', `Pilih tanggal di bulan ${AG_NAMA_BULAN[Number(month) - 1]}.`, 'warning').then(() => renderAbsenRekap(cid));
        if (dates.includes(tgl)) return Swal.fire('Tanggal sudah ada', 'Tanggal ini sudah punya kolom absensi sendiri.', 'info').then(() => renderAbsenRekap(cid));
        dates[i] = tgl; absenTulis(rec, dates, att); syncDB(); renderAbsenRekap(cid);
    }

    function renderChartAbsensi() {
        if (!document.getElementById('chartAbsensi')) return;   // grafik kehadiran sudah tidak ditampilkan
        const cid = document.getElementById('absen-kelas').value;
        const { dates, att } = absenBaca(absenCariRec(cid, absenBulanAktif()));
        const t = { H: 0, S: 0, I: 0, A: 0 };
        absenSiswa(cid).forEach(s => (att[s.StudentID] || []).slice(0, dates.length).forEach(v => { if (t[v] !== undefined) t[v]++; }));
        if (chartAbsensiObj) chartAbsensiObj.destroy();
        chartAbsensiObj = new Chart(document.getElementById('chartAbsensi').getContext('2d'), {
            type: 'bar', data: { labels: ['Hadir', 'Sakit', 'Izin', 'Alpha'], datasets: [{ label: 'Kehadiran', data: [t.H, t.S, t.I, t.A], backgroundColor: ['#21865B', '#315E91', '#B7791F', '#C44747'], borderRadius: 5 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
        });
    }

    // Data tersimpan otomatis setiap perubahan; fungsi ini dipakai sebelum ekspor & tombol lama.
    function saveAbsensi(isSilent = false) {
        syncDB();
        if (!isSilent) Swal.fire({ icon: 'success', title: 'Tersimpan', text: 'Data Absensi disimpan', timer: 1500, showConfirmButton: false });
    }

    async function downloadAbsenExcelSederhana(semester) {
        const cid = document.getElementById('absen-kelas').value;
        if (!cid) return Swal.fire('Error', 'Pilih kelas', 'error');
        saveAbsensi(true); const className = db.classes.find(c => c.ClassID === cid)?.ClassName || cid;
        Swal.fire({ icon: 'info', title: 'Mengekspor', text: `Menyiapkan Excel...`, timer: 1500 });
        await ensureXLSX();
        const wb = XLSX.utils.book_new(), stds = siswaKelas(cid, semester);
        const targetMonths = semester === 'ganjil' ? ['07', '08', '09', '10', '11', '12'] : ['01', '02', '03', '04', '05', '06'];
        const monthNames = { '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr', '05': 'Mei', '06': 'Jun', '07': 'Jul', '08': 'Agu', '09': 'Sep', '10': 'Okt', '11': 'Nov', '12': 'Des' };
        let rekapSemester = {}; stds.forEach(s => rekapSemester[s.StudentID] = { Name: s.StudentName, H: 0, S: 0, I: 0, A: 0 });

        targetMonths.forEach(m => {
            const record = db.attendance.find(a => String(a.ClassID) === String(cid) && String(a.MonthYear) === String(m) && matchTapel(a, getActiveTapel()));
            let sDates = [], sAtt = {};
            if (record) { try { sDates = JSON.parse(record.DatesData); sAtt = JSON.parse(record.AttendanceData); } catch (e) { } }
            let maxCols = sDates.length > 0 ? sDates.length : 1;
            let headDates = Array.from({ length: maxCols }, (_, i) => sDates[i] || `K-${i + 1}`);
            let ws_data = [["Nama Siswa", ...headDates, "Total H", "Total S", "Total I", "Total A"]];

            stds.forEach(s => {
                let row = [s.StudentName], att = sAtt[s.StudentID] || Array(maxCols).fill('-');
                let mH = 0, mS = 0, mI = 0, mA = 0;
                for (let i = 0; i < maxCols; i++) {
                    let val = att[i] || '-';
                    row.push(val);
                    if (val === 'H') { mH++; rekapSemester[s.StudentID].H++; }
                    if (val === 'S') { mS++; rekapSemester[s.StudentID].S++; }
                    if (val === 'I') { mI++; rekapSemester[s.StudentID].I++; }
                    if (val === 'A') { mA++; rekapSemester[s.StudentID].A++; }
                }
                row.push(mH, mS, mI, mA); ws_data.push(row);
            });
            XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws_data), monthNames[m]);
        });

        let rekap_data = [["Nama Siswa", "Total Hadir (H)", "Total Sakit (S)", "Total Izin (I)", "Total Alpha (A)"]];
        stds.forEach(s => { let r = rekapSemester[s.StudentID]; rekap_data.push([r.Name, r.H, r.S, r.I, r.A]); });
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rekap_data), "Rekap"); XLSX.writeFile(wb, `Absensi_${className}_${semester}.xlsx`);
    }

    // --- Data Nilai ---
    function isGradeMatchingSemester(g, targetSemester) {
        if (!g) return false;
        const sem = String(targetSemester || 'ganjil').toLowerCase();
        const targetMonths = sem === 'ganjil' ? ['07', '08', '09', '10', '11', '12'] : ['01', '02', '03', '04', '05', '06'];

        // 1. Cek properti Semester eksplisit jika ada
        if (g.Semester) {
            return String(g.Semester).toLowerCase() === sem;
        }
        // 2. Cek MonthYear jika ada (misal '08' atau '03')
        if (g.MonthYear) {
            return targetMonths.includes(String(g.MonthYear));
        }
        // 3. Fallback untuk data lama tanpa atribut semester:
        // Record dialokasikan untuk semester Ganjil secara aman agar tidak bocor ke semester Genap
        return sem === 'ganjil';
    }

    // =====================================================================
    // DATA NILAI — Penilaian Harian: satu penilaian per layar (navigator ‹ › + daftar ringkas)
    // dan Rekap Nilai satu semester. PTS/PAS: satu daftar ke bawah.
    // Struktur data TIDAK berubah: Formatif tetap disimpan per bulan (MonthYear) dengan
    // DatesData, Cakupan, dan GradesData { StudentID: [nilai per kolom] }; bulan diambil dari tanggal.
    // =====================================================================
    const AG_BULAN_SEM = { ganjil: ['07', '08', '09', '10', '11', '12'], genap: ['01', '02', '03', '04', '05', '06'] };
    let nilaiMode = 'input';           // 'input' | 'rekap'
    let nilaiPilih = null;             // { m: '11', i: 2 } penilaian harian yang sedang diisi
    let nilaiDetailBuka = false, nilaiDaftarBuka = false, nilaiFormBaru = false, nilaiBulanBuka = {}, nilaiKunciCtx = '', nilaiSemDiatur = false;
    let nilaiSimpanTimer = null;

    function semesterDariTanggal(iso) { return AG_BULAN_SEM.ganjil.includes(String(iso).slice(5, 7)) ? 'ganjil' : 'genap'; }
    function getNilaiSemester() { return document.getElementById('nilai-semester')?.value || semesterDariTanggal(agTglHariIni()); }
    function nilaiCtx() {
        return {
            cid: document.getElementById('nilai-kelas').value, mapel: document.getElementById('nilai-mapel').value,
            jenis: document.getElementById('nilai-jenis').value, sem: getNilaiSemester(), tapel: getActiveTapel()
        };
    }
    function nilaiKKM() { return parseFloat(db.config && db.config.kkmNilai) || 75; }
    function nilaiBaca(rec) {
        let dates = [], caku = [], grades = {};
        if (rec) {
            try { dates = JSON.parse(rec.DatesData) || []; } catch (e) { }
            try { caku = JSON.parse(rec.Cakupan) || []; } catch (e) { }
            try { grades = JSON.parse(rec.GradesData) || {}; } catch (e) { }
        }
        if (!Array.isArray(dates)) dates = []; if (!Array.isArray(caku)) caku = []; if (!grades || typeof grades !== 'object') grades = {};
        return { dates, caku, grades };
    }
    function nilaiTulis(rec, d) { rec.DatesData = JSON.stringify(d.dates); rec.Cakupan = JSON.stringify(d.caku); rec.GradesData = JSON.stringify(d.grades); rec.TahunPelajaran = rec.TahunPelajaran || getActiveTapel(); }
    function nilaiRecHarian(ctx, m) {
        return db.grades.slice().reverse().find(g => String(g.ClassID) === String(ctx.cid) && String(g.Subject) === String(ctx.mapel) && String(g.Type) === 'Formatif' && String(g.MonthYear) === String(m) && matchTapel(g, ctx.tapel));
    }
    function nilaiRecSumatif(ctx, buat) {
        let rec = db.grades.slice().reverse().find(g => String(g.ClassID) === String(ctx.cid) && String(g.Subject) === String(ctx.mapel) && String(g.Type) === String(ctx.jenis) && isGradeMatchingSemester(g, ctx.sem) && matchTapel(g, ctx.tapel));
        if (!rec && buat) {
            rec = { RecordID: 'G' + Date.now(), ClassID: ctx.cid, Subject: ctx.mapel, Cakupan: '[]', Type: ctx.jenis, Semester: ctx.sem, TahunPelajaran: ctx.tapel, MonthYear: ctx.sem === 'ganjil' ? '12' : '06', DatesData: '[]', GradesData: '{}' };
            db.grades.push(rec);
        }
        return rec;
    }
    // Semua penilaian harian satu semester, urut bulan lalu tanggal (kolom tanpa tanggal di akhir bulannya).
    function nilaiDaftar(ctx) {
        const stdsSem = siswaKelas(ctx.cid, ctx.sem, ctx.tapel), out = [];
        AG_BULAN_SEM[ctx.sem].forEach(m => {
            const rec = nilaiRecHarian(ctx, m); if (!rec) return;
            const d = nilaiBaca(rec), cols = [];
            d.dates.forEach((tgl, i) => {
                const stds = tgl ? stdsSem.filter(s => siswaAktifTgl(s, tgl)) : stdsSem;
                const terisi = stds.filter(s => agIsiNilai((d.grades[s.StudentID] || [])[i])).length;
                // kolom kosong sisa tampilan lama (tanpa tanggal, materi, dan nilai) tidak ditampilkan
                if (!tgl && !String(d.caku[i] || '').trim() && !Object.values(d.grades).some(r => Array.isArray(r) && agIsiNilai(r[i]))) return;
                cols.push({ m, i, tgl: tgl || '', materi: String(d.caku[i] || ''), terisi, total: stds.length });
            });
            cols.sort((a, b) => (a.tgl ? 0 : 1) - (b.tgl ? 0 : 1) || (a.tgl < b.tgl ? -1 : a.tgl > b.tgl ? 1 : a.i - b.i));
            out.push(...cols);
        });
        out.forEach((a, n) => { a.no = n + 1; a.judul = a.materi.trim() || ('Penilaian ke-' + (n + 1)); });
        return out;
    }
    function nilaiCari(daftar) { return nilaiPilih ? daftar.findIndex(a => a.m === nilaiPilih.m && a.i === nilaiPilih.i) : -1; }

    function nilaiSetMode(m) { nilaiMode = m; nilaiDaftarBuka = false; nilaiFormBaru = false; loadNilaiData(); }

    function loadNilaiData() {
        const semSel = document.getElementById('nilai-semester');
        if (semSel && !nilaiSemDiatur) { semSel.value = semesterDariTanggal(agTglHariIni()); nilaiSemDiatur = true; }
        const ctx = nilaiCtx(), container = document.getElementById('container-table-nilai');
        const kunci = [ctx.cid, ctx.mapel, ctx.jenis, ctx.sem, ctx.tapel].join('|');
        if (kunci !== nilaiKunciCtx) { nilaiKunciCtx = kunci; nilaiPilih = null; nilaiDaftarBuka = false; nilaiFormBaru = false; nilaiBulanBuka = {}; }
        const harian = ctx.jenis === 'Formatif';
        if (!harian) nilaiMode = 'input';
        document.getElementById('nilai-tabs').style.display = harian ? '' : 'none';
        ['input', 'banyak', 'rekap'].forEach(md => {
            const t = document.getElementById('nilai-tab-' + md); if (!t) return;
            t.classList.toggle('active', nilaiMode === md); t.setAttribute('aria-selected', nilaiMode === md);
        });
        if (!ctx.cid || !ctx.mapel) {
            container.innerHTML = '<div class="alert alert-secondary text-center mb-0">Silakan pilih Kelas dan Mata Pelajaran.</div>';
            return;
        }
        if (!absenSiswa(ctx.cid).length) {
            container.innerHTML = '<div class="alert alert-secondary text-center mb-0">Belum ada siswa di kelas ini. Tambahkan siswa di menu Manajemen Kelas.</div>';
            return;
        }
        if (!harian) renderNilaiSumatif(ctx);
        else if (nilaiMode === 'rekap') renderNilaiRekap(ctx);
        else if (nilaiMode === 'banyak') renderNilaiBanyak(ctx);
        else renderNilaiHarian(ctx);
        calculateStatsNilai(true);
    }

    function nilaiBarisHtml(stds, getVal, kkm) {
        return stds.map((s, i) => {
            const v = getVal(s.StudentID), sid = escapeHtml(s.StudentID), st = nilaiStatus(v, kkm);
            return `<div class="ag-row" role="listitem">
                <span class="ag-no">${i + 1}</span>
                <label class="ag-name" for="nilai-in-${sid}">${escapeHtml(s.StudentName)}<span class="ag-badge ag-badge-sm ${st.cls}" data-badge-for="${sid}">${st.teks}</span></label>
                <input id="nilai-in-${sid}" class="ag-numin ${st.inCls}" type="number" inputmode="decimal" enterkeyhint="next" min="0" max="100" step="any"
                    value="${agIsiNilai(v) ? escapeHtml(v) : ''}" data-sid="${sid}" oninput="nilaiInput(this)" onkeydown="nilaiEnter(event)" autocomplete="off">
                <span class="ag-badge ag-badge-lg ${st.cls}" data-badge-for="${sid}">${st.teks}</span>
                <button type="button" class="ag-iconbtn ag-wa" onclick="sendWANilai('${sid}')" title="Kirim nilai ke WA orang tua" aria-label="Kirim nilai ke WA orang tua ${escapeHtml(s.StudentName)}"><i class="bi bi-whatsapp"></i></button>
            </div>`;
        }).join('');
    }
    function nilaiStatus(v, kkm) {
        if (!agIsiNilai(v)) return { teks: 'Belum diisi', cls: 'b-kosong', inCls: '' };
        const n = parseFloat(v);
        if (isNaN(n) || n < 0 || n > 100) return { teks: 'Periksa (0–100)', cls: 'b-rendah', inCls: 'is-rendah' };
        return n < kkm ? { teks: 'Perlu remedial', cls: 'b-rendah', inCls: 'is-rendah' } : { teks: 'Tuntas', cls: 'b-tuntas', inCls: 'is-tuntas' };
    }
    function nilaiRingkasHtml(vals, total, kkm) {
        const nums = vals.filter(agIsiNilai).map(parseFloat).filter(n => !isNaN(n));
        const avg = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1).replace('.', ',') : '-';
        return `<div class="ag-sumbox"><b>${nums.length} / ${total}</b><span>Sudah diisi</span></div>
            <div class="ag-sumbox st-S"><b>${avg}</b><span>Rata-rata kelas</span></div>
            <div class="ag-sumbox st-A"><b>${nums.filter(n => n < kkm).length} siswa</b><span>Di bawah KKM ${kkm}</span></div>`;
    }
    function nilaiAlatHtml() {
        return `<div class="ag-tools">
            <span class="ag-hint"><kbd>Enter</kbd> pindah ke siswa berikutnya. Nilai tersimpan otomatis.</span>
            <label class="ag-fill">KKM <input type="number" id="input-kkm" value="${nilaiKKM()}" min="0" max="100" class="ag-numin ag-numin-sm" aria-label="KKM" onchange="nilaiUbahKKM(this.value)"></label>
            <label class="ag-fill">Isi yang kosong dengan <input type="number" id="nilai-isi-kosong" value="100" min="0" max="100" class="ag-numin ag-numin-sm" aria-label="Nilai pengisi"></label>
            <button type="button" class="ag-btn" onclick="nilaiIsiKosong()">Terapkan</button>
        </div>`;
    }

    // --- Pilihan TP dari Bank TP untuk formulir penilaian (isi materi tidak perlu diketik ulang) ---
    // Yang disimpan tetap teks materinya saja (Cakupan), jadi struktur data nilai tidak berubah.
    function nilaiTpOpsiHtml(mapel, sem, terpilih) {
        ensureTPBank();
        const cari = String(terpilih || '').trim().toLowerCase(), nama = { ganjil: 'Semester Ganjil', genap: 'Semester Genap', semua: 'Semua semester' };
        const tps = db.tpBank.filter(t => t && t.desc && tpCocokMapel(t, mapel));
        if (!tps.length) return '';
        let ada = false;
        const grup = [sem, 'semua', sem === 'ganjil' ? 'genap' : 'ganjil'].map(g => {
            const isi = tps.filter(t => bsTpSemester(t) === g); if (!isi.length) return '';
            return `<optgroup label="${nama[g]}">` + isi.map(t => {
                const teks = bsCap(String(t.desc).trim()), on = !ada && teks.toLowerCase() === cari; if (on) ada = true;
                return `<option value="${escapeHtml(teks)}" title="${escapeHtml(teks)}"${on ? ' selected' : ''}>${escapeHtml((t.code ? t.code + ' – ' : '') + bsPotong(teks, 110))}</option>`;
            }).join('') + '</optgroup>';
        }).join('');
        return `<option value=""${ada ? '' : ' selected'}>— Pilih TP, atau tulis sendiri di kolom materi —</option>` + grup;
    }
    function nilaiTpFieldHtml(ctx, inputId, materi) {
        const opsi = nilaiTpOpsiHtml(ctx.mapel, ctx.sem, materi);
        return `<div class="ag-tpfield"><div class="ag-tphead"><label for="${inputId}-tp">Ambil dari Bank TP</label>
                <button type="button" class="ag-linkbtn" onclick="openBankTPModal(nilaiCtx().mapel)"><i class="bi bi-collection"></i> Kelola Bank TP</button></div>
            <select id="${inputId}-tp" class="form-select ag-tpsel" data-untuk="${inputId}" onchange="nilaiTpPilih(this)"${opsi ? '' : ' disabled'}>${opsi || '<option value="">Belum ada TP untuk mapel ini. Isi lewat Kelola Bank TP.</option>'}</select></div>`;
    }
    function nilaiTpPilih(sel) {
        const inp = document.getElementById(sel.dataset.untuk); if (!inp || !sel.value) return;
        inp.value = sel.value;
        inp.dispatchEvent(new Event('change'));   // formulir ubah penilaian langsung menyimpan
    }
    // Materi diketik sendiri: pilihan TP mengikuti (kosong bila teksnya bukan dari Bank TP).
    function nilaiTpCocokkan(inp) {
        const sel = document.getElementById(inp.id + '-tp'); if (!sel) return;
        const v = inp.value.trim().toLowerCase();
        sel.selectedIndex = Math.max(0, [...sel.options].findIndex(o => o.value && o.value.toLowerCase() === v));
    }
    // Bank TP berubah: perbarui pilihannya saja, tanggal/materi yang sedang diketik tidak hilang.
    function nilaiTpSegarkan() {
        const ctx = nilaiCtx();
        document.querySelectorAll('#container-table-nilai .ag-tpsel').forEach(sel => {
            const opsi = nilaiTpOpsiHtml(ctx.mapel, ctx.sem, document.getElementById(sel.dataset.untuk)?.value);
            sel.disabled = !opsi;
            sel.innerHTML = opsi || '<option value="">Belum ada TP untuk mapel ini. Isi lewat Kelola Bank TP.</option>';
        });
    }
    function nilaiFokusMateri(id) { const sel = document.getElementById(id + '-tp'); (sel && !sel.disabled ? sel : document.getElementById(id))?.focus(); }

    function renderNilaiHarian(ctx) {
        const box = document.getElementById('container-table-nilai'), daftar = nilaiDaftar(ctx), kkm = nilaiKKM();
        let pos = nilaiCari(daftar);
        if (pos < 0 && daftar.length) { pos = daftar.length - 1; nilaiPilih = { m: daftar[pos].m, i: daftar[pos].i }; }
        const cur = pos >= 0 ? daftar[pos] : null;
        // hanya siswa yang sudah masuk & belum keluar pada tanggal penilaian
        const stds = cur && cur.tgl ? absenSiswaTgl(ctx.cid, cur.tgl) : siswaKelas(ctx.cid, ctx.sem, ctx.tapel);
        let html = `<div class="ag-nav">
            <button type="button" class="ag-iconbtn" onclick="nilaiGeser(-1)" aria-label="Penilaian sebelumnya"${pos > 0 ? '' : ' disabled'}><i class="bi bi-chevron-left"></i></button>
            <div class="ag-nav-mid">
                <div class="ag-nav-sub">${cur ? `Penilaian ke-${pos + 1} dari ${daftar.length} · Terisi ${cur.terisi}/${cur.total}` : 'Semester ' + (ctx.sem === 'ganjil' ? 'Ganjil' : 'Genap')}</div>
                <div class="ag-nav-title">${cur ? escapeHtml((cur.tgl ? formatTanggalIndo(cur.tgl).replace(/^[^,]+, /, '') : 'Tanpa tanggal') + ' · ' + cur.judul) : 'Belum ada penilaian'}</div>
            </div>
            <button type="button" class="ag-iconbtn" onclick="nilaiGeser(1)" aria-label="Penilaian berikutnya"${cur && pos < daftar.length - 1 ? '' : ' disabled'}><i class="bi bi-chevron-right"></i></button>
            <div class="ag-nav-tools">
                <button type="button" class="ag-btn" onclick="nilaiToggleDaftar()" aria-expanded="${nilaiDaftarBuka}"${daftar.length ? '' : ' disabled'}><i class="bi bi-list-ul"></i> Daftar penilaian (${daftar.length})</button>
                <button type="button" class="ag-btn ag-btn-new" onclick="nilaiToggleBaru()" aria-expanded="${nilaiFormBaru}"><i class="bi bi-plus-lg"></i> Penilaian baru</button>
            </div>
        </div>`;
        if (nilaiFormBaru || !daftar.length) {
            html += `<div class="ag-newform">
                <div class="ag-newform-title">${daftar.length ? 'Penilaian baru' : 'Belum ada penilaian harian di semester ini. Buat yang pertama:'}</div>
                <label>Tanggal<input type="date" id="nilai-baru-tgl" value="${agTglHariIni()}"></label>
                ${nilaiTpFieldHtml(ctx, 'nilai-baru-materi', '')}
                <label class="ag-grow">Materi / tujuan pembelajaran<input type="text" id="nilai-baru-materi" oninput="nilaiTpCocokkan(this)" placeholder="Contoh: Pecahan sederhana" onkeydown="if(event.key==='Enter'){event.preventDefault();nilaiBuatBaru();}"></label>
                <button type="button" class="ag-btn ag-btn-primary" onclick="nilaiBuatBaru()">Buat dan mulai isi</button>
                ${daftar.length ? '<button type="button" class="ag-btn" onclick="nilaiToggleBaru()">Batal</button>' : ''}
            </div>`;
        }
        if (nilaiDaftarBuka && daftar.length) {
            const bulanCur = cur ? cur.m : '';
            html += '<div class="ag-daftar">';
            AG_BULAN_SEM[ctx.sem].slice().reverse().forEach(m => {
                const isi = daftar.filter(a => a.m === m); if (!isi.length) return;
                const buka = nilaiBulanBuka[m] !== undefined ? nilaiBulanBuka[m] : m === bulanCur;
                html += `<button type="button" class="ag-daftar-head" onclick="nilaiToggleBulan('${m}', ${!buka})" aria-expanded="${buka}">
                    <span>${AG_NAMA_BULAN[Number(m) - 1].toUpperCase()}</span><span class="ag-daftar-count">${isi.length} penilaian <i class="bi bi-chevron-${buka ? 'up' : 'down'}"></i></span></button>`;
                if (buka) isi.slice().reverse().forEach(a => {
                    const on = cur && a.m === cur.m && a.i === cur.i, lengkap = a.terisi >= a.total;
                    html += `<button type="button" class="ag-daftar-item${on ? ' on' : ''}" onclick="nilaiPilihKe('${a.m}', ${a.i})" aria-current="${on}">
                        <span class="ag-daftar-tgl">${escapeHtml(agTglPendek(a.tgl))}</span><span class="ag-daftar-materi">${escapeHtml(a.judul)}</span>
                        <span class="ag-daftar-prog ${lengkap ? 'ok' : ''}">${lengkap ? 'Lengkap' : a.terisi + '/' + a.total}</span></button>`;
                });
            });
            html += '</div>';
        }
        if (cur) {
            const d = nilaiBaca(nilaiRecHarian(ctx, cur.m));
            html += `<details class="ag-detailbox"${nilaiDetailBuka ? ' open' : ''} ontoggle="nilaiDetailBuka=this.open"><summary><i class="bi bi-pencil-square"></i> Ubah tanggal, materi, atau hapus penilaian ini</summary><div class="ag-detail">
                <label>Tanggal<input type="date" value="${cur.tgl}" onchange="nilaiUbahTanggal(this.value)"></label>
                ${nilaiTpFieldHtml(ctx, 'nilai-ubah-materi', cur.materi)}
                <label class="ag-grow">Materi / tujuan pembelajaran<input type="text" id="nilai-ubah-materi" oninput="nilaiTpCocokkan(this)" value="${escapeHtml(cur.materi)}" placeholder="Contoh: Pecahan sederhana" onchange="nilaiUbahMateri(this.value)"></label>
                <button type="button" class="ag-btn ag-btn-danger-outline" onclick="nilaiHapusPenilaian()"><i class="bi bi-trash"></i> Hapus penilaian</button>
            </div></details>
            <div class="ag-sum3" id="nilai-ringkas">${nilaiRingkasHtml(stds.map(s => (d.grades[s.StudentID] || [])[cur.i]), stds.length, kkm)}</div>
            ${nilaiAlatHtml()}
            <div class="ag-list" role="list" data-list="nilai">${nilaiBarisHtml(stds, sid => (d.grades[sid] || [])[cur.i], kkm)}</div>`;
        }
        box.innerHTML = html;
    }

    function renderNilaiSumatif(ctx) {
        const box = document.getElementById('container-table-nilai'), stds = siswaKelas(ctx.cid, ctx.sem, ctx.tapel), kkm = nilaiKKM();
        const d = nilaiBaca(nilaiRecSumatif(ctx, false));
        const label = ctx.jenis === 'SumatifLM' ? 'Penilaian Tengah Semester' : 'Penilaian Akhir Semester';
        box.innerHTML = `<div class="ag-nav"><div class="ag-nav-mid ag-nav-left">
                <div class="ag-nav-sub">Semester ${ctx.sem === 'ganjil' ? 'Ganjil' : 'Genap'} · TP ${escapeHtml(ctx.tapel)}</div>
                <div class="ag-nav-title">${label}</div></div></div>
            <div class="ag-sum3" id="nilai-ringkas">${nilaiRingkasHtml(stds.map(s => (d.grades[s.StudentID] || [])[0]), stds.length, kkm)}</div>
            ${nilaiAlatHtml()}
            <div class="ag-list" role="list" data-list="nilai">${nilaiBarisHtml(stds, sid => (d.grades[sid] || [])[0], kkm)}</div>`;
    }

    function renderNilaiRekap(ctx) {
        const box = document.getElementById('container-table-nilai'), daftar = nilaiDaftar(ctx), stds = siswaKelas(ctx.cid, ctx.sem, ctx.tapel), kkm = nilaiKKM(), rs = rentangSemester(ctx.sem, ctx.tapel);
        if (!daftar.length) {
            box.innerHTML = `<div class="ag-empty"><i class="bi bi-journal-x"></i><p>Belum ada penilaian harian di semester ini.</p>
                <button type="button" class="ag-btn ag-btn-primary" onclick="nilaiSetMode('input')">Buka Input per Penilaian</button></div>`;
            return;
        }
        const recs = {}; daftar.forEach(a => { if (!recs[a.m]) recs[a.m] = nilaiBaca(nilaiRecHarian(ctx, a.m)); });
        let html = `<div class="ag-legend"><span><span class="ag-cellmini b-rendah"></span>Di bawah KKM ${kkm}</span><span><span class="ag-cellmini st-kosong"></span>Belum diisi</span>
            <span class="ag-legend-note">Ketuk judul penilaian untuk mengisi atau mengubah nilainya.</span></div>
            <div class="ag-tablewrap"><table class="ag-table"><thead><tr><th scope="col" class="ag-stick-l">Nama siswa</th>`;
        daftar.forEach(a => {
            html += `<th scope="col"><button type="button" class="ag-colhead" onclick="nilaiPilihKe('${a.m}', ${a.i}); nilaiSetMode('input')" title="${escapeHtml(a.judul)} (ketuk untuk membuka)">
                <small>${escapeHtml(agTglPendek(a.tgl))}</small><b>${escapeHtml(a.judul)}</b></button></th>`;
        });
        html += '<th scope="col" class="ag-stick-r">Rata-rata</th></tr></thead><tbody>';
        stds.forEach(s => {
            const nums = [];
            html += `<tr><th scope="row" class="ag-stick-l">${escapeHtml(s.StudentName)}${siswaLabelHtml(s, rs.dari, rs.sampai)}</th>`;
            daftar.forEach(a => {
                const v = (recs[a.m].grades[s.StudentID] || [])[a.i], isi = agIsiNilai(v), n = parseFloat(v);
                if (isi && !isNaN(n)) nums.push(n);
                if (!isi && a.tgl && !siswaAktifTgl(s, a.tgl)) { html += '<td><span class="ag-gridoff" title="Belum masuk / sudah keluar pada tanggal ini">·</span></td>'; return; }
                html += `<td><span class="ag-cellval ${!isi ? 'st-kosong' : (n < kkm ? 'b-rendah' : '')}">${isi ? escapeHtml(v) : '-'}</span></td>`;
            });
            const avg = nums.length ? nums.reduce((x, y) => x + y, 0) / nums.length : null;
            html += `<td class="ag-stick-r ag-total${avg !== null && avg < kkm ? ' t-A' : ''}">${avg === null ? '-' : avg.toFixed(1).replace('.', ',')}</td></tr>`;
        });
        box.innerHTML = html + '</tbody></table></div>';
    }

    // =====================================================================
    // ISI BANYAK — tabel siswa × penilaian satu semester untuk memindahkan nilai dari buku nilai.
    // Bisa diketik langsung atau ditempel satu blok angka dari Excel/Google Sheets.
    // Struktur data tetap sama (per bulan); tabel ini hanya cara lain mengisinya.
    // =====================================================================
    let nilaiGridTambahBuka = false, nilaiGridTgl = '';
    function nilaiGridNorm(v) { return String(v == null ? '' : v).trim().replace(',', '.'); }
    function nilaiGridKelas(v, kkm) {
        if (!agIsiNilai(v)) return '';
        const n = Number(nilaiGridNorm(v));
        return (isNaN(n) || n < 0 || n > 100 || n < kkm) ? 'is-rendah' : '';
    }
    function nilaiGridRataTeks(vals) {
        const nums = vals.filter(agIsiNilai).map(v => Number(nilaiGridNorm(v))).filter(n => !isNaN(n));
        return nums.length ? { teks: (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1).replace('.', ','), rendah: nums.reduce((a, b) => a + b, 0) / nums.length < nilaiKKM() } : { teks: '-', rendah: false };
    }

    function renderNilaiBanyak(ctx) {
        const box = document.getElementById('container-table-nilai'), daftar = nilaiDaftar(ctx), stds = siswaKelas(ctx.cid, ctx.sem, ctx.tapel), kkm = nilaiKKM(), rs = rentangSemester(ctx.sem, ctx.tapel);
        let html = `<div class="ag-tabelinfo"><b>Untuk memindahkan nilai dari buku nilai.</b> Tambahkan satu kolom untuk setiap penilaian, lalu ketik nilainya.
            Sudah ada di Excel/Google Sheets? Blok angkanya saja, salin (<kbd>Ctrl</kbd>+<kbd>C</kbd>), klik sel pertama di tabel ini, lalu tempel (<kbd>Ctrl</kbd>+<kbd>V</kbd>).
            <kbd>Enter</kbd> turun ke siswa berikutnya, tombol panah berpindah sel. Nilai tersimpan otomatis.</div>`;
        if (nilaiGridTambahBuka || !daftar.length) {
            html += `<div class="ag-gridbar"><div class="ag-newform">
                <div class="ag-newform-title">${daftar.length ? 'Tambah kolom penilaian' : 'Belum ada penilaian harian di semester ini. Tambahkan kolom pertama:'}</div>
                <label>Tanggal penilaian<input type="date" id="nilai-grid-tgl" value="${nilaiGridTgl || agTglHariIni()}"></label>
                ${nilaiTpFieldHtml(ctx, 'nilai-grid-materi', '')}
                <label class="ag-grow">Materi / tujuan pembelajaran<input type="text" id="nilai-grid-materi" oninput="nilaiTpCocokkan(this)" placeholder="Contoh: PH 1 – Pecahan" onkeydown="if(event.key==='Enter'){event.preventDefault();nilaiGridTambah();}"></label>
                <button type="button" class="ag-btn ag-btn-primary" onclick="nilaiGridTambah()"><i class="bi bi-plus-lg"></i> Tambah kolom</button>
                ${daftar.length ? '<button type="button" class="ag-btn" onclick="nilaiGridToggleTambah()">Tutup</button>' : ''}
            </div></div>`;
        } else {
            html += `<div class="ag-gridbar">
                <button type="button" class="ag-btn ag-btn-new" onclick="nilaiGridToggleTambah()"><i class="bi bi-plus-lg"></i> Tambah kolom penilaian</button>
                <div class="ag-legend"><span><span class="ag-cellmini b-rendah"></span>Di bawah KKM ${kkm} atau bukan 0–100</span>
                <label class="ag-fill">KKM <input type="number" id="input-kkm" value="${kkm}" min="0" max="100" class="ag-numin ag-numin-sm" aria-label="KKM" onchange="nilaiUbahKKM(this.value)"></label></div>
            </div>`;
        }
        if (!daftar.length) { box.innerHTML = html; return; }

        const recs = {}; daftar.forEach(a => { if (!recs[a.m]) recs[a.m] = nilaiBaca(nilaiRecHarian(ctx, a.m)); });
        html += `<div class="ag-tablewrap" id="nilai-grid-wrap"><table class="ag-table"><thead><tr><th scope="col" class="ag-stick-l">Nama siswa</th>`;
        daftar.forEach(a => {
            html += `<th scope="col"><button type="button" class="ag-colhead" onclick="nilaiPilihKe('${a.m}', ${a.i}); nilaiSetMode('input')" title="${escapeHtml(a.judul)} (ketuk untuk mengubah tanggal/materi atau menghapus)">
                <small>${escapeHtml(agTglPendek(a.tgl))}</small><b>${escapeHtml(a.judul)}</b></button></th>`;
        });
        html += `<th scope="col" class="ag-addcol"><button type="button" class="ag-btn ag-btn-new" onclick="nilaiGridToggleTambah(true)"><i class="bi bi-plus-lg"></i> Kolom</button></th>
            <th scope="col" class="ag-stick-r">Rata-rata</th></tr></thead><tbody>`;
        stds.forEach((s, r) => {
            const sid = escapeHtml(s.StudentID), vals = [];
            html += `<tr><th scope="row" class="ag-stick-l"><span class="ag-gridno">${r + 1}</span>${escapeHtml(s.StudentName)}${siswaLabelHtml(s, rs.dari, rs.sampai)}</th>`;
            daftar.forEach((a, c) => {
                const v = (recs[a.m].grades[s.StudentID] || [])[a.i], isi = agIsiNilai(v); vals.push(v);
                if (!isi && a.tgl && !siswaAktifTgl(s, a.tgl)) { html += `<td><span class="ag-gridoff" data-off-r="${r}" title="Belum masuk / sudah keluar pada tanggal ini">·</span></td>`; return; }
                html += `<td><input class="ag-gridin ${nilaiGridKelas(v, kkm)}" type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off"
                    value="${isi ? escapeHtml(v) : ''}" data-sid="${sid}" data-m="${a.m}" data-i="${a.i}" data-r="${r}" data-c="${c}"
                    aria-label="Nilai ${escapeHtml(s.StudentName)}, ${escapeHtml(a.judul)}"
                    oninput="nilaiGridInput(this)" onkeydown="nilaiGridKey(event)" onpaste="nilaiGridTempel(event)" onfocus="this.select()"></td>`;
            });
            const rt = nilaiGridRataTeks(vals);
            html += `<td></td><td class="ag-stick-r ag-total${rt.rendah ? ' t-A' : ''}" data-avg-for="${sid}">${rt.teks}</td></tr>`;
        });
        box.innerHTML = html + '</tbody></table></div>';
    }

    function nilaiGridToggleTambah(buka) {
        nilaiGridTambahBuka = buka === undefined ? !nilaiGridTambahBuka : !!buka;
        loadNilaiData();
        if (nilaiGridTambahBuka) { const el = document.getElementById('nilai-grid-materi'); el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); nilaiFokusMateri('nilai-grid-materi'); }
    }

    async function nilaiGridTambah() {
        const tgl = document.getElementById('nilai-grid-tgl')?.value, materi = (document.getElementById('nilai-grid-materi')?.value || '').trim();
        if (!tgl) return Swal.fire('Tanggal belum diisi', 'Pilih tanggal penilaian. Jika tanggal pastinya tidak tercatat di buku nilai, pilih tanggal kira-kira di bulan yang sama.', 'warning');
        const sama = nilaiDaftar(Object.assign({}, nilaiCtx(), { sem: semesterDariTanggal(tgl) }))
            .find(a => a.tgl === tgl && a.materi.trim().toLowerCase() === materi.toLowerCase());
        if (sama) {
            const r = await Swal.fire({
                icon: 'question', title: 'Kolom ini sudah ada',
                html: `Sudah ada penilaian <b>${escapeHtml(formatTanggalIndo(tgl))}</b>${materi ? ' dengan materi <b>' + escapeHtml(materi) + '</b>' : ' tanpa materi'}. Tetap tambah kolom baru?`,
                showCancelButton: true, confirmButtonText: 'Tetap tambah', cancelButtonText: 'Batal'
            });
            if (!r.isConfirmed) return;
        }
        nilaiCekSemester(tgl);
        const pos = nilaiSisipKolom(nilaiCtx(), tgl, materi, {});
        nilaiGridTgl = tgl; nilaiGridTambahBuka = true;
        syncDB(); loadNilaiData();
        const kolom = [...document.querySelectorAll(`#container-table-nilai .ag-gridin[data-m="${pos.m}"][data-i="${pos.i}"]`)];
        kolom.forEach(el => el.classList.add('is-baru'));
        if (kolom[0]) { kolom[0].scrollIntoView({ block: 'nearest', inline: 'center' }); kolom[0].focus(); }
        warnTapelMismatch('nilai', tgl);
    }

    // Tulis isi beberapa sel sekaligus, dikelompokkan per rekaman bulan.
    function nilaiGridSimpan(els) {
        const ctx = nilaiCtx(), per = {};
        els.forEach(el => { (per[el.dataset.m] = per[el.dataset.m] || []).push(el); });
        Object.keys(per).forEach(m => {
            const rec = nilaiRecHarian(ctx, m); if (!rec) return;
            const d = nilaiBaca(rec);
            per[m].forEach(el => {
                const sid = el.dataset.sid, i = Number(el.dataset.i), row = Array.isArray(d.grades[sid]) ? d.grades[sid] : [];
                while (row.length < d.dates.length) row.push('');
                row[i] = nilaiGridNorm(el.value); d.grades[sid] = row;
            });
            nilaiTulis(rec, d);
        });
    }
    function nilaiGridSegarkan(els) {
        const kkm = nilaiKKM(), sids = new Set();
        els.forEach(el => {
            el.classList.remove('is-rendah'); const k = nilaiGridKelas(el.value, kkm); if (k) el.classList.add(k);
            sids.add(el.dataset.sid);
        });
        sids.forEach(sid => {
            const cell = document.querySelector(`#container-table-nilai [data-avg-for="${CSS.escape(sid)}"]`); if (!cell) return;
            const rt = nilaiGridRataTeks([...document.querySelectorAll(`#container-table-nilai .ag-gridin[data-sid="${CSS.escape(sid)}"]`)].map(i => i.value));
            cell.textContent = rt.teks; cell.classList.toggle('t-A', rt.rendah);
        });
    }
    function nilaiGridInput(el) { nilaiGridSimpan([el]); nilaiGridSegarkan([el]); nilaiSimpanNanti(); }
    // Sel bertanda "·" (siswa tidak aktif pada tanggal itu) tetap dihitung sebagai bagian tabel saat menempel.
    function nilaiGridAdaSel(r, c) { const tr = document.querySelector(`#container-table-nilai .ag-gridin[data-r="${r}"], #container-table-nilai [data-off-r="${r}"]`); return !!tr && !!document.querySelector(`#container-table-nilai .ag-gridin[data-c="${c}"]`); }
    function nilaiGridSel(r, c) { return document.querySelector(`#container-table-nilai .ag-gridin[data-r="${r}"][data-c="${c}"]`); }
    // Sel isian berikutnya ke arah (dr, dc), melompati sel "·" siswa yang tidak aktif.
    function nilaiGridCari(r, c, dr, dc) {
        const maxR = document.querySelectorAll('#container-table-nilai tbody tr').length;
        for (let k = 1; k <= 1000; k++) {
            const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr >= maxR || cc < 0) return null;
            const t = nilaiGridSel(rr, cc); if (t) return t;
            if (dc && !document.querySelector(`#container-table-nilai .ag-gridin[data-c="${cc}"]`)) return null;
        }
        return null;
    }
    function nilaiGridKey(e) {
        const el = e.target, r = Number(el.dataset.r), c = Number(el.dataset.c);
        let t = null;
        if (e.key === 'Enter') {
            // Enter turun; di siswa terakhir pindah ke siswa pertama kolom berikutnya
            t = e.shiftKey ? nilaiGridCari(r, c, -1, 0) : (nilaiGridCari(r, c, 1, 0) || nilaiGridCari(-1, c + 1, 1, 0));
            if (!t) { e.preventDefault(); el.blur(); return; }
        }
        else if (e.key === 'ArrowDown') t = nilaiGridCari(r, c, 1, 0);
        else if (e.key === 'ArrowUp') t = nilaiGridCari(r, c, -1, 0);
        else if (e.key === 'ArrowRight' && el.selectionEnd === el.value.length) t = nilaiGridCari(r, c, 0, 1);
        else if (e.key === 'ArrowLeft' && el.selectionStart === 0) t = nilaiGridCari(r, c, 0, -1);
        else return;
        e.preventDefault();
        if (t) { t.focus(); t.select(); }
    }
    // Tempel blok dari Excel/Sheets: baris dipisah baris baru, kolom dipisah Tab.
    function nilaiGridTempel(e) {
        const el = e.target, teks = (e.clipboardData || window.clipboardData)?.getData('text') || '';
        let baris = teks.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(b => b.split('\t'));
        e.preventDefault();
        if (baris.length === 1 && baris[0].length === 1) { el.value = nilaiGridNorm(baris[0][0]); nilaiGridInput(el); return; }
        const angka = v => { const s = nilaiGridNorm(v); return s !== '' && !isNaN(Number(s)); };
        const catatan = [];
        // Baris judul (tanpa angka sama sekali) dan kolom nama siswa ikut tersalin: abaikan.
        if (baris.length > 1 && !baris[0].some(angka)) { baris = baris.slice(1); catatan.push('Baris judul diabaikan.'); }
        if (baris.length && baris.every(b => b.length > 1 && String(b[0]).trim() !== '' && !angka(b[0]))) {
            baris = baris.map(b => b.slice(1)); catatan.push('Kolom nama siswa diabaikan.');
        }
        const r0 = Number(el.dataset.r), c0 = Number(el.dataset.c), ubah = [];
        let luar = 0, bukan = 0, nonaktif = 0;
        baris.forEach((cells, dr) => cells.forEach((raw, dc) => {
            const v = nilaiGridNorm(raw); if (v === '') return;
            const t = nilaiGridSel(r0 + dr, c0 + dc);
            if (!t) { if (nilaiGridAdaSel(r0 + dr, c0 + dc)) nonaktif++; else luar++; return; }
            if (!angka(v)) { bukan++; return; }
            t.value = v; ubah.push(t);
        }));
        if (ubah.length) {
            nilaiGridSimpan(ubah); nilaiGridSegarkan(ubah);
            ubah.forEach(t => { t.classList.remove('is-baru'); void t.offsetWidth; t.classList.add('is-baru'); });
            clearTimeout(nilaiSimpanTimer); nilaiSimpanTimer = null; syncDB();
        }
        const jmlKolom = Math.max(0, ...baris.map(b => b.length));
        if (luar) catatan.push(`${luar} nilai tidak muat karena tabel kurang ${nilaiGridSel(0, c0 + jmlKolom - 1) ? 'baris (jumlah siswa lebih sedikit)' : 'kolom — tambahkan kolom penilaian dulu, lalu tempel lagi'}.`);
        if (bukan) catatan.push(`${bukan} sel bukan angka dilewati.`);
        if (nonaktif) catatan.push(`${nonaktif} nilai dilewati karena siswanya belum masuk / sudah keluar pada tanggal penilaian itu.`);
        Swal.fire({
            icon: ubah.length ? (luar ? 'warning' : 'success') : 'warning',
            title: ubah.length ? `${ubah.length} nilai ditempel` : 'Tidak ada nilai yang ditempel',
            html: (catatan.length ? catatan.map(escapeHtml).join('<br>') + '<br>' : '') + (ubah.length ? '<small>Periksa sekilas: urutan siswa di Excel harus sama dengan urutan di tabel ini.</small>' : ''),
            confirmButtonText: 'OK'
        });
    }

    function nilaiGeser(n) {
        const daftar = nilaiDaftar(nilaiCtx()), pos = nilaiCari(daftar) + n;
        if (pos < 0 || pos >= daftar.length) return;
        nilaiPilih = { m: daftar[pos].m, i: daftar[pos].i }; nilaiFormBaru = false; loadNilaiData();
    }
    function nilaiPilihKe(m, i) { nilaiPilih = { m: String(m), i: Number(i) }; nilaiDaftarBuka = false; nilaiFormBaru = false; loadNilaiData(); }
    function nilaiToggleDaftar() { nilaiDaftarBuka = !nilaiDaftarBuka; nilaiFormBaru = false; loadNilaiData(); }
    function nilaiToggleBulan(m, buka) { nilaiBulanBuka[m] = buka; loadNilaiData(); }
    function nilaiToggleBaru() {
        nilaiFormBaru = !nilaiFormBaru; nilaiDaftarBuka = false; loadNilaiData();
        if (nilaiFormBaru) nilaiFokusMateri('nilai-baru-materi');
    }

    // Sisipkan satu kolom penilaian (urut tanggal) ke rekaman bulannya; vals = { StudentID: nilai }.
    function nilaiSisipKolom(ctx, tgl, materi, vals) {
        const m = tgl.slice(5, 7);
        let rec = nilaiRecHarian(ctx, m);
        if (!rec) {
            rec = { RecordID: 'G' + Date.now(), ClassID: ctx.cid, Subject: ctx.mapel, Cakupan: '[]', Type: 'Formatif', Semester: semesterDariTanggal(tgl), TahunPelajaran: ctx.tapel, MonthYear: m, DatesData: '[]', GradesData: '{}' };
            db.grades.push(rec);
        }
        const d = nilaiBaca(rec);
        // buang kolom kosong sisa tampilan lama (tanpa tanggal, materi, dan nilai)
        for (let i = d.dates.length - 1; i >= 0; i--) {
            if (!d.dates[i] && !String(d.caku[i] || '').trim() && !Object.values(d.grades).some(r => Array.isArray(r) && agIsiNilai(r[i]))) {
                d.dates.splice(i, 1); d.caku.splice(i, 1); Object.values(d.grades).forEach(r => { if (Array.isArray(r)) r.splice(i, 1); });
            }
        }
        const n = d.dates.length;
        while (d.caku.length < n) d.caku.push(''); d.caku.length = n;
        let idx = d.dates.findIndex(x => !x || x > tgl); if (idx < 0) idx = n;
        d.dates.splice(idx, 0, tgl); d.caku.splice(idx, 0, materi);
        const sids = new Set([...Object.keys(d.grades), ...absenSiswa(ctx.cid).map(s => String(s.StudentID)), ...Object.keys(vals || {})]);
        sids.forEach(sid => {
            const row = Array.isArray(d.grades[sid]) ? d.grades[sid].slice(0, n) : [];
            while (row.length < n) row.push('');
            row.splice(idx, 0, vals && agIsiNilai(vals[sid]) ? vals[sid] : '');
            d.grades[sid] = row;
        });
        nilaiTulis(rec, d);
        return { m, i: idx };
    }
    // Ambil satu kolom keluar dari rekamannya; mengembalikan isinya.
    function nilaiCabutKolom(ctx, m, i) {
        const rec = nilaiRecHarian(ctx, m); if (!rec) return null;
        const d = nilaiBaca(rec), vals = {};
        Object.keys(d.grades).forEach(sid => { const r = d.grades[sid]; if (Array.isArray(r)) { if (agIsiNilai(r[i])) vals[sid] = r[i]; r.splice(i, 1); } });
        const out = { tgl: d.dates[i] || '', materi: d.caku[i] || '', vals };
        d.dates.splice(i, 1); if (d.caku.length > i) d.caku.splice(i, 1);
        nilaiTulis(rec, d);
        return out;
    }
    function nilaiCekSemester(tgl) {
        const sem = semesterDariTanggal(tgl), sel = document.getElementById('nilai-semester');
        if (sel.value !== sem) {
            sel.value = sem; nilaiKunciCtx = [nilaiCtx().cid, nilaiCtx().mapel, nilaiCtx().jenis, sem, getActiveTapel()].join('|');
            Swal.fire({ icon: 'info', title: 'Semester disesuaikan', text: `Tanggal ini termasuk Semester ${sem === 'ganjil' ? 'Ganjil' : 'Genap'}, jadi pilihan semester ikut diganti.`, timer: 2600, showConfirmButton: false });
        }
    }
    async function nilaiBuatBaru() {
        const tgl = document.getElementById('nilai-baru-tgl')?.value, materi = (document.getElementById('nilai-baru-materi')?.value || '').trim();
        if (!tgl) return Swal.fire('Tanggal belum diisi', 'Pilih tanggal penilaian terlebih dahulu.', 'warning');
        let ctx = nilaiCtx();
        const sama = nilaiDaftar(Object.assign({}, ctx, { sem: semesterDariTanggal(tgl) }))
            .find(a => a.tgl === tgl && a.materi.trim().toLowerCase() === materi.toLowerCase());
        if (sama) {
            const r = await Swal.fire({
                icon: 'question', title: 'Penilaian ini sudah ada',
                html: `Sudah ada penilaian <b>${escapeHtml(formatTanggalIndo(tgl))}</b>${materi ? ' dengan materi <b>' + escapeHtml(materi) + '</b>' : ' tanpa materi'}. Buka yang lama?`,
                showDenyButton: true, showCancelButton: true, confirmButtonText: 'Buka yang lama', denyButtonText: 'Tetap buat baru', cancelButtonText: 'Batal'
            });
            if (r.isConfirmed) { nilaiCekSemester(tgl); return nilaiPilihKe(sama.m, sama.i); }
            if (!r.isDenied) return;
        }
        nilaiCekSemester(tgl); ctx = nilaiCtx();
        nilaiPilih = nilaiSisipKolom(ctx, tgl, materi, {});
        nilaiFormBaru = false; nilaiDaftarBuka = false;
        syncDB(); loadNilaiData();
        document.querySelector('#container-table-nilai .ag-numin[data-sid]')?.focus();
        warnTapelMismatch('nilai', tgl);
    }
    function nilaiUbahMateri(v) {
        const ctx = nilaiCtx(); if (!nilaiPilih) return;
        const rec = nilaiRecHarian(ctx, nilaiPilih.m); if (!rec) return;
        const d = nilaiBaca(rec); while (d.caku.length < d.dates.length) d.caku.push('');
        d.caku[nilaiPilih.i] = String(v).trim(); nilaiTulis(rec, d); syncDB(); loadNilaiData();
    }
    function nilaiUbahTanggal(tgl) {
        const ctx = nilaiCtx(); if (!nilaiPilih || !tgl) return;
        const isi = nilaiCabutKolom(ctx, nilaiPilih.m, nilaiPilih.i); if (!isi) return;
        nilaiCekSemester(tgl);
        nilaiPilih = nilaiSisipKolom(nilaiCtx(), tgl, isi.materi, isi.vals);
        syncDB(); loadNilaiData();
        warnTapelMismatch('nilai', tgl);
    }
    function nilaiHapusPenilaian() {
        const ctx = nilaiCtx(); if (!nilaiPilih) return;
        const daftar = nilaiDaftar(ctx), pos = nilaiCari(daftar); if (pos < 0) return;
        const a = daftar[pos];
        Swal.fire({
            title: 'Hapus penilaian ini?', html: `<b>${escapeHtml(a.tgl ? formatTanggalIndo(a.tgl) : 'Tanpa tanggal')} · ${escapeHtml(a.judul)}</b><br>Semua nilai siswa pada penilaian ini akan dihapus.`, icon: 'warning',
            showCancelButton: true, confirmButtonColor: '#C44747', confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal'
        }).then(r => {
            if (!r.isConfirmed) return;
            nilaiCabutKolom(ctx, a.m, a.i);
            const sisa = nilaiDaftar(ctx), p = Math.min(pos, sisa.length - 1);
            nilaiPilih = p >= 0 ? { m: sisa[p].m, i: sisa[p].i } : null;
            syncDB(); loadNilaiData();
            Swal.fire({ icon: 'success', title: 'Terhapus', timer: 1300, showConfirmButton: false });
        });
    }

    // Tulis satu nilai langsung ke data (tanpa menggambar ulang daftar agar kursor tidak hilang).
    function nilaiTulisSatu(sid, v) {
        const ctx = nilaiCtx();
        if (ctx.jenis === 'Formatif') {
            if (!nilaiPilih) return;
            const rec = nilaiRecHarian(ctx, nilaiPilih.m); if (!rec) return;
            const d = nilaiBaca(rec), row = Array.isArray(d.grades[sid]) ? d.grades[sid] : [];
            while (row.length < d.dates.length) row.push('');
            row[nilaiPilih.i] = v; d.grades[sid] = row; nilaiTulis(rec, d);
        } else {
            const rec = nilaiRecSumatif(ctx, true), d = nilaiBaca(rec);
            d.grades[sid] = [v]; nilaiTulis(rec, d);
            rec.Semester = ctx.sem; if (!rec.MonthYear) rec.MonthYear = ctx.sem === 'ganjil' ? '12' : '06';
        }
    }
    function nilaiSimpanNanti() { clearTimeout(nilaiSimpanTimer); nilaiSimpanTimer = setTimeout(() => { nilaiSimpanTimer = null; syncDB(); }, 600); }
    function nilaiInput(el) {
        nilaiTulisSatu(el.dataset.sid, el.value);
        nilaiSegarkanBaris(el);
        nilaiSegarkanRingkas();
        calculateStatsNilai(true);
        nilaiSimpanNanti();
    }
    function nilaiSegarkanBaris(el) {
        const st = nilaiStatus(el.value, nilaiKKM());
        el.classList.remove('is-rendah', 'is-tuntas'); if (st.inCls) el.classList.add(st.inCls);
        document.querySelectorAll(`[data-badge-for="${CSS.escape(el.dataset.sid)}"]`).forEach(b => { b.className = b.className.replace(/\bb-\S+/g, '').trim() + ' ' + st.cls; b.textContent = st.teks; });
    }
    function nilaiSegarkanRingkas() {
        const box = document.getElementById('nilai-ringkas'); if (!box) return;
        const ins = [...document.querySelectorAll('#container-table-nilai .ag-numin[data-sid]')];
        box.innerHTML = nilaiRingkasHtml(ins.map(i => i.value), ins.length, nilaiKKM());
    }
    function nilaiEnter(e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const all = [...document.querySelectorAll('#container-table-nilai .ag-numin[data-sid]')];
        const nx = all[all.indexOf(e.target) + 1];
        if (nx) { nx.focus(); nx.select(); } else e.target.blur();
    }
    function nilaiIsiKosong() {
        const v = (document.getElementById('nilai-isi-kosong')?.value || '').trim();
        if (!agIsiNilai(v)) return Swal.fire('Nilai belum diisi', 'Isi angka yang akan dipakai untuk siswa yang nilainya masih kosong.', 'warning');
        const kosong = [...document.querySelectorAll('#container-table-nilai .ag-numin[data-sid]')].filter(i => !agIsiNilai(i.value));
        if (!kosong.length) return Swal.fire({ icon: 'info', title: 'Semua sudah terisi', timer: 1500, showConfirmButton: false });
        kosong.forEach(i => { i.value = v; nilaiTulisSatu(i.dataset.sid, v); nilaiSegarkanBaris(i); });
        nilaiSegarkanRingkas(); calculateStatsNilai(true); syncDB();
        Swal.fire({ icon: 'success', title: `${kosong.length} siswa diisi ${v}`, timer: 1500, showConfirmButton: false });
    }
    function nilaiUbahKKM(v) {
        const n = parseFloat(v);
        if (isNaN(n) || n < 0 || n > 100) { Swal.fire('KKM tidak sesuai', 'Isi KKM antara 0 sampai 100.', 'warning'); document.getElementById('input-kkm').value = nilaiKKM(); return; }
        db.config.kkmNilai = n; syncDB(); nilaiSegarkanSemuaBadge();
    }
    // Saat KKM diubah: perbarui label Tuntas/Remedial tanpa menggambar ulang.
    function nilaiSegarkanSemuaBadge() {
        document.querySelectorAll('#container-table-nilai .ag-numin[data-sid]').forEach(nilaiSegarkanBaris);
        const grid = [...document.querySelectorAll('#container-table-nilai .ag-gridin')];
        if (grid.length) nilaiGridSegarkan(grid);
        nilaiSegarkanRingkas();
    }

    // Statistik & grafik: Penilaian Harian = rata-rata semua penilaian semester ini; PTS/PAS = nilainya.
    function calculateStatsNilai(isInit = false) {
        const ctx = nilaiCtx(), kkmValue = nilaiKKM();
        if (!isInit) nilaiSegarkanSemuaBadge();
        if (!document.getElementById('chartNilai')) return;   // kartu statistik & grafik nilai sudah tidak ditampilkan
        let stdAvgs = [], names = [], scores = [], kkmNames = [];
        const daftar = ctx.jenis === 'Formatif' ? nilaiDaftar(ctx) : [];
        const recs = {}; daftar.forEach(a => { if (!recs[a.m]) recs[a.m] = nilaiBaca(nilaiRecHarian(ctx, a.m)); });
        const sum = ctx.jenis === 'Formatif' ? null : nilaiBaca(nilaiRecSumatif(ctx, false));
        absenSiswa(ctx.cid).forEach(s => {
            const vals = ctx.jenis === 'Formatif' ? daftar.map(a => (recs[a.m].grades[s.StudentID] || [])[a.i]) : [(sum.grades[s.StudentID] || [])[0]];
            const nums = vals.filter(agIsiNilai).map(parseFloat).filter(n => !isNaN(n));
            const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
            stdAvgs.push({ name: s.StudentName, avg }); names.push(String(s.StudentName).split(' ')[0]); scores.push(avg.toFixed(1));
            if (nums.length && avg < kkmValue) kkmNames.push(s.StudentName);
        });
        let highest = stdAvgs.reduce((max, obj) => (obj.avg > max.avg ? obj : max), { name: '-', avg: 0 });
        document.getElementById('stat-nilai-max-name').innerText = highest.avg > 0 ? highest.name : '-'; document.getElementById('stat-nilai-max-val').innerText = highest.avg > 0 ? `Nilai: ${highest.avg.toFixed(1)}` : 'Nilai: 0';
        document.getElementById('stat-nilai-kkm-count').innerText = `${kkmNames.length} Siswa`; document.getElementById('stat-nilai-kkm-names').innerText = kkmNames.length > 0 ? kkmNames.join(', ') : 'Semua tuntas!';
        if (chartPrestasi) chartPrestasi.destroy();
        const label = ctx.jenis === 'Formatif' ? 'Rata-rata Penilaian Harian (semester ini)' : (ctx.jenis === 'SumatifLM' ? 'Nilai PTS' : 'Nilai PAS');
        chartPrestasi = new Chart(document.getElementById('chartNilai').getContext('2d'), { type: 'bar', data: { labels: names, datasets: [{ label, data: scores, backgroundColor: 'rgba(49, 94, 145, 0.85)', borderColor: '#172B4D', borderWidth: 1, borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } } });
    }

    // Nilai tersimpan otomatis; fungsi ini dipakai sebelum ekspor untuk memastikan semuanya terkirim.
    function saveNilai(isSilent = false) {
        if (nilaiSimpanTimer) { clearTimeout(nilaiSimpanTimer); nilaiSimpanTimer = null; }
        syncDB();
        if (!isSilent) Swal.fire({ icon: 'success', title: 'Tersimpan', text: 'Data disimpan!', timer: 1500, showConfirmButton: false });
    }

    function toggleDownloadNilaiDropdown(e) {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        const menu = document.getElementById('menuDropdownDownloadNilai');
        if (!menu) return;
        const isShown = menu.classList.contains('show');
        document.querySelectorAll('.dropdown-menu.show').forEach(el => el.classList.remove('show'));
        if (!isShown) {
            menu.classList.add('show');
        }
    }

    function closeDownloadNilaiDropdown() {
        const menu = document.getElementById('menuDropdownDownloadNilai');
        if (menu) menu.classList.remove('show');
    }

    document.addEventListener('click', function(e) {
        const menu = document.getElementById('menuDropdownDownloadNilai');
        const btn = document.getElementById('btnDropdownDownloadNilai');
        if (menu && menu.classList.contains('show')) {
            if (!menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)) {
                menu.classList.remove('show');
            }
        }
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeDownloadNilaiDropdown();
        }
    });

    async function downloadNilaiExcelSederhana(semester) {
        saveNilai(true); const cid = document.getElementById('nilai-kelas').value, mapel = document.getElementById('nilai-mapel').value;
        if (!cid || !mapel) return Swal.fire('Error', 'Pilih kelas & mapel', 'error');
        const className = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid;
        Swal.fire({ icon: 'info', title: 'Mengekspor', text: `Menyiapkan Excel...`, timer: 1500 });
        await ensureXLSX();
        const wb = XLSX.utils.book_new(), stds = siswaKelas(cid, semester);
        const targetMonths = semester === 'ganjil' ? ['07', '08', '09', '10', '11', '12'] : ['01', '02', '03', '04', '05', '06'];
        const monthNames = { '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr', '05': 'Mei', '06': 'Jun', '07': 'Jul', '08': 'Agu', '09': 'Sep', '10': 'Okt', '11': 'Nov', '12': 'Des' };
        let rekapSemester = {}; stds.forEach(s => rekapSemester[s.StudentID] = { Name: s.StudentName, SumFormatif: 0, CountFormatif: 0, SLM: 0, SAS: 0 });

        targetMonths.forEach(m => {
            const record = db.grades.find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(mapel) && String(g.Type) === 'Formatif' && String(g.MonthYear) === String(m) && matchTapel(g, getActiveTapel()));
            let sDates = [], sGrades = {}, sCakupan = [];
            if (record) { try { sDates = JSON.parse(record.DatesData) || []; sGrades = JSON.parse(record.GradesData) || {}; sCakupan = JSON.parse(record.Cakupan) || []; } catch (e) { } }
            let maxCols = sDates.length > 0 ? sDates.length : 1;
            let headDates = Array.from({ length: maxCols }, (_, i) => sDates[i] || `N-${i + 1}`);
            let headCakupan = Array.from({ length: maxCols }, (_, i) => sCakupan[i] || '-');
            let ws_data = [[`Mapel: ${mapel}`], [], ["Tanggal", ...headDates, ""], ["Cakupan", ...headCakupan, "Rata-rata"]];
            stds.forEach(s => {
                let row = [s.StudentName], grades = sGrades[s.StudentID] || Array(maxCols).fill(''), sum = 0, count = 0;
                for (let i = 0; i < maxCols; i++) {
                    let gradeVal = grades[i] || '';
                    row.push(gradeVal);
                    if (gradeVal !== "" && !isNaN(parseFloat(gradeVal))) { let num = parseFloat(gradeVal); sum += num; count++; rekapSemester[s.StudentID].SumFormatif += num; rekapSemester[s.StudentID].CountFormatif++; }
                }
                row.push(count > 0 ? (sum / count).toFixed(1) : 0); ws_data.push(row);
            });
            XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws_data), monthNames[m]);
        });

        const recSLM = db.grades.slice().reverse().find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(mapel) && String(g.Type) === 'SumatifLM' && isGradeMatchingSemester(g, semester) && matchTapel(g, getActiveTapel())); let slmData = {}; if (recSLM) try { slmData = JSON.parse(recSLM.GradesData); } catch (e) { }
        const recSAS = db.grades.slice().reverse().find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(mapel) && String(g.Type) === 'SumatifAS' && isGradeMatchingSemester(g, semester) && matchTapel(g, getActiveTapel())); let sasData = {}; if (recSAS) try { sasData = JSON.parse(recSAS.GradesData); } catch (e) { }
        let rekap_data = [[`Rapor - ${mapel}`], [], ["Nama Siswa", "Rata Penilaian Harian", "Penilaian Tengah Semester (PTS)", "Penilaian Akhir Semester (PAS)", "Nilai Rapor"]];
        stds.forEach(s => {
            let r = rekapSemester[s.StudentID], avg = r.CountFormatif > 0 ? (r.SumFormatif / r.CountFormatif) : 0;
            let slm = parseFloat(slmData[s.StudentID]?.[0] || 0), sas = parseFloat(sasData[s.StudentID]?.[0] || 0);
            rekap_data.push([r.Name, avg.toFixed(1), slm.toFixed(1), sas.toFixed(1), ((avg + slm + sas) / 3).toFixed(1)]);
        });
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rekap_data), "Rekap"); XLSX.writeFile(wb, `Nilai_${mapel}_${semester}.xlsx`);
    }

    // =====================================================================
    // PROFIL SEKOLAH & GURU — satu sumber data untuk kop, identitas, dan tanda tangan
    // seluruh dokumen (rapor, Excel, PDF, Word). Disimpan di Config (tanpa perubahan Code.gs).
    // =====================================================================
    function profilSekolah() {
        const c = (typeof db !== 'undefined' && db && db.config) || {};
        const t = v => String(v || '').trim();
        const sekolah = t(c.userSchool);
        return {
            sekolah: sekolah === 'Sekolah Saya' ? '' : sekolah, npsn: t(c.schoolNPSN), alamat: t(c.schoolAddress), kota: t(c.schoolCity),
            kontak: t(c.schoolContact), kop1: t(c.kopBaris1), kop2: t(c.kopBaris2), logo: t(c.schoolLogo),
            kepsek: t(c.headmasterName), kepsekNip: t(c.headmasterNIP), guru: t(c.userName), guruNip: t(c.userNIP)
        };
    }
    // Teks blok tanda tangan yang sama untuk semua format dokumen
    function ttdTeks(jabatanKanan) {
        const p = profilSekolah(), titik = '(...........................................)';
        const nip = v => 'NIP. ' + (v || '.......................................');
        return {
            tempatTanggal: (p.kota ? p.kota : '....................') + ', ' + exTglPanjang(new Date()),
            jabatanKiri: 'Kepala ' + (p.sekolah || 'Sekolah'), jabatanKanan: (jabatanKanan || 'Guru') + ',',
            namaKiri: p.kepsek || titik, namaKanan: p.guru || titik, nipKiri: nip(p.kepsekNip), nipKanan: nip(p.guruNip)
        };
    }
    function profilKurang() {
        const p = profilSekolah(), k = [];
        if (!p.sekolah) k.push('Nama sekolah'); if (!p.kota) k.push('Kota/Kabupaten');
        if (!p.kepsek) k.push('Kepala sekolah'); if (!p.guru) k.push('Nama guru');
        return k;
    }
    let profilLogoBaru = null; // null = tidak berubah, '' = dihapus, data URL = logo baru

    function bukaProfilSekolah() {
        document.querySelectorAll('.modal.show').forEach(m => { try { bootstrap.Modal.getInstance(m)?.hide(); } catch (e) { } });
        switchView('profil');
    }
    function loadProfilView() {
        const p = profilSekolah(), set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
        set('pf-sekolah', p.sekolah); set('pf-npsn', p.npsn); set('pf-alamat', p.alamat); set('pf-kota', p.kota); set('pf-kontak', p.kontak);
        set('pf-kop1', p.kop1); set('pf-kop2', p.kop2); set('pf-kepsek', p.kepsek); set('pf-kepsek-nip', p.kepsekNip);
        set('pf-guru', p.guru); set('pf-guru-nip', p.guruNip);
        const f = document.getElementById('pf-logo-file'); if (f) f.value = '';
        profilLogoBaru = null;
        const form = document.getElementById('form-profil-sekolah');
        if (form && !form.dataset.siap) { form.dataset.siap = '1'; form.addEventListener('input', renderPratinjauKop); }
        renderPratinjauKop(); renderStatusProfil(); renderJenjangRapor();
    }
    function renderStatusProfil() {
        const b = document.getElementById('profil-status-badge'); if (!b) return;
        const k = profilKurang();
        b.className = 'badge rounded-pill ' + (k.length ? 'bg-warning text-dark' : 'bg-success');
        b.innerHTML = k.length ? `<i class="bi bi-exclamation-circle me-1"></i>Belum lengkap: ${escapeHtml(k.join(', '))}` : '<i class="bi bi-check-circle me-1"></i>Lengkap';
    }
    function renderPratinjauKop() {
        const box = document.getElementById('pf-kop-preview'); if (!box) return;
        const v = id => (document.getElementById(id)?.value || '').trim();
        const logo = profilLogoBaru !== null ? profilLogoBaru : profilSekolah().logo;
        const alamat = [v('pf-alamat'), v('pf-npsn') ? 'NPSN ' + v('pf-npsn') : ''].filter(Boolean).join(' · ');
        box.innerHTML = `<div class="d-flex align-items-center gap-2" style="border-bottom:3px double #172B4D;padding-bottom:6px">
            ${logo ? `<img src="${logo}" alt="Logo" style="width:46px;height:46px;object-fit:contain">` : '<div style="width:46px"></div>'}
            <div class="flex-grow-1 text-center" style="line-height:1.25">
                ${v('pf-kop1') ? `<div style="font-size:.72rem;font-weight:700">${escapeHtml(v('pf-kop1').toUpperCase())}</div>` : ''}
                ${v('pf-kop2') ? `<div style="font-size:.72rem;font-weight:700">${escapeHtml(v('pf-kop2').toUpperCase())}</div>` : ''}
                <div style="font-size:.95rem;font-weight:800">${escapeHtml((v('pf-sekolah') || 'NAMA SEKOLAH').toUpperCase())}</div>
                ${alamat ? `<div style="font-size:.66rem;color:#5E6C84">${escapeHtml(alamat)}</div>` : ''}
                ${v('pf-kontak') ? `<div style="font-size:.66rem;color:#5E6C84">${escapeHtml(v('pf-kontak'))}</div>` : ''}
            </div><div style="width:46px"></div></div>
            <div class="text-center fw-bold mt-2" style="font-size:.8rem;color:#172B4D">JUDUL DOKUMEN</div>`;
        const hapus = document.getElementById('pf-logo-hapus'); if (hapus) hapus.style.display = logo ? '' : 'none';
    }
    // Logo diperkecil (maks. 240 px) agar muat di sheet Config (batas 50.000 karakter per sel)
    function pilihLogoSekolah(ev) {
        const file = ev.target.files && ev.target.files[0]; if (!file) return;
        if (!/^image\/(png|jpeg)$/.test(file.type)) { ev.target.value = ''; return Swal.fire('Format Tidak Didukung', 'Gunakan logo berformat PNG atau JPG.', 'warning'); }
        const rd = new FileReader();
        rd.onload = e => {
            const img = new Image();
            img.onload = () => {
                let ukuran = 240, hasil = '';
                for (let i = 0; i < 6; i++) {
                    const s = Math.min(1, ukuran / Math.max(img.width, img.height));
                    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
                    const ctx = cv.getContext('2d');
                    if (file.type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); }
                    ctx.drawImage(img, 0, 0, cv.width, cv.height);
                    hasil = file.type === 'image/png' ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.85);
                    if (hasil.length <= 45000) break;
                    if (file.type === 'image/png' && i >= 2) { // PNG masih besar: pakai JPEG berlatar putih
                        ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
                        hasil = cv.toDataURL('image/jpeg', 0.85); if (hasil.length <= 45000) break;
                    }
                    ukuran = Math.round(ukuran * 0.75);
                }
                if (hasil.length > 45000) { ev.target.value = ''; return Swal.fire('Logo Terlalu Besar', 'Gunakan gambar logo yang lebih sederhana atau lebih kecil.', 'warning'); }
                profilLogoBaru = hasil; renderPratinjauKop();
            };
            img.onerror = () => Swal.fire('Gagal', 'Gambar logo tidak dapat dibaca.', 'error');
            img.src = e.target.result;
        };
        rd.readAsDataURL(file);
    }
    function hapusLogoSekolah() { profilLogoBaru = ''; const f = document.getElementById('pf-logo-file'); if (f) f.value = ''; renderPratinjauKop(); }
    function simpanProfilSekolah(e) {
        e.preventDefault();
        const v = id => (document.getElementById(id)?.value || '').trim();
        const c = db.config;
        c.userSchool = v('pf-sekolah'); c.schoolNPSN = v('pf-npsn'); c.schoolAddress = v('pf-alamat'); c.schoolCity = v('pf-kota');
        c.schoolContact = v('pf-kontak'); c.kopBaris1 = v('pf-kop1'); c.kopBaris2 = v('pf-kop2');
        c.headmasterName = v('pf-kepsek'); c.headmasterNIP = v('pf-kepsek-nip'); c.userName = v('pf-guru'); c.userNIP = v('pf-guru-nip');
        if (profilLogoBaru !== null) { c.schoolLogo = profilLogoBaru; profilLogoBaru = null; }
        syncDB(); updateProfileUI(); renderStatusProfil();
        Swal.fire({ icon: 'success', title: 'Profil Tersimpan', text: 'Rapor dan semua dokumen unduhan kini memakai data ini.', timer: 1800, showConfirmButton: false });
    }

    // ---------- Kop & tanda tangan untuk PDF (jsPDF, satuan mm) ----------
    function pdfKop(doc, judul, subjudul) {
        const p = profilSekolah(), W = doc.internal.pageSize.getWidth(), cx = W / 2;
        let y = 13;
        const tulis = (t, size, bold, warna) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(...(warna || [23, 43, 77])); doc.text(t, cx, y, { align: 'center' }); y += size * 0.45 + 1.4; };
        const yAwal = y;
        if (p.kop1) tulis(p.kop1.toUpperCase(), 10.5, true, [31, 41, 55]);
        if (p.kop2) tulis(p.kop2.toUpperCase(), 10.5, true, [31, 41, 55]);
        tulis((p.sekolah || 'NAMA SEKOLAH').toUpperCase(), 14, true);
        const alamat = [p.alamat, p.npsn ? 'NPSN ' + p.npsn : ''].filter(Boolean).join('  ·  ');
        if (alamat) tulis(alamat, 8.5, false, [94, 108, 132]);
        if (p.kontak) tulis(p.kontak, 8.5, false, [94, 108, 132]);
        if (p.logo) {
            try { const s = Math.min(24, Math.max(16, y - yAwal + 2)); doc.addImage(p.logo, /^data:image\/png/.test(p.logo) ? 'PNG' : 'JPEG', 15, yAwal - 5, s, s); } catch (e) { console.warn('Logo PDF', e); }
        }
        y = Math.max(y, p.logo ? yAwal + 19 : y);
        doc.setDrawColor(23, 43, 77); doc.setLineWidth(0.7); doc.line(15, y, W - 15, y);
        doc.setLineWidth(0.2); doc.line(15, y + 1, W - 15, y + 1);
        y += 7.5;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(23, 43, 77); doc.text(judul, cx, y, { align: 'center' }); y += 5.5;
        if (subjudul) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(31, 41, 55); doc.text(subjudul, cx, y, { align: 'center' }); y += 5; }
        return y + 2;
    }
    // Identitas dua kolom: kiri/kanan = [[label, nilai], ...]
    function pdfIdentitas(doc, y, kiri, kanan) {
        const W = doc.internal.pageSize.getWidth(), xR = W / 2 + 25;
        doc.setFontSize(9); doc.setTextColor(31, 41, 55);
        const n = Math.max(kiri.length, kanan.length);
        for (let i = 0; i < n; i++) {
            const yy = y + i * 5;
            if (kiri[i]) { doc.setFont('helvetica', 'bold'); doc.text(kiri[i][0], 15, yy); doc.setFont('helvetica', 'normal'); doc.text(': ' + (kiri[i][1] || '-'), 48, yy); }
            if (kanan[i]) { doc.setFont('helvetica', 'bold'); doc.text(kanan[i][0], xR, yy); doc.setFont('helvetica', 'normal'); doc.text(': ' + (kanan[i][1] || '-'), xR + 33, yy); }
        }
        return y + n * 5 + 2;
    }
    function pdfTtd(doc, y, jabatanKanan) {
        const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), t = ttdTeks(jabatanKanan);
        if (y + 40 > H - 14) { doc.addPage(); y = 20; }
        const xL = W * 0.25, xR = W * 0.75;
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(31, 41, 55);
        doc.text('Mengetahui,', xL, y, { align: 'center' }); doc.text(t.tempatTanggal, xR, y, { align: 'center' });
        doc.text(t.jabatanKiri, xL, y + 4.8, { align: 'center' }); doc.text(t.jabatanKanan, xR, y + 4.8, { align: 'center' });
        doc.setFont('helvetica', 'bold');
        doc.text(t.namaKiri, xL, y + 26, { align: 'center' }); doc.text(t.namaKanan, xR, y + 26, { align: 'center' });
        const garis = (x, s) => { const w = doc.getTextWidth(s); doc.setLineWidth(0.2); doc.line(x - w / 2, y + 26.8, x + w / 2, y + 26.8); };
        if (profilSekolah().kepsek) garis(xL, t.namaKiri); if (profilSekolah().guru) garis(xR, t.namaKanan);
        doc.setFont('helvetica', 'normal');
        doc.text(t.nipKiri, xL, y + 31, { align: 'center' }); doc.text(t.nipKanan, xR, y + 31, { align: 'center' });
        return y + 35;
    }
    function pdfNomorHalaman(doc) {
        const n = doc.internal.getNumberOfPages(), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
        for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120, 130, 145); doc.text(`Halaman ${i} dari ${n}`, W / 2, H - 7, { align: 'center' }); }
    }
    // Gaya tabel PDF seragam (cetak hemat tinta, bergaris jelas)
    const PDF_TABEL = {
        theme: 'grid',
        headStyles: { fillColor: [220, 230, 242], textColor: [23, 43, 77], fontStyle: 'bold', halign: 'center', valign: 'middle', fontSize: 8.5, lineColor: [107, 119, 133], lineWidth: 0.2 },
        bodyStyles: { fontSize: 8.3, textColor: [31, 41, 55], valign: 'middle', lineColor: [107, 119, 133], lineWidth: 0.2, cellPadding: 1.8 },
        alternateRowStyles: { fillColor: [247, 249, 252] }
    };

    // ---------- Kop & tanda tangan untuk Word (HTML) ----------
    function wordKop(judul, subjudul) {
        const p = profilSekolah(), e = escapeHtml;
        const alamat = [p.alamat, p.npsn ? 'NPSN ' + p.npsn : ''].filter(Boolean).join(' · ');
        return `<table width="100%" style="border-collapse:collapse;border-bottom:3px double #172B4D;font-family:Arial,sans-serif"><tr><td style="text-align:center;padding-bottom:6px">
            ${p.kop1 ? `<div style="font-size:11pt;font-weight:bold">${e(p.kop1.toUpperCase())}</div>` : ''}
            ${p.kop2 ? `<div style="font-size:11pt;font-weight:bold">${e(p.kop2.toUpperCase())}</div>` : ''}
            <div style="font-size:15pt;font-weight:bold;color:#172B4D">${e((p.sekolah || 'NAMA SEKOLAH').toUpperCase())}</div>
            ${alamat ? `<div style="font-size:9pt;color:#5E6C84">${e(alamat)}</div>` : ''}${p.kontak ? `<div style="font-size:9pt;color:#5E6C84">${e(p.kontak)}</div>` : ''}
            </td></tr></table>
            <p style="text-align:center;font-family:Arial,sans-serif;font-size:13pt;font-weight:bold;color:#172B4D;margin:12px 0 2px">${e(judul)}</p>
            ${subjudul ? `<p style="text-align:center;font-family:Arial,sans-serif;font-size:10pt;margin:0 0 8px">${e(subjudul)}</p>` : ''}`;
    }
    function wordIdentitas(kiri, kanan) {
        const e = escapeHtml, n = Math.max(kiri.length, kanan.length); let h = '';
        for (let i = 0; i < n; i++) {
            const a = kiri[i], b = kanan[i];
            h += `<tr><td style="width:18%;font-weight:bold">${a ? e(a[0]) : ''}</td><td style="width:32%">${a ? ': ' + e(a[1] || '-') : ''}</td><td style="width:18%;font-weight:bold">${b ? e(b[0]) : ''}</td><td style="width:32%">${b ? ': ' + e(b[1] || '-') : ''}</td></tr>`;
        }
        return `<table width="100%" style="font-family:Arial,sans-serif;font-size:10pt;margin-bottom:8px">${h}</table>`;
    }
    function wordTtd(jabatanKanan) {
        const t = ttdTeks(jabatanKanan), e = escapeHtml;
        return `<br><table width="100%" style="font-family:Arial,sans-serif;font-size:10pt;text-align:center"><tr>
            <td width="50%">Mengetahui,<br>${e(t.jabatanKiri)}<br><br><br><br><b><u>${e(t.namaKiri)}</u></b><br>${e(t.nipKiri)}</td>
            <td width="50%">${e(t.tempatTanggal)}<br>${e(t.jabatanKanan)}<br><br><br><br><b><u>${e(t.namaKanan)}</u></b><br>${e(t.nipKanan)}</td></tr></table>`;
    }
    // Tahun pelajaran & semester dokumen: mengikuti pilihan TP di atas layar, semester dari bulan berjalan
    function infoTapelDokumen() {
        const tapel = getActiveTapel(), m = new Date().getMonth() + 1;
        const sem = tapel === getDefaultTapel() ? (m >= 7 ? 'ganjil' : 'genap') : 'ganjil';
        return { tapel, sem, semLabel: exSemLabel(sem) };
    }

    // =====================================================================
    // EKSPOR EXCEL FORMAT SEKOLAH (kop, identitas, tabel bergaris, tanda tangan, siap cetak A4)
    // Memakai ExcelJS (dimuat saat dibutuhkan). Jika gagal dimuat, dipakai format sederhana di atas.
    // =====================================================================
    let _exceljsLoaded = false;
    async function ensureExcelJS() {
        if (_exceljsLoaded) return;
        await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js');
        if (typeof ExcelJS === 'undefined') throw new Error('ExcelJS tidak tersedia');
        _exceljsLoaded = true;
    }

    const EXW = { judul: 'FF172B4D', kepala: 'FFDCE6F2', garis: 'FF6B7785', zebra: 'FFF7F9FC', abu: 'FF5E6C84', merah: 'FFC0392B', hijau: 'FF1E7D4F',
        S: 'FFFFF2CC', I: 'FFDDEBF7', A: 'FFF8D7DA', tuntas: 'FFE2F0D9', belum: 'FFF8D7DA' };
    const EX_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    function exKol(n) { let s = ''; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; }
    function exGaris() { const g = { style: 'thin', color: { argb: EXW.garis } }; return { top: g, left: g, bottom: g, right: g }; }
    function exSemLabel(sem) { return sem === 'ganjil' ? '1 (Ganjil)' : '2 (Genap)'; }
    function exTahunBulan(m, tapel) { const y = parseInt(String(tapel || '').slice(0, 4), 10) || new Date().getFullYear(); return Number(m) >= 7 ? y : y + 1; }
    function exTglPanjang(d) { return d.getDate() + ' ' + EX_BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
    function exTglIso(s) { const p = String(s || '').split('-'); return p.length === 3 ? `${parseInt(p[2], 10)} ${EX_BULAN[parseInt(p[1], 10) - 1] || ''} ${p[0]}` : ''; }
    function exNamaFile(s) { return String(s).replace(/[\\/:*?"<>|]/g, '-'); }
    function exNum(v) { if (v === '' || v === null || v === undefined) return null; const n = parseFloat(v); return isNaN(n) ? null : n; }

    // Tulis sel dengan gaya. st: { b, i, size, color, align, valign, wrap, fill, border, fmt }
    function exSel(ws, r, c, v, st) {
        st = st || {};
        const cell = ws.getCell(r, c);
        if (v !== undefined) cell.value = v;
        cell.font = { name: 'Arial', size: st.size || 10, bold: !!st.b, italic: !!st.i, underline: st.u ? 'single' : undefined, color: st.color ? { argb: st.color } : undefined };
        cell.alignment = { vertical: st.valign || 'middle', horizontal: st.align || 'left', wrapText: !!st.wrap };
        if (st.fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.fill } };
        if (st.border) cell.border = exGaris();
        if (st.fmt) cell.numFmt = st.fmt;
        return cell;
    }
    function exGabung(ws, r1, c1, r2, c2, v, st) {
        if (r1 !== r2 || c1 !== c2) ws.mergeCells(r1, c1, r2, c2);
        const cell = exSel(ws, r1, c1, v, st);
        if (st && (st.border || st.fill)) for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) {
            if (st.border) ws.getCell(r, c).border = exGaris();
            if (st.fill) ws.getCell(r, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.fill } };
        }
        return cell;
    }
    const EX_HEAD = { b: true, align: 'center', wrap: true, fill: EXW.kepala, border: true, size: 9 };

    // Kop sekolah (dari menu Profil Sekolah & Guru) + judul dokumen. Mengembalikan baris berikutnya yang kosong.
    function exKop(ws, judul, lastCol, subjudul) {
        const p = profilSekolah();
        const baris = [];
        if (p.kop1) baris.push([p.kop1.toUpperCase(), { b: true, size: 11 }]);
        if (p.kop2) baris.push([p.kop2.toUpperCase(), { b: true, size: 11 }]);
        baris.push([(p.sekolah || 'NAMA SEKOLAH').toUpperCase(), { b: true, size: 14 }]);
        const alamat = [p.alamat, p.npsn ? 'NPSN ' + p.npsn : ''].filter(Boolean).join(' · ');
        if (alamat) baris.push([alamat, { size: 9, color: EXW.abu }]);
        if (p.kontak) baris.push([p.kontak, { size: 9, color: EXW.abu }]);
        if (baris.length < 3) baris.push(['', {}]); // ruang untuk logo
        let r = 1;
        baris.forEach(([t, st]) => { exGabung(ws, r, 1, r, lastCol, t, Object.assign({ align: 'center' }, st)); ws.getRow(r).height = st.size >= 14 ? 21 : 15; r++; });
        for (let col = 1; col <= lastCol; col++) ws.getCell(r - 1, col).border = { bottom: { style: 'medium', color: { argb: EXW.judul } } };
        if (p.logo) {
            try {
                const ext = /^data:image\/png/.test(p.logo) ? 'png' : 'jpeg';
                const id = ws.workbook.addImage({ base64: p.logo, extension: ext });
                const tinggi = Math.min(70, baris.reduce((a, [, st]) => a + (st.size >= 14 ? 28 : 20), 0) - 6);
                ws.addImage(id, { tl: { col: 0.15, row: 0.15 }, ext: { width: tinggi, height: tinggi } });
            } catch (e) { console.warn('Logo tidak dapat dipasang di Excel', e); }
        }
        r++;
        exGabung(ws, r, 1, r, lastCol, judul, { b: true, size: 13, align: 'center', color: EXW.judul }); ws.getRow(r).height = 20; r++;
        if (subjudul) { exGabung(ws, r, 1, r, lastCol, subjudul, { size: 10, align: 'center' }); r++; }
        return r + 1;
    }
    // Identitas dua sisi: kiri & kanan = [[label, nilai], ...]
    function exIdentitas(ws, row, kiri, kanan, lastCol) {
        if (lastCol < 9) { // tabel sempit: identitas ditulis bersusun (label | nilai)
            const semua = kiri.concat(kanan);
            semua.forEach((it, i) => { exGabung(ws, row + i, 1, row + i, 2, it[0], { b: true }); exGabung(ws, row + i, 3, row + i, lastCol, ': ' + (it[1] || '-'), {}); });
            return row + semua.length + 1;
        }
        const R = Math.max(5, lastCol - 8);
        const n = Math.max(kiri.length, kanan.length);
        for (let i = 0; i < n; i++) {
            const r = row + i;
            if (kiri[i]) { exSel(ws, r, 2, kiri[i][0], { b: true }); exGabung(ws, r, 3, r, 4, ': ' + (kiri[i][1] || '-'), {}); }
            if (kanan[i]) { exGabung(ws, r, R, r, R + 3, kanan[i][0], { b: true }); exGabung(ws, r, R + 4, r, lastCol, ': ' + (kanan[i][1] || '-'), {}); }
        }
        return row + n + 1;
    }
    // Tanda tangan: kiri Kepala Sekolah, kanan guru/wali kelas
    function exTtd(ws, row, lastCol, jabatanKanan) {
        const p = profilSekolah(), t = ttdTeks(jabatanKanan);
        const R = Math.max(5, lastCol - 8);
        const kiri = (r, v, st) => exGabung(ws, r, 2, r, 4, v, Object.assign({ align: 'center' }, st || {}));
        const kanan = (r, v, st) => exGabung(ws, r, R, r, lastCol, v, Object.assign({ align: 'center' }, st || {}));
        kiri(row, 'Mengetahui,'); kanan(row, t.tempatTanggal);
        kiri(row + 1, t.jabatanKiri); kanan(row + 1, t.jabatanKanan);
        kiri(row + 5, t.namaKiri, { b: true, u: true });
        kanan(row + 5, t.namaKanan, { b: true, u: true });
        kiri(row + 6, t.nipKiri); kanan(row + 6, t.nipKanan);
        return row + 7;
    }

    // Tabel umum bergaris: kolom = [{ judul, lebar, align, wrap, fmt }]; baris = array nilai (atau { v, st })
    function exTabel(ws, r, kolom, baris, opt) {
        opt = opt || {};
        kolom.forEach((k, j) => { if (k.lebar) ws.getColumn(j + 1).width = k.lebar; exSel(ws, r, j + 1, k.judul, EX_HEAD); });
        ws.getRow(r).height = opt.tinggiJudul || 30;
        const h = r;
        baris.forEach((row, i) => {
            const rr = r + 1 + i, zebra = i % 2 === 1;
            row.forEach((cel, j) => {
                const k = kolom[j] || {};
                const isObj = cel && typeof cel === 'object' && !Array.isArray(cel) && ('v' in cel);
                const v = isObj ? cel.v : cel;
                exSel(ws, rr, j + 1, v === null || v === undefined ? '' : v, Object.assign({ border: true, size: 9, align: k.align || 'left', wrap: !!k.wrap, valign: k.wrap ? 'top' : 'middle', fmt: k.fmt, fill: zebra ? EXW.zebra : undefined }, isObj ? cel.st : {}));
            });
        });
        return { kepala: h, akhir: r + baris.length };
    }
    // Baris total di bawah tabel: label digabung dari kolom 1 s.d. labelSampai
    function exBarisTotal(ws, r, lastCol, labelSampai, label, nilai) {
        exGabung(ws, r, 1, r, labelSampai, label, { b: true, align: 'right', border: true, fill: EXW.kepala, size: 9 });
        for (let c = labelSampai + 1; c <= lastCol; c++) exSel(ws, r, c, nilai[c - labelSampai - 1] ?? '', { b: true, align: 'center', border: true, fill: EXW.kepala, size: 9 });
    }
    // Satu lembar dokumen lengkap: kop, identitas, tabel, catatan, tanda tangan, pengaturan cetak
    function exLembarDokumen(wb, o) {
        const lastCol = o.kolom.length;
        const ws = wb.addWorksheet(o.nama, { properties: { tabColor: { argb: o.warnaTab || 'FF159A9C' } } });
        let r = exKop(ws, o.judul, lastCol, o.subjudul);
        if (o.kiri || o.kanan) r = exIdentitas(ws, r, o.kiri || [], o.kanan || [], lastCol);
        const t = exTabel(ws, r, o.kolom, o.baris, o);
        r = t.akhir + 1;
        (o.total || []).forEach(tot => { exBarisTotal(ws, r, lastCol, tot.sampai, tot.label, tot.nilai); r++; });
        (o.catatan || []).forEach(c => { exGabung(ws, r, 1, r, lastCol, c, { size: 8, i: true, color: EXW.abu, wrap: true }); r++; });
        if (o.jabatan !== false) exTtd(ws, r + 1, lastCol, o.jabatan || 'Guru');
        exHalaman(ws, lastCol, t.kepala, t.kepala, o.xSplit);
        return ws;
    }
    // Pengaturan cetak A4: pilih tegak/mendatar otomatis; jika masih terbaca jelas, muat dalam 1 halaman
    // (agar tanda tangan tidak terpisah). Jika terlalu panjang, lebar 1 halaman dan judul tabel diulang.
    function exHalaman(ws, lastCol, hRow1, hRow2, xSplit) {
        let W = 0, H = 0;
        for (let c = 1; c <= lastCol; c++) W += (ws.getColumn(c).width || 9) * 5.6;
        for (let r = 1; r <= ws.rowCount; r++) H += ws.getRow(r).height || 15;
        const sP = Math.min(537 / W, 763 / H, 1), sL = Math.min(784 / W, 516 / H, 1);
        const satuHalaman = Math.max(sP, sL) >= 0.6;
        const landscape = satuHalaman ? sL > sP : W > 537;
        ws.pageSetup = {
            paperSize: 9, orientation: landscape ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: satuHalaman ? 1 : 0,
            horizontalCentered: true, printTitlesRow: satuHalaman ? undefined : hRow1 + ':' + hRow2,
            margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.2, footer: 0.25 }
        };
        if (!ws.pageSetup.printTitlesRow) delete ws.pageSetup.printTitlesRow;
        ws.headerFooter = { oddFooter: '&C&8Halaman &P dari &N' };
        ws.views = [{ state: 'frozen', xSplit: xSplit === undefined ? 4 : xSplit, ySplit: hRow2, showGridLines: false }];
    }
    function exKolomDasar(ws) {
        ws.getColumn(1).width = 5; ws.getColumn(2).width = 13; ws.getColumn(3).width = 32; ws.getColumn(4).width = 5;
    }
    // Kolom identitas siswa (No, NIS, Nama, L/P)
    function exSiswa(ws, r, i, s, zebra) {
        const base = { border: true, size: 9, fill: zebra ? EXW.zebra : undefined };
        exSel(ws, r, 1, i + 1, Object.assign({ align: 'center' }, base));
        exSel(ws, r, 2, s.NIS || '', Object.assign({ align: 'center' }, base));
        exSel(ws, r, 3, s.StudentName || '', base);
        exSel(ws, r, 4, s.JenisKelamin || '', Object.assign({ align: 'center' }, base));
    }
    async function exSimpan(wb, nama) {
        const buf = await wb.xlsx.writeBuffer();
        const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = exNamaFile(nama);
        document.body.appendChild(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    }

    // ---------- ABSENSI ----------
    function exDataAbsenBulan(cid, m, tapel, stds) {
        const rec = db.attendance.find(a => String(a.ClassID) === String(cid) && String(a.MonthYear) === String(m) && matchTapel(a, tapel));
        if (!rec) return null;
        let dates = [], att = {};
        try { dates = JSON.parse(rec.DatesData) || []; att = JSON.parse(rec.AttendanceData) || {}; } catch (e) { return null; }
        const idx = [];
        dates.forEach((d, i) => { if (d || stds.some(s => (att[s.StudentID] || [])[i] && att[s.StudentID][i] !== '-')) idx.push(i); });
        if (!idx.length) return null;
        return { dates: idx.map(i => dates[i] || ''), nilai: sid => idx.map(i => { const v = (att[sid] || [])[i]; return v && v !== '-' ? v : ''; }) };
    }

    function exSheetAbsenBulan(wb, m, data, stds, info) {
        const nT = data.dates.length, cS = 5 + nT, lastCol = cS + 4;
        const ws = wb.addWorksheet(EX_BULAN[Number(m) - 1], { properties: { tabColor: { argb: 'FF159A9C' } } });
        exKolomDasar(ws);
        for (let c = 5; c < cS; c++) ws.getColumn(c).width = 4.3;
        for (let c = cS; c < cS + 4; c++) ws.getColumn(c).width = 5;
        ws.getColumn(lastCol).width = 8;

        let r = exKop(ws, 'DAFTAR HADIR PESERTA DIDIK', lastCol);
        r = exIdentitas(ws, r, [['Kelas', info.kelas], ['Wali Kelas', (db.config || {}).userName]],
            [['Bulan', EX_BULAN[Number(m) - 1] + ' ' + exTahunBulan(m, info.tapel)], ['Semester', exSemLabel(info.sem)], ['Tahun Pelajaran', info.tapel]], lastCol);

        const h1 = r, h2 = r + 1;
        exGabung(ws, h1, 1, h2, 1, 'No', EX_HEAD); exGabung(ws, h1, 2, h2, 2, 'NIS', EX_HEAD);
        exGabung(ws, h1, 3, h2, 3, 'Nama Peserta Didik', EX_HEAD); exGabung(ws, h1, 4, h2, 4, 'L/P', EX_HEAD);
        exGabung(ws, h1, 5, h1, cS - 1, nT >= 5 ? 'Tanggal Pertemuan' : 'Tanggal', EX_HEAD);
        data.dates.forEach((d, j) => exSel(ws, h2, 5 + j, d ? String(parseInt(d.split('-')[2], 10)) : '-', EX_HEAD));
        exGabung(ws, h1, cS, h1, cS + 3, 'Jumlah', EX_HEAD);
        ['S', 'I', 'A', 'H'].forEach((k, j) => exSel(ws, h2, cS + j, k, EX_HEAD));
        exGabung(ws, h1, lastCol, h2, lastCol, '% Hadir', EX_HEAD);
        ws.getRow(h1).height = 18; ws.getRow(h2).height = 18;

        const r0 = h2 + 1, kT1 = exKol(5), kT2 = exKol(cS - 1);
        stds.forEach((s, i) => {
            const rr = r0 + i, zebra = i % 2 === 1, vals = data.nilai(s.StudentID);
            exSiswa(ws, rr, i, s, zebra);
            vals.forEach((v, j) => exSel(ws, rr, 5 + j, v, { align: 'center', border: true, size: 9, b: v === 'A', color: v === 'A' ? EXW.merah : undefined, fill: EXW[v] && v !== 'H' ? EXW[v] : (zebra ? EXW.zebra : undefined) }));
            const hit = k => vals.filter(v => v === k).length;
            ['S', 'I', 'A', 'H'].forEach((k, j) => exSel(ws, rr, cS + j, { formula: `COUNTIF(${kT1}${rr}:${kT2}${rr},"${k}")`, result: hit(k) }, { align: 'center', border: true, size: 9, b: true, fill: zebra ? EXW.zebra : undefined }));
            const tot = hit('S') + hit('I') + hit('A') + hit('H');
            const kS = exKol(cS), kH = exKol(cS + 3);
            exSel(ws, rr, lastCol, { formula: `IF(SUM(${kS}${rr}:${kH}${rr})=0,"",${kH}${rr}/SUM(${kS}${rr}:${kH}${rr}))`, result: tot ? hit('H') / tot : '' }, { align: 'center', border: true, size: 9, fmt: '0%', fill: zebra ? EXW.zebra : undefined });
        });
        const rEnd = r0 + stds.length - 1, rJ = rEnd + 1;
        exGabung(ws, rJ, 1, rJ, 4, 'Jumlah Hadir', { b: true, align: 'right', border: true, fill: EXW.kepala, size: 9 });
        for (let c = 5; c < cS; c++) {
            const k = exKol(c), h = stds.filter(s => data.nilai(s.StudentID)[c - 5] === 'H').length;
            exSel(ws, rJ, c, { formula: `COUNTIF(${k}${r0}:${k}${rEnd},"H")`, result: h }, { b: true, align: 'center', border: true, fill: EXW.kepala, size: 9 });
        }
        for (let c = cS; c < cS + 4; c++) {
            const k = exKol(c);
            exSel(ws, rJ, c, { formula: `SUM(${k}${r0}:${k}${rEnd})` }, { b: true, align: 'center', border: true, fill: EXW.kepala, size: 9 });
        }
        exSel(ws, rJ, lastCol, '', { border: true, fill: EXW.kepala });
        exGabung(ws, rJ + 1, 1, rJ + 1, lastCol, 'Keterangan:  H = Hadir   S = Sakit   I = Izin   A = Alpa (tanpa keterangan)', { size: 8, i: true, color: EXW.abu });
        exTtd(ws, rJ + 3, lastCol, 'Wali Kelas');
        exHalaman(ws, lastCol, h1, h2);
    }

    function exSheetRekapAbsen(wb, bulanAda, stds, info) {
        const nB = bulanAda.length, cJ = 5 + nB * 3, lastCol = cJ + 6;
        const ws = wb.addWorksheet('Rekap Semester', { properties: { tabColor: { argb: 'FF172B4D' } } });
        exKolomDasar(ws);
        for (let c = 5; c < cJ; c++) ws.getColumn(c).width = 4.3;
        for (let c = cJ; c < cJ + 4; c++) ws.getColumn(c).width = 5.5;
        ws.getColumn(cJ + 4).width = 10; ws.getColumn(cJ + 5).width = 8; ws.getColumn(lastCol).width = 14;

        let r = exKop(ws, 'REKAPITULASI KEHADIRAN PESERTA DIDIK', lastCol);
        r = exIdentitas(ws, r, [['Kelas', info.kelas], ['Wali Kelas', (db.config || {}).userName]], [['Semester', exSemLabel(info.sem)], ['Tahun Pelajaran', info.tapel]], lastCol);
        const h1 = r, h2 = r + 1;
        exGabung(ws, h1, 1, h2, 1, 'No', EX_HEAD); exGabung(ws, h1, 2, h2, 2, 'NIS', EX_HEAD);
        exGabung(ws, h1, 3, h2, 3, 'Nama Peserta Didik', EX_HEAD); exGabung(ws, h1, 4, h2, 4, 'L/P', EX_HEAD);
        bulanAda.forEach((b, j) => {
            const c = 5 + j * 3;
            exGabung(ws, h1, c, h1, c + 2, EX_BULAN[Number(b.m) - 1], EX_HEAD);
            ['S', 'I', 'A'].forEach((k, x) => exSel(ws, h2, c + x, k, EX_HEAD));
        });
        exGabung(ws, h1, cJ, h1, cJ + 3, 'Jumlah Semester', EX_HEAD);
        ['S', 'I', 'A', 'H'].forEach((k, x) => exSel(ws, h2, cJ + x, k, EX_HEAD));
        exGabung(ws, h1, cJ + 4, h2, cJ + 4, 'Jumlah Pertemuan', EX_HEAD);
        exGabung(ws, h1, cJ + 5, h2, cJ + 5, '% Hadir', EX_HEAD);
        exGabung(ws, h1, lastCol, h2, lastCol, 'Keterangan', EX_HEAD);
        ws.getRow(h1).height = 18; ws.getRow(h2).height = 18;

        const r0 = h2 + 1;
        stds.forEach((s, i) => {
            const rr = r0 + i, zebra = i % 2 === 1, st = { align: 'center', border: true, size: 9, fill: zebra ? EXW.zebra : undefined };
            exSiswa(ws, rr, i, s, zebra);
            const tot = { S: 0, I: 0, A: 0, H: 0 }; let pert = 0;
            bulanAda.forEach((b, j) => {
                const v = b.data.nilai(s.StudentID);
                ['S', 'I', 'A'].forEach((k, x) => { const n = v.filter(t => t === k).length; tot[k] += n; exSel(ws, rr, 5 + j * 3 + x, n || '', st); });
                tot.H += v.filter(t => t === 'H').length; pert += v.filter(t => t).length;
            });
            ['S', 'I', 'A'].forEach((k, x) => {
                const cols = bulanAda.map((b, j) => exKol(5 + j * 3 + x) + rr).join(',');
                exSel(ws, rr, cJ + x, cols ? { formula: `SUM(${cols})`, result: tot[k] } : 0, Object.assign({}, st, { b: true, color: k === 'A' && tot.A >= 3 ? EXW.merah : undefined }));
            });
            exSel(ws, rr, cJ + 3, tot.H, Object.assign({}, st, { b: true }));
            exSel(ws, rr, cJ + 4, pert, st);
            const kH = exKol(cJ + 3), kP = exKol(cJ + 4), persen = pert ? tot.H / pert : '';
            exSel(ws, rr, cJ + 5, { formula: `IF(${kP}${rr}=0,"",${kH}${rr}/${kP}${rr})`, result: persen }, Object.assign({}, st, { fmt: '0.0%' }));
            const ket = persen === '' ? '-' : persen >= 0.95 ? 'Sangat Baik' : persen >= 0.85 ? 'Baik' : persen >= 0.75 ? 'Cukup' : 'Perlu Perhatian';
            exSel(ws, rr, lastCol, ket, Object.assign({}, st, { color: ket === 'Perlu Perhatian' ? EXW.merah : undefined, b: ket === 'Perlu Perhatian' }));
        });
        const rN = r0 + stds.length;
        exGabung(ws, rN, 1, rN, lastCol, 'Keterangan % hadir: Sangat Baik ≥ 95%, Baik ≥ 85%, Cukup ≥ 75%, Perlu Perhatian < 75%. S = Sakit, I = Izin, A = Alpa, H = Hadir.', { size: 8, i: true, color: EXW.abu });
        exTtd(ws, rN + 2, lastCol, 'Wali Kelas');
        exHalaman(ws, lastCol, h1, h2);
    }

    async function eksporAbsensiSekolah(semester) {
        const cid = document.getElementById('absen-kelas').value;
        const tapel = getActiveTapel();
        const kelas = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid;
        const stds = siswaKelas(cid, semester);
        const months = semester === 'ganjil' ? ['07', '08', '09', '10', '11', '12'] : ['01', '02', '03', '04', '05', '06'];
        const bulanAda = months.map(m => ({ m, data: exDataAbsenBulan(cid, m, tapel, stds) })).filter(b => b.data);
        if (!bulanAda.length) { Swal.fire('Belum Ada Data', `Belum ada data absensi ${kelas} pada semester ${semester} TP ${tapel}.`, 'info'); return false; }
        await ensureExcelJS();
        const wb = new ExcelJS.Workbook(); wb.creator = 'AgendaGuru'; wb.created = new Date();
        const info = { kelas, tapel, sem: semester };
        bulanAda.forEach(b => exSheetAbsenBulan(wb, b.m, b.data, stds, info));
        exSheetRekapAbsen(wb, bulanAda, stds, info);
        await exSimpan(wb, `Daftar Hadir ${kelas} - Semester ${semester === 'ganjil' ? 'Ganjil' : 'Genap'} ${tapel.replace('/', '-')}.xlsx`);
        return true;
    }

    async function downloadAbsenExcel(semester) {
        const cid = document.getElementById('absen-kelas').value;
        if (!cid) return Swal.fire('Error', 'Pilih kelas', 'error');
        saveAbsensi(true);
        Swal.fire({ title: 'Menyiapkan Excel...', text: 'Daftar hadir format sekolah', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            if (await eksporAbsensiSekolah(semester)) Swal.fire({ icon: 'success', title: 'Excel siap', text: 'File daftar hadir sudah diunduh.', timer: 1800, showConfirmButton: false });
        } catch (e) {
            console.error('Ekspor format sekolah gagal, memakai format sederhana:', e);
            Swal.close(); await downloadAbsenExcelSederhana(semester);
        }
    }

    // ---------- NILAI ----------
    // Nilai rapor: sama dengan perhitungan rapor (hasil Pengolah Nilai jika ada, selain itu rata-rata PH/PTS/PAS yang terisi)
    function exNilaiRapor(cid, sid, mapel, sem, tapel) {
        const olah = getNilaiOlahanSiswa(cid, mapel, sem, tapel, sid);
        if (olah !== null) return olah;
        const k = getNilaiKomponen(cid, sid, mapel, sem, tapel);
        const ada = [k.harian, k.pts, k.pas].filter(v => v !== null);
        return ada.length ? Math.round(ada.reduce((a, b) => a + b, 0) / ada.length * 10) / 10 : null;
    }

    async function eksporNilaiSekolah(semester) {
        const cid = document.getElementById('nilai-kelas').value, mapel = document.getElementById('nilai-mapel').value;
        const tapel = getActiveTapel(), c = db.config || {};
        const kelas = db.classes.find(x => String(x.ClassID) === String(cid))?.ClassName || cid;
        const stds = siswaKelas(cid, semester);
        const months = semester === 'ganjil' ? ['07', '08', '09', '10', '11', '12'] : ['01', '02', '03', '04', '05', '06'];

        // Kolom Penilaian Harian sepanjang semester
        const ph = [];
        months.forEach(m => {
            const rec = db.grades.find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(mapel) && String(g.Type) === 'Formatif' && String(g.MonthYear) === String(m) && matchTapel(g, tapel));
            if (!rec) return;
            let dates = [], gd = {}, cak = [];
            try { dates = JSON.parse(rec.DatesData) || []; gd = JSON.parse(rec.GradesData) || {}; cak = JSON.parse(rec.Cakupan || '[]') || []; } catch (e) { return; }
            dates.forEach((d, i) => {
                const nilai = {}; let ada = false;
                stds.forEach(s => { const n = exNum((gd[s.StudentID] || [])[i]); nilai[s.StudentID] = n; if (n !== null) ada = true; });
                if (d || ada) ph.push({ tgl: d, cakupan: cak[i] || '', nilai });
            });
        });
        const single = type => {
            const rec = db.grades.slice().reverse().find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(mapel) && String(g.Type) === type && isGradeMatchingSemester(g, semester) && matchTapel(g, tapel));
            let d = {}; if (rec) try { d = JSON.parse(rec.GradesData) || {}; } catch (e) { }
            return sid => exNum((d[sid] || [])[0]);
        };
        const pts = single('SumatifLM'), pas = single('SumatifAS');
        const olahRec = findNilaiOlahan(cid, mapel, semester, tapel);
        let kktp = nilaiKKM();
        if (olahRec) { try { const st = JSON.parse(olahRec.Pengaturan || '{}'); if (exNum(st.kkm) !== null) kktp = exNum(st.kkm); } catch (e) { } }

        const adaNilai = ph.length || stds.some(s => pts(s.StudentID) !== null || pas(s.StudentID) !== null || olahRec);
        if (!adaNilai) { Swal.fire('Belum Ada Data', `Belum ada nilai ${mapel} ${kelas} pada semester ${semester} TP ${tapel}.`, 'info'); return false; }
        await ensureExcelJS();

        const nP = ph.length, cR = 5 + nP, lastCol = cR + 4; // Rata PH, PTS, PAS, Nilai Rapor, Ketuntasan
        const wb = new ExcelJS.Workbook(); wb.creator = 'AgendaGuru'; wb.created = new Date();
        const ws = wb.addWorksheet('Daftar Nilai', { properties: { tabColor: { argb: 'FF159A9C' } } });
        exKolomDasar(ws);
        for (let x = 5; x < cR; x++) ws.getColumn(x).width = 6;
        [8.5, 8.5, 8.5, 9, 12].forEach((w, j) => ws.getColumn(cR + j).width = w);

        let r = exKop(ws, 'DAFTAR NILAI PESERTA DIDIK', lastCol);
        r = exIdentitas(ws, r, [['Mata Pelajaran', mapel], ['Kelas', kelas], ['Fase', c.raporFase || '-']],
            [['Semester', exSemLabel(semester)], ['Tahun Pelajaran', tapel], ['KKTP', String(kktp)]], lastCol);

        const h1 = r, h2 = r + 1;
        exGabung(ws, h1, 1, h2, 1, 'No', EX_HEAD); exGabung(ws, h1, 2, h2, 2, 'NIS', EX_HEAD);
        exGabung(ws, h1, 3, h2, 3, 'Nama Peserta Didik', EX_HEAD); exGabung(ws, h1, 4, h2, 4, 'L/P', EX_HEAD);
        if (nP) { exGabung(ws, h1, 5, h1, cR - 1, 'Penilaian Harian (PH)', EX_HEAD); ph.forEach((p, j) => exSel(ws, h2, 5 + j, 'PH-' + (j + 1), EX_HEAD)); }
        [['Rata-rata PH'], ['PTS'], ['PAS'], ['Nilai Rapor'], ['Ketuntasan']].forEach(([t], j) => exGabung(ws, h1, cR + j, h2, cR + j, t, EX_HEAD));
        ws.getRow(h1).height = 20; ws.getRow(h2).height = 20;

        const r0 = h2 + 1, rEnd = r0 + stds.length - 1;
        const stNilai = (v, zebra, extra) => Object.assign({ align: 'center', border: true, size: 9, fill: zebra ? EXW.zebra : undefined, color: v !== null && v !== '' && v < kktp ? EXW.merah : undefined }, extra || {});
        stds.forEach((s, i) => {
            const rr = r0 + i, zebra = i % 2 === 1;
            exSiswa(ws, rr, i, s, zebra);
            const vals = ph.map(p => p.nilai[s.StudentID]);
            vals.forEach((v, j) => exSel(ws, rr, 5 + j, v === null ? '' : v, stNilai(v, zebra)));
            const ada = vals.filter(v => v !== null);
            const rata = ada.length ? Math.round(ada.reduce((a, b) => a + b, 0) / ada.length * 10) / 10 : '';
            exSel(ws, rr, cR, nP ? { formula: `IFERROR(ROUND(AVERAGE(${exKol(5)}${rr}:${exKol(cR - 1)}${rr}),1),"")`, result: rata } : '', stNilai(rata, zebra, { fmt: '0.0' }));
            const vPts = pts(s.StudentID), vPas = pas(s.StudentID);
            exSel(ws, rr, cR + 1, vPts === null ? '' : vPts, stNilai(vPts, zebra));
            exSel(ws, rr, cR + 2, vPas === null ? '' : vPas, stNilai(vPas, zebra));
            const nr = exNilaiRapor(cid, s.StudentID, mapel, semester, tapel);
            exSel(ws, rr, cR + 3, nr === null ? '' : nr, stNilai(nr, zebra, { b: true }));
            const tuntas = nr === null ? '' : (nr >= kktp ? 'Tuntas' : 'Belum Tuntas');
            exSel(ws, rr, cR + 4, tuntas, { align: 'center', border: true, size: 9, b: true, color: tuntas === 'Tuntas' ? EXW.hijau : EXW.merah, fill: tuntas === 'Tuntas' ? EXW.tuntas : tuntas ? EXW.belum : (zebra ? EXW.zebra : undefined) });
        });

        // Statistik kelas
        const stat = [['Rata-rata Kelas', 'AVERAGE', '0.0'], ['Nilai Tertinggi', 'MAX', undefined], ['Nilai Terendah', 'MIN', undefined]];
        stat.forEach(([label, fn, fmt], j) => {
            const rr = rEnd + 1 + j;
            exGabung(ws, rr, 1, rr, 4, label, { b: true, align: 'right', border: true, fill: EXW.kepala, size: 9 });
            for (let x = 5; x <= cR + 3; x++) {
                const k = exKol(x);
                const nums = []; for (let q = r0; q <= rEnd; q++) { const v = ws.getCell(q, x).value; const n = typeof v === 'object' && v ? exNum(v.result) : exNum(v); if (n !== null) nums.push(n); }
                const res = !nums.length ? '' : fn === 'AVERAGE' ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length * 10) / 10 : fn === 'MAX' ? Math.max(...nums) : Math.min(...nums);
                exSel(ws, rr, x, { formula: `IFERROR(ROUND(${fn}(${k}${r0}:${k}${rEnd}),1),"")`, result: res }, { b: true, align: 'center', border: true, fill: EXW.kepala, size: 9, fmt });
            }
            exSel(ws, rr, cR + 4, '', { border: true, fill: EXW.kepala });
        });
        const rT = rEnd + 4;
        const jmlTuntas = stds.filter(s => { const n = exNilaiRapor(cid, s.StudentID, mapel, semester, tapel); return n !== null && n >= kktp; }).length;
        exGabung(ws, rT, 1, rT, 4, 'Jumlah Tuntas', { b: true, align: 'right', border: true, fill: EXW.kepala, size: 9 });
        exGabung(ws, rT, 5, rT, lastCol, `${jmlTuntas} dari ${stds.length} peserta didik (${stds.length ? Math.round(jmlTuntas / stds.length * 100) : 0}%)`, { b: true, border: true, fill: EXW.kepala, size: 9 });

        // Keterangan
        let rk = rT + 2;
        exGabung(ws, rk++, 1, rk - 1, lastCol, 'Keterangan:', { b: true, size: 9 });
        // Keterangan PH ringkas: beberapa butir per baris
        const perBaris = nP > 6 ? 3 : 2;
        for (let j = 0; j < nP; j += perBaris) {
            const teks = ph.slice(j, j + perBaris).map((p, x) => `PH-${j + x + 1}: ${p.tgl ? exTglIso(p.tgl) : '-'}${p.cakupan ? ' (' + p.cakupan + ')' : ''}`).join('      ');
            exGabung(ws, rk, 1, rk, lastCol, teks, { size: 9 }); rk++;
        }
        exGabung(ws, rk++, 1, rk - 1, lastCol, 'PTS = Penilaian Tengah Semester, PAS = Penilaian Akhir Semester. Nilai berwarna merah berada di bawah KKTP (' + kktp + ').', { size: 9, i: true, color: EXW.abu });
        let ketRapor = 'Nilai Rapor = rata-rata dari Rata-rata PH, PTS, dan PAS yang sudah terisi.';
        if (olahRec) { try { const st = JSON.parse(olahRec.Pengaturan || '{}'); const b = st.bobot || {}; ketRapor = `Nilai Rapor dari menu Pengolah Nilai (bobot PH ${b.harian || 0}%, PTS ${b.pts || 0}%, PAS ${b.pas || 0}%${b.hadir ? ', Kehadiran ' + b.hadir + '%' : ''}).`; } catch (e) { } }
        exGabung(ws, rk++, 1, rk - 1, lastCol, ketRapor + ' Nilai Rapor sama dengan yang tercetak di rapor.', { size: 9, i: true, color: EXW.abu });
        exTtd(ws, rk + 1, lastCol, 'Guru Mata Pelajaran');
        exHalaman(ws, lastCol, h1, h2);

        await exSimpan(wb, `Daftar Nilai ${mapel} ${kelas} - Semester ${semester === 'ganjil' ? 'Ganjil' : 'Genap'} ${tapel.replace('/', '-')}.xlsx`);
        return true;
    }

    async function downloadNilaiExcel(semester) {
        saveNilai(true);
        const cid = document.getElementById('nilai-kelas').value, mapel = document.getElementById('nilai-mapel').value;
        if (!cid || !mapel) return Swal.fire('Error', 'Pilih kelas & mapel', 'error');
        Swal.fire({ title: 'Menyiapkan Excel...', text: 'Daftar nilai format sekolah', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            if (await eksporNilaiSekolah(semester)) Swal.fire({ icon: 'success', title: 'Excel siap', text: 'File daftar nilai sudah diunduh.', timer: 1800, showConfirmButton: false });
        } catch (e) {
            console.error('Ekspor format sekolah gagal, memakai format sederhana:', e);
            Swal.close(); await downloadNilaiExcelSederhana(semester);
        }
    }


    async function downloadNilaiPDF() {
        saveNilai(true);
        const cid = document.getElementById('nilai-kelas').value, mapel = document.getElementById('nilai-mapel').value;
        if (!cid || !mapel) return Swal.fire('Error', 'Pilih kelas & mapel', 'error');
        const sem = getNilaiSemester();
        const tapel = getActiveTapel(), c = db.config || {};
        const kelas = db.classes.find(x => String(x.ClassID) === String(cid))?.ClassName || cid;
        const stds = siswaKelas(cid, sem, tapel);
        const olahRec = findNilaiOlahan(cid, mapel, sem, tapel);
        let kktp = nilaiKKM();
        if (olahRec) { try { const st = JSON.parse(olahRec.Pengaturan || '{}'); if (exNum(st.kkm) !== null) kktp = exNum(st.kkm); } catch (e) { } }
        Swal.fire({ title: 'Membuat PDF...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            await ensurePDF();
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            let y = pdfKop(doc, 'REKAP NILAI PESERTA DIDIK');
            y = pdfIdentitas(doc, y, [['Mata Pelajaran', mapel], ['Kelas', kelas], ['Fase', c.raporFase || '-']], [['Semester', exSemLabel(sem)], ['Tahun Pelajaran', tapel], ['KKTP', String(kktp)]]);
            const f = v => v === null || v === undefined ? '-' : String(Math.round(v * 10) / 10).replace('.', ',');
            let tuntas = 0;
            const body = stds.map((s, i) => {
                const k = getNilaiKomponen(cid, s.StudentID, mapel, sem, tapel);
                const nr = exNilaiRapor(cid, s.StudentID, mapel, sem, tapel);
                if (nr !== null && nr >= kktp) tuntas++;
                return [i + 1, s.NIS || '', s.StudentName, s.JenisKelamin || '', f(k.harian), f(k.pts), f(k.pas), f(nr), nr === null ? '-' : (nr >= kktp ? 'Tuntas' : 'Belum Tuntas')];
            });
            doc.autoTable(Object.assign({}, PDF_TABEL, {
                head: [['No', 'NIS', 'Nama Peserta Didik', 'L/P', 'Rata-rata PH', 'PTS', 'PAS', 'Nilai Rapor', 'Ketuntasan']],
                body, startY: y, margin: { left: 15, right: 15, bottom: 16 },
                columnStyles: { 0: { cellWidth: 9, halign: 'center' }, 1: { cellWidth: 18, halign: 'center' }, 2: { cellWidth: 52 }, 3: { cellWidth: 9, halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center' }, 6: { halign: 'center' }, 7: { halign: 'center', fontStyle: 'bold' }, 8: { halign: 'center', cellWidth: 23 } },
                didParseCell: d => {
                    if (d.section !== 'body') return;
                    if (d.column.index === 8) d.cell.styles.textColor = d.cell.raw === 'Tuntas' ? [30, 125, 79] : d.cell.raw === 'Belum Tuntas' ? [192, 57, 43] : [31, 41, 55];
                    if (d.column.index >= 4 && d.column.index <= 7) { const n = parseFloat(String(d.cell.raw).replace(',', '.')); if (!isNaN(n) && n < kktp) d.cell.styles.textColor = [192, 57, 43]; }
                }
            }));
            y = doc.lastAutoTable.finalY + 5;
            doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(31, 41, 55);
            doc.text(`Jumlah tuntas: ${tuntas} dari ${stds.length} peserta didik. Nilai berwarna merah berada di bawah KKTP (${kktp}).`, 15, y);
            doc.setFont('helvetica', 'italic'); doc.setTextColor(94, 108, 132);
            doc.text(olahRec ? 'Nilai Rapor dari menu Pengolah Nilai, sama dengan yang tercetak di rapor.' : 'Nilai Rapor = rata-rata dari Rata-rata PH, PTS, dan PAS yang terisi (sama dengan rapor).', 15, y + 4.5);
            pdfTtd(doc, y + 14, 'Guru Mata Pelajaran');
            pdfNomorHalaman(doc);
            doc.save(exNamaFile(`Rekap Nilai ${mapel} ${kelas} - Semester ${sem === 'ganjil' ? 'Ganjil' : 'Genap'} ${tapel.replace('/', '-')}.pdf`));
            Swal.fire({ icon: 'success', title: 'PDF siap', timer: 1500, showConfirmButton: false });
        } catch (err) {
            console.error(err); Swal.fire('Error', 'Gagal membuat PDF: ' + (err.message || err), 'error');
        }
    }

    async function downloadKokuPDF() {
        const data = getKokuExportData();
        if (!data) return;
        const { records, className, filterId, fileSuffix } = data;
        Swal.fire({ title: 'Membuat Dokumen PDF...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            await ensurePDF();
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
            const info = infoTapelDokumen();
            let y = pdfKop(doc, 'REKAPITULASI PENILAIAN KOKURIKULER');
            y = pdfIdentitas(doc, y, [['Kelas', className], ['Guru / Fasilitator', profilSekolah().guru]], [['Semester', info.semLabel], ['Tahun Pelajaran', info.tapel]]);
            if (filterId && records.length === 1) {
                const rec = records[0]; let dims = []; try { dims = JSON.parse(rec.Dimensi || '[]'); } catch (e) { }
                y = pdfIdentitas(doc, y, [['Nama Projek', `${rec.Projek || '-'} (${rec.Jenis === '7KAIH' ? '7KAIH' : 'Lintas Mata Pelajaran'})`]], [['Tanggal', formatTanggalIndo(rec.Tanggal)], ['Dimensi', dims.join(', ') || '-']]);
            }
            const body = []; let no = 1;
            records.forEach(k => {
                let kd = {}; try { kd = JSON.parse(k.KokuData || '{}'); } catch (e) { }
                Object.keys(kd).forEach(sid => {
                    const s = db.students.find(x => String(x.StudentID) === String(sid));
                    body.push([no++, s ? (s.NIS || '') : '', s ? s.StudentName : sid, k.Projek || '-', kd[sid].Kategori || '-', String(kd[sid].Narasi || '').replace(/<[^>]+>/g, '').trim()]);
                });
            });
            doc.autoTable(Object.assign({}, PDF_TABEL, {
                head: [['No', 'NIS', 'Nama Peserta Didik', 'Projek', 'Capaian', 'Deskripsi Capaian Profil']],
                body, startY: y, margin: { left: 15, right: 15, bottom: 16 },
                columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 1: { cellWidth: 18, halign: 'center' }, 2: { cellWidth: 46 }, 3: { cellWidth: 40 }, 4: { cellWidth: 24, halign: 'center', fontStyle: 'bold' }, 5: { cellWidth: 129 } }
            }));
            pdfTtd(doc, doc.lastAutoTable.finalY + 10, 'Guru / Fasilitator Projek');
            pdfNomorHalaman(doc);
            doc.save(exNamaFile(`Rekap Kokurikuler ${className}${fileSuffix}.pdf`));
            Swal.fire({ icon: 'success', title: 'PDF siap', timer: 1500, showConfirmButton: false });
        } catch (err) {
            console.error('Error saat membuat PDF kokurikuler:', err);
            Swal.fire('Error', 'Gagal memproses dokumen PDF: ' + (err.message || err), 'error');
        }
    }

    // Export ke Word (.doc) memakai HTML-sebagai-dokumen-Word, lengkap dengan kop & tanda tangan
    function downloadKokuWord() {
        const data = getKokuExportData();
        if (!data) return;
        const { records, className, fileSuffix } = data;
        const info = infoTapelDokumen(), e = escapeHtml;
        let isi = wordKop('REKAPITULASI PENILAIAN KOKURIKULER') +
            wordIdentitas([['Kelas', className], ['Guru / Fasilitator', profilSekolah().guru]], [['Semester', info.semLabel], ['Tahun Pelajaran', info.tapel]]);
        const th = 'style="background:#DCE6F2;color:#172B4D;border:1px solid #6B7785;padding:5px;font-size:9.5pt"';
        const td = 'style="border:1px solid #6B7785;padding:5px;font-size:9.5pt;vertical-align:top"';
        records.forEach(k => {
            let kd = {}; try { kd = JSON.parse(k.KokuData || '{}'); } catch (err) { }
            let dims = []; try { dims = JSON.parse(k.Dimensi || '[]'); } catch (err) { }
            isi += `<p style="font-family:Arial,sans-serif;font-size:10.5pt;margin:12px 0 4px"><b>Projek: ${e(k.Projek || '-')}</b>${k.Tanggal ? ' &nbsp;·&nbsp; ' + e(formatTanggalIndo(k.Tanggal)) : ''}${dims.length ? ' &nbsp;·&nbsp; Dimensi: ' + e(dims.join(', ')) : ''}</p>`;
            if (k.Deskripsi) isi += `<p style="font-family:Arial,sans-serif;font-size:9.5pt;margin:0 0 6px"><i>${e(k.Deskripsi)}</i></p>`;
            isi += `<table width="100%" style="border-collapse:collapse;font-family:Arial,sans-serif"><tr><th ${th} width="5%">No</th><th ${th} width="12%">NIS</th><th ${th} width="23%">Nama Peserta Didik</th><th ${th} width="13%">Capaian</th><th ${th}>Deskripsi Capaian Profil</th></tr>`;
            Object.keys(kd).forEach((sid, i) => {
                const s = db.students.find(x => String(x.StudentID) === String(sid));
                isi += `<tr><td ${td} align="center">${i + 1}</td><td ${td} align="center">${e(s ? s.NIS || '' : '')}</td><td ${td}>${e(s ? s.StudentName : sid)}</td><td ${td} align="center"><b>${e(kd[sid].Kategori || '-')}</b></td><td ${td}>${e(String(kd[sid].Narasi || '').replace(/<[^>]+>/g, ''))}</td></tr>`;
            });
            isi += '</table>';
        });
        isi += wordTtd('Guru / Fasilitator Projek');
        const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
            <head><meta charset="utf-8"><title>Rekap Kokurikuler</title>
            <style>@page Section1 { size: 21cm 29.7cm; margin: 2cm 2cm 2cm 2cm; } div.Section1 { page: Section1; } body { font-family: Arial, sans-serif; }</style></head>
            <body><div class="Section1">${isi}</div></body></html>`;
        const blob = new Blob(['﻿', htmlDoc], { type: 'application/msword' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = exNamaFile(`Rekap Kokurikuler ${className}${fileSuffix}.doc`);
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    }

    async function downloadJurnalPDF() {
        const cFilter = document.getElementById('filter-jurnal-kelas').value;
        if (!cFilter) return Swal.fire('Peringatan', 'Silakan pilih kelas terlebih dahulu sebelum mengunduh PDF!', 'warning');
        let filtered = db.journal.filter(j => cFilter === 'All' || String(j.ClassID) === String(cFilter) || j.ClassID === 'All');
        if (filtered.length === 0) return Swal.fire('Informasi', 'Belum ada catatan jurnal pada kelas yang dipilih.', 'info');
        filtered.sort((a, b) => (a.Date > b.Date ? 1 : -1));
        const className = cFilter === 'All' ? 'Semua Kelas' : (db.classes.find(c => String(c.ClassID) === String(cFilter))?.ClassName || cFilter);
        Swal.fire({ title: 'Membuat Dokumen PDF...', text: 'Menyusun jurnal & memuat foto dokumentasi...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            await ensurePDF();
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
            const info = infoTapelDokumen();
            const awal = filtered[0].Date, akhir = filtered[filtered.length - 1].Date;
            let y = pdfKop(doc, 'JURNAL KEGIATAN PEMBELAJARAN', awal ? `Periode ${exTglIso(awal)} s.d. ${exTglIso(akhir)}` : '');
            y = pdfIdentitas(doc, y, [['Kelas', className], ['Guru', profilSekolah().guru]], [['Semester', info.semLabel], ['Tahun Pelajaran', info.tapel]]);
            const rows = [];
            for (let i = 0; i < filtered.length; i++) {
                const j = filtered[i];
                let img = j.AttachmentData || '';
                if (!img && j.AttachmentUrl && j.AttachmentUrl.startsWith('data:image')) img = j.AttachmentUrl;
                if (!img && j.AttachmentUrl && (j.AttachmentUrl.startsWith('http') || j.AttachmentUrl.startsWith('blob'))) { try { img = await loadImageToDataUrl(j.AttachmentUrl); } catch (e) { img = null; } }
                const kls = j.ClassID === 'All' ? 'Semua Kelas' : (db.classes.find(c => String(c.ClassID) === String(j.ClassID))?.ClassName || j.ClassID);
                const lampiran = !img && j.AttachmentUrl && j.AttachmentUrl !== 'https://simulasi-url-drive.com/file';
                rows.push({ img, sel: [String(i + 1), formatTanggalIndo(j.Date), kls, j.Subject || '-', j.Content || '-', img ? '' : (lampiran ? 'Lampiran file' : '-')] });
            }
            doc.autoTable(Object.assign({}, PDF_TABEL, {
                head: [['No', 'Hari / Tanggal', 'Kelas', 'Mata Pelajaran', 'Uraian Kegiatan Pembelajaran', 'Dokumentasi']],
                body: rows.map(r => r.sel), startY: y, margin: { left: 15, right: 15, bottom: 16 },
                columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 1: { cellWidth: 40, halign: 'center' }, 2: { cellWidth: 20, halign: 'center' }, 3: { cellWidth: 34 }, 4: { cellWidth: 113 }, 5: { cellWidth: 50, halign: 'center' } },
                didParseCell: d => { if (d.section === 'body' && d.column.index === 5 && rows[d.row.index]?.img) d.cell.styles.minCellHeight = 30; },
                didDrawCell: d => {
                    if (d.section !== 'body' || d.column.index !== 5) return;
                    const r = rows[d.row.index]; if (!r || !r.img) return;
                    const w = Math.min(d.cell.width - 4, 44), h = Math.min(d.cell.height - 4, 26);
                    try { doc.addImage(r.img, 'JPEG', d.cell.x + (d.cell.width - w) / 2, d.cell.y + (d.cell.height - h) / 2, w, h); } catch (e) { console.warn('Foto jurnal gagal dimuat', e); }
                }
            }));
            pdfTtd(doc, doc.lastAutoTable.finalY + 10, cFilter === 'All' ? 'Guru' : 'Guru Kelas / Mata Pelajaran');
            pdfNomorHalaman(doc);
            doc.save(exNamaFile(`Jurnal Pembelajaran ${className} - ${info.tapel.replace('/', '-')}.pdf`));
            Swal.fire({ icon: 'success', title: 'PDF siap', timer: 1500, showConfirmButton: false });
        } catch (err) {
            console.error('Error PDF jurnal:', err);
            Swal.fire('Error', 'Gagal memproses dokumen PDF: ' + (err.message || err), 'error');
        }
    }

    // Data poin sesuai filter yang sedang dipakai di layar
    function dataPoinTerfilter() {
        const cid = document.getElementById('filter-poin-kelas')?.value || document.getElementById('poin-kelas')?.value;
        const jenis = document.getElementById('filter-poin-jenis')?.value || 'all';
        const q = (document.getElementById('search-poin-text')?.value || '').toLowerCase().trim();
        let records = db.poin.filter(p => cid === 'All' || String(p.ClassID) === String(cid)).slice().sort((a, b) => String(a.Tanggal).localeCompare(String(b.Tanggal)));
        if (jenis === 'reward') records = records.filter(p => (Number(p.PoinReward) || 0) > 0);
        else if (jenis === 'pelanggaran') records = records.filter(p => (Number(p.PoinPelanggaran) || 0) > 0);
        if (q) records = records.filter(p => (db.students.find(s => s.StudentID === p.StudentID)?.StudentName || '').toLowerCase().includes(q) || (p.Keterangan || '').toLowerCase().includes(q));
        const className = cid === 'All' ? 'Semua Kelas' : (db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid);
        const label = jenis === 'reward' ? 'Reward / Prestasi (+)' : jenis === 'pelanggaran' ? 'Pelanggaran (-)' : 'Semua Kategori';
        return { cid, records, className, label };
    }
    function statusPoin(net) {
        if (net >= 20) return 'Sangat Teladan';
        if (net >= 10) return 'Teladan / Berprestasi';
        if (net >= 0) return 'Baik / Tertib';
        if (net >= -10) return 'Pembinaan Ringan';
        if (net >= -25) return 'Bimbingan Konseling';
        return 'Panggilan Orang Tua';
    }

    async function downloadPoinPDF() {
        const { cid, records, className, label } = dataPoinTerfilter();
        if (!cid) return Swal.fire('Error', 'Silakan pilih kelas terlebih dahulu sebelum mengunduh PDF!', 'error');
        if (records.length === 0) return Swal.fire('Informasi', 'Belum ada data poin siswa yang cocok untuk diunduh.', 'info');
        Swal.fire({ title: 'Membuat Dokumen PDF...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            await ensurePDF();
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
            const info = infoTapelDokumen();
            let y = pdfKop(doc, 'BUKU CATATAN POIN PESERTA DIDIK');
            y = pdfIdentitas(doc, y, [['Kelas', className], ['Guru / BK', profilSekolah().guru]], [['Semester', info.semLabel], ['Tahun Pelajaran', info.tapel], ['Kategori', label]]);
            let tR = 0, tP = 0;
            const body = records.map((p, i) => {
                const s = db.students.find(x => x.StudentID === p.StudentID);
                const kls = db.classes.find(c => String(c.ClassID) === String(p.ClassID))?.ClassName || p.ClassID;
                const r = Number(p.PoinReward) || 0, pl = Number(p.PoinPelanggaran) || 0; tR += r; tP += pl;
                return [i + 1, formatTanggalIndo(p.Tanggal), s ? s.StudentName : '(siswa tidak ditemukan)', kls, r ? '+' + r : '-', pl ? '-' + pl : '-', (r - pl >= 0 ? '+' : '') + (r - pl), p.Keterangan || '-'];
            });
            body.push([{ content: 'JUMLAH', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold', fillColor: [220, 230, 242] } }, { content: '+' + tR, styles: { fontStyle: 'bold', fillColor: [220, 230, 242] } }, { content: '-' + tP, styles: { fontStyle: 'bold', fillColor: [220, 230, 242] } }, { content: (tR - tP >= 0 ? '+' : '') + (tR - tP), styles: { fontStyle: 'bold', fillColor: [220, 230, 242] } }, { content: `${records.length} catatan`, styles: { fillColor: [220, 230, 242] } }]);
            doc.autoTable(Object.assign({}, PDF_TABEL, {
                head: [['No', 'Hari / Tanggal', 'Nama Peserta Didik', 'Kelas', 'Reward (+)', 'Pelanggaran (-)', 'Total', 'Keterangan / Tindak Lanjut']],
                body, startY: y, margin: { left: 15, right: 15, bottom: 16 },
                columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 1: { cellWidth: 36, halign: 'center' }, 2: { cellWidth: 50 }, 3: { cellWidth: 22, halign: 'center' }, 4: { cellWidth: 22, halign: 'center', textColor: [30, 125, 79], fontStyle: 'bold' }, 5: { cellWidth: 25, halign: 'center', textColor: [192, 57, 43], fontStyle: 'bold' }, 6: { cellWidth: 18, halign: 'center', fontStyle: 'bold' }, 7: { cellWidth: 84 } }
            }));
            pdfTtd(doc, doc.lastAutoTable.finalY + 10, 'Guru Kelas / Guru BK');
            pdfNomorHalaman(doc);
            doc.save(exNamaFile(`Catatan Poin ${className} - ${info.tapel.replace('/', '-')}.pdf`));
            Swal.fire({ icon: 'success', title: 'PDF siap', timer: 1500, showConfirmButton: false });
        } catch (err) {
            console.error('Error PDF poin:', err);
            Swal.fire('Error', 'Gagal memproses dokumen PDF: ' + (err.message || err), 'error');
        }
    }

    // =====================================================================
    // EKSPOR EXCEL FORMAT SEKOLAH: POIN, PENGOLAH NILAI, REKAP LAPORAN, DESKRIPSI RAPOR
    // Gagal memuat ExcelJS -> memakai format sederhana (fungsi *Sederhana).
    // =====================================================================
    async function exJalankan(teks, kerja, cadangan) {
        Swal.fire({ title: 'Menyiapkan Excel...', text: teks, allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        try {
            await ensureExcelJS();
            const hasil = await kerja();
            if (hasil !== false) Swal.fire({ icon: 'success', title: 'Excel siap', text: 'File sudah diunduh.', timer: 1600, showConfirmButton: false });
        } catch (e) {
            console.error('Ekspor format sekolah gagal, memakai format sederhana:', e);
            Swal.close(); if (cadangan) await cadangan();
        }
    }
    const exWb = () => { const wb = new ExcelJS.Workbook(); wb.creator = 'AgendaGuru'; wb.created = new Date(); return wb; };
    const exAngka = v => v === null || v === undefined || v === '' ? '' : Math.round(Number(v) * 10) / 10;

    async function downloadPoinExcel() {
        const { cid, records, className, label } = dataPoinTerfilter();
        if (!cid) return Swal.fire('Error', 'Silakan pilih kelas terlebih dahulu sebelum mengunduh Excel!', 'error');
        await exJalankan('Rekap & buku catatan poin format sekolah', async () => {
            const info = infoTapelDokumen(), guru = profilSekolah().guru;
            let siswa = db.students.filter(s => cid === 'All' || String(s.ClassID) === String(cid));
            const rek = {}; siswa.forEach(s => rek[s.StudentID] = { r: 0, p: 0 });
            db.poin.filter(p => cid === 'All' || String(p.ClassID) === String(cid)).forEach(p => { if (rek[p.StudentID]) { rek[p.StudentID].r += Number(p.PoinReward) || 0; rek[p.StudentID].p += Number(p.PoinPelanggaran) || 0; } });
            const wb = exWb();
            let sR = 0, sP = 0;
            const barisRekap = siswa.map((s, i) => {
                const x = rek[s.StudentID], net = x.r - x.p; sR += x.r; sP += x.p;
                const kls = db.classes.find(c => String(c.ClassID) === String(s.ClassID))?.ClassName || '';
                return [i + 1, s.NIS || '', s.StudentName, s.JenisKelamin || '', kls, x.r || '', x.p || '', { v: net, st: { b: true, color: net < 0 ? EXW.merah : undefined } }, { v: statusPoin(net), st: { color: net < 0 ? EXW.merah : undefined } }];
            });
            exLembarDokumen(wb, {
                nama: 'Rekap Poin', judul: 'REKAPITULASI POIN PESERTA DIDIK',
                kiri: [['Kelas', className], ['Guru / BK', guru]], kanan: [['Semester', info.semLabel], ['Tahun Pelajaran', info.tapel]],
                kolom: [{ judul: 'No', lebar: 5, align: 'center' }, { judul: 'NIS', lebar: 12, align: 'center' }, { judul: 'Nama Peserta Didik', lebar: 30 }, { judul: 'L/P', lebar: 5, align: 'center' }, { judul: 'Kelas', lebar: 11, align: 'center' },
                    { judul: 'Total Reward (+)', lebar: 11, align: 'center' }, { judul: 'Total Pelanggaran (-)', lebar: 13, align: 'center' }, { judul: 'Akumulasi Poin', lebar: 11, align: 'center' }, { judul: 'Status Pembinaan', lebar: 22 }],
                baris: barisRekap,
                total: [{ sampai: 5, label: 'JUMLAH KELAS', nilai: [sR, sP, sR - sP, siswa.length ? `Rata-rata ${Math.round((sR - sP) / siswa.length * 10) / 10} poin/siswa` : ''] }],
                catatan: ['Status: Sangat Teladan ≥ 20, Teladan 10–19, Baik 0–9, Pembinaan Ringan −1 s.d. −10, Bimbingan Konseling −11 s.d. −25, Panggilan Orang Tua < −25.'],
                jabatan: 'Guru Kelas / Guru BK'
            });
            let lR = 0, lP = 0;
            const barisLog = records.map((p, i) => {
                const s = db.students.find(x => x.StudentID === p.StudentID);
                const kls = db.classes.find(c => String(c.ClassID) === String(p.ClassID))?.ClassName || p.ClassID;
                const r = Number(p.PoinReward) || 0, pl = Number(p.PoinPelanggaran) || 0; lR += r; lP += pl;
                return [i + 1, formatTanggalIndo(p.Tanggal), s ? s.StudentName : '(siswa tidak ditemukan)', kls, r || '', pl || '', { v: r - pl, st: { b: true, color: r - pl < 0 ? EXW.merah : undefined } }, p.Keterangan || '-'];
            });
            exLembarDokumen(wb, {
                nama: 'Buku Catatan Poin', judul: 'BUKU CATATAN POIN PESERTA DIDIK', warnaTab: 'FF172B4D',
                kiri: [['Kelas', className], ['Guru / BK', guru]], kanan: [['Semester', info.semLabel], ['Tahun Pelajaran', info.tapel], ['Kategori', label]],
                kolom: [{ judul: 'No', lebar: 5, align: 'center' }, { judul: 'Hari / Tanggal', lebar: 24, align: 'center' }, { judul: 'Nama Peserta Didik', lebar: 28 }, { judul: 'Kelas', lebar: 11, align: 'center' },
                    { judul: 'Reward (+)', lebar: 10, align: 'center' }, { judul: 'Pelanggaran (-)', lebar: 15, align: 'center' }, { judul: 'Total', lebar: 8, align: 'center' }, { judul: 'Keterangan / Tindak Lanjut', lebar: 40, wrap: true }],
                baris: barisLog.length ? barisLog : [['', '', 'Belum ada catatan poin.', '', '', '', '', '']],
                total: [{ sampai: 4, label: 'JUMLAH', nilai: [lR, lP, lR - lP, `${records.length} catatan`] }],
                jabatan: 'Guru Kelas / Guru BK', xSplit: 3
            });
            await exSimpan(wb, `Rekap Poin ${className} - ${info.tapel.replace('/', '-')}.xlsx`);
        }, downloadPoinExcelSederhana);
    }

    async function downloadPengolahExcel() {
        const { cid, subj, sem, tapel } = pnSelection();
        if (!cid || !subj || pnRows.length === 0) return Swal.fire('Pilih Data', 'Pilih kelas dan mata pelajaran yang memiliki siswa.', 'warning');
        await exJalankan('Pengolahan nilai format sekolah', async () => {
            const s = pnReadSettings(), wb = exWb(), c = db.config || {};
            const baris = pnRows.map((r, i) => {
                const t = r.akhir === null || r.akhir === undefined ? '' : (r.akhir >= s.kkm ? 'Tuntas' : 'Belum Tuntas');
                const st = v => ({ v: exAngka(v), st: { color: v !== null && v !== undefined && v < s.kkm ? EXW.merah : undefined } });
                return [i + 1, r.nis || '', r.name, st(r.harian), st(r.pts), st(r.pas), exAngka(r.hadir), exAngka(r.mentah), { v: r.akhir ?? '', st: { b: true } },
                    { v: t, st: { b: true, color: t === 'Tuntas' ? EXW.hijau : EXW.merah, fill: t === 'Tuntas' ? EXW.tuntas : t ? EXW.belum : undefined } }];
            });
            exLembarDokumen(wb, {
                nama: 'Pengolahan Nilai', judul: 'PENGOLAHAN NILAI AKHIR',
                kiri: [['Mata Pelajaran', subj], ['Kelas', pnKelasName(cid)], ['Fase', c.raporFase || '-']],
                kanan: [['Semester', exSemLabel(sem)], ['Tahun Pelajaran', tapel], ['KKTP', String(s.kkm)]],
                kolom: [{ judul: 'No', lebar: 5, align: 'center' }, { judul: 'NIS', lebar: 12, align: 'center' }, { judul: 'Nama Peserta Didik', lebar: 30 }, { judul: 'Rata-rata PH', lebar: 9, align: 'center', fmt: '0.0' },
                    { judul: 'PTS', lebar: 8, align: 'center' }, { judul: 'PAS', lebar: 8, align: 'center' }, { judul: 'Hadir (%)', lebar: 8, align: 'center' }, { judul: 'Nilai Mentah', lebar: 9, align: 'center', fmt: '0.0' },
                    { judul: 'Nilai Akhir', lebar: 9, align: 'center' }, { judul: 'Ketuntasan', lebar: 13, align: 'center' }],
                baris,
                catatan: [`Bobot: PH ${s.bobot.harian}% · PTS ${s.bobot.pts}% · PAS ${s.bobot.pas}% · Kehadiran ${s.bobot.hadir}%.  Penyesuaian: ${pnMetodeText(s)}.`, 'Nilai berwarna merah berada di bawah KKTP. Nilai Akhir yang disimpan menjadi nilai rapor.'],
                jabatan: 'Guru Mata Pelajaran', xSplit: 3
            });
            await exSimpan(wb, `Pengolahan Nilai ${subj} ${pnKelasName(cid)} - Semester ${sem === 'ganjil' ? 'Ganjil' : 'Genap'} ${tapel.replace('/', '-')}.xlsx`);
        }, downloadPengolahExcelSederhana);
    }

    async function downloadRekapExcel() {
        const cid = document.getElementById('rekap-kelas')?.value, sem = document.getElementById('rekap-semester')?.value || 'ganjil', tapel = getActiveTapel();
        if (!cid) return Swal.fire('Pilih Kelas', 'Pilih kelas yang akan direkap.', 'warning');
        await exJalankan('Leger & rekap kelas format sekolah', async () => {
            const { subjects, rows } = buildRekapData(cid, sem, tapel);
            const kelas = pnKelasName(cid), wb = exWb(), guru = profilSekolah().guru;
            const kiri = [['Kelas', kelas], ['Wali Kelas', guru]], kanan = [['Semester', exSemLabel(sem)], ['Tahun Pelajaran', tapel]];
            // Leger
            exLembarDokumen(wb, {
                nama: 'Leger Nilai', judul: 'LEGER NILAI AKHIR PESERTA DIDIK', kiri, kanan, tinggiJudul: 48,
                kolom: [{ judul: 'No', lebar: 5, align: 'center' }, { judul: 'NIS', lebar: 11, align: 'center' }, { judul: 'NISN', lebar: 12, align: 'center' }, { judul: 'Nama Peserta Didik', lebar: 28 },
                    ...subjects.map(s => ({ judul: s, lebar: Math.max(9, Math.min(15, Math.max(...String(s).split(' ').map(w => w.length)) + 2)), align: 'center' })), { judul: 'Jumlah', lebar: 9, align: 'center' }, { judul: 'Rata-rata', lebar: 9, align: 'center', fmt: '0.00' }, { judul: 'Peringkat', lebar: 9, align: 'center' }],
                baris: rows.map((r, i) => [i + 1, r.st.NIS || '', r.st.NISN || '', r.st.StudentName, ...subjects.map(s => r.scores[s] ?? ''), r.jumlah ?? '', r.rata ?? '', { v: r.rank || '', st: { b: true } }]),
                catatan: ['Nilai sama dengan nilai rapor (memakai hasil Pengolah Nilai jika sudah disimpan).'],
                jabatan: 'Wali Kelas'
            });
            // Kehadiran
            exLembarDokumen(wb, {
                nama: 'Rekap Kehadiran', judul: 'REKAPITULASI KEHADIRAN PESERTA DIDIK', kiri, kanan, warnaTab: 'FF172B4D',
                kolom: [{ judul: 'No', lebar: 5, align: 'center' }, { judul: 'NIS', lebar: 12, align: 'center' }, { judul: 'Nama Peserta Didik', lebar: 30 }, { judul: 'L/P', lebar: 5, align: 'center' },
                    { judul: 'Hadir', lebar: 8, align: 'center' }, { judul: 'Sakit', lebar: 8, align: 'center' }, { judul: 'Izin', lebar: 8, align: 'center' }, { judul: 'Alpa', lebar: 8, align: 'center' }, { judul: '% Hadir', lebar: 9, align: 'center' }],
                baris: rows.map((r, i) => [i + 1, r.st.NIS || '', r.st.StudentName, r.st.JenisKelamin || '', r.att.H, r.att.S || '', r.att.I || '', { v: r.att.A || '', st: { b: r.att.A >= 3, color: r.att.A >= 3 ? EXW.merah : undefined } }, r.persenHadir === null ? '' : r.persenHadir + '%']),
                jabatan: 'Wali Kelas'
            });
            // Detail pengolahan
            const recs = (db.nilaiAkhir || []).filter(r => String(r.ClassID) === String(cid) && String(r.Semester || '').toLowerCase() === sem && pnSameTapel(r.TahunPelajaran, tapel) && mapelTerdaftar(r.Subject));
            const det = [];
            recs.forEach(rec => {
                let s = PN_DEFAULT; try { s = Object.assign({}, PN_DEFAULT, JSON.parse(rec.Pengaturan || '{}')); } catch (e) { }
                const data = parseNilaiData(rec);
                rows.forEach((r, i) => {
                    const d = data[r.st.StudentID] || {};
                    det.push([rec.Subject, i + 1, r.st.StudentName, exAngka(pnNum(d.harian)), exAngka(pnNum(d.pts)), exAngka(pnNum(d.pas)), exAngka(pnNum(d.hadir)), exAngka(pnNum(d.mentah)), { v: pnNum(d.akhir) ?? '', st: { b: true } }, `${s.bobot.harian}/${s.bobot.pts}/${s.bobot.pas}/${s.bobot.hadir}`, s.kkm]);
                });
            });
            exLembarDokumen(wb, {
                nama: 'Pengolahan Nilai', judul: 'DETAIL PENGOLAHAN NILAI', kiri, kanan, warnaTab: 'FF6B7785',
                kolom: [{ judul: 'Mata Pelajaran', lebar: 20 }, { judul: 'No', lebar: 5, align: 'center' }, { judul: 'Nama Peserta Didik', lebar: 28 }, { judul: 'PH', lebar: 7, align: 'center' }, { judul: 'PTS', lebar: 7, align: 'center' },
                    { judul: 'PAS', lebar: 7, align: 'center' }, { judul: 'Hadir (%)', lebar: 8, align: 'center' }, { judul: 'Nilai Mentah', lebar: 9, align: 'center' }, { judul: 'Nilai Akhir', lebar: 9, align: 'center' }, { judul: 'Bobot PH/PTS/PAS/Hadir', lebar: 13, align: 'center' }, { judul: 'KKTP', lebar: 6, align: 'center' }],
                baris: det.length ? det : [['Belum ada mapel yang disimpan dari menu Pengolah Nilai. Nilai leger memakai rata-rata PH, PTS, dan PAS.', '', '', '', '', '', '', '', '', '', '']],
                jabatan: 'Wali Kelas', xSplit: 3
            });
            await exSimpan(wb, `Rekap ${kelas} - Semester ${sem === 'ganjil' ? 'Ganjil' : 'Genap'} ${tapel.replace('/', '-')}.xlsx`);
        }, downloadRekapExcelSederhana);
    }

    async function exportDeskripsiExcel() {
        const cid = document.getElementById('nilai-kelas').value, mapel = document.getElementById('nilai-mapel').value;
        const kelas = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid;
        document.querySelectorAll('.desc-text-row').forEach((ta, idx) => { if (currentDeskripsiData[idx]) currentDeskripsiData[idx].deskripsi = ta.value; });
        await exJalankan('Deskripsi capaian rapor format sekolah', async () => {
            const info = infoTapelDokumen(), wb = exWb();
            exLembarDokumen(wb, {
                nama: 'Deskripsi Rapor', judul: 'DESKRIPSI CAPAIAN KOMPETENSI RAPOR',
                kiri: [['Mata Pelajaran', mapel], ['Kelas', kelas]], kanan: [['Semester', info.semLabel], ['Tahun Pelajaran', info.tapel]],
                kolom: [{ judul: 'No', lebar: 5, align: 'center' }, { judul: 'Nama Peserta Didik', lebar: 28 }, { judul: 'Nilai Akhir', lebar: 9, align: 'center' }, { judul: 'Kategori', lebar: 14, align: 'center' }, { judul: 'Deskripsi Capaian Kompetensi', lebar: 70, wrap: true }],
                baris: currentDeskripsiData.map(d => [d.no, d.nama, d.nilai, d.kategori, d.deskripsi]),
                jabatan: 'Guru Mata Pelajaran', xSplit: 2
            });
            await exSimpan(wb, `Deskripsi Rapor ${mapel} ${kelas}.xlsx`);
        }, exportDeskripsiExcelSederhana);
    }

    // --- Bank Data Standar Capaian & Tujuan Pembelajaran (TP) Kurikulum Merdeka ---
    const DEFAULT_TP_BANK = [
        // Pendidikan Pancasila
        { id: "TP-PKN-01", subject: "Pendidikan Pancasila", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "memahami makna sila-sila Pancasila dan penerapannya dalam kehidupan sehari-hari" },
        { id: "TP-PKN-02", subject: "Pendidikan Pancasila", gradeLevel: "Umum", code: "TP 2", semester: "ganjil", desc: "mengidentifikasi norma, hak, dan kewajiban sebagai anggota keluarga dan warga sekolah" },
        { id: "TP-PKN-03", subject: "Pendidikan Pancasila", gradeLevel: "Umum", code: "TP 3", semester: "genap", desc: "menghargai keragaman identitas suku bangsa, budaya, dan agama di Indonesia" },
        { id: "TP-PKN-04", subject: "Pendidikan Pancasila", gradeLevel: "Umum", code: "TP 4", semester: "genap", desc: "menunjukkan sikap gotong royong dan musyawarah dalam mufakat" },
        // Bahasa Indonesia
        { id: "TP-BIN-01", subject: "Bahasa Indonesia", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "menemukan dan menjelaskan ide pokok serta informasi penting pada teks narasi/deskripsi" },
        { id: "TP-BIN-02", subject: "Bahasa Indonesia", gradeLevel: "Umum", code: "TP 2", semester: "ganjil", desc: "menulis teks laporan hasil pengamatan atau pengalaman dengan kaidah bahasa yang tepat" },
        { id: "TP-BIN-03", subject: "Bahasa Indonesia", gradeLevel: "Umum", code: "TP 3", semester: "genap", desc: "mempresentasikan pendapat dengan intonasi jelas dan runtut" },
        { id: "TP-BIN-04", subject: "Bahasa Indonesia", gradeLevel: "Umum", code: "TP 4", semester: "genap", desc: "memaknai kosakata baru dan ungkapan kiasan dalam teks bacaan" },
        // Matematika
        { id: "TP-MAT-01", subject: "Matematika", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "memahami konsep bilangan cacah dan melakukan operasi hitung penjumlahan, pengurangan, perkalian, serta pembagian" },
        { id: "TP-MAT-02", subject: "Matematika", gradeLevel: "Umum", code: "TP 2", semester: "ganjil", desc: "menentukan dan membandingkan pecahan senilai serta melakukan operasi hitung pecahan sederhana" },
        { id: "TP-MAT-03", subject: "Matematika", gradeLevel: "Umum", code: "TP 3", semester: "genap", desc: "menghitung keliling dan luas bangun datar sederhana (persegi, persegi panjang, segitiga)" },
        { id: "TP-MAT-04", subject: "Matematika", gradeLevel: "Umum", code: "TP 4", semester: "genap", desc: "mengumpulkan, menyajikan, dan menafsirkan data dalam bentuk diagram batang dan tabel" },
        // IPAS / IPA
        { id: "TP-IPA-01", subject: "IPAS", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "menganalisis hubungan bentuk serta fungsi bagian tubuh pada tumbuhan dan hewan" },
        { id: "TP-IPA-02", subject: "IPAS", gradeLevel: "Umum", code: "TP 2", semester: "ganjil", desc: "menjelaskan proses siklus air dan pengaruhnya terhadap peristiwa di bumi" },
        { id: "TP-IPA-03", subject: "IPAS", gradeLevel: "Umum", code: "TP 3", semester: "genap", desc: "mengidentifikasi ragam bentang alam serta interaksi manusia dengan lingkungan sekitar" },
        { id: "TP-IPA-04", subject: "IPAS", gradeLevel: "Umum", code: "TP 4", semester: "genap", desc: "menganalisis bentuk perubahan wujud zat dan transformasi energi dalam kehidupan sehari-hari" },
        { id: "TP-IPA-05", subject: "IPA", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "memahami sistem organ pernapasan, pencernaan, dan peredaran darah manusia" },
        { id: "TP-IPA-06", subject: "IPA", gradeLevel: "Umum", code: "TP 2", semester: "genap", desc: "menyelidiki sifat-sifat cahaya, bunyi, magnet, dan listrik melalui percobaan sederhana" },
        // IPS
        { id: "TP-IPS-01", subject: "IPS", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "memahami kondisi geografis wilayah dan kegiatan pemanfaatan sumber daya alam" },
        { id: "TP-IPS-02", subject: "IPS", gradeLevel: "Umum", code: "TP 2", semester: "genap", desc: "mengidentifikasi peninggalan sejarah dan nilai-nilai perjuangan bangsa" },
        // Pendidikan Agama Islam (PAI)
        { id: "TP-PAI-01", subject: "Pendidikan Agama Islam", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "membaca, menulis, dan memahami pesan pokok surat-surat pendek Al-Qur'an" },
        { id: "TP-PAI-02", subject: "Pendidikan Agama Islam", gradeLevel: "Umum", code: "TP 2", semester: "ganjil", desc: "mempraktikkan tata cara shalat, bersuci (thaharah), dan doa harian" },
        { id: "TP-PAI-03", subject: "Pendidikan Agama Islam", gradeLevel: "Umum", code: "TP 3", semester: "genap", desc: "menunjukkan perilaku terpuji, amanah, dan berbakti kepada orang tua serta guru" },
        // Pendidikan Agama dan Budi Pekerti
        { id: "TP-AGM-01", subject: "Pendidikan Agama dan Budi Pekerti", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "memahami ajaran pokok agama dan menerapkannya dalam ibadah sehari-hari" },
        { id: "TP-AGM-02", subject: "Pendidikan Agama dan Budi Pekerti", gradeLevel: "Umum", code: "TP 2", semester: "genap", desc: "menunjukkan akhlak mulia, toleransi antarumat beragama, dan kepedulian terhadap sesama" },
        // Bahasa Inggris
        { id: "TP-ENG-01", subject: "Bahasa Inggris", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "mengidentifikasi kosakata dan frasa sederhana tentang aktivitas harian dan benda di sekitar" },
        { id: "TP-ENG-02", subject: "Bahasa Inggris", gradeLevel: "Umum", code: "TP 2", semester: "genap", desc: "merespons instruksi lisan serta berkomunikasi menggunakan kalimat sederhana" },
        // PJOK
        { id: "TP-PJK-01", subject: "PJOK", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "mempraktikkan variasi pola gerak dasar lokomotor, non-lokomotor, dan manipulatif dalam olahraga" },
        { id: "TP-PJK-02", subject: "PJOK", gradeLevel: "Umum", code: "TP 2", semester: "genap", desc: "menerapkan perilaku hidup bersih dan sehat serta menjaga kebersihan lingkungan" },
        // Seni Budaya / Seni Rupa / Seni Musik
        { id: "TP-SNB-01", subject: "Seni Rupa", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "mengeksplorasi unsur visual (garis, bentuk, warna) dalam membuat karya seni rupa dua dan tiga dimensi" },
        { id: "TP-SNM-01", subject: "Seni Musik", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "mengenal dan menyanyikan lagu-lagu wajib nasional serta daerah dengan nada dan tempo yang tepat" },
        // Informatika
        { id: "TP-INF-01", subject: "Informatika", gradeLevel: "Umum", code: "TP 1", semester: "ganjil", desc: "mengenal perangkat teknologi informasi dan memanfaatkan aplikasi dasar untuk belajar" },
        { id: "TP-INF-02", subject: "Informatika", gradeLevel: "Umum", code: "TP 2", semester: "genap", desc: "menerapkan berpikir komputasional dalam menyelesaikan persoalan sehari-hari secara logis" }
    ];

    // Koleksi Teks Capaian Pembelajaran (CP) 1 Tahun Pelajaran Kurikulum Merdeka
    const DEFAULT_CP_MAP = {
        'Matematika': "Peserta didik mampu memahami konsep bilangan cacah dan melakukan operasi hitung penjumlahan, pengurangan, perkalian, serta pembagian. Peserta didik dapat menentukan dan membandingkan pecahan senilai serta melakukan operasi hitung pecahan sederhana. Peserta didik mampu menghitung keliling dan luas bangun datar sederhana serta menyelesaikan masalah kontekstual. Peserta didik dapat mengumpulkan, menyajikan, dan menafsirkan data dalam bentuk diagram batang dan tabel frekuensi.",
        'Bahasa Indonesia': "Peserta didik mampu menemukan dan menjelaskan ide pokok serta informasi penting pada teks narasi dan deskripsi. Peserta didik dapat menulis teks laporan hasil pengamatan atau pengalaman dengan kaidah bahasa yang tepat. Peserta didik mampu mempresentasikan pendapat dengan intonasi jelas dan struktur kalimat yang runtut. Peserta didik mampu memaknai kosakata baru dan ungkapan kiasan dalam teks bacaan fiksi dan nonfiksi.",
        'Pendidikan Pancasila': "Peserta didik mampu memahami makna sila-sila Pancasila dan penerapannya dalam kehidupan sehari-hari di rumah dan sekolah. Peserta didik dapat mengidentifikasi norma, hak, dan kewajiban sebagai anggota keluarga dan warga sekolah. Peserta didik menghargai keragaman identitas suku bangsa, budaya, dan agama di Indonesia. Peserta didik menunjukkan sikap gotong royong dan musyawarah dalam mufakat untuk menyelesaikan persoalan bersama.",
        'Ilmu Pengetahuan Alam': "Peserta didik mampu menganalisis hubungan bentuk serta fungsi bagian tubuh pada tumbuhan dan hewan. Peserta didik dapat menjelaskan proses siklus air dan pengaruhnya terhadap peristiwa di bumi. Peserta didik mampu mengidentifikasi ragam bentang alam serta interaksi manusia dengan lingkungan sekitar. Peserta didik mampu menganalisis bentuk perubahan wujud zat dan transformasi energi dalam kehidupan sehari-hari.",
        'IPAS': "Peserta didik mampu menganalisis hubungan bentuk serta fungsi bagian tubuh pada tumbuhan dan hewan. Peserta didik dapat menjelaskan proses siklus air dan pengaruhnya terhadap peristiwa di bumi. Peserta didik mampu mengidentifikasi ragam bentang alam serta interaksi manusia dengan lingkungan sekitar. Peserta didik mampu menganalisis bentuk perubahan wujud zat dan transformasi energi dalam kehidupan sehari-hari.",
        'Ilmu Pengetahuan Sosial': "Peserta didik mampu memahami kondisi geografis wilayah dan kegiatan pemanfaatan sumber daya alam secara berkelanjutan. Peserta didik dapat mengidentifikasi peninggalan sejarah dan nilai-nilai perjuangan para pahlawan bangsa. Peserta didik mampu menganalisis interaksi sosial, budaya, dan ekonomi masyarakat dalam kehidupan berbangsa.",
        'Pendidikan Agama Islam': "Peserta didik mampu membaca, menulis, dan memahami pesan pokok surat-surat pendek Al-Qur'an. Peserta didik dapat mempraktikkan tata cara shalat, bersuci (thaharah), dan doa harian dengan benar. Peserta didik menunjukkan perilaku terpuji, jujur, amanah, dan berbakti kepada orang tua serta guru.",
        'Pendidikan Agama dan Budi Pekerti': "Peserta didik mampu memahami ajaran pokok agama dan menerapkannya dalam ibadah sehari-hari. Peserta didik dapat mempraktikkan doa, tata ibadah, dan pembiasaan religius dengan penuh penghayatan. Peserta didik menunjukkan akhlak mulia, toleransi antarumat beragama, dan kepedulian terhadap sesama.",
        'Bahasa Inggris': "Peserta didik mampu memahami instruksi lisan dan teks deskriptif sederhana tentang lingkungan sekitar. Peserta didik dapat memperkenalkan diri, berinteraksi, dan mengungkapkan perasaan menggunakan ungkapan komunikatif sederhana. Peserta didik mampu membaca cerita pendek bergambar dan menulis kalimat sederhana secara tepat.",
        'Pendidikan Jasmani, Olahraga, dan Kesehatan': "Peserta didik mampu mempraktikkan variasi pola gerak dasar lokomotor, non-lokomotor, dan manipulatif dalam olahraga. Peserta didik dapat menerapkan perilaku hidup bersih dan sehat serta menjaga kebersihan lingkungan. Peserta didik menunjukkan sikap sportivitas, disiplin, dan kerja sama dalam permainan aktivitas fisik.",
        'PJOK': "Peserta didik mampu mempraktikkan variasi pola gerak dasar lokomotor, non-lokomotor, dan manipulatif dalam olahraga. Peserta didik dapat menerapkan perilaku hidup bersih dan sehat serta menjaga kebersihan lingkungan. Peserta didik menunjukkan sikap sportivitas, disiplin, dan kerja sama dalam permainan aktivitas fisik.",
        'Informatika': "Peserta didik mampu mengenal perangkat teknologi informasi dan memanfaatkan aplikasi pengolah data dasar untuk belajar. Peserta didik dapat menerapkan berpikir komputasional dalam menyelesaikan persoalan sederhana secara logis dan runtut.",
        'Seni Budaya': "Peserta didik mampu mengeksplorasi unsur visual, garis, bentuk, dan warna dalam karya seni rupa. Peserta didik dapat mengenal dan menyanyikan lagu-lagu wajib nasional serta daerah dengan nada dan tempo yang tepat."
    };

    // Sheet "TPBank" di Code.gs memakai kolom TPID/Subject/GradeLevel/Code/Desc, sedangkan aplikasi
    // memakai id/subject/gradeLevel/code/desc/semester. Tanpa penyesuaian ini isi TP tersimpan kosong
    // di Spreadsheet. Sebelum dikirim, kolom versi Sheet diisi (semester ikut di GradeLevel: "Umum|ganjil");
    // saat dimuat, dikembalikan ke nama kolom aplikasi. Tidak perlu mengubah Code.gs.
    function tpBankCerminkan() {
        (db.tpBank || []).forEach(t => {
            if (!t || typeof t !== 'object') return;
            t.TPID = t.id || ''; t.Subject = t.subject || ''; t.Code = t.code || ''; t.Desc = t.desc || '';
            t.GradeLevel = (t.gradeLevel || 'Umum') + '|' + (t.semester || '');
        });
    }
    function tpBankNormalisasi() {
        const arr = Array.isArray(db.tpBank) ? db.tpBank : [];
        db.tpBank = arr.map(t => {
            if (!t || typeof t !== 'object') return null;
            if (!t.subject && t.Subject) {
                const gl = String(t.GradeLevel || '').split('|');
                return { id: String(t.TPID || ('TP-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))), subject: String(t.Subject),
                    gradeLevel: gl[0] || 'Umum', code: String(t.Code || ''), semester: gl[1] || '', desc: String(t.Desc || '') };
            }
            return t;
        }).filter(t => t && t.subject && t.desc);
        if (db.tpBank.length === 0) db.tpBank = JSON.parse(JSON.stringify(DEFAULT_TP_BANK));
    }

    function ensureTPBank() {
        if (!db.tpBank || !Array.isArray(db.tpBank) || db.tpBank.length === 0 || db.tpBank.some(t => t && !t.subject && t.Subject)) {
            tpBankNormalisasi();
        }
        if (!db.config) db.config = {};
        if (!db.config.cpData) db.config.cpData = {};

        // Pastikan setiap record TP memiliki semester default jika belum ada
        db.tpBank.forEach((t, i) => {
            if (!t.semester) {
                t.semester = (i % 2 === 0) ? 'ganjil' : 'genap';
            }
        });
    }

    // Fungsi pemecah teks Capaian Pembelajaran (CP) menjadi butir-butir TP
    function generateTPFromCPText(mapel, cpText, targetSemesterMode = 'split') {
        if (!cpText || !cpText.trim()) return [];

        const rawParts = cpText
            .split(/(?:\r?\n+|;\s*|\.\s+|\.$)/g)
            .map(s => s.trim())
            .filter(s => s.length >= 8);

        if (rawParts.length === 0) return [];

        let generated = [];
        const midpoint = Math.ceil(rawParts.length / 2);

        rawParts.forEach((part, idx) => {
            let clean = part
                .replace(/^\s*(?:[0-9]+|[a-z])[.\)]\s*/i, '')
                .replace(/^[•\-\*\s]+/, '')
                .replace(/^(peserta didik|siswa)\s+(mampu|dapat|memiliki kemampuan untuk|diharapkan dapat|terampil)\s+/i, '')
                .replace(/[\.\;]+$/, '')
                .trim();
            if (!clean) return;

            clean = clean.charAt(0).toLowerCase() + clean.slice(1);

            let sem = 'ganjil';
            if (targetSemesterMode === 'split') {
                sem = idx < midpoint ? 'ganjil' : 'genap';
            } else if (targetSemesterMode === 'genap') {
                sem = 'genap';
            } else if (targetSemesterMode === 'ganjil') {
                sem = 'ganjil';
            } else {
                sem = 'semua';
            }

            generated.push({
                id: `TP-${Date.now()}-${idx + 1}`,
                subject: mapel,
                gradeLevel: "Umum",
                code: `TP ${idx + 1}`,
                desc: clean,
                semester: sem,
                source: 'cp'
            });
        });

        return generated;
    }

    // Sinkronisasi Materi Formatif dari Data Nilai menjadi Butir TP
    function syncTPFromDataNilai(mapel) {
        if (!mapel) return { added: 0, ganjil: 0, genap: 0, totalGanjilMateri: 0, totalGenapMateri: 0 };

        let ganjilMateri = new Set();
        let genapMateri = new Set();

        db.grades.forEach(g => {
            if (String(g.Subject).toLowerCase() === String(mapel).toLowerCase() && String(g.Type) === 'Formatif' && g.Cakupan) {
                try {
                    let cakupan = JSON.parse(g.Cakupan);
                    if (Array.isArray(cakupan)) {
                        cakupan.forEach(c => {
                            let text = String(c || '').trim();
                            if (text && text !== '-' && text.length >= 2) {
                                const month = String(g.MonthYear || '');
                                if (['07', '08', '09', '10', '11', '12'].includes(month)) {
                                    ganjilMateri.add(text);
                                } else if (['01', '02', '03', '04', '05', '06'].includes(month)) {
                                    genapMateri.add(text);
                                } else {
                                    ganjilMateri.add(text);
                                }
                            }
                        });
                    }
                } catch (e) { }
            }
        });

        let addedCount = 0;
        let ganjilCount = 0;
        let genapCount = 0;

        Array.from(ganjilMateri).forEach(materi => {
            const desc = `memahami dan menguasai materi ${materi}`;
            const exists = db.tpBank.some(t => String(t.subject).toLowerCase() === String(mapel).toLowerCase() && (t.desc.toLowerCase() === desc.toLowerCase() || t.desc.toLowerCase().includes(materi.toLowerCase())));
            if (!exists) {
                const nextIdx = db.tpBank.filter(t => String(t.subject).toLowerCase() === String(mapel).toLowerCase()).length + 1;
                db.tpBank.push({
                    id: `TP-DN-${Date.now()}-${nextIdx}`,
                    subject: mapel,
                    gradeLevel: "Umum",
                    code: `TP ${nextIdx}`,
                    desc: desc,
                    semester: 'ganjil',
                    source: 'materi'
                });
                addedCount++;
                ganjilCount++;
            }
        });

        Array.from(genapMateri).forEach(materi => {
            const desc = `memahami dan menguasai materi ${materi}`;
            const exists = db.tpBank.some(t => String(t.subject).toLowerCase() === String(mapel).toLowerCase() && (t.desc.toLowerCase() === desc.toLowerCase() || t.desc.toLowerCase().includes(materi.toLowerCase())));
            if (!exists) {
                const nextIdx = db.tpBank.filter(t => String(t.subject).toLowerCase() === String(mapel).toLowerCase()).length + 1;
                db.tpBank.push({
                    id: `TP-DN-${Date.now()}-${nextIdx}`,
                    subject: mapel,
                    gradeLevel: "Umum",
                    code: `TP ${nextIdx}`,
                    desc: desc,
                    semester: 'genap',
                    source: 'materi'
                });
                addedCount++;
                genapCount++;
            }
        });

        if (addedCount > 0) syncDB();
        return { added: addedCount, ganjil: ganjilCount, genap: genapCount, totalGanjilMateri: ganjilMateri.size, totalGenapMateri: genapMateri.size };
    }

    // Event Handler saat Pilihan Mapel di Modal TP Berubah
    function onBankTPMapelChanged() {
        ensureTPBank();
        const mapel = document.getElementById('bank-tp-filter-mapel')?.value || '';
        const cpTextarea = document.getElementById('bank-cp-textarea');

        if (cpTextarea) {
            const savedCP = db.config?.cpData?.[mapel];
            if (savedCP) {
                cpTextarea.value = savedCP;
            } else if (DEFAULT_CP_MAP[mapel]) {
                cpTextarea.value = DEFAULT_CP_MAP[mapel];
            } else {
                cpTextarea.value = '';
            }
        }

        cancelEditTP();
        renderBankTPTable();
    }

    function loadDefaultCPExample() {
        const mapel = document.getElementById('bank-tp-filter-mapel')?.value || '';
        const cpTextarea = document.getElementById('bank-cp-textarea');
        if (!cpTextarea) return;

        let example = DEFAULT_CP_MAP[mapel];
        if (!example) {
            for (let k in DEFAULT_CP_MAP) {
                if (mapel.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(mapel.toLowerCase())) {
                    example = DEFAULT_CP_MAP[k];
                    break;
                }
            }
        }

        if (example) {
            cpTextarea.value = example;
            Swal.fire({ icon: 'info', title: 'Contoh CP Dimuat', text: `Teks Capaian Pembelajaran standar 1 tahun untuk "${mapel}" berhasil dimuat ke editor.`, timer: 1500, showConfirmButton: false });
        } else {
            Swal.fire('Info', `Silakan ketik atau tempelkan teks Capaian Pembelajaran (CP) untuk "${mapel}".`, 'info');
        }
    }

    function saveCPOnly() {
        ensureTPBank();
        const mapel = document.getElementById('bank-tp-filter-mapel')?.value;
        const text = document.getElementById('bank-cp-textarea')?.value.trim();
        if (!mapel) return Swal.fire('Peringatan', 'Silakan pilih mata pelajaran terlebih dahulu.', 'warning');
        if (!text) return Swal.fire('Peringatan', 'Teks Capaian Pembelajaran (CP) masih kosong.', 'warning');

        if (!db.config.cpData) db.config.cpData = {};
        db.config.cpData[mapel] = text;
        syncDB();

        Swal.fire({
            icon: 'success',
            title: 'Tersimpan!',
            text: `Teks Capaian Pembelajaran (CP) 1 tahun untuk "${mapel}" berhasil disimpan.`,
            timer: 1500,
            showConfirmButton: false
        });
    }

    function handleGenerateTPFromCP() {
        ensureTPBank();
        const mapel = document.getElementById('bank-tp-filter-mapel')?.value;
        const cpText = document.getElementById('bank-cp-textarea')?.value.trim();
        const splitMode = document.getElementById('bank-cp-semester-split')?.value || 'split';

        if (!mapel) return Swal.fire('Peringatan', 'Pilih mata pelajaran terlebih dahulu.', 'warning');
        if (!cpText) return Swal.fire('Peringatan', 'Teks Capaian Pembelajaran (CP) tidak boleh kosong. Silakan tempelkan CP 1 tahun atau klik "Muat Contoh CP Kemendikbud".', 'warning');

        const generatedTPs = generateTPFromCPText(mapel, cpText, splitMode);
        if (generatedTPs.length === 0) {
            return Swal.fire('Gagal Memecah TP', 'Teks Capaian Pembelajaran belum dapat diurai menjadi butir TP. Pastikan terdapat kalimat atau tanda baca pemisah (. atau ;).', 'error');
        }

        if (!db.config.cpData) db.config.cpData = {};
        db.config.cpData[mapel] = cpText;

        const existingCount = db.tpBank.filter(t => String(t.subject).toLowerCase() === String(mapel).toLowerCase()).length;

        const applyGenerated = () => {
            db.tpBank = db.tpBank.filter(t => String(t.subject).toLowerCase() !== String(mapel).toLowerCase());
            generatedTPs.forEach(t => db.tpBank.push(t));

            syncDB();
            renderBankTPTable();

            const ganjilCount = generatedTPs.filter(t => t.semester === 'ganjil').length;
            const genapCount = generatedTPs.filter(t => t.semester === 'genap').length;

            Swal.fire({
                icon: 'success',
                title: 'TP Berhasil Di-generate!',
                html: `Berhasil mengekstrak <b>${generatedTPs.length}</b> Tujuan Pembelajaran untuk <b>${escapeHtml(mapel)}</b>:<br>
                       <span class="badge bg-primary mt-2 me-1">Semester Ganjil: ${ganjilCount} TP</span>
                       <span class="badge bg-success mt-2">Semester Genap: ${genapCount} TP</span><br>
                       <small class="text-muted d-block mt-2">TP ini siap dipilih saat membuat penilaian di Data Nilai dan dipakai untuk deskripsi capaian rapor.</small>`
            });
        };

        if (existingCount > 0) {
            Swal.fire({
                title: 'Perbarui TP dari CP?',
                text: `Mata pelajaran "${mapel}" sudah memiliki ${existingCount} TP di Bank Data. Apakah Anda ingin memperbarui dan menggantinya dengan hasil generate CP baru ini?`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Ya, Perbarui',
                cancelButtonText: 'Batal'
            }).then(res => {
                if (res.isConfirmed) applyGenerated();
            });
        } else {
            applyGenerated();
        }
    }

    function handleSyncTPFromDataNilai() {
        ensureTPBank();
        const mapel = document.getElementById('bank-tp-filter-mapel')?.value;
        if (!mapel) return Swal.fire('Peringatan', 'Silakan pilih mata pelajaran terlebih dahulu.', 'warning');

        const result = syncTPFromDataNilai(mapel);
        renderBankTPTable();

        if (result.added > 0) {
            Swal.fire({
                icon: 'success',
                title: 'Sinkronisasi Materi Berhasil!',
                html: `Berhasil menambahkan <b>${result.added}</b> TP baru dari topik materi Data Nilai:<br>
                       <span class="badge bg-primary mt-2 me-1">Semester Ganjil: ${result.ganjil} TP</span>
                       <span class="badge bg-success mt-2">Semester Genap: ${result.genap} TP</span>`
            });
        } else if (result.totalGanjilMateri > 0 || result.totalGenapMateri > 0) {
            Swal.fire('Info', `Semua materi (${result.totalGanjilMateri + result.totalGenapMateri} topik) dari Data Nilai "${mapel}" sudah ada di Bank TP.`, 'info');
        } else {
            Swal.fire({
                title: 'Belum Ada Materi Tercatat',
                text: `Belum ditemukan input nama materi pada kolom Formatif di menu Data Nilai untuk mapel "${mapel}". Anda dapat memasukkan materi terlebih dahulu di Data Nilai atau men-generate TP dari Capaian Pembelajaran (CP).`,
                icon: 'info'
            });
        }
    }

    // --- Modal Bank TP (Tujuan Pembelajaran) ---
    function openBankTPModal(defaultSubject) {
        ensureTPBank();
        const selectMapel = document.getElementById('bank-tp-filter-mapel');
        if (selectMapel) {
            let mapelList = (db.subjects && db.subjects.length > 0) ? [...db.subjects] : [
                'Pendidikan Agama dan Budi Pekerti',
                'Pendidikan Pancasila',
                'Bahasa Indonesia',
                'Matematika',
                'Ilmu Pengetahuan Alam',
                'Ilmu Pengetahuan Sosial',
                'Bahasa Inggris',
                'Pendidikan Jasmani, Olahraga, dan Kesehatan',
                'Informatika',
                'Seni Budaya'
            ];

            selectMapel.innerHTML = mapelList.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');

            const activeMapel = defaultSubject || document.getElementById('nilai-mapel')?.value || mapelList[0] || '';
            if (activeMapel && mapelList.includes(activeMapel)) {
                selectMapel.value = activeMapel;
            } else if (mapelList.length > 0) {
                selectMapel.value = mapelList[0];
            }
        }

        onBankTPMapelChanged();

        let modalInstance = bootstrap.Modal.getInstance(document.getElementById('modalBankTP'));
        if (!modalInstance) modalInstance = new bootstrap.Modal(document.getElementById('modalBankTP'));
        modalInstance.show();
    }

    // TP milik mapel ini? Nama singkat (IPA, IPS, PJOK, PAI) dicocokkan dengan nama lengkapnya.
    // Dipakai tabel Bank TP dan pilihan TP di Data Nilai agar isinya selalu sama.
    function tpCocokMapel(t, mapel) {
        if (!t || !t.subject) return false;
        const sLower = String(t.subject).toLowerCase().trim(), curLower = String(mapel || '').toLowerCase().trim();
        if (sLower === curLower) return true;
        if (sLower === 'ipa' && (curLower.includes('ilmu pengetahuan alam') || curLower.includes('ipa'))) return true;
        if (sLower === 'ips' && (curLower.includes('ilmu pengetahuan sosial') || curLower.includes('ips'))) return true;
        if (sLower === 'pjok' && (curLower.includes('penjas') || curLower.includes('pjok') || curLower.includes('olahraga'))) return true;
        if (sLower === 'pendidikan agama islam' && (curLower.includes('agama') || curLower.includes('pai'))) return true;
        return false;
    }

    function renderBankTPTable() {
        ensureTPBank();
        nilaiTpSegarkan();
        const curMapel = document.getElementById('bank-tp-filter-mapel')?.value || '';
        const filterSem = document.getElementById('bank-tp-table-filter-sem')?.value || 'all';
        const tbody = document.getElementById('bank-tp-tbody');
        const countBadge = document.getElementById('bank-tp-count-badge');
        if (!tbody) return;

        let filtered = db.tpBank.filter(t => tpCocokMapel(t, curMapel));

        if (countBadge) countBadge.innerText = `${filtered.length} TP`;

        if (filterSem !== 'all') {
            filtered = filtered.filter(t => (t.semester && t.semester.toLowerCase() === filterSem) || t.semester === 'semua');
        }

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">Belum ada Tujuan Pembelajaran untuk mata pelajaran <b>${escapeHtml(curMapel)}</b> ${filterSem !== 'all' ? `(Semester ${filterSem})` : ''}. Silakan gunakan tombol <b>Generate TP Otomatis dari CP</b> di atas.</td></tr>`;
            return;
        }

        let html = '';
        filtered.forEach((t, idx) => {
            const sem = t.semester || 'ganjil';
            const semBadge = sem === 'ganjil' 
                ? '<span class="badge bg-primary">Ganjil</span>' 
                : (sem === 'genap' ? '<span class="badge bg-success">Genap</span>' : '<span class="badge bg-secondary">Semua</span>');

            html += `<tr>
                <td class="text-center fw-bold">${idx + 1}</td>
                <td class="text-center">${semBadge}</td>
                <td class="text-center"><span class="badge bg-light text-dark border px-2 py-1">${escapeHtml(t.code || `TP ${idx + 1}`)}</span></td>
                <td><span style="color: var(--navy-deep);">${escapeHtml(t.desc)}</span></td>
                <td class="text-center text-nowrap">
                    <button class="btn btn-sm btn-outline-warning me-1" onclick="editTPFromBank('${t.id}')" title="Edit TP"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteTPFromBank('${t.id}')" title="Hapus TP"><i class="bi bi-trash"></i></button>
                </td>
            </tr>`;
        });
        tbody.innerHTML = html;
    }

    function saveTPToBank() {
        ensureTPBank();
        const curMapel = document.getElementById('bank-tp-filter-mapel')?.value;
        const codeInput = document.getElementById('bank-tp-input-code');
        const semInput = document.getElementById('bank-tp-input-semester');
        const descInput = document.getElementById('bank-tp-input-desc');
        const editIdInput = document.getElementById('bank-tp-edit-id');

        if (!curMapel) return Swal.fire('Peringatan', 'Silakan pilih mata pelajaran terlebih dahulu.', 'warning');
        const desc = (descInput?.value || '').trim();
        if (!desc) return Swal.fire('Peringatan', 'Deskripsi Tujuan Pembelajaran (TP) tidak boleh kosong.', 'warning');
        const code = (codeInput?.value || '').trim() || `TP ${(db.tpBank.filter(t => t.subject === curMapel).length + 1)}`;
        const sem = semInput ? semInput.value : 'ganjil';

        const editId = editIdInput ? editIdInput.value : '';
        if (editId) {
            const idx = db.tpBank.findIndex(t => t.id === editId);
            if (idx > -1) {
                db.tpBank[idx].code = code;
                db.tpBank[idx].semester = sem;
                db.tpBank[idx].desc = desc;
                db.tpBank[idx].subject = curMapel;
            }
            Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Tujuan Pembelajaran berhasil diperbarui.', timer: 1200, showConfirmButton: false });
        } else {
            const newId = 'TP-' + Date.now();
            db.tpBank.push({
                id: newId,
                subject: curMapel,
                gradeLevel: 'Umum',
                code: code,
                semester: sem,
                desc: desc,
                source: 'manual'
            });
            Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Tujuan Pembelajaran berhasil ditambahkan ke bank data.', timer: 1200, showConfirmButton: false });
        }

        syncDB();
        cancelEditTP();
        renderBankTPTable();

        const descMapel = document.getElementById('nilai-mapel')?.value;
        if (descMapel && descMapel.toLowerCase() === curMapel.toLowerCase()) {
            renderTPCheckboxesForMapel(descMapel);
        }
    }

    function editTPFromBank(id) {
        const item = db.tpBank.find(t => t.id === id);
        if (!item) return;

        const manualTabBtn = document.getElementById('tab-manual-btn');
        if (manualTabBtn) {
            let tabInst = bootstrap.Tab.getOrCreateInstance(manualTabBtn);
            tabInst.show();
        }

        document.getElementById('bank-tp-edit-id').value = item.id;
        document.getElementById('bank-tp-input-code').value = item.code || '';
        document.getElementById('bank-tp-input-desc').value = item.desc || '';
        if (document.getElementById('bank-tp-input-semester')) {
            document.getElementById('bank-tp-input-semester').value = item.semester || 'ganjil';
        }
        document.getElementById('bank-tp-form-title').innerHTML = '<i class="bi bi-pencil-square me-1 text-warning"></i> Edit Tujuan Pembelajaran (TP)';
        document.getElementById('btn-cancel-edit-tp').style.display = 'inline-block';
        document.getElementById('bank-tp-input-desc').focus();
    }

    function cancelEditTP() {
        const editIdInput = document.getElementById('bank-tp-edit-id');
        if (editIdInput) editIdInput.value = '';
        const codeInput = document.getElementById('bank-tp-input-code');
        if (codeInput) codeInput.value = '';
        const descInput = document.getElementById('bank-tp-input-desc');
        if (descInput) descInput.value = '';
        const semInput = document.getElementById('bank-tp-input-semester');
        if (semInput) semInput.value = 'ganjil';
        const titleEl = document.getElementById('bank-tp-form-title');
        if (titleEl) titleEl.innerHTML = '<i class="bi bi-plus-circle me-1"></i> Tambah / Edit Butir Tujuan Pembelajaran (TP)';
        const btnCancel = document.getElementById('btn-cancel-edit-tp');
        if (btnCancel) btnCancel.style.display = 'none';
    }

    function deleteTPFromBank(id) {
        Swal.fire({
            title: 'Hapus TP ini?',
            text: 'Tujuan Pembelajaran ini akan dihapus dari Bank Data.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Ya, Hapus',
            cancelButtonText: 'Batal',
            confirmButtonColor: '#d33'
        }).then(res => {
            if (res.isConfirmed) {
                db.tpBank = db.tpBank.filter(t => t.id !== id);
                syncDB();
                renderBankTPTable();
                const descMapel = document.getElementById('nilai-mapel')?.value;
                if (descMapel) renderTPCheckboxesForMapel(descMapel);
                Swal.fire({ icon: 'success', title: 'Terhapus', text: 'TP berhasil dihapus.', timer: 1200, showConfirmButton: false });
            }
        });
    }

    function resetDefaultTPBank() {
        Swal.fire({
            title: 'Pulihkan TP Default?',
            text: 'Tujuan Pembelajaran standar Kemendikbudristek untuk semua mapel umum akan dimuat ulang ke Bank Data.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Ya, Pulihkan',
            cancelButtonText: 'Batal'
        }).then(res => {
            if (res.isConfirmed) {
                db.tpBank = JSON.parse(JSON.stringify(DEFAULT_TP_BANK));
                syncDB();
                renderBankTPTable();
                const descMapel = document.getElementById('nilai-mapel')?.value;
                if (descMapel) renderTPCheckboxesForMapel(descMapel);
                Swal.fire('Berhasil!', 'Bank Data TP standar Kurikulum Merdeka berhasil dipulihkan.', 'success');
            }
        });
    }

    // --- Integrasi TP di Modal Deskripsi Rapor ---
    function renderTPCheckboxesForMapel(mapel) {
        ensureTPBank();
        const container = document.getElementById('tp-checkboxes-container');
        if (!container) return;

        const matches = db.tpBank.filter(t => 
            t.subject && (
                t.subject.toLowerCase() === mapel.toLowerCase() || 
                mapel.toLowerCase().includes(t.subject.toLowerCase()) || 
                t.subject.toLowerCase().includes(mapel.toLowerCase())
            )
        );

        if (matches.length === 0) {
            container.innerHTML = `
                <div class="small text-muted py-1">
                    <i class="bi bi-info-circle me-1"></i> Belum ada TP untuk mata pelajaran <b>${escapeHtml(mapel)}</b> di Bank TP.
                    <button type="button" class="btn btn-outline-primary btn-xs ms-2 py-0 px-2" style="font-size:0.75rem;" onclick="openBankTPModal('${escapeHtml(mapel)}')">
                        <i class="bi bi-plus-circle me-1"></i> Tambah TP Mapel Ini
                    </button>
                </div>`;
            return;
        }

        let html = '';
        matches.forEach((t, idx) => {
            html += `
                <div class="form-check form-check-inline bg-white px-3 py-1 border rounded shadow-sm mb-1" style="cursor: pointer;">
                    <input class="form-check-input tp-checkbox" type="checkbox" id="tp-chk-${t.id}" value="${t.id}" checked onchange="onTPCheckboxChange()">
                    <label class="form-check-label small" for="tp-chk-${t.id}" style="cursor: pointer;">
                        <span class="badge bg-primary me-1">${escapeHtml(t.code || `TP ${idx + 1}`)}</span>
                        ${escapeHtml(t.desc)}
                    </label>
                </div>`;
        });
        container.innerHTML = html;
        updateMateriUtamaFromCheckedTP();
    }

    function selectAllModalTP(selectAll) {
        const checkboxes = document.querySelectorAll('.tp-checkbox');
        checkboxes.forEach(cb => cb.checked = selectAll);
        onTPCheckboxChange();
    }

    function onTPCheckboxChange() {
        updateMateriUtamaFromCheckedTP();
        generateDeskripsiRapor();
    }

    function updateMateriUtamaFromCheckedTP() {
        const checkedTPs = Array.from(document.querySelectorAll('.tp-checkbox:checked')).map(cb => {
            return db.tpBank.find(t => t.id === cb.value);
        }).filter(Boolean);

        const materiInput = document.getElementById('desc-materi-utama');
        if (!materiInput) return;

        if (checkedTPs.length > 0) {
            materiInput.value = checkedTPs.map(t => t.desc).join('; ');
        }
    }

    // --- Generator Deskripsi Capaian Rapor Otomatis (Kurikulum Merdeka) ---
    let currentDeskripsiData = [];

    function openDeskripsiNilaiModal() {
        ensureTPBank();
        const cid = document.getElementById('nilai-kelas').value;
        const mapel = document.getElementById('nilai-mapel').value;

        if (!cid || !mapel) {
            return Swal.fire('Peringatan', 'Silakan pilih Kelas dan Mata Pelajaran terlebih dahulu pada menu Data Nilai.', 'warning');
        }

        const className = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid;
        const subtitleEl = document.getElementById('modal-desc-subtitle');
        if (subtitleEl) subtitleEl.innerText = `${mapel} - ${className}`;

        renderTPCheckboxesForMapel(mapel);

        let modalInstance = bootstrap.Modal.getInstance(document.getElementById('modalDeskripsiNilai'));
        if (!modalInstance) modalInstance = new bootstrap.Modal(document.getElementById('modalDeskripsiNilai'));
        modalInstance.show();

        generateDeskripsiRapor();
    }

    function generateDeskripsiRapor() {
        ensureTPBank();
        const cid = document.getElementById('nilai-kelas').value;
        const mapel = document.getElementById('nilai-mapel').value;
        const materiTopic = (document.getElementById('desc-materi-utama')?.value || `materi ${mapel}`).trim();
        const kriteriaA = parseFloat(document.getElementById('desc-kriteria-a')?.value) || 85;
        const kriteriaB = parseFloat(document.getElementById('desc-kriteria-b')?.value) || 75;

        const tbody = document.getElementById('modal-desc-tbody');
        if (!tbody) return;

        const stds = siswaKelas(cid, getNilaiSemester());
        if (stds.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Belum ada siswa di kelas ini.</td></tr>';
            return;
        }

        // Ambil TP yang dicentang
        const checkedTPs = Array.from(document.querySelectorAll('.tp-checkbox:checked')).map(cb => {
            return db.tpBank.find(t => t.id === cb.value);
        }).filter(Boolean);

        // Hitung nilai akhir/rata-rata siswa untuk mapel ini
        const targetMonths = ['07', '08', '09', '10', '11', '12', '01', '02', '03', '04', '05', '06'];
        let stdStats = {};
        stds.forEach(s => { stdStats[s.StudentID] = { sum: 0, count: 0 }; });

        targetMonths.forEach(m => {
            const rec = db.grades.find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(mapel) && String(g.Type) === 'Formatif' && String(g.MonthYear) === String(m) && matchTapel(g, getActiveTapel()));
            if (rec && rec.GradesData) {
                try {
                    const gd = JSON.parse(rec.GradesData);
                    stds.forEach(s => {
                        const vals = gd[s.StudentID] || [];
                        vals.forEach(val => {
                            const num = parseFloat(val);
                            if (!isNaN(num)) {
                                stdStats[s.StudentID].sum += num;
                                stdStats[s.StudentID].count++;
                            }
                        });
                    });
                } catch (e) { }
            }
        });

        // Ambil nilai PTS & PAS jika ada
        const recSLM = db.grades.find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(mapel) && String(g.Type) === 'SumatifLM' && matchTapel(g, getActiveTapel()));
        let slmD = {}; if (recSLM) try { slmD = JSON.parse(recSLM.GradesData); } catch (e) { }
        const recSAS = db.grades.find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(mapel) && String(g.Type) === 'SumatifAS' && matchTapel(g, getActiveTapel()));
        let sasD = {}; if (recSAS) try { sasD = JSON.parse(recSAS.GradesData); } catch (e) { }

        currentDeskripsiData = [];
        let html = '';

        stds.forEach((s, idx) => {
            const r = stdStats[s.StudentID];
            const avgPH = r.count > 0 ? (r.sum / r.count) : 0;
            const ptsVal = parseFloat(slmD[s.StudentID]?.[0] || 0);
            const pasVal = parseFloat(sasD[s.StudentID]?.[0] || 0);

            let finalScore = avgPH;
            if (ptsVal > 0 || pasVal > 0) {
                let divisor = 1;
                let total = avgPH;
                if (ptsVal > 0) { total += ptsVal; divisor++; }
                if (pasVal > 0) { total += pasVal; divisor++; }
                finalScore = total / divisor;
            }

            finalScore = Math.round(finalScore * 10) / 10;

            let kategori = '';
            let badgeClass = '';
            let deskripsi = '';

            // Format deskripsi capaian rapor Kurikulum Merdeka berbasis TP
            if (checkedTPs.length >= 2) {
                const tp1 = checkedTPs[0].desc;
                const tp2 = checkedTPs[1].desc;
                if (finalScore >= kriteriaA) {
                    kategori = 'Sangat Baik (A)';
                    badgeClass = 'bg-success text-white';
                    deskripsi = `Ananda ${s.StudentName} menunjukkan penguasaan sangat baik dalam ${tp1} serta ${tp2}.`;
                } else if (finalScore >= kriteriaB) {
                    kategori = 'Baik (B)';
                    badgeClass = 'bg-primary text-white';
                    deskripsi = `Ananda ${s.StudentName} menunjukkan penguasaan yang baik dalam ${tp1}, namun masih memerlukan pendampingan dalam ${tp2}.`;
                } else if (finalScore > 0) {
                    kategori = 'Perlu Bimbingan (C)';
                    badgeClass = 'bg-warning text-dark';
                    deskripsi = `Ananda ${s.StudentName} perlu bimbingan dan pendampingan lebih intensif dalam ${tp1} serta penguatan pemahaman pada ${tp2}.`;
                } else {
                    kategori = 'Belum Dinilai';
                    badgeClass = 'bg-secondary text-white';
                    deskripsi = `Belum ada data penilaian yang mencukupi untuk menguraikan capaian pembelajaran.`;
                }
            } else if (checkedTPs.length === 1) {
                const tpSingle = checkedTPs[0].desc;
                if (finalScore >= kriteriaA) {
                    kategori = 'Sangat Baik (A)';
                    badgeClass = 'bg-success text-white';
                    deskripsi = `Ananda ${s.StudentName} menunjukkan penguasaan sangat baik dalam ${tpSingle}.`;
                } else if (finalScore >= kriteriaB) {
                    kategori = 'Baik (B)';
                    badgeClass = 'bg-primary text-white';
                    deskripsi = `Ananda ${s.StudentName} menunjukkan penguasaan yang baik dalam ${tpSingle}.`;
                } else if (finalScore > 0) {
                    kategori = 'Perlu Bimbingan (C)';
                    badgeClass = 'bg-warning text-dark';
                    deskripsi = `Ananda ${s.StudentName} cukup memahami materi dasar, namun perlu bimbingan lebih intensif dalam ${tpSingle}.`;
                } else {
                    kategori = 'Belum Dinilai';
                    badgeClass = 'bg-secondary text-white';
                    deskripsi = `Belum ada data penilaian yang mencukupi.`;
                }
            } else {
                if (finalScore >= kriteriaA) {
                    kategori = 'Sangat Baik (A)';
                    badgeClass = 'bg-success text-white';
                    deskripsi = `Menunjukkan penguasaan yang sangat baik dalam memahami dan menerapkan ${materiTopic}, serta sangat aktif menyelesaikan setiap tugas pembelajaran.`;
                } else if (finalScore >= kriteriaB) {
                    kategori = 'Baik (B)';
                    badgeClass = 'bg-primary text-white';
                    deskripsi = `Menunjukkan penguasaan yang baik dan mampu memahami ${materiTopic} secara tepat sesuai dengan tujuan pembelajaran yang ditetapkan.`;
                } else if (finalScore > 0) {
                    kategori = 'Perlu Bimbingan (C)';
                    badgeClass = 'bg-warning text-dark';
                    deskripsi = `Cukup menguasai materi dasar, namun masih memerlukan pendampingan dan bimbingan lebih lanjut dalam mendalami ${materiTopic}.`;
                } else {
                    kategori = 'Belum Dinilai';
                    badgeClass = 'bg-secondary text-white';
                    deskripsi = `Belum ada data penilaian yang mencukupi untuk menguraikan deskripsi capaian pembelajaran.`;
                }
            }

            currentDeskripsiData.push({
                no: idx + 1,
                studentId: s.StudentID,
                nama: s.StudentName,
                nilai: finalScore,
                kategori: kategori,
                deskripsi: deskripsi
            });

            html += `<tr>
                <td class="text-center fw-bold">${idx + 1}</td>
                <td>
                    <span class="fw-bold" style="color: var(--navy-deep);">${escapeHtml(s.StudentName)}</span>
                </td>
                <td class="text-center fw-bold fs-6">${finalScore > 0 ? finalScore : '-'}</td>
                <td class="text-center">
                    <span class="badge ${badgeClass} px-2 py-1" style="font-size:0.75rem;">${kategori}</span>
                </td>
                <td>
                    <textarea class="form-control form-control-sm desc-text-row" data-idx="${idx}" rows="2" style="font-size:0.83rem;">${escapeHtml(deskripsi)}</textarea>
                </td>
                <td class="text-center text-nowrap">
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="copyDeskripsiText(${idx})" title="Salin Deskripsi Siswa Ini">
                        <i class="bi bi-clipboard"></i> Salin
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="openRaporForStudent('${s.StudentID}')" title="Cetak Rapor Siswa Ini">
                        <i class="bi bi-printer"></i>
                    </button>
                </td>
            </tr>`;
        });

        tbody.innerHTML = html;
    }

    function copyDeskripsiText(idx) {
        const textareas = document.querySelectorAll('.desc-text-row');
        let textToCopy = '';
        if (textareas[idx]) {
            textToCopy = textareas[idx].value;
        } else if (currentDeskripsiData[idx]) {
            textToCopy = currentDeskripsiData[idx].deskripsi;
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(textToCopy).then(() => {
                Swal.fire({
                    icon: 'success',
                    title: 'Tersalin!',
                    text: 'Deskripsi capaian rapor berhasil disalin ke clipboard.',
                    timer: 1200,
                    showConfirmButton: false
                });
            });
        } else {
            const temp = document.createElement('textarea');
            temp.value = textToCopy;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
            Swal.fire({
                icon: 'success',
                title: 'Tersalin!',
                text: 'Deskripsi berhasil disalin.',
                timer: 1200,
                showConfirmButton: false
            });
        }
    }

    async function exportDeskripsiExcelSederhana() {
        await ensureXLSX();
        const cid = document.getElementById('nilai-kelas').value;
        const mapel = document.getElementById('nilai-mapel').value;
        const className = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid;

        const textareas = document.querySelectorAll('.desc-text-row');
        textareas.forEach((ta, idx) => {
            if (currentDeskripsiData[idx]) {
                currentDeskripsiData[idx].deskripsi = ta.value;
            }
        });

        const wb = XLSX.utils.book_new();
        const header = [
            [`DESKRIPSI CAPAIAN NILAI RAPOR - KURIKULUM MERDEKA`],
            [`Mata Pelajaran: ${mapel} | Kelas: ${className}`],
            [],
            ['No', 'Nama Siswa', 'Nilai Akhir', 'Kategori Predikat', 'Deskripsi Capaian Pembelajaran Rapor']
        ];

        const rows = currentDeskripsiData.map(d => [
            d.no,
            d.nama,
            d.nilai,
            d.kategori,
            d.deskripsi
        ]);

        const wsData = [...header, ...rows];
        const ws = XLSX.utils.aoa_to_sheet(wsData);

        ws['!cols'] = [
            { wch: 6 },
            { wch: 28 },
            { wch: 12 },
            { wch: 22 },
            { wch: 75 }
        ];

        XLSX.utils.book_append_sheet(wb, ws, "Deskripsi Rapor");
        const safeMapel = mapel.replace(/[^a-zA-Z0-9_-]/g, '_');
        const safeClass = className.replace(/[^a-zA-Z0-9_-]/g, '_');
        XLSX.writeFile(wb, `Deskripsi_Rapor_${safeMapel}_${safeClass}.xlsx`);

        Swal.fire('Berhasil!', 'File Excel Deskripsi Rapor berhasil diunduh.', 'success');
    }

    // --- Cetak Laporan Capaian Belajar (Rapor Siswa) Kurikulum Merdeka (Standar Kertas A4 Resmi) ---
    function loadRaporViewData(targetClassId, targetStudentId) {
        ensureTPBank();
        const selectKelas = document.getElementById('rapor-kelas');
        if (selectKelas) {
            const curVal = selectKelas.value;
            selectKelas.innerHTML = db.classes.map(c => `<option value="${c.ClassID}">${escapeHtml(c.ClassName)}</option>`).join('');
            if (targetClassId && db.classes.some(c => String(c.ClassID) === String(targetClassId))) {
                selectKelas.value = targetClassId;
            } else if (curVal && db.classes.some(c => String(c.ClassID) === String(curVal))) {
                selectKelas.value = curVal;
            } else if (db.classes[0]) {
                selectKelas.value = db.classes[0].ClassID;
            }
        }

        const curDate = new Date();
        const curYear = curDate.getFullYear();
        const curMonth = curDate.getMonth() + 1;
        const academicYear = curMonth >= 7 ? `${curYear}/${curYear + 1}` : `${curYear - 1}/${curYear}`;
        const defaultSem = curMonth >= 7 ? 'ganjil' : 'genap';

        const elTapel = document.getElementById('rapor-tapel');
        if (elTapel) elTapel.value = getActiveTapel();   // selalu mengikuti TP aktif

        // HTML memberi nilai bawaan "genap", jadi pakai penanda pilihan guru (bukan cek nilai kosong)
        const elSem = document.getElementById('rapor-semester');
        if (elSem && !elSem.dataset.userSet) elSem.value = defaultSem;

        // Data sekolah/penandatangan TIDAK diisi otomatis: guru mengisinya sendiri di Pengaturan Sekolah.
        if (!db.config.raporFase) db.config.raporFase = 'D';

        onRaporKelasChange(targetStudentId);
    }

    function openRaporForStudent(targetStudentId) {
        const modalEl = document.getElementById('modalDeskripsiNilai');
        if (modalEl) {
            let modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();
        }

        const student = db.students.find(s => String(s.StudentID) === String(targetStudentId));
        const targetClassId = student ? student.ClassID : (document.getElementById('nilai-kelas')?.value || (db.classes[0] ? db.classes[0].ClassID : ''));

        switchView('rapor');
        loadRaporViewData(targetClassId, targetStudentId);
    }

    function openCetakRaporModal(targetStudentId) {
        openRaporForStudent(targetStudentId);
    }

    function onRaporKelasChange(targetStudentId) {
        const cid = document.getElementById('rapor-kelas')?.value;
        const selectSiswa = document.getElementById('rapor-siswa');
        if (!selectSiswa) return;

        const stds = siswaKelas(cid, raporCtx().sem);
        let html = '<option value="ALL">-- Cetak Seluruh Siswa di Kelas Ini (Massal / Batch) --</option>';
        stds.forEach(s => {
            const nisInfo = s.NIS ? ` [NIS: ${s.NIS}]` : (s.NISN ? ` [NISN: ${s.NISN}]` : '');
            html += `<option value="${s.StudentID}">${escapeHtml(s.StudentName)}${nisInfo}</option>`;
        });
        selectSiswa.innerHTML = html;

        if (targetStudentId && stds.some(s => String(s.StudentID) === String(targetStudentId))) {
            selectSiswa.value = targetStudentId;
        } else if (stds[0]) {
            selectSiswa.value = stds[0].StudentID;
        }

        onRaporStudentChange();
    }


    function onRaporPeriodeChange() {
        const tapel = document.getElementById('rapor-tapel')?.value.trim();
        if (tapel) {
            db.config.academicYear = tapel;
            syncDB();
        }
        previewRaporSiswa();
        renderRaporKesiapan();
    }

    function focusPilihSiswa() {
        const el = document.getElementById('rapor-siswa');
        if (el) {
            el.focus();
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    // =====================================================================
    // CETAK RAPOR — daftar kesiapan per siswa + pratinjau dengan navigasi ‹ ›.
    // Isi & format lembar rapor, cetak, dan PDF TIDAK berubah (memakai fungsi yang sama).
    // Siswa terpilih tetap disimpan di <select id="rapor-siswa"> (tersembunyi).
    // =====================================================================
    const RAPOR_CATATAN_BAWAAN = 'Menunjukkan perilaku dan motivasi belajar yang baik, pertahankan dan terus tingkatkan prestasimu!';
    const RAPOR_CONTOH_CATATAN = [
        ['Positif', 'Ananda menunjukkan semangat belajar yang baik, aktif bertanya, dan bertanggung jawab. Pertahankan dan terus tingkatkan prestasimu!'],
        ['Perlu bimbingan', 'Ananda perlu lebih fokus dan teliti dalam belajar. Dukungan dan pendampingan orang tua di rumah akan sangat membantu.'],
        ['Kehadiran', 'Ananda perlu meningkatkan kehadiran dan kedisiplinan agar tidak tertinggal materi pembelajaran.']
    ];
    let raporFilterBelum = false, raporBuka = null, raporLihatHP = false;
    function raporCtx() {
        const cid = document.getElementById('rapor-kelas')?.value;
        return { cid, sem: document.getElementById('rapor-semester')?.value || 'ganjil', tapel: getActiveTapel(), className: db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || '' };
    }
    function raporCatatanRec(ctx, sid) {
        return (db.raporNotes || []).find(n => String(n.StudentID) === String(sid) && String(n.Semester) === String(ctx.sem) && String(n.TahunPelajaran) === String(ctx.tapel));
    }
    function raporStatusSiswa(ctx, s) {
        const g = getStudentAllGrades(ctx.cid, s.StudentID, ctx.sem, ctx.tapel);
        const isi = g.filter(x => x.finalScore !== null && x.finalScore !== undefined).length;
        const rec = raporCatatanRec(ctx, s.StudentID);
        const catatan = !!(rec && String(rec.CatatanWali || '').trim() && String(rec.CatatanWali).trim() !== RAPOR_CATATAN_BAWAAN);
        const bulan = AG_BULAN_SEM[ctx.sem] || [];
        let hadir = false;
        db.attendance.filter(a => String(a.ClassID) === String(ctx.cid) && bulan.includes(String(a.MonthYear)) && matchTapel(a, ctx.tapel)).forEach(a => {
            const { dates, att } = absenBaca(a); if ((att[s.StudentID] || []).slice(0, dates.length).some(v => ['H', 'S', 'I', 'A'].includes(v))) hadir = true;
        });
        const ekskul = getStudentEkskulSummary(s.StudentID, ctx.sem, ctx.tapel).length;
        const nilai = g.length > 0 && isi === g.length;
        const kurang = [];
        if (!nilai) kurang.push(`nilai ${g.length - isi} mapel`);
        if (!catatan) kurang.push('catatan wali');
        return { isi, total: g.length, nilai, catatan, hadir, ekskul, siap: nilai && catatan, kurang };
    }
    function renderRaporPengaturan() {
        const box = document.getElementById('rapor-pengaturan'); if (!box) return;
        const c = db.config || {}, kurang = getPengaturanRaporKurang();
        const pill = (ok, t) => `<span class="ag-badge ${ok ? 'b-tuntas' : 'b-rendah'}">${ok ? '✓' : '!'} ${escapeHtml(t)}</span>`;
        box.innerHTML = `<b class="ag-setrow-title">Pengaturan rapor</b>
            ${pill(true, (getFormatRapor() === 'panduan' ? 'Format Panduan' : 'Format lama') + ' · ' + JENJANG_DEF.find(x => x.k === getJenjang()).label)}
            ${pill(getFaseKelas(raporCtx().cid) !== '-', 'Fase ' + getFaseKelas(raporCtx().cid))}
            ${pill(!!c.raporTanggal, c.raporTanggal ? 'Tanggal rapor ' + formatTanggalIndo(c.raporTanggal).replace(/^[^,]+, /, '') : 'Tanggal rapor belum diatur')}
            ${kurang.length ? kurang.map(k => pill(false, k + ' belum diisi')).join('') : pill(true, 'Data sekolah & penandatangan')}
            <span class="flex-grow-1"></span>
            ${kurang.length ? '<button type="button" class="ag-btn ag-btn-primary" onclick="bukaProfilSekolah()">Lengkapi data sekolah</button>' : ''}
            <button type="button" class="ag-btn" onclick="switchView('profil'); setTimeout(() => document.getElementById('jenjang-rapor-box')?.scrollIntoView({ behavior: 'smooth' }), 200)"><i class="bi bi-mortarboard"></i> Jenjang &amp; format</button>
            <button type="button" class="ag-btn" onclick="openModalPengaturanRapor()"><i class="bi bi-gear"></i> Tanggal rapor</button>
            <button type="button" class="ag-btn" onclick="aturKelompokMapel()"><i class="bi bi-diagram-3"></i> Kelompok mapel</button>
            <button type="button" class="ag-btn" onclick="openBankTPModal()"><i class="bi bi-collection"></i> Bank TP</button>`;
    }
    function renderRaporKesiapan() {
        renderRaporPengaturan();
        const tp = document.getElementById('rapor-tp-label'); if (tp) tp.textContent = getActiveTapel();
        const box = document.getElementById('rapor-kesiapan'); if (!box) return;
        const ctx = raporCtx();
        const stds = siswaKelas(ctx.cid, ctx.sem, ctx.tapel);
        if (!ctx.cid || !stds.length) { box.innerHTML = `<div class="ag-empty"><i class="bi bi-people"></i><p>${ctx.cid ? 'Belum ada siswa di kelas ini.' : 'Pilih kelas terlebih dahulu.'}</p></div>`; renderRaporNav(); return; }
        const sel = document.getElementById('rapor-siswa')?.value;
        const st = {}; stds.forEach(s => st[s.StudentID] = raporStatusSiswa(ctx, s));
        const siap = stds.filter(s => st[s.StudentID].siap).length;
        let html = `<div class="ag-steprow"><b class="ag-rapor-sum">${siap} dari ${stds.length} rapor siap</b><span class="ag-hint">Ketuk siswa untuk melihat rapornya</span></div>
            <div class="ag-progress"><div style="width:${Math.round(siap / stds.length * 100)}%"></div></div>
            <div class="ag-toolbar">
                <div class="ag-tabs mb-0" role="group" aria-label="Saring siswa">
                    <button type="button" class="ag-tab${raporFilterBelum ? '' : ' active'}" aria-pressed="${!raporFilterBelum}" onclick="raporFilterBelum=false; renderRaporKesiapan()">Semua</button>
                    <button type="button" class="ag-tab${raporFilterBelum ? ' active' : ''}" aria-pressed="${raporFilterBelum}" onclick="raporFilterBelum=true; renderRaporKesiapan()">Belum lengkap (${stds.length - siap})</button>
                </div>
                <span class="flex-grow-1"></span>
                <button type="button" class="ag-btn ag-btn-danger-outline" onclick="raporSemua('pdf')"><i class="bi bi-file-earmark-pdf"></i> PDF semua siswa (${stds.length})</button>
                <button type="button" class="ag-btn" onclick="raporSemua('cetak')"><i class="bi bi-printer"></i> Cetak semua</button>
            </div>
            <div class="ag-list" role="list">`;
        const tampil = stds.filter(s => !raporFilterBelum || !st[s.StudentID].siap);
        if (!tampil.length) html += '<p class="ag-empty mb-0">Semua rapor di kelas ini sudah lengkap.</p>';
        tampil.forEach(s => {
            const t = st[s.StudentID], on = String(s.StudentID) === String(sel), sid = escapeHtml(s.StudentID);
            const chip = (ok, txt, netral) => `<span class="ag-badge ag-badge-xs ${ok ? 'b-tuntas' : netral ? 'b-kosong' : 'b-warn'}">${ok ? '✓' : netral ? '–' : '!'} ${txt}</span>`;
            html += `<div class="ag-raporrow${on ? ' on' : ''}" role="listitem">
                <button type="button" class="ag-raporbtn" onclick="raporPilihSiswa('${sid}')" aria-current="${on}">
                    <span class="ag-raporrow-head"><b>${escapeHtml(s.StudentName)}</b><span class="${t.siap ? 't-H' : 't-I'}">${t.siap ? 'Siap' : 'Belum lengkap'}</span></span>
                    <span class="ag-chips ag-chips-xs">${chip(t.nilai, `Nilai ${t.isi}/${t.total}`)}${chip(t.catatan, 'Catatan wali')}${chip(t.hadir, 'Kehadiran', true)}${chip(t.ekskul > 0, 'Ekskul', true)}</span>
                </button>`;
            if (on && raporBuka === String(s.StudentID)) {
                const rec = raporCatatanRec(ctx, s.StudentID), def = getStudentRaporNotes(s.StudentID, ctx.sem, ctx.tapel, ctx.className);
                const isiCat = rec ? (rec.CatatanWali || '') : '';
                html += `<div class="ag-raporedit">
                    <label class="ag-field">Catatan wali kelas
                        <textarea class="form-control" rows="3" placeholder="Belum diisi. Jika dibiarkan kosong, rapor memakai kalimat bawaan." onchange="raporSimpanCatatan('${sid}', 'CatatanWali', this.value)">${escapeHtml(isiCat === RAPOR_CATATAN_BAWAAN ? '' : isiCat)}</textarea></label>
                    <div class="ag-chips ag-chips-sm">${RAPOR_CONTOH_CATATAN.map((c, i) => `<button type="button" class="ag-chip" onclick="raporSimpanCatatan('${sid}', 'CatatanWali', RAPOR_CONTOH_CATATAN[${i}][1])">+ ${c[0]}</button>`).join('')}</div>
                    ${ctx.sem === 'genap' ? `<label class="ag-field">Keputusan (naik / tinggal kelas)<input type="text" class="form-control" value="${escapeHtml(rec ? (rec.Keputusan || '') : def.keputusan || '')}" onchange="raporSimpanCatatan('${sid}', 'Keputusan', this.value)"></label>` : ''}
                    <span class="ag-saved"><i class="bi bi-check2-circle"></i> Tersimpan otomatis</span>
                    <div class="ag-btngrid ag-hp-only"><button type="button" class="ag-btn" onclick="raporLihatHP=true; renderRaporNav(); document.getElementById('rapor-nav').scrollIntoView({behavior:'smooth'})">Lihat lembar rapor</button><button type="button" class="ag-btn ag-btn-pdf" onclick="prosesCetakRaporSiswaPDF()"><i class="bi bi-file-earmark-pdf"></i> Unduh PDF</button></div>
                </div>`;
            }
            html += '</div>';
        });
        box.innerHTML = html + '</div>';
        renderRaporNav(st);
    }
    function renderRaporNav(st) {
        const box = document.getElementById('rapor-nav'); if (!box) return;
        const ctx = raporCtx(), stds = siswaKelas(ctx.cid, ctx.sem, ctx.tapel);
        const sid = document.getElementById('rapor-siswa')?.value, pos = stds.findIndex(s => String(s.StudentID) === String(sid));
        if (pos < 0) { box.innerHTML = ''; return; }
        const s = stds[pos], t = (st && st[s.StudentID]) || raporStatusSiswa(ctx, s);
        box.innerHTML = `<div class="ag-nav">
                <button type="button" class="ag-iconbtn" onclick="raporGeser(-1)" aria-label="Siswa sebelumnya"${pos > 0 ? '' : ' disabled'}><i class="bi bi-chevron-left"></i></button>
                <div class="ag-nav-mid"><div class="ag-nav-sub">Siswa ke-${pos + 1} dari ${stds.length}</div><div class="ag-nav-title">${escapeHtml(s.StudentName)}</div></div>
                <button type="button" class="ag-iconbtn" onclick="raporGeser(1)" aria-label="Siswa berikutnya"${pos < stds.length - 1 ? '' : ' disabled'}><i class="bi bi-chevron-right"></i></button>
                <div class="ag-nav-tools">
                    <button type="button" class="ag-btn ag-rapor-lihat" onclick="raporLihatHP=!raporLihatHP; document.getElementById('rapor-preview-container').classList.toggle('show', raporLihatHP); this.textContent = raporLihatHP ? 'Tutup lembar rapor' : 'Lihat lembar rapor'">${raporLihatHP ? 'Tutup lembar rapor' : 'Lihat lembar rapor'}</button>
                    <button type="button" class="ag-btn" onclick="cetakRaporBrowser()"><i class="bi bi-printer"></i> Cetak</button>
                    <button type="button" class="ag-btn ag-btn-pdf" onclick="prosesCetakRaporSiswaPDF()"><i class="bi bi-file-earmark-pdf"></i> Unduh PDF</button>
                </div>
            </div>
            ${t.siap ? '' : `<div class="ag-banner ag-banner-warn"><i class="bi bi-exclamation-circle"></i><span><b>Belum lengkap:</b> ${escapeHtml(t.kurang.join(' dan '))}.</span>
                ${!t.nilai ? `<button type="button" class="ag-linkbtn" onclick="switchView('nilai')">Buka Data Nilai</button>` : ''}
                ${!t.catatan ? `<button type="button" class="ag-linkbtn" onclick="raporBuka='${escapeHtml(s.StudentID)}'; renderRaporKesiapan(); document.querySelector('.ag-raporedit textarea')?.focus()">Isi catatan wali</button>` : ''}</div>`}`;
        document.getElementById('rapor-preview-container')?.classList.toggle('show', raporLihatHP);
    }
    function raporPilihSiswa(sid) {
        const sel = document.getElementById('rapor-siswa'); if (!sel) return;
        raporBuka = String(sel.value) === String(sid) && raporBuka === String(sid) ? null : String(sid);
        sel.value = sid; previewRaporSiswa(); renderRaporKesiapan();
    }
    function raporGeser(n) {
        const ctx = raporCtx(), stds = siswaKelas(ctx.cid, ctx.sem, ctx.tapel);
        const sel = document.getElementById('rapor-siswa'), pos = stds.findIndex(s => String(s.StudentID) === String(sel.value)) + n;
        if (pos < 0 || pos >= stds.length) return;
        sel.value = stds[pos].StudentID; if (raporBuka) raporBuka = String(stds[pos].StudentID);
        previewRaporSiswa(); renderRaporKesiapan();
    }
    function raporSimpanCatatan(sid, field, val) {
        const ctx = raporCtx(); if (!ctx.cid) return;
        if (!db.raporNotes) db.raporNotes = [];
        let rec = raporCatatanRec(ctx, sid);
        if (!rec) {
            const def = getStudentRaporNotes(sid, ctx.sem, ctx.tapel, ctx.className);
            rec = { RecordID: 'RN' + Date.now(), StudentID: sid, ClassID: ctx.cid, Semester: ctx.sem, TahunPelajaran: ctx.tapel, CatatanWali: def.catatanWali || RAPOR_CATATAN_BAWAAN, Keputusan: def.keputusan || '' };
            db.raporNotes.push(rec);
        }
        let v = String(val || '').trim();
        if (field === 'CatatanWali' && !v) v = RAPOR_CATATAN_BAWAAN;   // kosong = kembali ke kalimat bawaan
        rec[field] = v; rec.ClassID = ctx.cid;
        syncDB(); raporBuka = String(sid); previewRaporSiswa(); renderRaporKesiapan();
    }
    // Cetak / PDF seluruh siswa memakai mode "semua siswa" yang sudah ada, lalu kembali ke siswa terpilih
    function raporSemua(aksi) {
        const sel = document.getElementById('rapor-siswa'); if (!sel) return;
        cekPengaturanRapor(async () => {
            const sebelum = sel.value;
            sel.value = 'ALL';
            try {
                if (aksi === 'pdf') await prosesCetakRaporSiswaPDF(true); else cetakRaporBrowser(true);
            } finally {
                sel.value = sebelum; previewRaporSiswa(); renderRaporNav();
            }
        });
    }
    function onRaporStudentChange() { previewRaporSiswa(); renderRaporKesiapan(); }

    // Modal Pengaturan Sekolah & Titimangsa Rapor
    function openModalPengaturanRapor() {
        document.getElementById('setting-rapor-fase').value = db.config.raporFase || 'D';
        document.getElementById('setting-rapor-tanggal').value = db.config.raporTanggal || tanggalHariIni();
        const ringkas = document.getElementById('rapor-profil-ringkas');
        if (ringkas) {
            const p = profilSekolah(), isi = v => v ? escapeHtml(v) : '<span class="text-danger">belum diisi</span>';
            ringkas.innerHTML = `<div class="row g-1">
                <div class="col-sm-4 text-muted">Sekolah</div><div class="col-sm-8 fw-semibold">${isi(p.sekolah)}</div>
                <div class="col-sm-4 text-muted">Kota</div><div class="col-sm-8">${isi(p.kota)}</div>
                <div class="col-sm-4 text-muted">Kepala Sekolah</div><div class="col-sm-8">${isi(p.kepsek)}${p.kepsekNip ? ' · NIP ' + escapeHtml(p.kepsekNip) : ''}</div>
                <div class="col-sm-4 text-muted">Wali Kelas</div><div class="col-sm-8">${isi(p.guru)}${p.guruNip ? ' · NIP ' + escapeHtml(p.guruNip) : ''}</div></div>`;
        }

        const modalEl = document.getElementById('modalPengaturanRapor');
        let modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (!modalInstance) modalInstance = new bootstrap.Modal(modalEl);
        modalInstance.show();
    }

    function handleSavePengaturanRapor(e) {
        setTimeout(() => { if (typeof renderRaporPengaturan === "function") renderRaporPengaturan(); }, 50);
        e.preventDefault();
        db.config.raporFase = document.getElementById('setting-rapor-fase').value;
        db.config.raporTanggal = document.getElementById('setting-rapor-tanggal').value;

        syncDB();

        const modalEl = document.getElementById('modalPengaturanRapor');
        if (modalEl) {
            let modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();
        }

        previewRaporSiswa();
        Swal.fire({
            icon: 'success',
            title: 'Pengaturan Disimpan!',
            text: 'Fase dan tanggal rapor berhasil diperbarui untuk seluruh rapor.',
            timer: 1500,
            showConfirmButton: false
        });
    }

    // Modal Catatan Wali Kelas & Keputusan
    function openModalCatatanWali(targetStudentId) {
        const cid = document.getElementById('rapor-kelas')?.value;
        const currentSid = targetStudentId || document.getElementById('rapor-siswa')?.value;
        const semester = document.getElementById('rapor-semester')?.value || 'genap';
        const tapel = document.getElementById('rapor-tapel')?.value.trim() || getActiveTapel();

        const stds = siswaKelas(cid, semester, tapel);
        if (stds.length === 0) return Swal.fire('Informasi', 'Belum ada siswa di kelas ini.', 'info');

        const selectStudent = document.getElementById('modal-catatan-select-siswa');
        if (selectStudent) {
            selectStudent.innerHTML = stds.map(s => `<option value="${s.StudentID}">${escapeHtml(s.StudentName)}</option>`).join('');
            if (currentSid && currentSid !== 'ALL' && stds.some(s => String(s.StudentID) === String(currentSid))) {
                selectStudent.value = currentSid;
            } else {
                selectStudent.value = stds[0].StudentID;
            }
        }

        // Tampilkan informasi semester pada form keputusan
        const isGenap = semester === 'genap';
        const badgeSem = document.getElementById('badge-keputusan-sem');
        if (badgeSem) {
            badgeSem.innerText = isGenap ? 'Semester 2 (Genap) - Aktif' : 'Semester 1 (Ganjil) - Nonaktif';
            badgeSem.className = isGenap ? 'badge bg-success-subtle text-success border border-success-subtle' : 'badge bg-secondary-subtle text-muted border';
        }
        const inputKeputusan = document.getElementById('modal-keputusan-text');
        if (inputKeputusan) {
            inputKeputusan.disabled = !isGenap;
            if (!isGenap) inputKeputusan.placeholder = 'Keputusan tidak dicantumkan pada rapor semester Ganjil';
        }

        onModalCatatanSiswaChange();

        const modalEl = document.getElementById('modalCatatanWali');
        let modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (!modalInstance) modalInstance = new bootstrap.Modal(modalEl);
        modalInstance.show();
    }

    function onModalCatatanSiswaChange() {
        const studentId = document.getElementById('modal-catatan-select-siswa')?.value;
        const cid = document.getElementById('rapor-kelas')?.value;
        const semester = document.getElementById('rapor-semester')?.value || 'genap';
        const tapel = document.getElementById('rapor-tapel')?.value.trim() || getActiveTapel();
        const className = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || '';

        const notes = getStudentRaporNotes(studentId, semester, tapel, className);
        document.getElementById('modal-catatan-text').value = notes.catatanWali || '';
        document.getElementById('modal-keputusan-text').value = notes.keputusan || '';
    }

    function handleSaveCatatanWali(e) {
        e.preventDefault();
        const studentId = document.getElementById('modal-catatan-select-siswa')?.value;
        const cid = document.getElementById('rapor-kelas')?.value;
        const semester = document.getElementById('rapor-semester')?.value || 'genap';
        const tapel = document.getElementById('rapor-tapel')?.value.trim() || getActiveTapel();
        const catatan = document.getElementById('modal-catatan-text')?.value.trim() || '';
        const keputusan = document.getElementById('modal-keputusan-text')?.value.trim() || '';

        if (!studentId) return;

        if (!db.raporNotes) db.raporNotes = [];
        const idx = db.raporNotes.findIndex(n => 
            String(n.StudentID) === String(studentId) && 
            String(n.Semester) === String(semester) && 
            String(n.TahunPelajaran) === String(tapel)
        );

        if (idx > -1) {
            db.raporNotes[idx].CatatanWali = catatan;
            db.raporNotes[idx].Keputusan = keputusan;
            db.raporNotes[idx].ClassID = cid;
        } else {
            db.raporNotes.push({
                RecordID: 'RN' + Date.now(),
                StudentID: studentId,
                ClassID: cid,
                Semester: semester,
                TahunPelajaran: tapel,
                CatatanWali: catatan,
                Keputusan: keputusan
            });
        }

        syncDB();

        const modalEl = document.getElementById('modalCatatanWali');
        if (modalEl) {
            let modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();
        }

        previewRaporSiswa();
        Swal.fire({
            icon: 'success',
            title: 'Tersimpan!',
            text: 'Catatan wali kelas dan keputusan siswa berhasil disimpan.',
            timer: 1500,
            showConfirmButton: false
        });
    }

    function getStudentRaporNotes(studentId, semester, tapel, className) {
        if (!db.raporNotes) db.raporNotes = [];
        const found = db.raporNotes.find(n => 
            String(n.StudentID) === String(studentId) && 
            String(n.Semester) === String(semester) && 
            String(n.TahunPelajaran) === String(tapel)
        );

        if (found) {
            return {
                catatanWali: found.CatatanWali || '',
                keputusan: found.Keputusan || ''
            };
        }

        // Rekomendasi default jika belum pernah disimpan guru
        let defKeputusan = '';
        if (semester === 'genap') {
            const cName = className || '';
            let nextClass = "KELAS 8";
            if (/VII\b|7\b/i.test(cName)) nextClass = "KELAS 8";
            else if (/VIII\b|8\b/i.test(cName)) nextClass = "KELAS 9";
            else if (/IX\b|9\b/i.test(cName)) nextClass = "LULUS";
            else if (/1\b/i.test(cName)) nextClass = "KELAS 2";
            else if (/2\b/i.test(cName)) nextClass = "KELAS 3";
            else if (/3\b/i.test(cName)) nextClass = "KELAS 4";
            else if (/4\b/i.test(cName)) nextClass = "KELAS 5";
            else if (/5\b/i.test(cName)) nextClass = "KELAS 6";
            else if (/6\b/i.test(cName)) nextClass = "LULUS";
            else nextClass = "KELAS BERIKUTNYA";

            defKeputusan = nextClass === 'LULUS' ? "LULUS" : `NAIK KE ${nextClass}`;
        }
        if (semester === 'genap') defKeputusan = keputusanBawaan(className) || defKeputusan;

        return {
            catatanWali: "Menunjukkan perilaku dan motivasi belajar yang baik, pertahankan dan terus tingkatkan prestasimu!",
            keputusan: defKeputusan
        };
    }

    // Kelompok mapel di rapor: pilihan guru (db.config.kelompokMapel) didahulukan, jika belum diatur ditebak dari nama mapel
    const KELOMPOK_MAPEL = [{ v: 'Umum', label: 'Umum / Wajib' }, { v: 'Pilihan', label: 'Pilihan' }, { v: 'Muatan Lokal', label: 'Muatan Lokal' }];
    function getSubjectCategory(subjName) {
        const atur = db.config && db.config.kelompokMapel ? db.config.kelompokMapel[String(subjName || '').trim()] : '';
        if (KELOMPOK_MAPEL.some(k => k.v === atur)) return atur;
        return tebakKelompokMapel(subjName);
    }
    function tebakKelompokMapel(subjName) {
        const s = (subjName || '').toLowerCase().trim();
        if (s.includes('seni tari') || s.includes('seni musik') || s.includes('seni rupa') || s.includes('seni teater') || s.includes('pilihan') || s.includes('prakarya')) {
            return 'Pilihan';
        }
        if (s.includes('muatan lokal') || s.includes('mulok') || s.includes('sunda') || s.includes('jawa') || s.includes('bali') || s.includes('madura') || s.includes('daerah') || s.includes('informatika') || s.includes('inggris') || s.includes('plhj') || s.includes('bahasa arab') || s.includes('lampung') || s.includes('banjar')) {
            return 'Muatan Lokal';
        }
        return 'Umum';
    }

    // Guru mengatur sendiri kelompok tiap mata pelajaran (format dokumen rapor tidak berubah)
    async function aturKelompokMapel() {
        const cid = document.getElementById('rapor-kelas')?.value;
        const daftar = [...(db.subjects || [])];
        db.grades.filter(g => !cid || String(g.ClassID) === String(cid)).forEach(g => { if (g.Subject && !daftar.includes(g.Subject) && mapelTerdaftar(g.Subject)) daftar.push(g.Subject); });
        if (!daftar.length) return Swal.fire('Belum ada mata pelajaran', 'Tambahkan mata pelajaran di menu Manajemen Kelas › Mata Pelajaran terlebih dahulu.', 'info');
        const atur = (db.config && db.config.kelompokMapel) || {};
        const baris = daftar.map((m, i) => {
            const pilih = getSubjectCategory(m), otomatis = !atur[String(m).trim()];
            return `<div class="km-row">
                <div class="km-name">${escapeHtml(m)}${otomatis ? ' <small class="text-muted">(otomatis)</small>' : ''}</div>
                <div class="btn-group btn-group-sm km-seg" role="group" aria-label="Kelompok ${escapeHtml(m)}">
                    ${KELOMPOK_MAPEL.map((k, j) => `<input type="radio" class="btn-check" name="km-${i}" id="km-${i}-${j}" value="${k.v}"${pilih === k.v ? ' checked' : ''}>
                    <label class="btn btn-outline-primary" for="km-${i}-${j}">${k.label}</label>`).join('')}
                </div></div>`;
        }).join('');
        const r = await Swal.fire({
            title: 'Kelompok mata pelajaran',
            html: `<p class="small text-muted text-start mb-2">Pilih kelompok setiap mapel. Pengelompokan ini dipakai di tabel nilai rapor (cetak &amp; PDF). Mapel bertanda <i>otomatis</i> belum pernah diatur.</p>
                <style>.km-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 0;border-top:1px solid #EEF1F5;text-align:left}.km-name{font-weight:700;font-size:.9rem;flex:1 1 160px}.km-seg .btn{min-height:38px;font-size:.78rem}</style>
                <div style="max-height:55vh;overflow:auto">${baris}</div>`,
            width: 640, showCancelButton: true, showDenyButton: true, denyButtonColor: '#6B7488',
            confirmButtonText: 'Simpan', denyButtonText: 'Kembalikan otomatis', cancelButtonText: 'Batal',
            preConfirm: () => {
                const out = {};
                daftar.forEach((m, i) => { const el = document.querySelector(`input[name="km-${i}"]:checked`); if (el) out[String(m).trim()] = el.value; });
                return out;
            }
        });
        if (r.isConfirmed) db.config.kelompokMapel = Object.assign({}, atur, r.value);
        else if (r.isDenied) delete db.config.kelompokMapel;
        else return;
        syncDB();
        if (typeof previewRaporSiswa === 'function') previewRaporSiswa();
        Swal.fire({ icon: 'success', title: r.isDenied ? 'Kembali ke pengelompokan otomatis' : 'Kelompok mapel disimpan', timer: 1600, showConfirmButton: false });
    }

    function getStudentAllGrades(cid, studentId, semester, tapel) {
        ensureTPBank();
        const targetMonths = semester === 'ganjil' ? ['07', '08', '09', '10', '11', '12'] : ['01', '02', '03', '04', '05', '06'];

        let subjectList = [...(db.subjects || [])];
        if (subjectList.length === 0) {
            subjectList = [
                'Pendidikan Agama dan Budi Pekerti',
                'Pendidikan Jasmani, Olahraga, dan Kesehatan',
                'Pendidikan Pancasila',
                'Bahasa Indonesia',
                'Matematika',
                'Ilmu Pengetahuan Alam',
                'Ilmu Pengetahuan Sosial',
                'Seni Budaya',
                'Informatika',
                'Bahasa Inggris'
            ];
        }

        db.grades.filter(g => String(g.ClassID) === String(cid)).forEach(g => {
            // Mapel yang sudah dihapus dari daftar tidak dimunculkan lagi di rapor
            if (g.Subject && !subjectList.includes(g.Subject) && mapelTerdaftar(g.Subject)) subjectList.push(g.Subject);
        });

        let results = [];
        subjectList.forEach(subj => {
            let sumF = 0, countF = 0;
            targetMonths.forEach(m => {
                const rec = db.grades.find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(subj) && String(g.Type) === 'Formatif' && String(g.MonthYear) === String(m) && matchTapel(g, tapel));
                if (rec && rec.GradesData) {
                    try {
                        const gd = JSON.parse(rec.GradesData);
                        const vals = gd[studentId] || [];
                        vals.forEach(v => {
                            if (v !== '' && v !== null && v !== undefined && !isNaN(parseFloat(v))) {
                                sumF += parseFloat(v);
                                countF++;
                            }
                        });
                    } catch (e) { }
                }
            });

            const avgPH = countF > 0 ? (sumF / countF) : 0;
            const recSLM = db.grades.slice().reverse().find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(subj) && String(g.Type) === 'SumatifLM' && isGradeMatchingSemester(g, semester) && matchTapel(g, tapel));
            let pts = 0;
            let hasPts = false;
            if (recSLM) {
                try {
                    const rawVal = JSON.parse(recSLM.GradesData)[studentId]?.[0];
                    if (rawVal !== '' && rawVal !== null && rawVal !== undefined && !isNaN(parseFloat(rawVal))) {
                        pts = parseFloat(rawVal);
                        hasPts = true;
                    }
                } catch (e) { }
            }

            const recSAS = db.grades.slice().reverse().find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(subj) && String(g.Type) === 'SumatifAS' && isGradeMatchingSemester(g, semester) && matchTapel(g, tapel));
            let pas = 0;
            let hasPas = false;
            if (recSAS) {
                try {
                    const rawVal = JSON.parse(recSAS.GradesData)[studentId]?.[0];
                    if (rawVal !== '' && rawVal !== null && rawVal !== undefined && !isNaN(parseFloat(rawVal))) {
                        pas = parseFloat(rawVal);
                        hasPas = true;
                    }
                } catch (e) { }
            }

            // Nilai akhir dari menu Pengolah Nilai (jika sudah disimpan) menggantikan rata-rata biasa
            const nilaiOlahan = typeof getNilaiOlahanSiswa === 'function' ? getNilaiOlahanSiswa(cid, subj, semester, tapel, studentId) : null;
            const hasAnyScore = countF > 0 || hasPts || hasPas || nilaiOlahan !== null;
            let finalScore = null;
            let capaian = '';

            if (hasAnyScore) {
                let divisor = 0;
                let total = 0;
                if (countF > 0) { total += avgPH; divisor++; }
                if (hasPts) { total += pts; divisor++; }
                if (hasPas) { total += pas; divisor++; }
                finalScore = divisor > 0 ? Math.round((total / divisor) * 10) / 10 : null;
                if (nilaiOlahan !== null) finalScore = nilaiOlahan;

                // Ambil Tujuan Pembelajaran (TP) yang sesuai dengan mata pelajaran dan semester rapor saat ini
                let tps = db.tpBank.filter(t => 
                    t.subject && (
                        t.subject.toLowerCase() === subj.toLowerCase() || 
                        subj.toLowerCase().includes(t.subject.toLowerCase()) || 
                        t.subject.toLowerCase().includes(subj.toLowerCase())
                    ) && (
                        !t.semester || t.semester === 'semua' || t.semester.toLowerCase() === String(semester).toLowerCase()
                    )
                );

                // Fallback jika belum ada TP khusus semester tersebut
                if (tps.length === 0) {
                    tps = db.tpBank.filter(t => 
                        t.subject && (
                            t.subject.toLowerCase() === subj.toLowerCase() || 
                            subj.toLowerCase().includes(t.subject.toLowerCase()) || 
                            t.subject.toLowerCase().includes(subj.toLowerCase())
                        )
                    );
                }

                if (finalScore !== null) {
                    if (finalScore >= 85) {
                        let bestTP = tps[0]?.desc || `memahami materi pokok ${subj}`;
                        let needTP = tps[1]?.desc || '';
                        capaian = `Mencapai Kompetensi dengan sangat baik dalam hal ${bestTP}`;
                        if (needTP && tps.length > 1) {
                            capaian += `\nPerlu peningkatan dalam hal ${needTP}`;
                        }
                    } else if (finalScore >= 75) {
                        let bestTP = tps[0]?.desc || `memahami materi pembelajaran ${subj}`;
                        let needTP = tps[1]?.desc || '';
                        capaian = `Mencapai Kompetensi dengan baik dalam hal ${bestTP}`;
                        if (needTP && tps.length > 1) {
                            capaian += `\nPerlu peningkatan dalam hal ${needTP}`;
                        }
                    } else if (finalScore > 0) {
                        let tpDesc = tps[0]?.desc || `materi ${subj}`;
                        capaian = `Cukup mencapai kompetensi dalam hal ${tpDesc}\nPerlu pendampingan dan latihan intensif untuk penguatan pemahaman`;
                    }
                }
            } else {
                capaian = 'Belum ada data penilaian';
            }

            results.push({
                subject: subj,
                finalScore: finalScore,
                hasScore: hasAnyScore,
                capaian: capaian,
                category: getSubjectCategory(subj)
            });
        });

        return results;
    }

    function getStudentAttendanceSummary(cid, studentId, semester, tapel) {
        const targetMonths = semester === 'ganjil' ? ['07', '08', '09', '10', '11', '12'] : ['01', '02', '03', '04', '05', '06'];
        let H = 0, S = 0, I = 0, A = 0;
        let recordsCount = 0;

        targetMonths.forEach(m => {
            const rec = db.attendance.find(a => String(a.ClassID) === String(cid) && String(a.MonthYear) === String(m) && matchTapel(a, tapel));
            if (rec && rec.AttendanceData) {
                try {
                    const ad = JSON.parse(rec.AttendanceData);
                    const list = ad[studentId] || [];
                    if (list.length > 0) recordsCount++;
                    list.forEach(v => {
                        if (v === 'H') H++;
                        else if (v === 'S') S++;
                        else if (v === 'I') I++;
                        else if (v === 'A') A++;
                    });
                } catch (e) { }
            }
        });

        return { H, S, I, A, hasRecords: recordsCount > 0 };
    }

    // =====================================================================
    // CATATAN WALI KELAS OTOMATIS
    // Disusun dari data yang sudah ada: poin siswa (prestasi & kedisiplinan), nilai rapor,
    // kehadiran, kokurikuler, dan ekstrakurikuler. Jika poin kosong, sumber lain tetap dipakai.
    // =====================================================================
    const CW_SUMBER_DEFAULT = { poin: true, nilai: true, hadir: true, koku: true };
    function cwHuruf(s) { s = String(s || '').trim().replace(/[.!]+$/, ''); return s ? s.charAt(0).toLowerCase() + s.slice(1) : ''; }
    function cwPilih(arr, kunci) { let h = 0; String(kunci).split('').forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); return arr[h % arr.length]; }
    function cwBulanSemester(sem, tapel) {
        const y = parseInt(String(tapel || '').slice(0, 4), 10) || new Date().getFullYear();
        return sem === 'ganjil' ? ['07', '08', '09', '10', '11', '12'].map(m => y + '-' + m) : ['01', '02', '03', '04', '05', '06'].map(m => (y + 1) + '-' + m);
    }
    // Bahan catatan satu siswa (dipakai juga untuk menampilkan sumber di pratinjau)
    function cwBahan(cid, sid, sem, tapel) {
        const bulan = cwBulanSemester(sem, tapel);
        const poin = (db.poin || []).filter(p => String(p.StudentID) === String(sid) && bulan.includes(String(p.Tanggal || '').slice(0, 7)));
        const reward = poin.filter(p => (Number(p.PoinReward) || 0) > 0).sort((a, b) => (Number(b.PoinReward) || 0) - (Number(a.PoinReward) || 0));
        const langgar = poin.filter(p => (Number(p.PoinPelanggaran) || 0) > 0);
        const hitung = {}; langgar.forEach(p => { const k = cwHuruf(p.Keterangan); if (k) hitung[k] = (hitung[k] || 0) + 1; });
        const langgarUtama = Object.keys(hitung).sort((a, b) => hitung[b] - hitung[a]);
        const net = poin.reduce((a, p) => a + (Number(p.PoinReward) || 0) - (Number(p.PoinPelanggaran) || 0), 0);
        const nilai = getStudentAllGrades(cid, sid, sem, tapel).filter(g => g.hasScore && g.finalScore !== null);
        const rata = nilai.length ? nilai.reduce((a, g) => a + g.finalScore, 0) / nilai.length : null;
        const urut = nilai.slice().sort((a, b) => b.finalScore - a.finalScore);
        const att = getStudentAttendanceSummary(cid, sid, sem, tapel);
        const totAtt = att.H + att.S + att.I + att.A;
        const koku = getStudentKokuSummary(cid, sid, sem);
        const ekskul = (db.ekskul || []).filter(e => String(e.StudentID) === String(sid) && String(e.Semester || '').toLowerCase() === sem && (!e.TahunPelajaran || String(e.TahunPelajaran) === String(tapel)));
        return {
            reward: reward.map(p => cwHuruf(p.Keterangan)).filter(Boolean), langgarUtama, net, adaPoin: poin.length > 0,
            rata, terbaik: urut.slice(0, 2).filter(g => rata === null || g.finalScore >= rata).map(g => g.subject),
            terendah: urut.length > 2 && urut[urut.length - 1].finalScore < 75 ? urut[urut.length - 1].subject : '',
            hadir: totAtt ? att.H / totAtt * 100 : null, alpa: att.A,
            kokuKategori: koku.hasData && koku.items[0] ? koku.items[0].kategori : '',
            ekskul: ekskul.filter(e => /baik/i.test(e.Predikat || '')).map(e => e.NamaEkskul).filter(Boolean)
        };
    }
    function buatCatatanWali(cid, student, sem, tapel, sumber) {
        sumber = Object.assign({}, CW_SUMBER_DEFAULT, sumber || {});
        const b = cwBahan(cid, student.StudentID, sem, tapel), k = student.StudentID;
        const nama = 'Ananda ' + String(student.StudentName || '').trim().split(/\s+/)[0];
        const kal = [];
        // 1. Capaian akademik
        if (sumber.nilai && b.rata !== null) {
            const tingkat = b.rata >= 90 ? 'sangat baik' : b.rata >= 80 ? 'baik' : b.rata >= 70 ? 'cukup baik' : 'perlu terus ditingkatkan';
            const kuat = b.terbaik.length ? `, terutama pada ${b.terbaik.join(' dan ')}` : '';
            kal.push(b.rata >= 70
                ? cwPilih([`${nama} menunjukkan capaian belajar yang ${tingkat} pada semester ini${kuat}.`, `Pada semester ini ${nama} meraih hasil belajar yang ${tingkat}${kuat}.`], k + 'a')
                : `${nama} sudah berusaha mengikuti pembelajaran dengan baik, namun capaian belajarnya masih perlu ditingkatkan.`);
        } else {
            kal.push(cwPilih([`${nama} telah mengikuti kegiatan pembelajaran pada semester ini dengan baik.`, `${nama} mengikuti proses belajar di kelas dengan baik pada semester ini.`], k + 'a'));
        }
        // 2. Sikap: dari poin; jika tidak ada poin, dari kokurikuler / ekstrakurikuler
        let adaSikap = false;
        if (sumber.poin && b.reward.length) {
            kal.push(cwPilih([`Perilaku positif Ananda seperti ${b.reward[0]} patut diapresiasi.`, `Apresiasi untuk sikap baiknya, antara lain ${b.reward[0]}.`], k + 'r'));
            adaSikap = true;
        }
        if (sumber.poin && b.langgarUtama.length) {
            kal.push(cwPilih([`Ke depan, Ananda perlu lebih memperhatikan kedisiplinan, terutama terkait ${b.langgarUtama[0]}.`, `Ananda diharapkan lebih disiplin, khususnya terkait ${b.langgarUtama[0]}.`], k + 'p'));
            adaSikap = true;
        }
        if (!adaSikap && sumber.koku) {
            if (b.kokuKategori) { kal.push(`Dalam kegiatan kokurikuler, Ananda menunjukkan sikap yang ${b.kokuKategori.toLowerCase()}${/kurang|cukup/i.test(b.kokuKategori) ? ' dan perlu lebih aktif bekerja sama' : ''}.`); adaSikap = true; }
            else if (b.ekskul.length) { kal.push(`Ananda aktif dan berprestasi dalam kegiatan ekstrakurikuler ${b.ekskul.slice(0, 2).join(' dan ')}.`); adaSikap = true; }
        }
        if (!adaSikap && sumber.poin && b.adaPoin && b.net >= 0) kal.push('Sikap dan perilaku Ananda di sekolah baik.');
        // 3. Kehadiran
        if (sumber.hadir && b.hadir !== null) {
            if (b.alpa >= 3) kal.push(`Kehadiran perlu ditingkatkan karena masih ada ${b.alpa} hari tanpa keterangan.`);
            else if (b.hadir >= 95 && b.alpa === 0) kal.push(cwPilih(['Kehadirannya sangat baik dan tepat waktu.', 'Kedisiplinan hadir di sekolah sangat baik.'], k + 'h'));
            else if (b.hadir < 85) kal.push('Kehadiran di sekolah perlu lebih dijaga.');
        }
        // 4. Saran & penutup
        if (sumber.nilai && b.terendah) kal.push(`Tingkatkan lagi belajar pada ${b.terendah}.`);
        kal.push(cwPilih(['Pertahankan semangat belajarmu!', 'Teruslah bersemangat meraih prestasi!', 'Semangat belajar dan raih cita-citamu!', 'Terus kembangkan potensimu!'], k + 'z'));
        return kal.join(' ');
    }

    // Isi otomatis untuk siswa yang sedang dipilih di modal (tetap bisa diedit sebelum disimpan)
    function isiCatatanOtomatisSiswa() {
        const sid = document.getElementById('modal-catatan-select-siswa')?.value;
        const cid = document.getElementById('rapor-kelas')?.value;
        const sem = document.getElementById('rapor-semester')?.value || 'genap';
        const tapel = document.getElementById('rapor-tapel')?.value.trim() || getActiveTapel();
        const s = db.students.find(x => String(x.StudentID) === String(sid)); if (!s) return;
        const ta = document.getElementById('modal-catatan-text');
        ta.value = buatCatatanWali(cid, s, sem, tapel);
        ta.focus();
    }

    // Buat catatan untuk semua siswa sekelas: pilih sumber -> pratinjau & edit -> simpan
    async function buatCatatanSemuaSiswa() {
        const cid = document.getElementById('rapor-kelas')?.value;
        const sem = document.getElementById('rapor-semester')?.value || 'genap';
        const tapel = document.getElementById('rapor-tapel')?.value.trim() || getActiveTapel();
        const stds = siswaKelas(cid, sem, tapel);
        if (!stds.length) return Swal.fire('Informasi', 'Belum ada siswa di kelas ini.', 'info');
        try { bootstrap.Modal.getInstance(document.getElementById('modalCatatanWali'))?.hide(); } catch (e) { }
        const adaPoin = (db.poin || []).some(p => stds.some(s => s.StudentID === p.StudentID) && cwBulanSemester(sem, tapel).includes(String(p.Tanggal || '').slice(0, 7)));
        const cek = (id, label, ket, on) => `<label class="d-flex gap-2 align-items-start text-start mb-2" style="cursor:pointer"><input type="checkbox" class="form-check-input mt-1" id="${id}" ${on ? 'checked' : ''}><span><b>${label}</b><br><small class="text-muted">${ket}</small></span></label>`;
        const pil = await Swal.fire({
            title: 'Buat Catatan Wali Otomatis',
            width: 560,
            html: `<p class="small text-muted mb-3">Catatan disusun dari data yang sudah Anda isi di aplikasi. Anda dapat mengedit setiap catatan sebelum disimpan.</p>
                ${cek('cw-poin', 'Poin siswa', adaPoin ? 'Prestasi & kedisiplinan dari menu Poin Siswa.' : 'Belum ada poin semester ini, sumber lain akan dipakai otomatis.', true)}
                ${cek('cw-nilai', 'Nilai rapor', 'Capaian umum, mapel terkuat, dan mapel yang perlu ditingkatkan.', true)}
                ${cek('cw-hadir', 'Kehadiran', 'Kedisiplinan hadir dan jumlah alpa.', true)}
                ${cek('cw-koku', 'Kokurikuler & ekstrakurikuler', 'Dipakai bila siswa tidak memiliki catatan poin.', true)}
                <hr class="my-2"><div class="text-start small fw-bold mb-1">Siswa yang sudah punya catatan:</div>
                <label class="d-block text-start small"><input type="radio" name="cw-mode" value="kosong" checked> Lewati (hanya isi yang masih kosong)</label>
                <label class="d-block text-start small"><input type="radio" name="cw-mode" value="timpa"> Ganti dengan catatan baru</label>`,
            showCancelButton: true, confirmButtonText: 'Buat Pratinjau', cancelButtonText: 'Batal',
            preConfirm: () => ({
                sumber: { poin: document.getElementById('cw-poin').checked, nilai: document.getElementById('cw-nilai').checked, hadir: document.getElementById('cw-hadir').checked, koku: document.getElementById('cw-koku').checked },
                timpa: document.querySelector('input[name="cw-mode"]:checked')?.value === 'timpa'
            })
        });
        if (!pil.isConfirmed) return;
        const kelasNama = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || '';
        const daftar = stds.map(s => {
            const lama = getStudentRaporNotes(s.StudentID, sem, tapel, kelasNama).catatanWali || '';
            const tersimpan = (db.raporNotes || []).some(n => String(n.StudentID) === String(s.StudentID) && String(n.Semester) === String(sem) && String(n.TahunPelajaran) === String(tapel) && String(n.CatatanWali || '').trim());
            const pakaiLama = tersimpan && !pil.value.timpa;
            return { s, teks: pakaiLama ? lama : buatCatatanWali(cid, s, sem, tapel, pil.value.sumber), lewati: pakaiLama };
        });
        const baris = daftar.map((d, i) => `<tr><td class="text-center align-top pt-2">${i + 1}</td>
            <td class="align-top pt-2 text-start"><b>${escapeHtml(d.s.StudentName)}</b>${d.lewati ? '<br><span class="badge bg-secondary-subtle text-secondary">catatan lama</span>' : ''}</td>
            <td><textarea class="form-control form-control-sm cw-teks" data-i="${i}" rows="3" ${d.lewati ? 'disabled' : ''}>${escapeHtml(d.teks)}</textarea></td></tr>`).join('');
        const jmlBaru = daftar.filter(d => !d.lewati).length;
        const simpan = await Swal.fire({
            title: `Pratinjau Catatan (${jmlBaru} siswa)`,
            width: 900,
            html: `<div class="text-start small text-muted mb-2">Periksa dan ubah bila perlu. Catatan bertanda "catatan lama" tidak diubah.</div>
                <div style="max-height:60vh;overflow:auto"><table class="table table-sm align-middle mb-0"><thead class="table-light"><tr><th style="width:36px">No</th><th style="width:190px" class="text-start">Nama</th><th class="text-start">Catatan Wali Kelas</th></tr></thead><tbody>${baris}</tbody></table></div>`,
            showCancelButton: true, confirmButtonText: `<i class="bi bi-check-circle"></i> Simpan ${jmlBaru} Catatan`, cancelButtonText: 'Batal',
            preConfirm: () => Array.from(document.querySelectorAll('.cw-teks')).map(t => ({ i: Number(t.dataset.i), teks: t.value.trim() }))
        });
        if (!simpan.isConfirmed) return;
        if (!db.raporNotes) db.raporNotes = [];
        let n = 0;
        simpan.value.forEach(({ i, teks }) => {
            const d = daftar[i]; if (d.lewati) return;
            const idx = db.raporNotes.findIndex(x => String(x.StudentID) === String(d.s.StudentID) && String(x.Semester) === String(sem) && String(x.TahunPelajaran) === String(tapel));
            if (idx > -1) { db.raporNotes[idx].CatatanWali = teks; db.raporNotes[idx].ClassID = cid; }
            else db.raporNotes.push({ RecordID: 'RN' + Date.now() + '_' + i, StudentID: d.s.StudentID, ClassID: cid, Semester: sem, TahunPelajaran: tapel, CatatanWali: teks, Keputusan: getStudentRaporNotes(d.s.StudentID, sem, tapel, kelasNama).keputusan || '' });
            n++;
        });
        syncDB();
        if (typeof previewRaporSiswa === 'function') previewRaporSiswa();
        Swal.fire({ icon: 'success', title: 'Tersimpan', text: `${n} catatan wali kelas disimpan dan langsung tampil di rapor.`, timer: 2000, showConfirmButton: false });
    }

    function getStudentKokuSummary(cid, studentId, semester) {
        if (!db.koku || db.koku.length === 0) {
            return { hasData: false, items: [], text: 'Belum ada data penilaian kokurikuler untuk periode ini.' };
        }

        const targetMonths = semester === 'ganjil' ? ['07', '08', '09', '10', '11', '12'] : ['01', '02', '03', '04', '05', '06'];
        const records = db.koku.filter(k => {
            if (String(k.ClassID) !== String(cid)) return false;
            if (k.Tanggal) {
                const month = k.Tanggal.split('-')[1];
                if (month && !targetMonths.includes(month)) return false;
            }
            return true;
        });

        let studentKokuList = [];
        records.forEach(rec => {
            if (!rec.KokuData) return;
            try {
                const kd = JSON.parse(rec.KokuData);
                const sData = kd[studentId];
                if (sData && sData.Kategori) {
                    let cleanNarasi = (sData.Narasi || '').replace(/<[^>]*>/g, '').trim();
                    studentKokuList.push({
                        projek: rec.Projek || 'Kokurikuler',
                        dimensi: rec.Dimensi ? JSON.parse(rec.Dimensi || '[]') : [],
                        kategori: sData.Kategori,
                        narasi: cleanNarasi
                    });
                }
            } catch (e) { }
        });

        if (studentKokuList.length === 0) {
            return { hasData: false, items: [], text: 'Belum ada data penilaian kokurikuler untuk periode ini.' };
        }

        let combinedText = studentKokuList.map(item => {
            let dimStr = item.dimensi && item.dimensi.length > 0 ? ` (Dimensi: ${item.dimensi.join(', ')})` : '';
            return `[${item.projek}]${dimStr} - Capaian: ${item.kategori}. ${item.narasi}`;
        }).join('\n\n');

        return { hasData: true, items: studentKokuList, text: combinedText };
    }

    function getStudentEkskulSummary(studentId, semester, tapel) {
        if (!db.ekskul) return [];
        return db.ekskul.filter(e => 
            String(e.StudentID) === String(studentId) && 
            (!semester || String(e.Semester).toLowerCase() === String(semester).toLowerCase()) &&
            (!tapel || !e.TahunPelajaran || String(e.TahunPelajaran).trim() === String(tapel).trim())
        );
    }

    function previewRaporSiswa() {
        const cid = document.getElementById('rapor-kelas')?.value;
        const studentId = document.getElementById('rapor-siswa')?.value;
        const semester = document.getElementById('rapor-semester')?.value || 'genap';
        const tapel = document.getElementById('rapor-tapel')?.value.trim() || getActiveTapel();

        const fase = getFaseKelas(cid) || 'D';
        const kota = String(db.config.schoolCity || RAPOR_KOSONG).replace(/[\s,]+$/, '');   // tanpa koma ganda bila kota diisi dengan koma
        const tglStr = db.config.raporTanggal || tanggalHariIni();
        const sekolah = db.config.userSchool || RAPOR_KOSONG;
        const alamat = db.config.schoolAddress || RAPOR_KOSONG;
        const waliNama = db.config.userName || RAPOR_KOSONG;
        const waliNip = db.config.userNIP || '';
        const kepsekNama = db.config.headmasterName || RAPOR_KOSONG;
        const kepsekNip = db.config.headmasterNIP || '';

        const badge = document.getElementById('rapor-preview-target-badge');
        const container = document.getElementById('rapor-preview-container');
        if (!container) return;

        const className = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || '-';
        const stds = siswaKelas(cid, raporCtx().sem);

        if (!cid) {
            container.innerHTML = '<div class="text-center text-muted py-5"><i class="bi bi-diagram-3 fs-1 text-primary d-block mb-2"></i>Pilih Kelas / Rombel terlebih dahulu untuk menampilkan rapor.</div>';
            return;
        }

        if (stds.length === 0) {
            container.innerHTML = '<div class="text-center text-muted py-5"><i class="bi bi-person-x fs-1 text-muted d-block mb-2"></i>Belum ada data siswa di kelas ini. Silakan tambahkan siswa di menu Manajemen Kelas.</div>';
            return;
        }

        if (studentId === 'ALL') {
            if (badge) badge.innerText = `Cetak Massal: ${stds.length} Siswa`;
            let massalHtml = `
                <div class="alert alert-info d-flex align-items-center mb-4 no-print">
                    <i class="bi bi-people-fill fs-3 me-3 text-primary"></i>
                    <div>
                        <h6 class="fw-bold mb-1">Mode Cetak Massal Seluruh Siswa (${escapeHtml(className)})</h6>
                        <p class="mb-0 small text-muted">Sistem siap mencetak Laporan Hasil Belajar untuk <b>${stds.length} peserta didik</b> sekaligus dalam standar kertas A4 (2 halaman per siswa). Klik tombol <b>Cetak Dokumen</b> atau <b>Unduh PDF Rapor</b> di atas.</p>
                    </div>
                </div>
                <div class="text-muted small mb-3 no-print"><i class="bi bi-eye me-1"></i> Pratinjau Dokumen Seluruh Peserta Didik:</div>`;

            stds.forEach((std, idx) => {
                massalHtml += `<div class="mb-4">${generateRaporHtmlSheet(std, className, cid, semester, tapel, fase, kota, tglStr, sekolah, alamat, waliNama, waliNip, kepsekNama, kepsekNip)}</div>`;
            });
            container.innerHTML = massalHtml;
            return;
        }

        const student = stds.find(s => String(s.StudentID) === String(studentId));
        if (!student) {
            container.innerHTML = '<div class="text-center text-muted py-4">Pilih siswa untuk melihat pratinjau dokumen rapor.</div>';
            return;
        }

        if (badge) badge.innerText = student.StudentName;
        container.innerHTML = generateRaporHtmlSheet(student, className, cid, semester, tapel, fase, kota, tglStr, sekolah, alamat, waliNama, waliNip, kepsekNama, kepsekNip);
    }

    function generateRaporHtmlSheet(student, className, cid, semester, tapel, fase, kota, tglStr, sekolah, alamat, waliNama, waliNip, kepsekNama, kepsekNip) {
        if (getFormatRapor() === 'panduan') return generateRaporPanduanSheet(student, className, cid, semester, tapel, kota, tglStr, sekolah, alamat, waliNama, waliNip, kepsekNama, kepsekNip);
        const nis = student.NIS || '-';
        const nisn = student.NISN || '-';
        const nisText = `${nis} / ${nisn}`;
        const semText = semester === 'ganjil' ? '1 (Ganjil)' : '2 (Genap)';
        const tglFormatted = formatTanggalIndo(tglStr).replace(/^[A-Za-z]+,\s*/, '');

        const allGrades = getStudentAllGrades(cid, student.StudentID, semester, tapel);
        const attendance = getStudentAttendanceSummary(cid, student.StudentID, semester, tapel);
        const kokuSummary = getStudentKokuSummary(cid, student.StudentID, semester);
        const ekskulList = getStudentEkskulSummary(student.StudentID, semester, tapel);
        const notes = getStudentRaporNotes(student.StudentID, semester, tapel, className);

        // Grouping Mapel
        const catOrder = ['Mata Pelajaran Umum', 'Mata Pelajaran Pilihan', 'Muatan Lokal'];
        const catMap = {
            'Mata Pelajaran Umum': allGrades.filter(g => g.category === 'Umum'),
            'Mata Pelajaran Pilihan': allGrades.filter(g => g.category === 'Pilihan'),
            'Muatan Lokal': allGrades.filter(g => g.category === 'Muatan Lokal')
        };

        let gradesTableRows = '';
        let totalListed = 0;
        catOrder.forEach(cat => {
            const list = catMap[cat];
            if (list && list.length > 0) {
                gradesTableRows += `<tr style="background:#f8fafc;"><td colspan="4" style="border:1px solid #000; padding:5px 8px; font-weight:bold; font-size:11.5px;">${cat}</td></tr>`;
                list.forEach((g, idx) => {
                    totalListed++;
                    const scoreText = g.hasScore && g.finalScore !== null ? g.finalScore.toString() : '-';
                    const formattedCapaian = g.capaian ? escapeHtml(g.capaian).replace(/\n/g, '<br>') : '-';
                    gradesTableRows += `
                    <tr>
                        <td style="border:1px solid #000; padding:5px; text-align:center; vertical-align:top; font-size:11px;">${totalListed}</td>
                        <td style="border:1px solid #000; padding:5px 7px; vertical-align:top; font-size:11px;">${escapeHtml(g.subject)}</td>
                        <td style="border:1px solid #000; padding:5px; text-align:center; vertical-align:top; font-weight:bold; font-size:11.5px;">${scoreText}</td>
                        <td style="border:1px solid #000; padding:5px 7px; vertical-align:top; font-size:10.5px; line-height:1.35;">${formattedCapaian}</td>
                    </tr>`;
                });
            }
        });

        if (totalListed === 0) {
            gradesTableRows = `<tr><td colspan="4" style="border:1px solid #000; padding:15px; text-align:center; color:#64748b; font-style:italic;">Belum ada daftar mata pelajaran atau nilai tercatat.</td></tr>`;
        }

        // Ekstrakurikuler rows
        let ekskulRows = '';
        if (ekskulList.length > 0) {
            ekskulList.forEach((e, idx) => {
                ekskulRows += `
                <tr>
                    <td style="border:1px solid #000; padding:5px; text-align:center; font-size:11px;">${idx + 1}</td>
                    <td style="border:1px solid #000; padding:5px 8px; font-size:11px;">${escapeHtml(e.NamaEkskul)}</td>
                    <td style="border:1px solid #000; padding:5px; text-align:center; font-size:11px; font-weight:semibold;">${escapeHtml(e.Predikat || '-')}</td>
                    <td style="border:1px solid #000; padding:5px 8px; font-size:10.5px; line-height:1.3;">${escapeHtml(e.Keterangan || '-')}</td>
                </tr>`;
            });
        } else {
            ekskulRows = `
            <tr>
                <td colspan="4" style="border:1px solid #000; padding:6px 10px; text-align:center; font-size:11px; color:#64748b; font-style:italic;">
                    Tidak mengikuti kegiatan ekstrakurikuler / Belum ada data
                </td>
            </tr>`;
        }

        // Box Keputusan (HANYA DITAMPILKAN PADA SEMESTER GENAP)
        const isGenap = semester === 'genap';
        let keputusanHtml = '';
        if (isGenap) {
            keputusanHtml = `
            <table style="width:100%; border-collapse:collapse; border:1px solid #000; margin-bottom:12px;">
                <thead>
                    <tr style="background:#f2f2f2;">
                        <th style="border:1px solid #000; padding:5px 8px; text-align:center; font-size:11.5px;">Keputusan Kenaikan / Kelulusan</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="border:1px solid #000; padding:7px 10px; font-size:11px;">
                            Berdasarkan pencapaian seluruh tujuan pembelajaran, Peserta Didik ditetapkan: <b>${escapeHtml(notes.keputusan || 'NAIK KELAS')}</b>
                        </td>
                    </tr>
                </tbody>
            </table>`;
        }

        // Header Rapor
        const headerHtml = `
            <div style="display:flex; justify-content:space-between; font-size:11px; line-height:1.45;">
                <div style="width:52%;">
                    <div style="display:flex;"><span style="width:115px; font-weight:bold;">Nama Peserta Didik</span><span>: ${escapeHtml(student.StudentName)}</span></div>
                    <div style="display:flex;"><span style="width:115px;">NIS / NISN</span><span>: ${escapeHtml(nisText)}</span></div>
                    <div style="display:flex;"><span style="width:115px;">Nama Sekolah</span><span>: ${escapeHtml(sekolah)}</span></div>
                    <div style="display:flex;"><span style="width:115px;">Alamat Sekolah</span><span>: ${escapeHtml(alamat)}</span></div>
                </div>
                <div style="width:46%;">
                    <div style="display:flex;"><span style="width:110px;">Kelas / Rombel</span><span>: ${escapeHtml(className)}</span></div>
                    <div style="display:flex;"><span style="width:110px;">Fase</span><span>: ${escapeHtml(fase)}</span></div>
                    <div style="display:flex;"><span style="width:110px;">Semester</span><span>: ${escapeHtml(semText)}</span></div>
                    <div style="display:flex;"><span style="width:110px;">Tahun Pelajaran</span><span>: ${escapeHtml(tapel)}</span></div>
                </div>
            </div>
            <div style="border-bottom:1.5px solid #000; margin:8px 0 14px 0;"></div>`;

        return `
        <!-- Lembar 1: Laporan Hasil Belajar -->
        <div class="rapor-paper-sheet">
            <div class="text-end text-muted small mb-2 no-print" style="font-family:sans-serif; font-size:9px;">[ Lembar 1: Capaian Hasil Belajar - Standar Kertas A4 ]</div>
            ${headerHtml}
            <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:12px; letter-spacing:0.5px;">
                LAPORAN HASIL BELAJAR
            </div>
            <table style="width:100%; border-collapse:collapse; border:1px solid #000;">
                <thead>
                    <tr style="background:#f2f2f2;">
                        <th style="border:1px solid #000; padding:6px 4px; text-align:center; width:6%; font-size:11px;">No</th>
                        <th style="border:1px solid #000; padding:6px; width:28%; font-size:11px;">Mata Pelajaran</th>
                        <th style="border:1px solid #000; padding:6px; text-align:center; width:12%; font-size:11px;">Nilai Akhir</th>
                        <th style="border:1px solid #000; padding:6px; text-align:center; width:54%; font-size:11px;">Capaian Kompetensi</th>
                    </tr>
                </thead>
                <tbody>
                    ${gradesTableRows}
                </tbody>
            </table>
        </div>

        <!-- Lembar 2: Kokurikuler, Ekstrakurikuler, Presensi & Pengesahan -->
        <div class="rapor-paper-sheet">
            <div class="text-end text-muted small mb-2 no-print" style="font-family:sans-serif; font-size:9px;">[ Lembar 2: Kokurikuler, Ekskul & Pengesahan - Standar Kertas A4 ]</div>
            ${headerHtml}
            
            <!-- Box Kokurikuler -->
            <table style="width:100%; border-collapse:collapse; border:1px solid #000; margin-bottom:12px;">
                <thead>
                    <tr style="background:#f2f2f2;">
                        <th style="border:1px solid #000; padding:5px 8px; text-align:center; font-size:11.5px;">Kokurikuler</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="border:1px solid #000; padding:7px 10px; font-size:11px; line-height:1.4; color: ${kokuSummary.hasData ? '#000' : '#64748b'}; font-style: ${kokuSummary.hasData ? 'normal' : 'italic'};">
                            ${escapeHtml(kokuSummary.text).replace(/\n\n/g, '<br><br>')}
                        </td>
                    </tr>
                </tbody>
            </table>

            <!-- Table Ekstrakurikuler -->
            <table style="width:100%; border-collapse:collapse; border:1px solid #000; margin-bottom:12px;">
                <thead>
                    <tr style="background:#f2f2f2;">
                        <th style="border:1px solid #000; padding:5px 4px; text-align:center; width:6%; font-size:11px;">No</th>
                        <th style="border:1px solid #000; padding:5px 8px; width:28%; font-size:11px;">Kegiatan Ekstrakurikuler</th>
                        <th style="border:1px solid #000; padding:5px; text-align:center; width:16%; font-size:11px;">Predikat</th>
                        <th style="border:1px solid #000; padding:5px 8px; width:50%; font-size:11px;">Keterangan</th>
                    </tr>
                </thead>
                <tbody>
                    ${ekskulRows}
                </tbody>
            </table>

            <!-- Side-by-side Ketidakhadiran & Catatan Wali Kelas -->
            <div style="display:flex; justify-content:space-between; gap:12px; margin-bottom:12px;">
                <div style="width:42%;">
                    <table style="width:100%; border-collapse:collapse; border:1px solid #000; height:100%;">
                        <thead>
                            <tr style="background:#f2f2f2;">
                                <th colspan="2" style="border:1px solid #000; padding:5px 8px; text-align:center; font-size:11.5px;">Ketidakhadiran</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="border:1px solid #000; padding:5px 8px; font-size:11px; width:55%;">Sakit</td>
                                <td style="border:1px solid #000; padding:5px 8px; font-size:11px;">: ${attendance.hasRecords ? attendance.S + ' hari' : '-'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:5px 8px; font-size:11px;">Izin</td>
                                <td style="border:1px solid #000; padding:5px 8px; font-size:11px;">: ${attendance.hasRecords ? attendance.I + ' hari' : '-'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:5px 8px; font-size:11px;">Tanpa Keterangan</td>
                                <td style="border:1px solid #000; padding:5px 8px; font-size:11px;">: ${attendance.hasRecords ? attendance.A + ' hari' : '-'}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <div style="width:58%;">
                    <table style="width:100%; border-collapse:collapse; border:1px solid #000; height:100%;">
                        <thead>
                            <tr style="background:#f2f2f2;">
                                <th style="border:1px solid #000; padding:5px 8px; text-align:center; font-size:11.5px;">Catatan Wali Kelas</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="border:1px solid #000; padding:7px 10px; font-size:11px; line-height:1.4; vertical-align:top; min-height:55px;">
                                    ${escapeHtml(notes.catatanWali)}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Box Keputusan Kenaikan (HANYA PADA SEMESTER GENAP) -->
            ${keputusanHtml}

            <!-- Box Tanggapan Orang Tua/Wali Murid -->
            <table style="width:100%; border-collapse:collapse; border:1px solid #000; margin-bottom:20px;">
                <thead>
                    <tr style="background:#f2f2f2;">
                        <th style="border:1px solid #000; padding:5px 8px; text-align:center; font-size:11.5px;">Tanggapan Orang Tua / Wali Murid</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="border:1px solid #000; padding:18px 10px; font-size:11px;">&nbsp;</td>
                    </tr>
                </tbody>
            </table>

            <!-- Tanda Tangan 3 Pihak -->
            <div style="font-size:11px; line-height:1.35; margin-top:10px;">
                <!-- Baris 1: Orang Tua / Wali Murid sejajar dengan Guru / Wali Kelas -->
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:18px;">
                    <div style="width:45%; text-align:center;">
                        <div style="visibility:hidden; min-height:16px;">${escapeHtml(kota)}, ${escapeHtml(tglFormatted)}</div>
                        <div>Orang Tua / Wali Murid,</div>
                        <div style="height:50px;"></div>
                        <div>..................................................</div>
                    </div>
                    <div style="width:45%; text-align:center;">
                        <div style="min-height:16px;">${escapeHtml(kota)}, ${escapeHtml(tglFormatted)}</div>
                        <div>Wali Kelas,</div>
                        <div style="height:50px;"></div>
                        <div><b>${escapeHtml(waliNama)}</b></div>
                        <div style="font-size:10px; color:#222;">${waliNip && waliNip !== '-' ? `NIP. ${escapeHtml(waliNip)}` : '&nbsp;'}</div>
                    </div>
                </div>

                <!-- Baris 2: Kepala Sekolah di Bawah Rata Tengah -->
                <div style="text-align:center; margin:0 auto; width:55%;">
                    <div>Mengetahui,</div>
                    <div>Kepala ${escapeHtml(sekolah)}</div>
                    <div style="height:50px;"></div>
                    <div><b>${escapeHtml(kepsekNama)}</b></div>
                    <div style="font-size:10px; color:#222;">${kepsekNip && kepsekNip !== '-' ? `NIP. ${escapeHtml(kepsekNip)}` : '&nbsp;'}</div>
                </div>
            </div>
        </div>`;
    }

    // =====================================================================
    // JENJANG SEKOLAH & RAPOR FORMAT PANDUAN (Panduan Pembelajaran dan Asesmen)
    // db.config.jenjang: 'TK' | 'SD' | 'SMP' | 'SMA' | 'SMK'   db.config.madrasah: true/false
    // db.config.formatRapor: 'panduan' | 'lama'   db.config.faseARapor: 'angka' | 'deskripsi'
    // db.config.faseKelas: { ClassID: 'A'..'F' } (hanya bila guru mengubah hasil otomatis)
    // =====================================================================
    const JENJANG_DEF = [
        { k: 'TK', label: 'TK / RA', sub: 'Fase Fondasi', siap: false },
        { k: 'SD', label: 'SD / MI', sub: 'Fase A–C · kelas 1–6', siap: true },
        { k: 'SMP', label: 'SMP / MTs', sub: 'Fase D · kelas 7–9', siap: true },
        { k: 'SMA', label: 'SMA / MA', sub: 'Fase E–F · kelas X–XII', siap: true },
        { k: 'SMK', label: 'SMK / MAK', sub: 'Fase E–F · kejuruan', siap: false }
    ];
    const AG_ROMAWI = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    function getJenjang() {
        const j = db.config && db.config.jenjang;
        if (JENJANG_DEF.some(x => x.k === j)) return j;
        const f = String(db.config && db.config.raporFase || '').toUpperCase();
        return f === 'D' ? 'SMP' : (f === 'E' || f === 'F') ? 'SMA' : 'SD';
    }
    function getFormatRapor() { return db.config && db.config.formatRapor === 'panduan' ? 'panduan' : 'lama'; }
    function tingkatKelas(nama) {
        const s = String(nama || '').toUpperCase();
        const angka = s.match(/(?:^|[^0-9])(1[0-2]|[1-9])(?![0-9])/);
        if (angka) return Number(angka[1]);
        const rom = s.match(/\b(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\b/);
        return rom ? AG_ROMAWI.indexOf(rom[1]) : 0;
    }
    function faseDariTingkat(n) {
        if (getJenjang() === 'TK') return 'Fondasi';
        if (!n) return '';
        return n <= 2 ? 'A' : n <= 4 ? 'B' : n <= 6 ? 'C' : n <= 9 ? 'D' : n === 10 ? 'E' : 'F';
    }
    function faseOtomatisKelas(cid) {
        const c = db.classes.find(x => String(x.ClassID) === String(cid));
        return faseDariTingkat(tingkatKelas(c ? c.ClassName : ''));
    }
    // Format Panduan memakai fase otomatis per kelas; format lama tetap memakai Fase dari pengaturan rapor
    function getFaseKelas(cid) {
        const atur = db.config && db.config.faseKelas ? db.config.faseKelas[cid] : '';
        if (atur) return atur;
        if (getFormatRapor() === 'lama') return db.config.raporFase || faseOtomatisKelas(cid) || '-';
        return faseOtomatisKelas(cid) || db.config.raporFase || '-';
    }
    function keputusanBawaan(className) {
        const n = tingkatKelas(className), j = getJenjang();
        if (!n) return '';
        const akhir = j === 'SD' ? 6 : j === 'SMP' ? 9 : (j === 'SMA' || j === 'SMK') ? 12 : 0;
        if (akhir && n >= akhir) return 'LULUS';
        return n < 12 ? `NAIK KE KELAS ${AG_ROMAWI[n + 1]}` : '';
    }

    // ---------- Pengaturan di Profil Sekolah ----------
    function renderJenjangRapor() {
        const box = document.getElementById('jenjang-rapor-box'); if (!box) return;
        const j = getJenjang(), f = getFormatRapor(), c = db.config || {};
        const kartu = JENJANG_DEF.map(x => {
            const on = x.k === j;
            return `<button type="button" class="ag-pcard${on ? ' on' : ''}" aria-pressed="${on}" onclick="aturJenjang('${x.k}')">
                <b>${x.label}</b><small>${x.sub}</small>
                <span class="ag-badge ag-badge-xs ${x.siap ? 'b-tuntas' : 'b-warn'}">${x.siap ? 'Format Panduan tersedia' : 'Menunggu contoh rapor'}</span></button>`;
        }).join('');
        const fmt = [['panduan', 'Format Panduan Pembelajaran & Asesmen (resmi) — disarankan', 'Istilah Murid & Tahun Ajaran, kokurikuler satu paragraf, ekskul dengan keterangan, tanggapan orang tua, tanda tangan Orang Tua · Kepala Sekolah · Wali Kelas. Halaman 1: nilai, halaman 2: kokurikuler sampai tanda tangan.'],
            ['lama', 'Format AgendaGuru sebelumnya', 'Format rapor yang dipakai sampai sekarang (dengan kolom Predikat ekskul dan kelompok Umum/Pilihan/Muatan Lokal).']]
            .map(([k, t, d]) => `<label class="ag-radiocard${f === k ? ' on' : ''}"><input type="radio" name="format-rapor" value="${k}"${f === k ? ' checked' : ''} onchange="aturFormatRapor('${k}')"><span><b>${t}</b><small>${d}</small></span></label>`).join('');
        const kelasRows = db.classes.map(k => {
            const auto = faseOtomatisKelas(k.ClassID), atur = c.faseKelas && c.faseKelas[k.ClassID] || '';
            const opsi = j === 'TK' ? ['Fondasi'] : ['A', 'B', 'C', 'D', 'E', 'F'];
            return `<div class="ag-faserow"><b>${escapeHtml(k.ClassName)}</b><small>${atur ? 'diatur manual' : (auto ? 'otomatis' : 'tidak terbaca dari nama kelas')}</small>
                <select class="form-select" aria-label="Fase ${escapeHtml(k.ClassName)}" onchange="aturFaseKelas('${escapeHtml(k.ClassID)}', this.value)">
                    <option value="">Otomatis${auto ? ' (Fase ' + auto + ')' : ''}</option>
                    ${opsi.map(o => `<option value="${o}"${atur === o ? ' selected' : ''}>Fase ${o}</option>`).join('')}
                </select></div>`;
        }).join('') || '<p class="ag-hint mb-0">Belum ada kelas. Tambahkan kelas di menu Manajemen Kelas.</p>';
        box.innerHTML = `<div class="card-custom mb-4"><div class="card-body p-4 ag-panel">
            <h6 class="fw-bold mb-0" style="color: var(--navy-deep);"><i class="bi bi-mortarboard text-primary me-2"></i>Jenjang Sekolah &amp; Format Rapor</h6>
            <div class="ag-jenjanggrid">${kartu}</div>
            ${!JENJANG_DEF.find(x => x.k === j).siap ? '<div class="ag-banner ag-banner-warn"><i class="bi bi-info-circle"></i><span>Format rapor khusus jenjang ini sedang disiapkan. Sementara itu rapor memakai susunan SD/SMP.</span></div>' : ''}
            <label class="ag-checkline"><input type="checkbox" ${c.madrasah ? 'checked' : ''} onchange="db.config.madrasah=this.checked; syncDB()"> Madrasah di bawah Kemenag (MI/MTs/MA) <span class="ag-hint">· format khusus Kemenag menyusul</span></label>
            <div class="ag-steptitle mt-2">Format rapor</div>
            <div class="ag-panel">${fmt}</div>
            ${j === 'SD' ? `<div class="ag-steptitle mt-2">Rapor kelas 1–2 (Fase A)</div>
                <div class="ag-chips">
                    <button type="button" class="ag-chip${c.faseARapor !== 'deskripsi' ? ' on' : ''}" onclick="db.config.faseARapor='angka'; syncDB(); renderJenjangRapor()">Nilai angka + capaian</button>
                    <button type="button" class="ag-chip${c.faseARapor === 'deskripsi' ? ' on' : ''}" onclick="db.config.faseARapor='deskripsi'; syncDB(); renderJenjangRapor()">Capaian saja (tanpa angka)</button>
                </div><p class="ag-hint mb-0">Sesuai Panduan, rapor Fase A boleh berisi deskripsi capaian tanpa angka. Berlaku pada format Panduan.</p>` : ''}
            ${j === 'SMA' ? `<p class="ag-hint mb-0"><b>Kelas XI–XII:</b> tabel nilai dibagi <b>A. Kelompok Mata Pelajaran Wajib</b> dan <b>B. Kelompok Mata Pelajaran Pilihan</b>. Atur mapel pilihan lewat tombol <i>Kelompok mapel</i> di Cetak Rapor. Mapel pilihan hanya tampil di rapor murid yang punya nilainya.</p>` : ''}
            <div class="ag-steprow mt-2"><div class="ag-steptitle">Fase per kelas</div><span class="ag-hint">Terisi otomatis dari nama kelas, bisa diubah</span></div>
            <div>${kelasRows}</div>
        </div></div>`;
    }
    function aturJenjang(k) {
        db.config.jenjang = k;
        const f = { SD: '', SMP: 'D', SMA: 'E', SMK: 'E', TK: '' }[k];
        if (f) db.config.raporFase = f;
        syncDB(); renderJenjangRapor();
    }
    function aturFormatRapor(k) { db.config.formatRapor = k; syncDB(); renderJenjangRapor(); }
    function aturFaseKelas(cid, v) {
        if (!db.config.faseKelas || typeof db.config.faseKelas !== 'object') db.config.faseKelas = {};
        if (v) db.config.faseKelas[cid] = v; else delete db.config.faseKelas[cid];
        syncDB(); renderJenjangRapor();
    }

    // ---------- Lembar rapor format Panduan (pratinjau & cetak) ----------
    function raporPanduanData(student, cid, semester, tapel, className) {
        const allGrades = getStudentAllGrades(cid, student.StudentID, semester, tapel);
        const j = getJenjang(), n = tingkatKelas(className), fase = getFaseKelas(cid);
        const tanpaAngka = j === 'SD' && fase === 'A' && db.config.faseARapor === 'deskripsi';
        const smaLanjut = (j === 'SMA' || j === 'SMK') && n >= 11;
        const ada = g => g.hasScore && g.finalScore !== null && g.finalScore !== undefined;
        const umum = allGrades.filter(g => g.category !== 'Pilihan' && g.category !== 'Muatan Lokal');
        const pilihan = allGrades.filter(g => g.category === 'Pilihan' && (!smaLanjut || ada(g)));
        const mulok = allGrades.filter(g => g.category === 'Muatan Lokal');
        const kelompok = [];
        const label = smaLanjut ? ['A. Kelompok Mata Pelajaran Wajib', 'B. Kelompok Mata Pelajaran Pilihan', 'C. Muatan Lokal'] : ['A. Mata Pelajaran Umum', 'B. Mata Pelajaran Pilihan', 'C. Muatan Lokal'];
        const banyak = [umum, pilihan, mulok].filter(x => x.length).length > 1 || smaLanjut;
        [[umum, label[0]], [pilihan, label[1]], [mulok, label[2]]].forEach(([list, t]) => { if (list.length || (smaLanjut && t === label[1])) kelompok.push({ judul: banyak ? t : '', list }); });
        const koku = getStudentKokuSummary(cid, student.StudentID, semester);
        const kokuTeks = koku.hasData ? koku.items.map(i => i.narasi).filter(Boolean).join(' ') : '-';
        const ekskul = getStudentEkskulSummary(student.StudentID, semester, tapel).map(e => {
            const ket = String(e.Keterangan || '').trim();
            return { nama: e.NamaEkskul, ket: (e.Predikat ? e.Predikat + (ket ? ', ' + ket.charAt(0).toLowerCase() + ket.slice(1) : '') : ket) || '-' };
        });
        return {
            tanpaAngka, kelompok, kokuTeks, ekskul, fase,
            att: getStudentAttendanceSummary(cid, student.StudentID, semester, tapel),
            notes: getStudentRaporNotes(student.StudentID, semester, tapel, className)
        };
    }
    function generateRaporPanduanSheet(student, className, cid, semester, tapel, kota, tglStr, sekolah, alamat, waliNama, waliNip, kepsekNama, kepsekNip) {
        const d = raporPanduanData(student, cid, semester, tapel, className);
        const tgl = formatTanggalIndo(tglStr).replace(/^[A-Za-z]+,\s*/, '');
        const sel = 'border:1px solid #000; padding:5px 6px; vertical-align:top;';
        const th = 'border:1px solid #000; padding:6px; background:#C9C9C9; font-weight:bold; text-align:center;';
        const kol = d.tanpaAngka ? 3 : 4;
        let no = 0, baris = '';
        d.kelompok.forEach(k => {
            if (k.judul) baris += `<tr><td colspan="${kol}" style="${sel} font-weight:bold;">${escapeHtml(k.judul)}</td></tr>`;
            if (!k.list.length) baris += `<tr><td colspan="${kol}" style="${sel} color:#555; font-style:italic;">Belum ada mata pelajaran pilihan yang dinilai.</td></tr>`;
            k.list.forEach((g, i) => {
                no++;
                const nilai = g.hasScore && g.finalScore !== null ? String(g.finalScore) : '-';
                const cap = g.capaian ? String(g.capaian).split('\n').filter(x => x.trim()).map(x => `<div style="margin-bottom:3px;">${escapeHtml(x)}</div>`).join('') : '-';
                baris += `<tr style="break-inside:avoid; page-break-inside:avoid;"><td style="${sel} text-align:center;">${k.judul ? (i + 1) + '.' : no}</td><td style="${sel}">${escapeHtml(g.subject)}</td>${d.tanpaAngka ? '' : `<td style="${sel} text-align:center; font-weight:bold;">${nilai}</td>`}<td style="${sel}">${cap}</td></tr>`;
            });
        });
        if (!no && !d.kelompok.some(k => k.judul)) baris = `<tr><td colspan="${kol}" style="${sel} text-align:center; font-style:italic;">Belum ada mata pelajaran atau nilai tercatat.</td></tr>`;
        const ident = (a, b) => `<div style="display:flex;"><span style="width:96px; font-weight:bold;">${a}</span><span>: ${escapeHtml(b)}</span></div>`;
        const font = "font-family: Arial, Helvetica, sans-serif; font-size:11px; line-height:1.45; color:#000;";
        const att = d.att, hr = v => att.hasRecords ? v + ' hari' : '. . . hari';
        const genap = semester === 'genap';
        return `
        <div class="rapor-paper-sheet rapor-panduan"><div style="${font}">
            <div style="text-align:center; font-weight:bold; font-size:13px; letter-spacing:.5px; margin-bottom:14px;">LAPORAN HASIL BELAJAR</div>
            <div style="display:flex; justify-content:space-between; gap:16px; margin-bottom:14px;">
                <div style="width:55%;">${ident('Nama Murid', student.StudentName)}${ident('NISN', student.NISN || '-')}${ident('Sekolah', sekolah)}${ident('Alamat', alamat)}</div>
                <div style="width:42%;">${ident('Kelas', className)}${ident('Fase', d.fase)}${ident('Semester', semester === 'ganjil' ? '1 (Ganjil)' : '2 (Genap)')}${ident('Tahun Ajaran', tapel)}</div>
            </div>
            <table style="width:100%; border-collapse:collapse;">
                <thead><tr><th style="${th} width:7%;">No.</th><th style="${th} width:${d.tanpaAngka ? 30 : 27}%;">Mata Pelajaran</th>${d.tanpaAngka ? '' : `<th style="${th} width:10%;">Nilai Akhir</th>`}<th style="${th}">Capaian Kompetensi</th></tr></thead>
                <tbody>${baris}</tbody>
            </table>
        </div></div>
        <div class="rapor-paper-sheet rapor-panduan"><div style="${font} break-inside:avoid; page-break-inside:avoid;">
            <table style="width:100%; border-collapse:collapse; margin-bottom:14px;"><tr><th style="${th}">Kokurikuler</th></tr><tr><td style="${sel} text-align:justify; padding:8px;">${escapeHtml(d.kokuTeks)}</td></tr></table>
            <table style="width:100%; border-collapse:collapse; margin-bottom:14px;">
                <tr><th style="${th} width:7%;">No.</th><th style="${th} width:27%;">Ekstrakurikuler</th><th style="${th}">Keterangan</th></tr>
                ${d.ekskul.length ? d.ekskul.map((e, i) => `<tr><td style="${sel} text-align:center;">${i + 1}</td><td style="${sel}">${escapeHtml(e.nama)}</td><td style="${sel}">${escapeHtml(e.ket)}</td></tr>`).join('')
                    : `<tr><td style="${sel} text-align:center;">-</td><td style="${sel}">-</td><td style="${sel}">-</td></tr>`}
            </table>
            <div style="display:flex; gap:32px; align-items:flex-start; margin-bottom:14px;">
                <table style="width:38%; border-collapse:collapse;">
                    <tr><th colspan="2" style="${th}">Ketidakhadiran</th></tr>
                    <tr><td style="${sel}">Sakit</td><td style="${sel} text-align:right; white-space:nowrap;">${hr(att.S)}</td></tr>
                    <tr><td style="${sel}">Izin</td><td style="${sel} text-align:right; white-space:nowrap;">${hr(att.I)}</td></tr>
                    <tr><td style="${sel}">Tanpa Keterangan</td><td style="${sel} text-align:right; white-space:nowrap;">${hr(att.A)}</td></tr>
                </table>
                <table style="flex:1; border-collapse:collapse;"><tr><th style="${th}">Catatan Wali Kelas</th></tr><tr><td style="${sel} height:62px; padding:8px;">${escapeHtml(d.notes.catatanWali || '')}</td></tr></table>
            </div>
            ${genap ? `<table style="width:100%; border-collapse:collapse; margin-bottom:14px;"><tr><th style="${th}">Keputusan</th></tr><tr><td style="${sel} padding:8px;">Berdasarkan pencapaian seluruh kompetensi, murid dinyatakan: <b>${escapeHtml(d.notes.keputusan || keputusanBawaan(className) || 'NAIK KELAS')}</b></td></tr></table>` : ''}
            <table style="width:100%; border-collapse:collapse; margin-bottom:22px;"><tr><th style="${th}">Tanggapan Orang Tua/Wali Murid</th></tr><tr><td style="border:1px solid #000; height:78px;"></td></tr></table>
            <div style="display:flex; justify-content:space-between; align-items:flex-end; text-align:center; font-size:11.5px;">
                <div style="width:30%;"><div style="height:17px;"></div><b>Orang Tua Murid</b><div style="height:62px;"></div><div>(..................................)</div><div>&nbsp;</div></div>
                <div style="width:30%;"><div style="height:17px;"></div><b>Kepala Sekolah</b><div style="height:62px;"></div><div style="font-weight:bold; text-decoration:underline;">${escapeHtml(kepsekNama)}</div><div>${kepsekNip && kepsekNip !== '-' ? 'NIP. ' + escapeHtml(kepsekNip) : '&nbsp;'}</div></div>
                <div style="width:36%;"><div style="min-height:17px; line-height:1.35;">${escapeHtml(kota)}, ${escapeHtml(tgl)}</div><b>Wali Kelas</b><div style="height:62px;"></div><div style="font-weight:bold; text-decoration:underline;">${escapeHtml(waliNama)}</div><div>${waliNip && waliNip !== '-' ? 'NIP. ' + escapeHtml(waliNip) : '&nbsp;'}</div></div>
            </div>
        </div></div>`;
    }

    // ---------- PDF format Panduan (2 halaman per murid) ----------
    function pdfRaporPanduan(doc, student, o) {
        const d = raporPanduanData(student, o.cid, o.semester, o.tapel, o.className);
        const tgl = formatTanggalIndo(o.tglStr).replace(/^[A-Za-z]+,\s*/, '');
        const head = { fillColor: [201, 201, 201], textColor: [0, 0, 0], fontStyle: 'bold', font: 'helvetica', fontSize: 8.5, halign: 'center', valign: 'middle', lineColor: [0, 0, 0], lineWidth: 0.25 };
        const sty = { font: 'helvetica', fontSize: 8, textColor: [0, 0, 0], cellPadding: 1.8, overflow: 'linebreak', lineColor: [0, 0, 0], lineWidth: 0.25, valign: 'top' };
        // Halaman 1: identitas + nilai
        doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(0, 0, 0);
        doc.text('LAPORAN HASIL BELAJAR', 105, 18, { align: 'center' });
        doc.setFontSize(8.5);
        const kiri = [['Nama Murid', student.StudentName], ['NISN', student.NISN || '-'], ['Sekolah', o.sekolah], ['Alamat', o.alamat]];
        const kanan = [['Kelas', o.className], ['Fase', d.fase], ['Semester', o.semester === 'ganjil' ? '1 (Ganjil)' : '2 (Genap)'], ['Tahun Ajaran', o.tapel]];
        kiri.forEach((r, i) => { const y = 27 + i * 4.8; doc.setFont('helvetica', 'bold'); doc.text(r[0], 15, y); doc.setFont('helvetica', 'normal'); doc.text(': ' + doc.splitTextToSize(String(r[1]), 68)[0], 38, y); });
        kanan.forEach((r, i) => { const y = 27 + i * 4.8; doc.setFont('helvetica', 'bold'); doc.text(r[0], 120, y); doc.setFont('helvetica', 'normal'); doc.text(': ' + String(r[1]), 143, y); });
        const body = [];
        let no = 0;
        const kol = d.tanpaAngka ? 3 : 4;
        d.kelompok.forEach(k => {
            if (k.judul) body.push([{ content: k.judul, colSpan: kol, styles: { fontStyle: 'bold' } }]);
            if (!k.list.length) body.push([{ content: 'Belum ada mata pelajaran pilihan yang dinilai.', colSpan: kol, styles: { fontStyle: 'italic' } }]);
            k.list.forEach((g, i) => {
                no++;
                const nilai = g.hasScore && g.finalScore !== null ? String(g.finalScore) : '-';
                const row = [k.judul ? (i + 1) + '.' : String(no), g.subject];
                if (!d.tanpaAngka) row.push({ content: nilai, styles: { fontStyle: 'bold', halign: 'center' } });
                row.push(g.capaian || '-');
                body.push(row);
            });
        });
        if (!body.length) body.push([{ content: 'Belum ada mata pelajaran atau nilai tercatat.', colSpan: kol, styles: { halign: 'center', fontStyle: 'italic' } }]);
        doc.autoTable({
            head: [d.tanpaAngka ? ['No.', 'Mata Pelajaran', 'Capaian Kompetensi'] : ['No.', 'Mata Pelajaran', 'Nilai Akhir', 'Capaian Kompetensi']],
            body, startY: 49, theme: 'grid', headStyles: head, styles: sty, rowPageBreak: 'avoid', showHead: 'everyPage',
            columnStyles: d.tanpaAngka ? { 0: { cellWidth: 11, halign: 'center' }, 1: { cellWidth: 52 }, 2: { cellWidth: 117 } }
                : { 0: { cellWidth: 11, halign: 'center' }, 1: { cellWidth: 46 }, 2: { cellWidth: 17 }, 3: { cellWidth: 106 } },
            margin: { left: 15, right: 15, top: 15, bottom: 15 }
        });
        // Halaman 2: kokurikuler sampai tanda tangan (selalu halaman baru)
        doc.addPage();
        doc.autoTable({ head: [['Kokurikuler']], body: [[d.kokuTeks]], startY: 18, theme: 'grid', headStyles: head, styles: Object.assign({}, sty, { cellPadding: 2.4 }), margin: { left: 15, right: 15 } });
        let y = doc.lastAutoTable.finalY + 5;
        doc.autoTable({
            head: [['No.', 'Ekstrakurikuler', 'Keterangan']],
            body: d.ekskul.length ? d.ekskul.map((e, i) => [String(i + 1), e.nama, e.ket]) : [['-', '-', '-']],
            startY: y, theme: 'grid', headStyles: head, styles: sty,
            columnStyles: { 0: { cellWidth: 11, halign: 'center' }, 1: { cellWidth: 46 }, 2: { cellWidth: 123 } }, margin: { left: 15, right: 15 }
        });
        y = doc.lastAutoTable.finalY + 5;
        const att = d.att, hr = v => att.hasRecords ? v + ' hari' : '. . . hari';
        doc.autoTable({
            head: [[{ content: 'Ketidakhadiran', colSpan: 2 }]], body: [['Sakit', hr(att.S)], ['Izin', hr(att.I)], ['Tanpa Keterangan', hr(att.A)]],
            startY: y, theme: 'grid', headStyles: head, styles: sty, columnStyles: { 0: { cellWidth: 40 }, 1: { cellWidth: 26, halign: 'right' } }, margin: { left: 15, right: 129 }
        });
        const yA = doc.lastAutoTable.finalY;
        doc.autoTable({ head: [['Catatan Wali Kelas']], body: [[d.notes.catatanWali || '']], startY: y, theme: 'grid', headStyles: head, styles: Object.assign({}, sty, { cellPadding: 2.4, minCellHeight: 19 }), margin: { left: 92, right: 15 } });
        y = Math.max(yA, doc.lastAutoTable.finalY) + 5;
        if (o.semester === 'genap') {
            doc.autoTable({ head: [['Keputusan']], body: [[`Berdasarkan pencapaian seluruh kompetensi, murid dinyatakan: ${d.notes.keputusan || keputusanBawaan(o.className) || 'NAIK KELAS'}`]], startY: y, theme: 'grid', headStyles: head, styles: Object.assign({}, sty, { cellPadding: 2.4 }), margin: { left: 15, right: 15 } });
            y = doc.lastAutoTable.finalY + 5;
        }
        doc.autoTable({ head: [['Tanggapan Orang Tua/Wali Murid']], body: [['']], startY: y, theme: 'grid', headStyles: head, styles: Object.assign({}, sty, { minCellHeight: 22 }), margin: { left: 15, right: 15 } });
        const sy = doc.lastAutoTable.finalY + 8;
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
        const baris = doc.splitTextToSize(`${o.kota}, ${tgl}`, 58);   // kota panjang turun ke atas, tidak menimpa 'Wali Kelas'
        doc.text(baris, 165, sy - (baris.length - 1) * 3.6, { align: 'center' });
        doc.setFont('helvetica', 'bold');
        [['Orang Tua Murid', 45], ['Kepala Sekolah', 105], ['Wali Kelas', 165]].forEach(([t, x]) => doc.text(t, x, sy + 5, { align: 'center' }));
        doc.setFont('helvetica', 'normal'); doc.text('(..................................)', 45, sy + 27, { align: 'center' });
        [[o.kepsekNama, o.kepsekNip, 105], [o.waliNama, o.waliNip, 165]].forEach(([nm, nip, x]) => {
            doc.setFont('helvetica', 'bold'); doc.text(String(nm), x, sy + 27, { align: 'center' });
            const w = doc.getTextWidth(String(nm)); doc.setLineWidth(0.2); doc.line(x - w / 2, sy + 27.8, x + w / 2, sy + 27.8);
            doc.setFont('helvetica', 'normal'); if (nip && nip !== '-') doc.text('NIP. ' + nip, x, sy + 31.5, { align: 'center' });
        });
    }

    function cetakRaporBrowser(lewatiCekPengaturan) {
        const cid = document.getElementById('rapor-kelas')?.value;
        if (!cid) return Swal.fire('Peringatan', 'Silakan pilih kelas terlebih dahulu.', 'warning');
        if (lewatiCekPengaturan !== true) return cekPengaturanRapor(() => cetakRaporBrowser(true));

        // Selalu buat ulang pratinjau agar yang dicetak adalah data terbaru
        // (termasuk nilai dari Pengolah Nilai).
        previewRaporSiswa();
        const container = document.getElementById('rapor-preview-container');
        const sheets = container ? [...container.querySelectorAll('.rapor-paper-sheet')] : [];
        if (sheets.length === 0) {
            return Swal.fire('Belum Ada Rapor', 'Rapor belum bisa ditampilkan. Pastikan kelas memiliki siswa, lalu klik "Tampilkan Pratinjau Rapor".', 'info');
        }

        // Cetak lewat halaman khusus (iframe tersembunyi) yang hanya berisi lembar rapor,
        // sehingga banner, menu, dan tombol aplikasi tidak ikut tercetak.
        // Margin kertas dibuat lewat thead/tfoot yang diulang di setiap halaman, dan
        // @page margin 0 agar tanggal/URL bawaan browser tidak ikut tercetak.
        const pages = sheets.map(sh => {
            const clone = sh.cloneNode(true);
            clone.querySelectorAll('.no-print').forEach(n => n.remove());
            return `<table class="pp"><thead><tr><td class="pp-top"></td></tr></thead>` +
                `<tbody><tr><td class="pp-body">${clone.innerHTML}</td></tr></tbody>` +
                `<tfoot><tr><td class="pp-bottom"></td></tr></tfoot></table>`;
        }).join('');

        const studentId = document.getElementById('rapor-siswa')?.value;
        const className = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid;
        const studentName = studentId && studentId !== 'ALL' ? (db.students.find(s => String(s.StudentID) === String(studentId))?.StudentName || '') : 'Semua Siswa';
        const docTitle = `Rapor ${studentName} - ${className}`.replace(/[\\/:*?"<>|]+/g, '-');

        const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${escapeHtml(docTitle)}</title><style>
            @page { size: A4 portrait; margin: 0; }
            html, body { margin: 0; padding: 0; background: #fff; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            body { font-family: 'Times New Roman', Times, serif; line-height: 1.35; }
            .pp { width: 100%; border-collapse: collapse; break-after: page; page-break-after: always; }
            .pp:last-child { break-after: auto; page-break-after: auto; }
            .pp > thead > tr > td, .pp > tbody > tr > td, .pp > tfoot > tr > td { border: none; padding: 0; }
            .pp-top { height: 12mm; }
            .pp-bottom { height: 12mm; }
            .pp > tbody > tr > td.pp-body { padding: 0 15mm; vertical-align: top; }
            table { page-break-inside: auto; }
            tr { page-break-inside: avoid; break-inside: avoid; }
            img { max-width: 100%; }
        </style></head><body>${pages}</body></html>`;

        const old = document.getElementById('rapor-print-frame');
        if (old) old.remove();
        const frame = document.createElement('iframe');
        frame.id = 'rapor-print-frame';
        frame.setAttribute('aria-hidden', 'true');
        frame.style.cssText = 'position:fixed; right:0; bottom:0; width:0; height:0; border:0; visibility:hidden;';
        document.body.appendChild(frame);
        const fdoc = frame.contentWindow.document;
        fdoc.open(); fdoc.write(html); fdoc.close();

        // Judul dokumen menjadi nama file default jika guru memilih "Simpan sebagai PDF"
        const prevTitle = document.title;
        document.title = docTitle;
        setTimeout(() => {
            try {
                frame.contentWindow.focus();
                frame.contentWindow.print();
            } catch (e) {
                // Cadangan: cetak halaman utama memakai aturan @media print
                window.print();
            } finally {
                document.title = prevTitle;
            }
        }, 300);
    }

    async function prosesCetakRaporSiswaPDF(lewatiCekPengaturan) {
        if (lewatiCekPengaturan !== true) return cekPengaturanRapor(() => prosesCetakRaporSiswaPDF(true));
        ensureTPBank();
        const cid = document.getElementById('rapor-kelas')?.value;
        const studentId = document.getElementById('rapor-siswa')?.value;
        const semester = document.getElementById('rapor-semester')?.value || 'genap';
        const tapel = document.getElementById('rapor-tapel')?.value.trim() || getActiveTapel();

        const fase = getFaseKelas(cid) || 'D';
        const kota = String(db.config.schoolCity || RAPOR_KOSONG).replace(/[\s,]+$/, '');   // tanpa koma ganda bila kota diisi dengan koma
        const tglStr = db.config.raporTanggal || tanggalHariIni();
        const sekolah = db.config.userSchool || RAPOR_KOSONG;
        const alamat = db.config.schoolAddress || RAPOR_KOSONG;
        const waliNama = db.config.userName || RAPOR_KOSONG;
        const waliNip = db.config.userNIP || '';
        const kepsekNama = db.config.headmasterName || RAPOR_KOSONG;
        const kepsekNip = db.config.headmasterNIP || '';

        const className = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid;
        const allStds = siswaKelas(cid, raporCtx().sem);

        let targetStudents = [];
        if (studentId === 'ALL') {
            targetStudents = allStds;
        } else {
            targetStudents = allStds.filter(s => String(s.StudentID) === String(studentId));
        }

        if (targetStudents.length === 0) {
            return Swal.fire('Error', 'Tidak ada siswa yang dipilih untuk dicetak rapornya.', 'error');
        }

        Swal.fire({
            title: 'Menyusun Dokumen Rapor PDF...',
            text: `Menyiapkan ${targetStudents.length} peserta didik (Standar Kertas A4 Resmi)...`,
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        try {
            await ensurePDF();
            const { jsPDF } = window.jspdf;
            // Standar kertas A4 Resmi: 210 x 297 mm
            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            const tglFormatted = formatTanggalIndo(tglStr).replace(/^[A-Za-z]+,\s*/, '');
            const isGenap = semester === 'genap';

            targetStudents.forEach((student, sIdx) => {
                if (sIdx > 0) doc.addPage();
                if (getFormatRapor() === 'panduan') { pdfRaporPanduan(doc, student, { cid, semester, tapel, className, kota, tglStr, sekolah, alamat, waliNama, waliNip, kepsekNama, kepsekNip }); return; }

                const nis = student.NIS || '-';
                const nisn = student.NISN || '-';
                const nisText = `${nis} / ${nisn}`;
                const semText = semester === 'ganjil' ? '1 (Ganjil)' : '2 (Genap)';

                // Helper Header Block Standar A4 (Margin: X=15, Width=180)
                function drawRaporHeaderBlock() {
                    doc.setFont('times', 'normal');
                    doc.setFontSize(8.5);
                    doc.setTextColor(0, 0, 0);

                    // Kolom Kiri
                    doc.text('Nama Peserta Didik', 15, 16);
                    doc.text(':', 48, 16);
                    doc.setFont('times', 'bold');
                    doc.text(student.StudentName, 50, 16);
                    doc.setFont('times', 'normal');

                    doc.text('NIS / NISN', 15, 21);
                    doc.text(':', 48, 21);
                    doc.text(nisText, 50, 21);

                    doc.text('Nama Sekolah', 15, 26);
                    doc.text(':', 48, 26);
                    doc.text(sekolah, 50, 26);

                    doc.text('Alamat Sekolah', 15, 31);
                    doc.text(':', 48, 31);
                    doc.text(alamat, 50, 31);

                    // Kolom Kanan
                    doc.text('Kelas / Rombel', 120, 16);
                    doc.text(':', 148, 16);
                    doc.text(className, 150, 16);

                    doc.text('Fase', 120, 21);
                    doc.text(':', 148, 21);
                    doc.text(fase, 150, 21);

                    doc.text('Semester', 120, 26);
                    doc.text(':', 148, 26);
                    doc.text(semText, 150, 26);

                    doc.text('Tahun Pelajaran', 120, 31);
                    doc.text(':', 148, 31);
                    doc.text(tapel, 150, 31);

                    // Garis Pemisah Tipis
                    doc.setDrawColor(0, 0, 0);
                    doc.setLineWidth(0.3);
                    doc.line(15, 34, 195, 34);
                }

                // ================= LEMBAR 1: CAPAIAN HASIL BELAJAR =================
                drawRaporHeaderBlock();

                // Judul
                doc.setFont('times', 'bold');
                doc.setFontSize(10.5);
                doc.text('LAPORAN HASIL BELAJAR', 105, 40, { align: 'center' });

                // Table Nilai
                const allGrades = getStudentAllGrades(cid, student.StudentID, semester, tapel);
                let tableBody = [];
                const catOrder = ['Mata Pelajaran Umum', 'Mata Pelajaran Pilihan', 'Muatan Lokal'];
                const catMap = {
                    'Mata Pelajaran Umum': allGrades.filter(g => g.category === 'Umum'),
                    'Mata Pelajaran Pilihan': allGrades.filter(g => g.category === 'Pilihan'),
                    'Muatan Lokal': allGrades.filter(g => g.category === 'Muatan Lokal')
                };

                let itemNo = 0;
                catOrder.forEach(cat => {
                    const list = catMap[cat];
                    if (list && list.length > 0) {
                        tableBody.push([
                            { content: cat, colSpan: 4, styles: { fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [0, 0, 0], halign: 'left', font: 'times', cellPadding: 1.8 } }
                        ]);
                        list.forEach((g) => {
                            itemNo++;
                            tableBody.push([
                                itemNo.toString(),
                                g.subject,
                                g.hasScore && g.finalScore !== null ? g.finalScore.toString() : '-',
                                g.capaian || '-'
                            ]);
                        });
                    }
                });

                if (tableBody.length === 0) {
                    tableBody.push([{ content: 'Belum ada data mata pelajaran atau nilai.', colSpan: 4, styles: { halign: 'center', fontStyle: 'italic' } }]);
                }

                doc.autoTable({
                    head: [['No', 'Mata Pelajaran', 'Nilai Akhir', 'Capaian Kompetensi']],
                    body: tableBody,
                    startY: 44,
                    theme: 'grid',
                    headStyles: {
                        fillColor: [240, 240, 240],
                        textColor: [0, 0, 0],
                        fontSize: 8,
                        fontStyle: 'bold',
                        font: 'times',
                        halign: 'center',
                        valign: 'middle',
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    styles: {
                        font: 'times',
                        fontSize: 7.5,
                        textColor: [0, 0, 0],
                        cellPadding: 1.8,
                        overflow: 'linebreak',
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    columnStyles: {
                        0: { cellWidth: 9, halign: 'center', valign: 'top' },
                        1: { cellWidth: 46, valign: 'top' },
                        2: { cellWidth: 17, halign: 'center', valign: 'top' },
                        3: { cellWidth: 108, valign: 'top' }
                    },
                    margin: { left: 15, right: 15 }
                });

                // ================= LEMBAR 2: KOKURIKULER, EKSKUL, PRESENSI, PENGESAHAN =================
                doc.addPage();
                drawRaporHeaderBlock();

                // 1. Box Kokurikuler
                const kokuSummary = getStudentKokuSummary(cid, student.StudentID, semester);
                doc.autoTable({
                    head: [['Kokurikuler']],
                    body: [[kokuSummary.text]],
                    startY: 38,
                    theme: 'grid',
                    headStyles: {
                        fillColor: [240, 240, 240],
                        textColor: [0, 0, 0],
                        fontSize: 8,
                        fontStyle: 'bold',
                        font: 'times',
                        halign: 'center',
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    styles: {
                        font: 'times',
                        fontSize: 7.5,
                        textColor: [0, 0, 0],
                        cellPadding: 2.2,
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    margin: { left: 15, right: 15 }
                });

                // 2. Table Ekstrakurikuler
                let nextY = doc.lastAutoTable.finalY + 4;
                const ekskulList = getStudentEkskulSummary(student.StudentID, semester, tapel);
                let ekskulBody = [];
                if (ekskulList.length > 0) {
                    ekskulList.forEach((e, idx) => {
                        ekskulBody.push([
                            (idx + 1).toString(),
                            e.NamaEkskul,
                            e.Predikat || '-',
                            e.Keterangan || '-'
                        ]);
                    });
                } else {
                    ekskulBody.push([{ content: 'Tidak mengikuti kegiatan ekstrakurikuler / Belum ada data', colSpan: 4, styles: { halign: 'center', fontStyle: 'italic' } }]);
                }

                doc.autoTable({
                    head: [['No', 'Kegiatan Ekstrakurikuler', 'Predikat', 'Keterangan']],
                    body: ekskulBody,
                    startY: nextY,
                    theme: 'grid',
                    headStyles: {
                        fillColor: [240, 240, 240],
                        textColor: [0, 0, 0],
                        fontSize: 8,
                        fontStyle: 'bold',
                        font: 'times',
                        halign: 'center',
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    styles: {
                        font: 'times',
                        fontSize: 7.5,
                        textColor: [0, 0, 0],
                        cellPadding: 1.8,
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    columnStyles: {
                        0: { cellWidth: 9, halign: 'center' },
                        1: { cellWidth: 46, halign: 'left' },
                        2: { cellWidth: 22, halign: 'center' },
                        3: { cellWidth: 103, halign: 'left' }
                    },
                    margin: { left: 15, right: 15 }
                });

                // 3. Side-by-side Ketidakhadiran & Catatan Wali Kelas
                nextY = doc.lastAutoTable.finalY + 4;
                const att = getStudentAttendanceSummary(cid, student.StudentID, semester, tapel);
                const notes = getStudentRaporNotes(student.StudentID, semester, tapel, className);

                // Tabel Ketidakhadiran (Kiri: X=15, width=65)
                doc.autoTable({
                    head: [[{ content: 'Ketidakhadiran', colSpan: 2, styles: { halign: 'center', fontStyle: 'bold' } }]],
                    body: [
                        ['Sakit', `: ${att.hasRecords ? att.S + ' hari' : '-'}`],
                        ['Izin', `: ${att.hasRecords ? att.I + ' hari' : '-'}`],
                        ['Tanpa Keterangan', `: ${att.hasRecords ? att.A + ' hari' : '-'}`]
                    ],
                    startY: nextY,
                    theme: 'grid',
                    headStyles: {
                        fillColor: [240, 240, 240],
                        textColor: [0, 0, 0],
                        fontSize: 8,
                        font: 'times',
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    styles: {
                        font: 'times',
                        fontSize: 7.5,
                        textColor: [0, 0, 0],
                        cellPadding: 1.6,
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    columnStyles: {
                        0: { cellWidth: 35 },
                        1: { cellWidth: 30 }
                    },
                    margin: { left: 15, right: 130 }
                });

                const attFinalY = doc.lastAutoTable.finalY;

                // Box Catatan Wali Kelas (Kanan: X=84, width=111)
                doc.autoTable({
                    head: [['Catatan Wali Kelas']],
                    body: [[notes.catatanWali]],
                    startY: nextY,
                    theme: 'grid',
                    headStyles: {
                        fillColor: [240, 240, 240],
                        textColor: [0, 0, 0],
                        fontSize: 8,
                        fontStyle: 'bold',
                        font: 'times',
                        halign: 'center',
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    styles: {
                        font: 'times',
                        fontSize: 7.5,
                        textColor: [0, 0, 0],
                        cellPadding: 2,
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25,
                        minCellHeight: 18
                    },
                    margin: { left: 84, right: 15 }
                });

                const catatanFinalY = doc.lastAutoTable.finalY;
                nextY = Math.max(attFinalY, catatanFinalY) + 4;

                // 4. Box Keputusan Kenaikan (HANYA DITAMPILKAN PADA SEMESTER GENAP!)
                if (isGenap) {
                    const keputusanContent = `Berdasarkan pencapaian seluruh tujuan pembelajaran, Peserta Didik ditetapkan: ${notes.keputusan || 'NAIK KELAS'}`;
                    doc.autoTable({
                        head: [['Keputusan Kenaikan / Kelulusan']],
                        body: [[keputusanContent]],
                        startY: nextY,
                        theme: 'grid',
                        headStyles: {
                            fillColor: [240, 240, 240],
                            textColor: [0, 0, 0],
                            fontSize: 8,
                            fontStyle: 'bold',
                            font: 'times',
                            halign: 'center',
                            lineColor: [0, 0, 0],
                            lineWidth: 0.25
                        },
                        styles: {
                            font: 'times',
                            fontSize: 7.5,
                            textColor: [0, 0, 0],
                            cellPadding: 2,
                            lineColor: [0, 0, 0],
                            lineWidth: 0.25
                        },
                        margin: { left: 15, right: 15 }
                    });
                    nextY = doc.lastAutoTable.finalY + 4;
                }

                // 5. Box Tanggapan Orang Tua/Wali Murid
                doc.autoTable({
                    head: [['Tanggapan Orang Tua / Wali Murid']],
                    body: [['\n\n']],
                    startY: nextY,
                    theme: 'grid',
                    headStyles: {
                        fillColor: [240, 240, 240],
                        textColor: [0, 0, 0],
                        fontSize: 8,
                        fontStyle: 'bold',
                        font: 'times',
                        halign: 'center',
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25
                    },
                    styles: {
                        font: 'times',
                        fontSize: 7.5,
                        lineColor: [0, 0, 0],
                        lineWidth: 0.25,
                        minCellHeight: 12
                    },
                    margin: { left: 15, right: 15 }
                });

                // 6. Signatures (3 Pihak)
                const sigY = doc.lastAutoTable.finalY + 6;
                doc.setFont('times', 'normal');
                doc.setFontSize(8);

                // Baris 1 Kanan: Titimangsa & Wali Kelas (Kolom Kanan x=155)
                const barisTgl = doc.splitTextToSize(`${kota}, ${tglFormatted}`, 70);
                doc.text(barisTgl, 155, sigY - (barisTgl.length - 1) * 3.4, { align: 'center' });
                doc.text('Wali Kelas,', 155, sigY + 4, { align: 'center' });
                doc.setFont('times', 'bold');
                doc.text(waliNama, 155, sigY + 18, { align: 'center' });
                doc.setFont('times', 'normal');
                doc.setFontSize(7.5);
                if (waliNip && waliNip !== '-') doc.text(`NIP. ${waliNip}`, 155, sigY + 22, { align: 'center' });

                // Baris 1 Kiri: Orang Tua / Wali (Kolom Kiri x=55, Sejajar dengan Wali Kelas)
                doc.setFontSize(8);
                doc.text('Orang Tua / Wali Murid,', 55, sigY + 4, { align: 'center' });
                doc.text('..................................................', 55, sigY + 18, { align: 'center' });

                // Baris 2 Tengah: Kepala Sekolah (Tengah Bawah x=105, Rata Tengah)
                doc.setFontSize(8);
                doc.text('Mengetahui,', 105, sigY + 28, { align: 'center' });
                doc.text(`Kepala ${sekolah}`, 105, sigY + 32, { align: 'center' });
                doc.setFont('times', 'bold');
                doc.text(kepsekNama, 105, sigY + 46, { align: 'center' });
                doc.setFont('times', 'normal');
                doc.setFontSize(7.5);
                if (kepsekNip && kepsekNip !== '-') doc.text(`NIP. ${kepsekNip}`, 105, sigY + 50, { align: 'center' });
            });

            const fileName = targetStudents.length === 1 
                ? `Rapor_A4_${targetStudents[0].StudentName.replace(/[^a-zA-Z0-9_-]/g, '_')}_Semester_${semester}.pdf`
                : `Rapor_A4_Kelas_${className.replace(/[^a-zA-Z0-9_-]/g, '_')}_Semester_${semester}.pdf`;

            doc.save(fileName);
            Swal.fire({
                icon: 'success',
                title: 'Rapor Berhasil Diunduh!',
                text: `Dokumen resmi Laporan Hasil Belajar (${targetStudents.length} siswa) berhasil disimpan dalam ukuran A4.`,
                timer: 2000,
                showConfirmButton: false
            });
        } catch (err) {
            console.error("Gagal membuat PDF Rapor:", err);
            Swal.fire('Error', 'Terjadi kesalahan saat menyusun dokumen PDF: ' + err.message, 'error');
        }
    }

    // --- Nilai Ekstrakurikuler Siswa (Terhubung ke Rapor) ---
    // =====================================================================
    // NILAI EKSTRAKURIKULER — satu kegiatan per layar, semua siswa kelas di daftar ke bawah.
    // Struktur data TIDAK berubah: db.ekskul berisi satu baris per siswa per kegiatan
    // { EkskulID, ClassID, StudentID, StudentName, Semester, TahunPelajaran, NamaEkskul, Predikat, Keterangan }.
    // =====================================================================
    const EKSKUL_PRED = [
        { k: 'Sangat Baik', s: 'SB', cls: 'st-H' }, { k: 'Baik', s: 'B', cls: 'st-S' },
        { k: 'Cukup', s: 'C', cls: 'st-I' }, { k: 'Kurang', s: 'K', cls: 'st-A' }
    ];
    const EKSKUL_PRESET = ['Pramuka', 'PMR (Palang Merah Remaja)', 'Paskibra', 'Seni Tari', 'Futsal', 'Bola Basket', 'Bulutangkis', 'Rohis / Keagamaan',
        'Drumband / Marching Band', 'Pencak Silat / Bela Diri', 'English Club', 'Sains Club / KIR', 'Paduan Suara / Seni Musik', 'Seni Rupa / Menggambar', 'Jurnalistik', 'Robotik / Komputer'];
    function ekskulNarasi(pred, kegiatan) {
        return ({
            'Sangat Baik': `Sangat aktif dan menunjukkan kepemimpinan yang baik dalam kegiatan ${kegiatan}.`,
            'Baik': `Aktif dan rutin mengikuti kegiatan ${kegiatan} dengan baik.`,
            'Cukup': `Cukup aktif mengikuti kegiatan ${kegiatan}, perlu meningkatkan kehadiran dan keaktifan.`,
            'Kurang': `Perlu bimbingan dan motivasi agar lebih aktif dalam kegiatan ${kegiatan}.`
        })[pred] || '';
    }
    let ekskulKegiatan = '', ekskulTambahan = [], ekskulFormLain = false, ekskulCatatanBuka = {}, ekskulCari = '';

    function switchEkskulTab(tab) {
        const r = tab === 'riwayat';
        document.getElementById('ekskul-subview-input').style.display = r ? 'none' : '';
        document.getElementById('ekskul-subview-riwayat').style.display = r ? 'block' : 'none';
        document.getElementById('btn-tab-ekskul-input').classList.toggle('active', !r);
        document.getElementById('btn-tab-ekskul-riwayat').classList.toggle('active', r);
        if (r) {
            const k = document.getElementById('ekskul-riwayat-kelas'), s = document.getElementById('ekskul-riwayat-semester');
            if (k) k.value = document.getElementById('ekskul-kelas').value;
            if (s) s.value = document.getElementById('ekskul-semester').value;
            renderEkskulHistory();
        } else renderEkskulInput();
    }
    function loadEkskulData() {
        populateClassSelects();
        const el = document.getElementById('ekskul-semester');
        if (el && !el.dataset.userSet) el.value = semesterDariTanggal(agTglHariIni());
        const tp = document.getElementById('ekskul-tp-label'); if (tp) tp.textContent = 'TP ' + getActiveTapel();
        const dl = document.getElementById('list-ekskul-preset'); if (dl && !dl.options.length) dl.innerHTML = EKSKUL_PRESET.map(p => `<option value="${escapeHtml(p)}">`).join('');
        renderEkskulInput();
    }
    function onEkskulClassChange() { ekskulCatatanBuka = {}; renderEkskulInput(); }
    function ekskulCtx() { return { cid: document.getElementById('ekskul-kelas')?.value, sem: document.getElementById('ekskul-semester')?.value || 'ganjil', tapel: getActiveTapel() }; }
    function ekskulSama(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }
    function ekskulRec(ctx) {
        if (!db.ekskul) db.ekskul = [];
        return db.ekskul.filter(e => String(e.ClassID) === String(ctx.cid) && String(e.Semester).toLowerCase() === ctx.sem &&
            (!e.TahunPelajaran || String(e.TahunPelajaran).trim() === ctx.tapel));
    }

    function renderEkskulInput() {
        const box = document.getElementById('ekskul-subview-input'); if (!box) return;
        const ctx = ekskulCtx(), tp = document.getElementById('ekskul-tp-label'); if (tp) tp.textContent = 'TP ' + ctx.tapel;
        if (!ctx.cid) { box.innerHTML = '<div class="card-custom"><div class="card-body"><div class="alert alert-secondary text-center mb-0">Pilih kelas terlebih dahulu.</div></div></div>'; return; }
        const stds = siswaKelas(ctx.cid, ctx.sem, ctx.tapel);
        if (!stds.length) { box.innerHTML = '<div class="card-custom"><div class="card-body"><div class="alert alert-secondary text-center mb-0">Belum ada siswa di kelas ini. Tambahkan siswa di menu Manajemen Kelas.</div></div></div>'; return; }
        const recs = ekskulRec(ctx);
        const nama = [];
        recs.forEach(e => { if (e.NamaEkskul && !nama.some(n => ekskulSama(n, e.NamaEkskul))) nama.push(e.NamaEkskul); });
        ekskulTambahan.forEach(n => { if (!nama.some(x => ekskulSama(x, n))) nama.push(n); });
        const jumlah = n => new Set(recs.filter(e => ekskulSama(e.NamaEkskul, n)).map(e => String(e.StudentID))).size;
        if (!nama.some(n => ekskulSama(n, ekskulKegiatan))) ekskulKegiatan = nama.slice().sort((a, b) => jumlah(b) - jumlah(a))[0] || '';
        const kg = ekskulKegiatan;

        let html = '<div class="card-custom"><div class="card-body ag-panel">';
        html += `<div class="ag-steptitle">Kegiatan</div><div class="ag-chips">`;
        nama.forEach(n => {
            const on = ekskulSama(n, kg);
            html += `<button type="button" class="ag-chip${on ? ' on' : ''}" aria-pressed="${on}" onclick="ekskulPilihKegiatan(this.dataset.k)" data-k="${escapeHtml(n)}">${escapeHtml(n)} <small>${jumlah(n)} siswa</small></button>`;
        });
        html += `<button type="button" class="ag-chip ag-chip-new" onclick="ekskulToggleLain()" aria-expanded="${ekskulFormLain || !nama.length}"><i class="bi bi-plus-lg"></i> ${nama.length ? 'Kegiatan lain' : 'Pilih kegiatan'}</button></div>`;
        if (ekskulFormLain || !nama.length) {
            html += `<div class="ag-newform">
                <div class="ag-newform-title">${nama.length ? 'Tambah kegiatan' : 'Belum ada kegiatan ekstrakurikuler di kelas ini untuk semester ini. Pilih atau ketik nama kegiatan:'}</div>
                <div class="ag-chips">${EKSKUL_PRESET.filter(p => !nama.some(n => ekskulSama(n, p))).slice(0, 8).map(p => `<button type="button" class="ag-chip" onclick="ekskulTambahKegiatan(this.dataset.k)" data-k="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join('')}</div>
                <label class="ag-grow">Nama kegiatan lain<input type="text" id="ekskul-nama-baru" list="list-ekskul-preset" placeholder="Contoh: Pramuka" onkeydown="if(event.key==='Enter'){event.preventDefault();ekskulTambahKegiatan(this.value);}"></label>
                <button type="button" class="ag-btn ag-btn-primary" onclick="ekskulTambahKegiatan(document.getElementById('ekskul-nama-baru').value)">Tambah</button>
                ${nama.length ? '<button type="button" class="ag-btn" onclick="ekskulToggleLain()">Batal</button>' : ''}
            </div>`;
        }
        if (kg) {
            const predOf = sid => { const r = recs.find(e => String(e.StudentID) === String(sid) && ekskulSama(e.NamaEkskul, kg)); return r ? r : null; };
            const hit = { ikut: 0, 'Sangat Baik': 0, Baik: 0, Cukup: 0, Kurang: 0 };
            stds.forEach(s => { const r = predOf(s.StudentID); if (r) { hit.ikut++; if (hit[r.Predikat] !== undefined) hit[r.Predikat]++; } });
            html += `<div class="ag-sum5">
                <div class="ag-sumbox"><b>${hit.ikut} / ${stds.length}</b><span>Siswa ikut</span></div>
                ${EKSKUL_PRED.map(p => `<div class="ag-sumbox ${p.cls}"><b>${hit[p.k]}</b><span>${p.k}</span></div>`).join('')}
            </div>
            <div class="ag-toolbar">
                <label class="ag-search"><i class="bi bi-search"></i><span class="visually-hidden">Cari nama siswa</span>
                    <input type="search" placeholder="Cari nama siswa" value="${escapeHtml(ekskulCari)}" oninput="ekskulCari=this.value; agSaringNama('ekskul-list', this.value)"></label>
                <button type="button" class="ag-btn ag-btn-outline-info" onclick="ekskulSemuaIkut()" title="Siswa yang belum ikut ditandai ikut dengan predikat Baik"><i class="bi bi-people"></i> Semua siswa ikut: Baik</button>
                <span class="ag-saved"><i class="bi bi-check2-circle"></i> Tersimpan otomatis</span>
            </div>
            <div class="ag-list" role="list" id="ekskul-list">`;
            const q = ekskulCari.trim().toLowerCase();
            stds.forEach((s, i) => {
                const r = predOf(s.StudentID), v = r ? r.Predikat : '-', sid = escapeHtml(s.StudentID);
                const tampil = !q || String(s.StudentName).toLowerCase().includes(q);
                html += `<div class="ag-row ag-row-col${r ? '' : ' ag-row-off'}" role="listitem" data-nama="${escapeHtml(String(s.StudentName).toLowerCase())}"${tampil ? '' : ' hidden'}>
                    <div class="ag-row-main">
                        <span class="ag-no">${i + 1}</span>
                        <span class="ag-name">${escapeHtml(s.StudentName)}</span>
                        <div class="ag-seg ag-seg5" role="group" aria-label="Predikat ${escapeHtml(s.StudentName)}">
                            <button type="button" class="ag-st ag-st-off${v === '-' ? ' on' : ''}" aria-pressed="${v === '-'}" data-ek-btn="${sid}--" onclick="ekskulSetPred('${sid}','-')"><span class="ag-st-full">Tidak ikut</span><span class="ag-st-short">Tidak</span></button>
                            ${EKSKUL_PRED.map(p => `<button type="button" class="ag-st ${p.cls}${v === p.k ? ' on' : ''}" aria-pressed="${v === p.k}" aria-label="${p.k}" data-ek-btn="${sid}-${p.s}" onclick="ekskulSetPred('${sid}','${p.k}')"><span class="ag-st-full">${p.k}</span><span class="ag-st-short">${p.s}</span></button>`).join('')}
                        </div>
                    </div>`;
                if (r) {
                    html += ekskulCatatanBuka[s.StudentID]
                        ? `<div class="ag-note"><textarea rows="2" aria-label="Keterangan ${escapeHtml(s.StudentName)}" onchange="ekskulSetCatatan('${sid}', this.value)">${escapeHtml(r.Keterangan || '')}</textarea>
                            <button type="button" class="ag-linkbtn" onclick="ekskulCatatanBuka['${sid}']=false; renderEkskulInput()">Selesai</button></div>`
                        : `<div class="ag-note"><span>${escapeHtml(r.Keterangan || 'Belum ada keterangan.')}</span>
                            <button type="button" class="ag-linkbtn" onclick="ekskulCatatanBuka['${sid}']=true; renderEkskulInput()">Ubah keterangan</button></div>`;
                }
                html += '</div>';
            });
            html += '</div>';
        }
        box.innerHTML = html + '</div></div>';
    }
    function agSaringNama(listId, q) {
        q = String(q || '').trim().toLowerCase();
        document.querySelectorAll('#' + listId + ' [data-nama]').forEach(r => { r.hidden = !!q && !r.dataset.nama.includes(q); });
    }
    function ekskulPilihKegiatan(n) { ekskulKegiatan = n; ekskulFormLain = false; ekskulCatatanBuka = {}; renderEkskulInput(); }
    function ekskulToggleLain() { ekskulFormLain = !ekskulFormLain; renderEkskulInput(); if (ekskulFormLain) document.getElementById('ekskul-nama-baru')?.focus(); }
    function ekskulTambahKegiatan(n) {
        n = String(n || '').trim(); if (!n) return Swal.fire('Nama kegiatan kosong', 'Ketik atau pilih nama kegiatan ekstrakurikuler.', 'warning');
        if (!ekskulTambahan.some(x => ekskulSama(x, n))) ekskulTambahan.push(n);
        ekskulKegiatan = n; ekskulFormLain = false; renderEkskulInput();
    }
    function ekskulSetPred(sid, pred) {
        const ctx = ekskulCtx(), kg = ekskulKegiatan; if (!ctx.cid || !kg) return;
        const fokus = document.activeElement?.dataset?.ekBtn;
        const recs = ekskulRec(ctx).filter(e => String(e.StudentID) === String(sid) && ekskulSama(e.NamaEkskul, kg));
        if (pred === '-') {
            const ids = new Set(recs.map(e => e.EkskulID));
            db.ekskul = db.ekskul.filter(e => !ids.has(e.EkskulID));
            delete ekskulCatatanBuka[sid];
        } else if (recs.length) {
            const r = recs[0];
            const auto = !r.Keterangan || EKSKUL_PRED.some(p => r.Keterangan === ekskulNarasi(p.k, r.NamaEkskul));
            r.Predikat = pred; if (auto) r.Keterangan = ekskulNarasi(pred, r.NamaEkskul);
            r.TahunPelajaran = r.TahunPelajaran || ctx.tapel;
        } else {
            const s = db.students.find(x => String(x.StudentID) === String(sid));
            db.ekskul.push({
                EkskulID: 'eks_' + Date.now() + '_' + Math.floor(Math.random() * 1000), ClassID: ctx.cid, StudentID: sid, StudentName: s ? s.StudentName : '-',
                Semester: ctx.sem, TahunPelajaran: ctx.tapel, NamaEkskul: kg, Predikat: pred, Keterangan: ekskulNarasi(pred, kg)
            });
        }
        syncDB(); renderEkskulInput();
        const kode = pred === '-' ? '-' : (EKSKUL_PRED.find(p => p.k === pred) || {}).s;
        if (fokus) document.querySelector(`[data-ek-btn="${CSS.escape(sid + '-' + kode)}"]`)?.focus({ preventScroll: true });
    }
    function ekskulSetCatatan(sid, teks) {
        const ctx = ekskulCtx();
        const r = ekskulRec(ctx).find(e => String(e.StudentID) === String(sid) && ekskulSama(e.NamaEkskul, ekskulKegiatan)); if (!r) return;
        r.Keterangan = String(teks).trim(); syncDB();
    }
    function ekskulSemuaIkut() {
        const ctx = ekskulCtx(), kg = ekskulKegiatan; if (!ctx.cid || !kg) return;
        const sudah = new Set(ekskulRec(ctx).filter(e => ekskulSama(e.NamaEkskul, kg)).map(e => String(e.StudentID)));
        const baru = siswaKelas(ctx.cid, ctx.sem, ctx.tapel).filter(s => !sudah.has(String(s.StudentID)));
        if (!baru.length) return Swal.fire({ icon: 'info', title: 'Semua siswa sudah ikut', timer: 1500, showConfirmButton: false });
        baru.forEach((s, i) => db.ekskul.push({
            EkskulID: 'eks_' + Date.now() + '_' + i, ClassID: ctx.cid, StudentID: s.StudentID, StudentName: s.StudentName,
            Semester: ctx.sem, TahunPelajaran: ctx.tapel, NamaEkskul: kg, Predikat: 'Baik', Keterangan: ekskulNarasi('Baik', kg)
        }));
        syncDB(); renderEkskulInput();
        Swal.fire({ icon: 'success', title: `${baru.length} siswa ditandai ikut (Baik)`, text: 'Ubah predikat siswa yang berbeda dengan mengetuk tombolnya.', timer: 2200, showConfirmButton: false });
    }

    function renderEkskulHistory() {
        const tbody = document.getElementById('ekskul-history-tbody');
        if (!tbody) return;
        const filterClass = document.getElementById('ekskul-riwayat-kelas')?.value;
        const filterSem = document.getElementById('ekskul-riwayat-semester')?.value;
        if (!db.ekskul) db.ekskul = [];
        let filtered = db.ekskul;
        if (filterClass && filterClass !== 'All') filtered = filtered.filter(e => String(e.ClassID) === String(filterClass));
        if (filterSem) filtered = filtered.filter(e => String(e.Semester) === String(filterSem));
        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted"><i class="bi bi-info-circle me-1"></i>Belum ada data nilai ekstrakurikuler tercatat.</td></tr>';
            return;
        }
        let html = '';
        filtered.forEach((e, idx) => {
            const className = db.classes.find(c => String(c.ClassID) === String(e.ClassID))?.ClassName || '-';
            let badgeClass = 'bg-primary';
            if (e.Predikat === 'Sangat Baik') badgeClass = 'bg-success';
            else if (e.Predikat === 'Cukup') badgeClass = 'bg-warning text-dark';
            else if (e.Predikat === 'Kurang') badgeClass = 'bg-danger';
            html += `<tr>
                <td class="text-center fw-bold">${idx + 1}</td>
                <td class="fw-bold" style="color: var(--navy-deep);">${escapeHtml(e.StudentName)}</td>
                <td>${escapeHtml(className)}</td>
                <td class="fw-semibold text-primary"><i class="bi bi-trophy me-1 text-warning"></i>${escapeHtml(e.NamaEkskul)}</td>
                <td class="text-center"><span class="badge ${badgeClass} px-2 py-1">${escapeHtml(e.Predikat)}</span></td>
                <td class="small text-muted">${escapeHtml(e.Keterangan || '-')}</td>
                <td class="text-center text-nowrap">
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editEkskul('${e.EkskulID}')" title="Buka di Input per Kegiatan" aria-label="Ubah"><i class="bi bi-pencil-square"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteEkskul('${e.EkskulID}')" title="Hapus" aria-label="Hapus"><i class="bi bi-trash"></i></button>
                </td>
            </tr>`;
        });
        tbody.innerHTML = html;
    }
    // Ubah dari riwayat: buka kegiatan & kelas yang sama di tampilan input
    function editEkskul(id) {
        const item = (db.ekskul || []).find(e => String(e.EkskulID) === String(id)); if (!item) return;
        document.getElementById('ekskul-kelas').value = item.ClassID;
        const sem = document.getElementById('ekskul-semester'); sem.value = String(item.Semester || 'ganjil').toLowerCase(); sem.dataset.userSet = '1';
        ekskulKegiatan = item.NamaEkskul; ekskulCatatanBuka = {}; ekskulCari = '';
        if (item.TahunPelajaran && String(item.TahunPelajaran).trim() !== getActiveTapel()) {
            Swal.fire('Beda Tahun Pelajaran', `Data ini milik TP ${item.TahunPelajaran}. Ganti TP di bagian atas untuk mengubahnya.`, 'info'); return;
        }
        switchEkskulTab('input');
        document.querySelector(`#ekskul-list [data-ek-btn^="${CSS.escape(String(item.StudentID))}-"]`)?.scrollIntoView({ block: 'center' });
    }
    function deleteEkskul(id) {
        Swal.fire({ title: 'Hapus Nilai Ekskul?', text: 'Data nilai ekstrakurikuler ini akan dihapus permanen.', icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33', confirmButtonText: 'Ya, Hapus', cancelButtonText: 'Batal' })
            .then(res => {
                if (!res.isConfirmed) return;
                db.ekskul = (db.ekskul || []).filter(e => String(e.EkskulID) !== String(id));
                syncDB(); renderEkskulHistory();
                Swal.fire('Terhapus!', 'Data nilai ekskul telah dihapus.', 'success');
            });
    }

    // --- Kokurikuler (Pemisahan Tab Input Nilai & Riwayat Nilai) ---
    // =====================================================================
    // NILAI KOKURIKULER — ① data projek, ② predikat tiap siswa (tersimpan otomatis).
    // Struktur data TIDAK berubah: db.koku { RecordID, ClassID, Tanggal, Jenis, Projek, Deskripsi,
    // Dimensi: JSON[nama dimensi], KokuData: JSON{ StudentID: { Kategori, Narasi } } }.
    // =====================================================================
    const KOKU_DIMENSI = ['Keimanan & Ketakwaan', 'Kewargaan', 'Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Kemandirian', 'Kesehatan', 'Komunikasi'];
    const KOKU_PRED = [{ k: 'Sangat Baik', s: 'SB', cls: 'st-H' }, { k: 'Baik', s: 'B', cls: 'st-S' }, { k: 'Cukup', s: 'C', cls: 'st-I' }, { k: 'Kurang', s: 'K', cls: 'st-A' }];
    let kokuPilih = null;          // RecordID projek yang sedang dinilai, atau 'baru'
    let kokuDraft = null;          // isian projek baru yang belum disimpan

    function switchKokuTab(tab) {
        const r = tab === 'riwayat';
        document.getElementById('koku-subview-input').style.display = r ? 'none' : '';
        document.getElementById('koku-subview-riwayat').style.display = r ? 'block' : 'none';
        document.getElementById('btn-tab-koku-input').classList.toggle('active', !r);
        document.getElementById('btn-tab-koku-riwayat').classList.toggle('active', r);
        if (r) {
            const rs = document.getElementById('koku-riwayat-kelas'), cid = document.getElementById('koku-kelas').value;
            if (rs && cid) rs.value = cid;
            loadKokuHistory();
        } else renderKokuInput();
    }
    function onKokuClassChange() {
        const val = document.getElementById('koku-kelas').value, rs = document.getElementById('koku-riwayat-kelas');
        if (rs) rs.value = val;
        kokuPilih = null; kokuDraft = null;
        renderKokuInput(); loadKokuHistory();
    }
    function onKokuRiwayatClassChange() {
        const val = document.getElementById('koku-riwayat-kelas').value, inp = document.getElementById('koku-kelas');
        if (inp) inp.value = val;
        kokuPilih = null; kokuDraft = null;
        loadKokuHistory();
    }
    function renderKokuDimensi() { renderKokuInput(); }   // nama lama, dipanggil saat membuka menu

    // Projek kelas ini di TP aktif (projek tanpa tanggal ikut ditampilkan), terbaru dulu
    function kokuProjekKelas(cid) {
        const tp = getActiveTapel();
        return (db.koku || []).filter(k => String(k.ClassID) === String(cid) && (!k.Tanggal || inferTapelFromDates([k.Tanggal]) === tp))
            .slice().sort((a, b) => String(b.Tanggal || '').localeCompare(String(a.Tanggal || '')));
    }
    function kokuDims(rec) { try { const d = JSON.parse(rec.Dimensi || '[]'); return Array.isArray(d) ? d : []; } catch (e) { return []; } }
    function kokuData(rec) { try { return JSON.parse(rec.KokuData || '{}') || {}; } catch (e) { return {}; } }
    // Narasi sama seperti versi sebelumnya (disimpan dengan <strong>, rapor membuang tag-nya)
    function kokuNarasi(nama, rec, cat) {
        const dims = kokuDims(rec);
        const dimStr = dims.length > 1 ? dims.slice(0, -1).join(', ') + ' dan ' + dims.slice(-1) : (dims[0] || 'pelajar');
        const saran = cat === 'Sangat Baik' ? 'Terus pertahankan inisiatif dan kepemimpinan ini.' : cat === 'Baik' ? 'Kembangkan terus potensi dan keaktifan ini.' : cat === 'Cukup' ? 'Perlu ditingkatkan fokus dan konsistensi belajarnya.' : 'Sangat disarankan lebih aktif bertanya dan berkolaborasi.';
        return `Ananda <strong>${escapeHtml(nama)}</strong> menunjukkan profil <strong>${escapeHtml(dimStr)}</strong> yang <strong>${cat.toLowerCase()}</strong> dalam kegiatan ${escapeHtml(rec.Projek || '')}.${rec.Deskripsi ? ' ' + escapeHtml(rec.Deskripsi) : ''} ${saran}`;
    }

    function renderKokuInput() {
        const box = document.getElementById('koku-subview-input'); if (!box) return;
        const cid = document.getElementById('koku-kelas')?.value;
        if (!cid) { box.innerHTML = '<div class="card-custom"><div class="card-body"><div class="alert alert-secondary text-center mb-0">Pilih kelas terlebih dahulu.</div></div></div>'; return; }
        const stds = siswaKelas(cid);
        if (!stds.length) { box.innerHTML = '<div class="card-custom"><div class="card-body"><div class="alert alert-secondary text-center mb-0">Belum ada siswa di kelas ini. Tambahkan siswa di menu Manajemen Kelas.</div></div></div>'; return; }
        const projs = kokuProjekKelas(cid);
        if (kokuPilih !== 'baru' && !projs.some(p => p.RecordID === kokuPilih)) kokuPilih = projs.length ? projs[0].RecordID : 'baru';
        if (kokuPilih === 'baru' && !kokuDraft) kokuDraft = { Projek: '', Tanggal: agTglHariIni(), Jenis: 'LintasMapel', Deskripsi: '', dims: [] };
        const rec = kokuPilih === 'baru' ? null : projs.find(p => p.RecordID === kokuPilih);

        let html = `<div class="card-custom"><div class="card-body ag-panel">
            <div class="ag-steptitle">Projek tahun pelajaran ini</div><div class="ag-pgrid">`;
        projs.forEach(p => {
            const n = Object.values(kokuData(p)).filter(v => v && v.Kategori).length, on = p.RecordID === kokuPilih;
            html += `<button type="button" class="ag-pcard${on ? ' on' : ''}" aria-pressed="${on}" onclick="kokuPilihProjek('${escapeHtml(p.RecordID)}')">
                <small>${escapeHtml(p.Tanggal ? agTglPendek(p.Tanggal) : 'Tanpa tanggal')} · ${p.Jenis === '7KAIH' ? '7KAIH' : 'Lintas Mapel'}</small>
                <b>${escapeHtml(p.Projek || 'Tanpa nama')}</b>
                <span class="${n >= stds.length ? 't-H' : 't-I'}">${n >= stds.length ? 'Lengkap ' : 'Dinilai '}${n}/${stds.length} siswa</span></button>`;
        });
        html += `<button type="button" class="ag-pcard ag-pcard-new${kokuPilih === 'baru' ? ' on' : ''}" onclick="kokuPilihProjek('baru')"><i class="bi bi-plus-lg"></i> Projek baru</button></div></div></div>`;

        // ① Data projek
        const d = rec ? { Projek: rec.Projek || '', Tanggal: rec.Tanggal || '', Jenis: rec.Jenis || 'LintasMapel', Deskripsi: rec.Deskripsi || '', dims: kokuDims(rec) } : kokuDraft;
        html += `<div class="card-custom"><div class="card-body ag-panel">
            <div class="ag-stephead"><span class="ag-stepnum">1</span><h5>Data projek</h5>${rec ? '<span class="ag-saved"><i class="bi bi-check2-circle"></i> Tersimpan</span>' : ''}</div>
            <div class="ag-formgrid">
                <label class="ag-field ag-span2">Nama projek<input type="text" class="form-control" id="koku-projek" value="${escapeHtml(d.Projek)}" placeholder="Contoh: Daur Ulang Sampah" onchange="kokuUbahField('Projek', this.value)"></label>
                <label class="ag-field">Tanggal<input type="date" class="form-control" id="koku-tanggal" value="${escapeHtml(d.Tanggal)}" onchange="kokuUbahField('Tanggal', this.value)"></label>
                <label class="ag-field">Jenis<select class="form-select" id="koku-jenis" onchange="kokuUbahField('Jenis', this.value)">
                    <option value="LintasMapel"${d.Jenis !== '7KAIH' ? ' selected' : ''}>Lintas Mata Pelajaran</option><option value="7KAIH"${d.Jenis === '7KAIH' ? ' selected' : ''}>7KAIH</option></select></label>
            </div>
            <label class="ag-field">Deskripsi singkat (opsional, ikut masuk ke deskripsi rapor)<input type="text" class="form-control" id="koku-deskripsi" value="${escapeHtml(d.Deskripsi)}" placeholder="Contoh: Siswa memilah sampah kelas dan membuat kerajinan dari bahan bekas." onchange="kokuUbahField('Deskripsi', this.value)"></label>
            <div class="ag-field">Dimensi profil yang dinilai</div>
            <div class="ag-chips" role="group" aria-label="Dimensi profil">${KOKU_DIMENSI.map(nm => {
                const on = d.dims.includes(nm);
                return `<button type="button" class="ag-chip ag-chip-dim${on ? ' on' : ''}" aria-pressed="${on}" onclick="kokuToggleDimensi(this.dataset.d)" data-d="${escapeHtml(nm)}">${on ? '<i class="bi bi-check-lg"></i> ' : ''}${escapeHtml(nm)}</button>`;
            }).join('')}</div>
            ${rec ? `<div><button type="button" class="ag-btn ag-btn-danger-outline" onclick="deleteKokuRecord('${escapeHtml(rec.RecordID)}')"><i class="bi bi-trash"></i> Hapus projek</button></div>`
                  : `<div><button type="button" class="ag-btn ag-btn-primary" onclick="kokuSimpanProjekBaru()"><i class="bi bi-arrow-right-circle"></i> Simpan projek &amp; mulai menilai</button></div>`}
        </div></div>`;

        // ② Penilaian siswa
        if (rec) {
            const data = kokuData(rec), n = stds.filter(s => data[s.StudentID] && data[s.StudentID].Kategori).length;
            html += `<div class="card-custom"><div class="card-body ag-panel">
                <div class="ag-stephead"><span class="ag-stepnum">2</span><h5>Penilaian siswa <small>· Dinilai ${n}/${stds.length}</small></h5>
                    <button type="button" class="ag-btn ag-btn-outline-info" onclick="kokuIsiKosong()"><i class="bi bi-magic"></i> Isi yang kosong: Baik</button>
                    <span class="ag-saved"><i class="bi bi-check2-circle"></i> Tersimpan otomatis</span></div>
                <p class="ag-hint mb-0">Ketuk predikat sekali lagi untuk membatalkannya.</p>
                <div class="ag-list" role="list" id="koku-list">`;
            stds.forEach((s, i) => {
                const v = data[s.StudentID] && data[s.StudentID].Kategori || '', sid = escapeHtml(s.StudentID);
                html += `<div class="ag-row ag-row-col" role="listitem">
                    <div class="ag-row-main"><span class="ag-no">${i + 1}</span><span class="ag-name">${escapeHtml(s.StudentName)}</span>
                    <div class="ag-seg" role="group" aria-label="Predikat ${escapeHtml(s.StudentName)}">${KOKU_PRED.map(p => `<button type="button" class="ag-st ag-st-wide ${p.cls}${v === p.k ? ' on' : ''}" aria-pressed="${v === p.k}" aria-label="${p.k}" data-koku-btn="${sid}-${p.s}" onclick="kokuSetPred('${sid}','${p.k}')"><span class="ag-st-full">${p.k}</span><span class="ag-st-short">${p.s}</span></button>`).join('')}</div></div>
                    <div class="ag-note${v ? '' : ' ag-note-muted'}"><span>${v ? String(data[s.StudentID].Narasi || '').replace(/<(?!\/?strong>)[^>]*>/g, '') : 'Belum dinilai. Ketuk salah satu predikat.'}</span></div>
                </div>`;
            });
            html += '</div></div></div>';
        }
        box.innerHTML = html;
    }
    function kokuPilihProjek(id) { kokuPilih = id; if (id === 'baru') kokuDraft = null; renderKokuInput(); if (id === 'baru') document.getElementById('koku-projek')?.focus(); }
    function kokuRecAktif() { return kokuPilih && kokuPilih !== 'baru' ? (db.koku || []).find(k => k.RecordID === kokuPilih) : null; }
    // Ubah data projek: projek tersimpan langsung diperbarui (narasi siswa ikut disusun ulang)
    function kokuUbahField(f, v) {
        const rec = kokuRecAktif();
        if (!rec) { if (kokuDraft) kokuDraft[f] = v; return; }
        if (f === 'Projek' && !String(v).trim()) { Swal.fire('Nama projek kosong', 'Nama projek wajib diisi.', 'warning'); return renderKokuInput(); }
        rec[f] = f === 'Projek' || f === 'Deskripsi' ? String(v).trim() : v;
        kokuSusunUlangNarasi(rec); syncDB(); renderKokuInput(); loadKokuHistory();
    }
    function kokuToggleDimensi(nm) {
        const rec = kokuRecAktif();
        if (!rec) { if (kokuDraft) { kokuDraft.dims = kokuDraft.dims.includes(nm) ? kokuDraft.dims.filter(x => x !== nm) : KOKU_DIMENSI.filter(x => x === nm || kokuDraft.dims.includes(x)); } return renderKokuInput(); }
        let dims = kokuDims(rec);
        if (dims.includes(nm)) { if (dims.length === 1) return Swal.fire('Minimal satu dimensi', 'Projek harus menilai minimal satu dimensi profil.', 'info'); dims = dims.filter(x => x !== nm); }
        else dims = KOKU_DIMENSI.filter(x => x === nm || dims.includes(x));
        rec.Dimensi = JSON.stringify(dims); kokuSusunUlangNarasi(rec); syncDB(); renderKokuInput();
    }
    function kokuSusunUlangNarasi(rec) {
        const data = kokuData(rec);
        Object.keys(data).forEach(sid => {
            if (!data[sid] || !data[sid].Kategori) return;
            const s = db.students.find(x => String(x.StudentID) === String(sid));
            data[sid].Narasi = kokuNarasi(s ? s.StudentName : '', rec, data[sid].Kategori);
        });
        rec.KokuData = JSON.stringify(data);
    }
    function kokuSimpanProjekBaru() {
        const cid = document.getElementById('koku-kelas').value, d = kokuDraft;
        ['Projek', 'Tanggal', 'Deskripsi'].forEach(f => { const el = document.getElementById('koku-' + f.toLowerCase()); if (el) d[f] = el.value; });
        d.Jenis = document.getElementById('koku-jenis')?.value || d.Jenis;
        if (!String(d.Projek).trim()) return Swal.fire('Nama projek belum diisi', 'Isi nama projek terlebih dahulu.', 'warning');
        if (!d.dims.length) return Swal.fire('Dimensi belum dipilih', 'Pilih minimal satu dimensi profil yang dinilai.', 'warning');
        const rec = { RecordID: 'K' + Date.now(), ClassID: cid, Tanggal: d.Tanggal, Jenis: d.Jenis, Projek: String(d.Projek).trim(), Deskripsi: String(d.Deskripsi || '').trim(), Dimensi: JSON.stringify(d.dims), KokuData: '{}' };
        if (!db.koku) db.koku = [];
        db.koku.push(rec); kokuPilih = rec.RecordID; kokuDraft = null;
        syncDB(); renderKokuInput(); loadKokuHistory();
        document.getElementById('koku-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function kokuSetPred(sid, cat) {
        const rec = kokuRecAktif(); if (!rec) return;
        const fokus = document.activeElement?.dataset?.kokuBtn;
        const data = kokuData(rec), s = db.students.find(x => String(x.StudentID) === String(sid));
        if (data[sid] && data[sid].Kategori === cat) delete data[sid];
        else data[sid] = { Kategori: cat, Narasi: kokuNarasi(s ? s.StudentName : '', rec, cat) };
        rec.KokuData = JSON.stringify(data); syncDB(); renderKokuInput();
        if (fokus) document.querySelector(`[data-koku-btn="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
    }
    function kokuIsiKosong() {
        const rec = kokuRecAktif(); if (!rec) return;
        const data = kokuData(rec), kosong = siswaKelas(rec.ClassID, rec.Tanggal ? semesterDariTanggal(rec.Tanggal) : '').filter(s => !(data[s.StudentID] && data[s.StudentID].Kategori));
        if (!kosong.length) return Swal.fire({ icon: 'info', title: 'Semua siswa sudah dinilai', timer: 1500, showConfirmButton: false });
        kosong.forEach(s => { data[s.StudentID] = { Kategori: 'Baik', Narasi: kokuNarasi(s.StudentName, rec, 'Baik') }; });
        rec.KokuData = JSON.stringify(data); syncDB(); renderKokuInput();
        Swal.fire({ icon: 'success', title: `${kosong.length} siswa diisi Baik`, timer: 1600, showConfirmButton: false });
    }

    function loadKokuHistory() {
        const cid = document.getElementById('koku-riwayat-kelas')?.value || document.getElementById('koku-kelas')?.value;
        const tbody = document.getElementById('koku-history-tbody');
        const filterEl = document.getElementById('koku-export-filter');
        if (!tbody) return;
        if (!cid) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted"><i class="bi bi-arrow-up-circle fs-3 d-block mb-1 text-primary"></i>Silakan pilih kelas terlebih dahulu untuk melihat riwayat penilaian.</td></tr>';
            if (filterEl) filterEl.innerHTML = '<option value="">Semua Projek (Kelas Ini)</option>';
            return;
        }
        const records = (db.koku || []).filter(k => String(k.ClassID) === String(cid));
        if (records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted"><i class="bi bi-folder-x fs-3 d-block mb-1"></i>Belum ada data penilaian kokurikuler tersimpan untuk kelas ini.</td></tr>';
            if (filterEl) filterEl.innerHTML = '<option value="">Semua Projek (Kelas Ini)</option>';
            return;
        }
        let html = '', filterOpts = '<option value="">Semua Projek (Kelas Ini)</option>';
        records.forEach(k => {
            const jumlah = Object.values(kokuData(k)).filter(v => v && v.Kategori).length;
            html += `<tr>
                <td class="fw-bold">${formatTanggalIndo(k.Tanggal)}</td>
                <td><span class="badge bg-light text-primary border">${k.Jenis === '7KAIH' ? '7KAIH' : 'Lintas Mapel'}</span></td>
                <td class="fw-semibold text-primary">${escapeHtml(k.Projek || '-')}</td>
                <td class="text-center"><span class="badge bg-success-subtle text-success border border-success-subtle">${jumlah} Siswa</span></td>
                <td class="text-nowrap text-center">
                    <button class="btn btn-sm btn-outline-primary me-1 mb-1" onclick="editKokuRecord('${k.RecordID}')" title="Buka untuk dinilai"><i class="bi bi-pencil-square"></i> Buka</button>
                    <button class="btn btn-sm btn-outline-danger mb-1" onclick="deleteKokuRecord('${k.RecordID}')" title="Hapus" aria-label="Hapus"><i class="bi bi-trash"></i></button>
                </td></tr>`;
            filterOpts += `<option value="${k.RecordID}">${escapeHtml(k.Projek || '-')} (${k.Tanggal || '-'})</option>`;
        });
        tbody.innerHTML = html;
        if (filterEl) filterEl.innerHTML = filterOpts;
    }
    function editKokuRecord(id) {
        const k = (db.koku || []).find(x => x.RecordID === id); if (!k) return;
        document.getElementById('koku-kelas').value = k.ClassID;
        const rs = document.getElementById('koku-riwayat-kelas'); if (rs) rs.value = k.ClassID;
        if (k.Tanggal && inferTapelFromDates([k.Tanggal]) !== getActiveTapel()) {
            Swal.fire('Beda Tahun Pelajaran', `Projek ini bertanggal ${formatTanggalIndo(k.Tanggal)} (TP ${inferTapelFromDates([k.Tanggal])}). Ganti TP di bagian atas untuk membukanya.`, 'info'); return;
        }
        kokuPilih = id; kokuDraft = null;
        switchKokuTab('input');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function cancelEditKoku() { editingKokuId = null; kokuDraft = null; }
    function deleteKokuRecord(id) {
        Swal.fire({ title: 'Hapus projek kokurikuler?', text: 'Projek ini beserta seluruh nilai siswanya akan dihapus.', icon: 'warning', showCancelButton: true, confirmButtonColor: '#C44747', confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal' })
            .then(result => {
                if (!result.isConfirmed) return;
                db.koku = db.koku.filter(k => k.RecordID !== id);
                if (kokuPilih === id) kokuPilih = null;
                syncDB(); loadKokuHistory(); renderKokuInput();
                Swal.fire({ icon: 'success', title: 'Terhapus', timer: 1200, showConfirmButton: false });
            });
    }

    function getKokuExportData() {
        const cid = document.getElementById('koku-riwayat-kelas')?.value || document.getElementById('koku-kelas')?.value;
        if (!cid) { Swal.fire('Error', 'Pilih kelas terlebih dahulu.', 'error'); return null; }
        const filterId = document.getElementById('koku-export-filter').value;
        let records = db.koku.filter(k => String(k.ClassID) === String(cid));
        if (filterId) records = records.filter(k => k.RecordID === filterId);
        if (records.length === 0) { Swal.fire('Info', 'Belum ada data kokurikuler untuk diunduh pada kelas ini.', 'info'); return null; }

        const className = db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid;
        const fileSuffix = filterId ? `_${records[0].Projek.replace(/[^a-z0-9]+/gi, '_')}` : '';
        return { records, className, filterId, fileSuffix, cid };
    }

    // --- Unduh PDF Nilai Kokurikuler Berformat Sekolah Profesional ---

    // Export ke Word (.doc) memakai trik HTML-sebagai-dokumen-Word

    // --- Jurnal Harian (Pemisahan Tampilan Input Jurnal & Riwayat Jurnal) ---
    // =====================================================================
    // JURNAL HARIAN — pilih tanggal, ketuk pelajaran dari "Jadwal hari ini", tulis, simpan.
    // Struktur data TIDAK berubah: db.journal { RecordID, Date, ClassID, Subject, Content, AttachmentUrl, AttachmentData }.
    // =====================================================================
    let jurnalTanggal = agTglHariIni(), jurnalSlot = null;
    function switchJurnalTab(tab) {
        const r = tab === 'riwayat';
        document.getElementById('jurnal-subview-input').style.display = r ? 'none' : '';
        document.getElementById('jurnal-subview-riwayat').style.display = r ? 'block' : 'none';
        document.getElementById('btn-tab-jurnal-input').classList.toggle('active', !r);
        document.getElementById('btn-tab-jurnal-riwayat').classList.toggle('active', r);
        if (r) {
            const f = document.getElementById('filter-jurnal-kelas'), k = document.getElementById('jurnal-kelas')?.value;
            if (f && !f.value && k) f.value = k;
            renderJurnal();
        } else renderJurnalInput();
    }
    function jurnalHariNama(iso) { return ['Minggu', ...AG_HARI][agHariKe(iso)]; }
    function jurnalAda(tgl, cid, subj) {
        return db.journal.find(j => j.Date === tgl && String(j.ClassID) === String(cid) && String(j.Subject).trim().toLowerCase() === String(subj).trim().toLowerCase());
    }
    function renderJurnalInput() {
        const box = document.getElementById('jurnal-jadwal-box'); if (!box) return;
        const tgl = jurnalTanggal, hari = jurnalHariNama(tgl), hariIni = agTglHariIni();
        document.getElementById('jurnal-date').value = tgl;
        const slots = db.schedule.filter(s => s.Day === hari).sort((a, b) => String(a.TimeStart).localeCompare(String(b.TimeStart)));
        let html = `<div class="ag-nav">
            <button type="button" class="ag-iconbtn" onclick="jurnalGeser(-1)" aria-label="Hari sebelumnya"><i class="bi bi-chevron-left"></i></button>
            <div class="ag-nav-mid"><div class="ag-nav-title">${escapeHtml(formatTanggalIndo(tgl))}</div>
                <div class="ag-nav-sub ${tgl === hariIni ? 'ag-tag-today' : tgl > hariIni ? 'ag-tag-warn' : ''}">${tgl === hariIni ? 'Hari ini' : tgl > hariIni ? 'Tanggal mendatang' : '&nbsp;'}</div></div>
            <button type="button" class="ag-iconbtn" onclick="jurnalGeser(1)" aria-label="Hari berikutnya"><i class="bi bi-chevron-right"></i></button>
            <div class="ag-nav-tools">
                ${tgl !== hariIni ? '<button type="button" class="ag-btn" onclick="jurnalKeTanggal(agTglHariIni())">Hari ini</button>' : ''}
                <label class="ag-btn ag-datepick" title="Pilih tanggal" onclick="agBukaKalender(event, this)"><i class="bi bi-calendar3"></i><span>Pilih tanggal</span>
                    <input type="date" value="${tgl}" onchange="jurnalKeTanggal(this.value)" aria-label="Pilih tanggal jurnal"></label>
            </div></div>
            <div class="ag-steptitle">Jadwal hari ${hari} · ketuk untuk mengisi</div>`;
        if (!slots.length) {
            html += `<p class="ag-hint mb-0">Tidak ada jadwal di hari ${hari}. ${db.schedule.length ? '' : 'Isi menu <b>Jadwal Pelajaran</b> agar pelajaran muncul di sini dan jurnal terisi lebih cepat.'}</p>`;
        } else {
            html += '<div class="ag-slotgrid">';
            slots.forEach(s => {
                const done = jurnalAda(tgl, s.ClassID, s.Subject), on = jurnalSlot === s.RecordID;
                html += `<button type="button" class="ag-slot${on ? ' on' : ''}" aria-pressed="${on}" onclick="jurnalPilihSlot('${escapeHtml(s.RecordID)}')">
                    <span class="ag-slot-time">${escapeHtml(String(s.TimeStart).replace(':', '.'))}–${escapeHtml(String(s.TimeEnd).replace(':', '.'))}</span>
                    <span class="ag-slot-main"><b>${escapeHtml(s.Subject)}</b><small>${escapeHtml(jadwalKelasNama(s.ClassID))}</small></span>
                    <span class="ag-badge ${done ? 'b-tuntas' : 'b-kosong'}">${done ? 'Sudah diisi' : 'Belum'}</span></button>`;
            });
            html += '</div>';
        }
        html += `<button type="button" class="ag-linkbtn align-self-start" onclick="jurnalLuarJadwal()">Isi jurnal di luar jadwal</button>`;
        box.innerHTML = html;
        renderJurnalMinggu();
    }
    function renderJurnalMinggu() {
        const box = document.getElementById('jurnal-minggu'); if (!box) return;
        const tgl = jurnalTanggal, senin = agGeserTgl(tgl, -((agHariKe(tgl) + 6) % 7));
        let html = '<div class="ag-steptitle mb-1">Minggu ini</div>';
        for (let i = 0; i < 6; i++) {
            const d = agGeserTgl(senin, i), isi = db.journal.filter(j => j.Date === d), hari = AG_HARI[i];
            const target = db.schedule.filter(s => s.Day === hari).length;
            const st = isi.length ? (target ? `${Math.min(isi.length, target)} dari ${target}` : `${isi.length} jurnal`) : (target ? 'Belum' : '-');
            html += `<button type="button" class="ag-weekday${d === tgl ? ' on' : ''}" onclick="jurnalKeTanggal('${d}')">
                <span class="ag-weekday-head"><b>${hari}, ${Number(d.slice(8, 10))} ${AG_NAMA_BULAN[Number(d.slice(5, 7)) - 1].slice(0, 3)}</b>
                <span class="${isi.length && (!target || isi.length >= target) ? 't-H' : isi.length ? 't-I' : 'text-muted'}">${st}</span></span>
                ${isi.map(j => `<small>• ${escapeHtml(j.Subject)} ${escapeHtml(jadwalKelasNama(j.ClassID))}</small>`).join('')}</button>`;
        }
        box.innerHTML = html;
    }
    function jurnalGeser(n) { jurnalKeTanggal(agGeserTgl(jurnalTanggal, n)); }
    function jurnalKeTanggal(t) { if (!t) return; if (editingJournalId) cancelEditJurnal(); jurnalTanggal = t; jurnalSlot = null; renderJurnalInput(); }
    function jurnalPilihSlot(id) {
        const s = db.schedule.find(x => x.RecordID === id); if (!s) return;
        const ada = jurnalAda(jurnalTanggal, s.ClassID, s.Subject);
        if (ada) { editJournal(ada.RecordID); jurnalSlot = id; renderJurnalInput(); return; }
        if (editingJournalId) cancelEditJurnal();
        jurnalSlot = id;
        const k = document.getElementById('jurnal-kelas'), m = document.getElementById('jurnal-mapel');
        if (k) k.value = s.ClassID;
        if (m) { if (![...m.options].some(o => o.value === s.Subject)) m.insertAdjacentHTML('beforeend', `<option value="${escapeHtml(s.Subject)}">${escapeHtml(s.Subject)}</option>`); m.value = s.Subject; }
        renderJurnalInput();
        document.getElementById('jurnal-content')?.focus();
    }
    function jurnalLuarJadwal() {
        if (editingJournalId) cancelEditJurnal();
        jurnalSlot = null; renderJurnalInput();
        const m = document.getElementById('jurnal-mapel'); if (m) m.value = '';
        document.getElementById('jurnal-kelas')?.focus();
    }
    function jurnalTambahCepat(teks) {
        const el = document.getElementById('jurnal-content'); if (!el) return;
        el.value = (el.value.trim() ? el.value.replace(/[\s,.]*$/, '') + ', ' + teks.toLowerCase() : teks) ;
        el.focus();
    }

    // Helper format tanggal Indonesia
    function formatTanggalIndo(dateStr) {
        if (!dateStr) return '-';
        try {
            const parts = dateStr.split('-');
            if (parts.length === 3) {
                const bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
                const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
                const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
                if (!isNaN(d.getTime())) {
                    return `${days[d.getDay()]}, ${d.getDate()} ${bln[d.getMonth()]} ${d.getFullYear()}`;
                }
            }
        } catch (e) { }
        return dateStr;
    }

    // Helper kompresi gambar foto dokumentasi untuk efisiensi penyimpanan & PDF
    function compressJournalImage(file) {
        return new Promise((resolve) => {
            if (!file) return resolve(null);
            if (!file.type || !file.type.startsWith('image/')) {
                const r = new FileReader();
                r.onload = (e) => resolve({ isImage: false, dataUrl: e.target.result, raw: e.target.result });
                r.onerror = () => resolve(null);
                r.readAsDataURL(file);
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const maxWidth = 900;
                    const maxHeight = 900;
                    let w = img.width;
                    let h = img.height;
                    if (w > maxWidth || h > maxHeight) {
                        if (w / h > maxWidth / maxHeight) {
                            h = Math.round((h * maxWidth) / w);
                            w = maxWidth;
                        } else {
                            w = Math.round((w * maxHeight) / h);
                            h = maxHeight;
                        }
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    const compressed = canvas.toDataURL('image/jpeg', 0.75);
                    resolve({ isImage: true, dataUrl: compressed, raw: e.target.result, width: w, height: h });
                };
                img.onerror = () => resolve({ isImage: true, dataUrl: e.target.result, raw: e.target.result });
                img.src = e.target.result;
            };
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
        });
    }

    // Helper konversi URL gambar ke Base64 (jika ada gambar eksternal)
    function loadImageToDataUrl(url) {
        return new Promise((resolve) => {
            if (!url) return resolve(null);
            if (url.startsWith('data:image')) return resolve(url);
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth || img.width;
                    canvas.height = img.naturalHeight || img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/jpeg', 0.8));
                } catch (e) {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = url;
        });
    }

    let currentJurnalPhotoBase64 = null; // null: pertahankan lama, '': hapus foto, string: data foto baru
    let currentJurnalFileName = '';

    async function previewJurnalFile(event) {
        const file = event.target.files[0];
        const previewBox = document.getElementById('jurnal-file-preview');
        const previewImg = document.getElementById('jurnal-file-preview-img');
        const fileNameEl = document.getElementById('jurnal-file-name');
        const fileDescEl = document.getElementById('jurnal-file-desc');

        if (!file) {
            clearJurnalFile();
            return;
        }

        currentJurnalFileName = file.name;
        if (file.type && file.type.startsWith('image/')) {
            const res = await compressJournalImage(file);
            if (res && res.dataUrl) {
                currentJurnalPhotoBase64 = res.dataUrl;
                if (previewImg) {
                    previewImg.src = res.dataUrl;
                    previewImg.style.display = 'block';
                }
                if (fileNameEl) fileNameEl.textContent = file.name;
                if (fileDescEl) fileDescEl.textContent = 'Foto Dokumentasi (' + Math.round(file.size / 1024) + ' KB)';
                if (previewBox) previewBox.style.display = 'block';
            }
        } else {
            currentJurnalPhotoBase64 = null;
            if (previewImg) previewImg.style.display = 'none';
            if (fileNameEl) fileNameEl.textContent = file.name;
            if (fileDescEl) fileDescEl.textContent = 'Dokumen Lampiran (' + Math.round(file.size / 1024) + ' KB)';
            if (previewBox) previewBox.style.display = 'block';
        }
    }

    function clearJurnalFile() {
        const input = document.getElementById('jurnal-file');
        if (input) input.value = '';
        currentJurnalPhotoBase64 = ''; // tanda dihapus oleh user
        currentJurnalFileName = '';
        const previewBox = document.getElementById('jurnal-file-preview');
        if (previewBox) previewBox.style.display = 'none';
        const previewImg = document.getElementById('jurnal-file-preview-img');
        if (previewImg) previewImg.src = '';
    }

    function previewImageModal(src) {
        if (!src) return;
        Swal.fire({
            title: 'Dokumentasi Kegiatan Pembelajaran',
            imageUrl: src,
            imageAlt: 'Foto Dokumentasi Pembelajaran',
            showConfirmButton: false,
            showCloseButton: true,
            width: 'auto'
        });
    }

    function renderJurnal() {
        const classFilter = document.getElementById('filter-jurnal-kelas').value;
        const tbody = document.getElementById('jurnal-tbody');

        if (!classFilter) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted"><i class="bi bi-arrow-up-circle fs-3 d-block mb-1 text-primary"></i>Silakan pilih kelas terlebih dahulu untuk melihat riwayat jurnal.</td></tr>';
            return;
        }

        let filtered = db.journal.filter(j => classFilter === 'All' || String(j.ClassID) === String(classFilter) || j.ClassID === 'All');

        // Pencarian jika kata kunci diinput
        const searchInput = document.getElementById('search-jurnal-text');
        const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
        if (query) {
            filtered = filtered.filter(j => 
                (j.Subject && j.Subject.toLowerCase().includes(query)) ||
                (j.Content && j.Content.toLowerCase().includes(query)) ||
                (j.Date && j.Date.toLowerCase().includes(query))
            );
        }

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted"><i class="bi bi-journal-x fs-3 d-block mb-1"></i>Belum ada catatan jurnal pada kelas ini' + (query ? ' yang cocok dengan kata kunci "' + query + '"' : '') + '.</td></tr>';
            return;
        }

        let html = '';
        filtered.forEach(j => {
            const imgSrc = j.AttachmentData || (j.AttachmentUrl && j.AttachmentUrl.startsWith('data:image') ? j.AttachmentUrl : '');
            let attachHtml = '<span class="text-muted small">-</span>';
            if (imgSrc) {
                attachHtml = `<div class="d-flex align-items-center gap-2">
                    <img src="${imgSrc}" alt="Bukti Foto" class="rounded border shadow-sm" style="width: 44px; height: 44px; object-fit: cover; cursor: pointer; transition: transform 0.15s;" onmouseover="this.style.transform='scale(1.08)'" onmouseout="this.style.transform='scale(1)'" onclick="previewImageModal('${imgSrc}')" title="Klik untuk memperbesar foto">
                    <span class="badge bg-light text-primary border" style="font-size:0.75rem;"><i class="bi bi-image"></i> Foto</span>
                </div>`;
            } else if (j.AttachmentUrl && j.AttachmentUrl !== 'https://simulasi-url-drive.com/file') {
                attachHtml = `<a href="${j.AttachmentUrl}" target="_blank" class="btn btn-sm btn-outline-primary py-0 px-2" style="font-size:0.75rem;"><i class="bi bi-paperclip"></i> Lampiran</a>`;
            }

            let classBadge = j.ClassID === 'All' ? 'Semua Kelas' : (db.classes.find(c => String(c.ClassID) === String(j.ClassID))?.ClassName || j.ClassID);
            html += `<tr>
                <td class="fw-bold">${j.Date}</td>
                <td><span class="badge bg-light text-primary border">${classBadge}</span></td>
                <td class="fw-semibold text-primary">${escapeHtml(j.Subject)}</td>
                <td><small class="text-secondary">${escapeHtml(j.Content)}</small></td>
                <td>${attachHtml}</td>
                <td class="text-nowrap text-center">
                    <button class="btn btn-sm btn-outline-primary me-1 mb-1" onclick="editJournal('${j.RecordID}')" title="Edit Jurnal"><i class="bi bi-pencil-square"></i> Edit</button>
                    <button class="btn btn-sm btn-outline-danger mb-1" onclick="deleteJournal('${j.RecordID}')" title="Hapus Jurnal"><i class="bi bi-trash"></i></button>
                </td>
            </tr>`;
        });
        tbody.innerHTML = html;
    }

    async function saveJurnal() {
        const d = document.getElementById('jurnal-date').value, 
              k = document.getElementById('jurnal-kelas').value, 
              m = document.getElementById('jurnal-mapel').value, 
              c = document.getElementById('jurnal-content').value;
        const fileInput = document.getElementById('jurnal-file');
        const syncCal = document.getElementById('jurnal-sync-cal').checked;
        if (!d || !k || !m || !c) return Swal.fire('Error', 'Harap isi semua field utama!', 'error');

        Swal.fire({ title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });

        if (fileInput.files.length > 0) {
            const file = fileInput.files[0];
            const processed = await compressJournalImage(file);
            const photoDataUrl = (processed && processed.isImage) ? processed.dataUrl : '';
            const rawDataUrl = processed ? processed.raw : '';

            if (typeof google !== 'undefined') {
                google.script.run
                    .withSuccessHandler(function (url) {
                        finishSaveJurnal(d, k, m, c, url, photoDataUrl, syncCal);
                    })
                    .withFailureHandler(function () {
                        // Jika upload ke drive gagal, tetap simpan base64 foto secara lokal
                        finishSaveJurnal(d, k, m, c, photoDataUrl || "", photoDataUrl, syncCal);
                    })
                    .uploadFileToDrive(rawDataUrl, file.name, file.type, getToken());
            } else {
                // Simulasi offline/lokal: gunakan base64 langsung sebagai URL dan data foto
                finishSaveJurnal(d, k, m, c, photoDataUrl || "https://simulasi-url-drive.com/file", photoDataUrl, syncCal);
            }
        } else {
            // Tidak ada file baru yang dipilih pada input
            if (currentJurnalPhotoBase64 === '') {
                // User klik tombol hapus foto saat edit
                finishSaveJurnal(d, k, m, c, "", "", syncCal);
            } else {
                // Pertahankan file lama jika dalam mode edit
                finishSaveJurnal(d, k, m, c, null, null, syncCal);
            }
        }
    }

    function finishSaveJurnal(d, k, m, c, fileUrl, photoBase64, syncCal) {
        let className = db.classes.find(cls => String(cls.ClassID) === String(k))?.ClassName || k;
        if (syncCal && typeof google !== 'undefined') {
            google.script.run.syncToCalendar('jurnal', { date: d, subject: m, className: className, content: c }, getToken());
        }

        const wasEditing = !!editingJournalId;
        if (editingJournalId) {
            const idx = db.journal.findIndex(j => j.RecordID === editingJournalId);
            if (idx > -1) {
                db.journal[idx].Date = d; 
                db.journal[idx].ClassID = k; 
                db.journal[idx].Subject = m; 
                db.journal[idx].Content = c;
                if (fileUrl !== null) db.journal[idx].AttachmentUrl = fileUrl;
                if (photoBase64 !== null) db.journal[idx].AttachmentData = photoBase64;
            }
            cancelEditJurnal();
        } else {
            db.journal.push({ 
                RecordID: "J" + Date.now(), 
                Date: d, 
                ClassID: k, 
                Subject: m, 
                Content: c, 
                AttachmentUrl: fileUrl || "",
                AttachmentData: photoBase64 || ""
            });
        }

        document.getElementById('filter-jurnal-kelas').value = k; 
        renderJurnal(); 
        syncDB();
        document.getElementById('jurnal-content').value = ''; 
        clearJurnalFile();

        // Lanjut ke pelajaran berikutnya hari itu yang belum ada jurnalnya
        jurnalTanggal = d; jurnalSlot = null;
        const lanjut = db.schedule.filter(s => s.Day === jurnalHariNama(d)).sort((a, b) => String(a.TimeStart).localeCompare(String(b.TimeStart))).find(s => !jurnalAda(d, s.ClassID, s.Subject));
        if (document.getElementById('jurnal-subview-riwayat').style.display === 'block') switchJurnalTab('input');
        if (lanjut) jurnalPilihSlot(lanjut.RecordID); else renderJurnalInput();
        Swal.fire({ icon: 'success', title: wasEditing ? 'Jurnal diperbarui' : 'Jurnal tersimpan', text: lanjut ? 'Berikutnya: ' + lanjut.Subject + ' · ' + jadwalKelasNama(lanjut.ClassID) : '', timer: 1800, showConfirmButton: false });
    }

    function editJournal(id) {
        const j = db.journal.find(x => x.RecordID === id);
        if (!j) return;
        editingJournalId = id;
        jurnalTanggal = j.Date;
        document.getElementById('jurnal-date').value = j.Date;
        document.getElementById('jurnal-kelas').value = j.ClassID;
        document.getElementById('jurnal-mapel').value = j.Subject;
        document.getElementById('jurnal-content').value = j.Content;
        
        // Reset file input dan periksa apakah ada lampiran/foto tersimpan
        const input = document.getElementById('jurnal-file');
        if (input) input.value = '';
        currentJurnalPhotoBase64 = null; // null = jika tidak diubah, pertahankan
        
        const previewBox = document.getElementById('jurnal-file-preview');
        const previewImg = document.getElementById('jurnal-file-preview-img');
        const fileNameEl = document.getElementById('jurnal-file-name');
        const fileDescEl = document.getElementById('jurnal-file-desc');
        
        const existingImg = j.AttachmentData || (j.AttachmentUrl && j.AttachmentUrl.startsWith('data:image') ? j.AttachmentUrl : '');
        if (existingImg) {
            if (previewImg) { previewImg.src = existingImg; previewImg.style.display = 'block'; }
            if (fileNameEl) fileNameEl.textContent = 'Foto Dokumentasi Tersimpan';
            if (fileDescEl) fileDescEl.textContent = 'Klik ikon "x" jika ingin menghapus atau pilih file baru untuk mengganti';
            if (previewBox) previewBox.style.display = 'block';
        } else if (j.AttachmentUrl && j.AttachmentUrl !== 'https://simulasi-url-drive.com/file') {
            if (previewImg) previewImg.style.display = 'none';
            if (fileNameEl) fileNameEl.textContent = 'Lampiran Tersimpan';
            if (fileDescEl) fileDescEl.textContent = j.AttachmentUrl;
            if (previewBox) previewBox.style.display = 'block';
        } else {
            if (previewBox) previewBox.style.display = 'none';
        }

        document.getElementById('btn-save-jurnal').innerHTML = '<i class="bi bi-save me-1"></i> Update Jurnal';
        document.getElementById('btn-cancel-edit-jurnal').style.display = 'inline-block';

        // Pindah otomatis ke tampilan formulir Input Jurnal
        switchJurnalTab('input');

        const titleElem = document.getElementById('jurnal-form-title');
        if (titleElem) {
            titleElem.innerHTML = '<i class="bi bi-pencil-square text-warning"></i> Edit Jurnal Harian';
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function cancelEditJurnal() {
        editingJournalId = null;
        document.getElementById('btn-save-jurnal').innerHTML = '<i class="bi bi-save me-1"></i> Simpan jurnal';
        document.getElementById('btn-cancel-edit-jurnal').style.display = 'none';
        document.getElementById('jurnal-content').value = '';
        clearJurnalFile();
        currentJurnalPhotoBase64 = null;
        const titleElem = document.getElementById('jurnal-form-title');
        if (titleElem) {
            titleElem.innerHTML = 'Isi jurnal';
        }
    }

    function deleteJournal(id) {
        Swal.fire({
            title: 'Hapus Jurnal?', text: "Apakah Anda yakin ingin menghapus catatan jurnal ini?", icon: 'warning',
            showCancelButton: true, confirmButtonColor: '#C44747', confirmButtonText: 'Ya, Hapus!'
        }).then((result) => {
            if (result.isConfirmed) {
                db.journal = db.journal.filter(j => j.RecordID !== id);
                if (editingJournalId === id) cancelEditJurnal();
                syncDB(); renderJurnal();
                Swal.fire('Terhapus!', 'Jurnal berhasil dihapus.', 'success');
            }
        });
    }

    // --- Ekspor Dokumen PDF Jurnal Harian Profesional dengan Foto Dokumentasi ---

    // --- Profile ---
    let tempPhotoBase64 = "";
    function updateProfileUI() {
        const profName = db.config.userName || 'Guru', profSchool = db.config.userSchool || 'Guru Kelas';
        document.getElementById('profile-name').innerText = profName; document.getElementById('profile-school').innerText = profSchool;
        document.getElementById('profile-img').src = db.config.userPhoto || ('https://ui-avatars.com/api/?name=' + encodeURIComponent(profName) + '&background=172B4D&color=fff');
    }

    function openProfileModal() {
        document.getElementById('prof-name').value = db.config.userName || ''; document.getElementById('prof-school').value = db.config.userSchool || '';
        const profWa = document.getElementById('prof-wa'); if (profWa) profWa.value = tampilNomorWa(db.config.waGuru);
        document.getElementById('modal-prof-img').src = db.config.userPhoto || ('https://ui-avatars.com/api/?name=' + encodeURIComponent(db.config.userName) + '&background=172B4D&color=fff');
        tempPhotoBase64 = db.config.userPhoto || ""; document.getElementById('prof-photo-file').value = "";
        let modalInstance = bootstrap.Modal.getInstance(document.getElementById('modalProfile'));
        if (!modalInstance) modalInstance = new bootstrap.Modal(document.getElementById('modalProfile')); modalInstance.show();
    }

    function closeModal(id) { let modalInstance = bootstrap.Modal.getInstance(document.getElementById(id)); if (modalInstance) modalInstance.hide(); }

    function previewProfilePhoto(event) {
        const file = event.target.files[0];
        if (file) {
            const r = new FileReader(); r.onload = function (e) {
                const img = new Image(); img.onload = function () {
                    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d'); canvas.width = 300; canvas.height = 300; ctx.drawImage(img, 0, 0, 300, 300);
                    tempPhotoBase64 = canvas.toDataURL('image/jpeg', 0.7); document.getElementById('modal-prof-img').src = tempPhotoBase64;
                }; img.src = e.target.result;
            }; r.readAsDataURL(file);
        }
    }

    function saveProfile() {
        const profWa = document.getElementById('prof-wa');
        const waBaru = profWa ? profWa.value.trim() : '';
        if (waBaru && !normalWa(waBaru)) return Swal.fire('Nomor WhatsApp', 'Nomor belum benar. Contoh: 0812-3456-7890.', 'warning');
        if (profWa) db.config.waGuru = normalWa(waBaru);
        db.config.userName = document.getElementById('prof-name').value || 'Guru'; db.config.userSchool = document.getElementById('prof-school').value || 'Sekolah';
        if (tempPhotoBase64) db.config.userPhoto = tempPhotoBase64;
        syncDB(); updateProfileUI(); closeModal('modalProfile'); kirimWaLisensi(); Swal.fire('Tersimpan', 'Profil diperbarui!', 'success');
    }

    // --- Schedule / Jadwal ---
    // =====================================================================
    // JADWAL PELAJARAN — tampilan seminggu, tambah langsung di kolom hari, pilih "jam ke".
    // Struktur data TIDAK berubah: db.schedule { RecordID, Day, TimeStart, TimeEnd, Subject, ClassID }.
    // Pengaturan jam pelajaran sekolah (baru) disimpan di db.config.jamPelajaran.
    // =====================================================================
    const AG_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const JAM_BAWAAN = { mulai: '07:00', durasi: 35, jumlah: 10, istirahatSetelah: 4, istirahatMenit: 20 };
    let jadwalTambahHari = '', jadwalHariHP = '';
    function jamPengaturan() { return Object.assign({}, JAM_BAWAAN, db.config && db.config.jamPelajaran || {}); }
    function agMenit(hhmm) { const p = String(hhmm || '').replace('.', ':').split(':').map(Number); return p.length === 2 && !isNaN(p[0]) ? p[0] * 60 + (p[1] || 0) : null; }
    function agJam(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
    function jamSlot() {
        const c = jamPengaturan(), out = []; let t = agMenit(c.mulai) || 420;
        for (let i = 1; i <= Math.min(Number(c.jumlah) || 10, 16); i++) {
            out.push({ ke: i, mulai: agJam(t), selesai: agJam(t + Number(c.durasi || 35)) });
            t += Number(c.durasi || 35);
            if (i === Number(c.istirahatSetelah)) t += Number(c.istirahatMenit || 0);
        }
        return out;
    }
    function jamLabel(s) {
        const slot = jamSlot(), a = slot.find(x => x.mulai === s.TimeStart), b = slot.find(x => x.selesai === s.TimeEnd);
        const waktu = String(s.TimeStart).replace(':', '.') + '–' + String(s.TimeEnd).replace(':', '.');
        return a && b ? `Jam ${a.ke === b.ke ? a.ke : a.ke + '–' + b.ke} · ${waktu}` : waktu;
    }
    function jadwalWarna(subj) {
        const w = ['#E4ECF7', '#E3F4EC', '#FBF0DC', '#F1E8FA', '#FBE6E6', '#E2F6F8', '#F3EEE4', '#EEF2F8'];
        let h = 0; String(subj).split('').forEach(ch => h = (h * 31 + ch.charCodeAt(0)) % 997); return w[h % w.length];
    }
    // Guru pengampu disimpan terpisah di db.jadwalGuru { RecordID (= RecordID jadwal), Guru }
    // agar tersimpan ke Spreadsheet (sheet X_jadwalGuru) tanpa perlu memperbarui Code.gs.
    function jadwalGuru(id) { return ((db.jadwalGuru || []).find(x => String(x.RecordID) === String(id)) || {}).Guru || ''; }
    function setJadwalGuru(id, nama) {
        if (!db.jadwalGuru) db.jadwalGuru = [];
        nama = String(nama || '').trim();
        db.jadwalGuru = db.jadwalGuru.filter(x => String(x.RecordID) !== String(id));
        if (nama) db.jadwalGuru.push({ RecordID: id, Guru: nama });
    }
    function jadwalDaftarGuru() { return [...new Set((db.jadwalGuru || []).map(x => String(x.Guru || '').trim()).filter(Boolean))].sort(); }
    function jadwalGuruMapel(subj) {   // guru yang terakhir dipakai untuk mapel ini (untuk isian otomatis)
        const ids = db.schedule.filter(s => s.Subject === subj).map(s => s.RecordID).reverse();
        for (const id of ids) { const g = jadwalGuru(id); if (g) return g; }
        return '';
    }
    function jadwalKelasNama(cid) { return cid === 'All' ? 'Semua kelas' : (db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid); }

    function renderSchedule() {
        const fs = document.getElementById('filter-sched-class');
        if (fs && !fs.value && db.classes.length) { let ing = ''; try { ing = localStorage.getItem(KELAS_INGAT_KEY) || ''; } catch (e) { } fs.value = db.classes.some(c => String(c.ClassID) === ing) ? ing : String(db.classes[0].ClassID); }
        const cFilter = document.getElementById('filter-sched-class').value, container = document.getElementById('schedule-container');
        const info = document.getElementById('jam-pelajaran-info');
        if (info) { const c = jamPengaturan(); info.innerHTML = `<b>Jam pelajaran sekolah:</b> mulai ${c.mulai.replace(':', '.')} · 1 jam = ${c.durasi} menit · istirahat ${c.istirahatMenit} menit setelah jam ke-${c.istirahatSetelah}`; }
        if (!cFilter) { container.innerHTML = `<div class="ag-empty"><i class="bi bi-calendar-x"></i><p>Pilih kelas terlebih dahulu.</p></div>`; return; }
        const hariIni = ['Minggu', ...AG_HARI][new Date().getDay()];
        if (!jadwalHariHP) jadwalHariHP = AG_HARI.includes(hariIni) ? hariIni : 'Senin';
        const slot = jamSlot(), mapel = db.subjects || [];
        let html = `<div class="ag-daytabs" role="tablist" aria-label="Hari">${AG_HARI.map(d => `<button type="button" role="tab" class="ag-daytab${d === jadwalHariHP ? ' on' : ''}" aria-selected="${d === jadwalHariHP}" onclick="jadwalHariHP='${d}'; renderSchedule()">${d.slice(0, 3)}</button>`).join('')}</div><div class="ag-week">`;
        AG_HARI.forEach(day => {
            const items = db.schedule.filter(s => s.Day === day && (cFilter === 'All' || String(s.ClassID) === String(cFilter) || s.ClassID === 'All')).sort((a, b) => String(a.TimeStart).localeCompare(String(b.TimeStart)));
            const today = day === hariIni, adding = jadwalTambahHari === day;
            html += `<section class="ag-daycol${today ? ' today' : ''}${day === jadwalHariHP ? ' sel' : ''}" aria-label="${day}">
                <div class="ag-dayhead"><b>${day}</b><span>${today ? 'Hari ini' : items.length + ' pelajaran'}</span></div><div class="ag-daybody">`;
            items.forEach(s => {
                html += `<button type="button" class="ag-lesson" style="background:${jadwalWarna(s.Subject)}" onclick="editSchedule('${escapeHtml(s.RecordID)}')" title="Ubah atau hapus">
                    <small>${escapeHtml(jamLabel(s))}</small><b>${escapeHtml(s.Subject)}</b>${jadwalGuru(s.RecordID) ? `<small class="ag-lesson-guru"><i class="bi bi-person"></i> ${escapeHtml(jadwalGuru(s.RecordID))}</small>` : ''}${cFilter === 'All' || s.ClassID === 'All' ? `<small>${escapeHtml(jadwalKelasNama(s.ClassID))}</small>` : ''}</button>`;
            });
            if (!items.length && !adding) html += '<p class="ag-dayempty">Libur / kosong</p>';
            if (adding) {
                const akhir = items.length ? agMenit(items[items.length - 1].TimeEnd) : null;
                const awalKe = (slot.find(x => akhir !== null && agMenit(x.mulai) >= akhir) || slot[0]).ke;
                html += `<div class="ag-addform">
                    <label>Dari jam ke<select id="jd-dari">${slot.map(x => `<option value="${x.ke}"${x.ke === awalKe ? ' selected' : ''}>${x.ke} (${x.mulai.replace(':', '.')})</option>`).join('')}</select></label>
                    <label>Sampai jam ke<select id="jd-sampai">${slot.map(x => `<option value="${x.ke}"${x.ke === Math.min(awalKe + 1, slot.length) ? ' selected' : ''}>${x.ke} (${x.selesai.replace(':', '.')})</option>`).join('')}</select></label>
                    <label>Mapel<select id="jd-mapel" onchange="const g=document.getElementById('jd-guru'); if (g && !g.value) g.value = jadwalGuruMapel(this.value);"><option value="">-- Pilih --</option>${mapel.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')}</select></label>
                    ${cFilter === 'All' ? `<label>Kelas<select id="jd-kelas">${db.classes.map(c => `<option value="${escapeHtml(c.ClassID)}">${escapeHtml(c.ClassName)}</option>`).join('')}</select></label>` : ''}
                    <label>Guru pengampu <span class="fw-normal">(opsional)</span><input type="text" id="jd-guru" list="jd-guru-list" placeholder="Contoh: Budi Santoso, S.Pd." autocomplete="off"></label>
                    <datalist id="jd-guru-list">${jadwalDaftarGuru().map(g => `<option value="${escapeHtml(g)}">`).join('')}</datalist>
                    <label class="ag-checkline"><input type="checkbox" id="jd-cal" checked> Buat juga di Google Calendar</label>
                    <button type="button" class="ag-btn ag-btn-primary" onclick="jadwalSimpanBaru('${day}')">Simpan</button>
                </div>`;
            }
            html += `<button type="button" class="ag-addbtn" onclick="jadwalTambahHari = jadwalTambahHari === '${day}' ? '' : '${day}'; renderSchedule()">${adding ? 'Batal' : '+ Tambah'}</button></div></section>`;
        });
        container.innerHTML = html + '</div>';
    }
    function showAddScheduleModal() {
        const hariIni = ['Minggu', ...AG_HARI][new Date().getDay()];
        jadwalTambahHari = AG_HARI.includes(hariIni) ? hariIni : 'Senin'; jadwalHariHP = jadwalTambahHari; renderSchedule();
    }
    function jadwalSimpanBaru(day) {
        const cFilter = document.getElementById('filter-sched-class').value, slot = jamSlot();
        const a = slot.find(x => x.ke === Number(document.getElementById('jd-dari').value)), b = slot.find(x => x.ke === Number(document.getElementById('jd-sampai').value));
        const subj = document.getElementById('jd-mapel').value, cid = cFilter === 'All' ? document.getElementById('jd-kelas')?.value : cFilter;
        const guru = (document.getElementById('jd-guru')?.value || '').trim();
        if (!subj) return Swal.fire('Mapel belum dipilih', 'Pilih mata pelajaran. Tambah mapel baru lewat tombol + di menu Data Nilai atau Manajemen Kelas.', 'warning');
        if (!a || !b || b.ke < a.ke) return Swal.fire('Jam tidak sesuai', '"Sampai jam ke" tidak boleh lebih awal dari "Dari jam ke".', 'warning');
        const bentrok = db.schedule.find(s => s.Day === day && String(s.ClassID) === String(cid) && agMenit(s.TimeStart) < agMenit(b.selesai) && agMenit(s.TimeEnd) > agMenit(a.mulai));
        const simpan = () => {
            const idBaru = 'SCH' + Date.now();
            db.schedule.push({ RecordID: idBaru, Day: day, TimeStart: a.mulai, TimeEnd: b.selesai, Subject: subj, ClassID: cid });
            setJadwalGuru(idBaru, guru);
            if (document.getElementById('jd-cal')?.checked && typeof google !== 'undefined') {
                google.script.run.syncToCalendar('schedule', { day, start: a.mulai, end: b.selesai, subject: subj, className: jadwalKelasNama(cid) }, getToken());
            }
            jadwalTambahHari = ''; syncDB(); renderSchedule();
        };
        if (bentrok) {
            Swal.fire({ icon: 'warning', title: 'Jam bertabrakan', text: `Sudah ada ${bentrok.Subject} (${jamLabel(bentrok)}) di ${day}. Tetap simpan?`, showCancelButton: true, confirmButtonText: 'Tetap simpan', cancelButtonText: 'Batal' })
                .then(r => { if (r.isConfirmed) simpan(); });
        } else simpan();
    }
    async function editSchedule(id) {
        const s = db.schedule.find(x => x.RecordID === id); if (!s) return;
        const mapel = db.subjects || [];
        const r = await Swal.fire({
            title: 'Ubah jadwal',
            html: `<div class="text-start">
                <label class="form-label small fw-bold mb-1" for="es-hari">Hari</label><select id="es-hari" class="form-select mb-2">${AG_HARI.map(d => `<option${d === s.Day ? ' selected' : ''}>${d}</option>`).join('')}</select>
                <div class="row g-2 mb-2"><div class="col-6"><label class="form-label small fw-bold mb-1" for="es-mulai">Mulai</label><input type="time" id="es-mulai" class="form-control" value="${escapeHtml(s.TimeStart)}"></div>
                <div class="col-6"><label class="form-label small fw-bold mb-1" for="es-selesai">Selesai</label><input type="time" id="es-selesai" class="form-control" value="${escapeHtml(s.TimeEnd)}"></div></div>
                <label class="form-label small fw-bold mb-1" for="es-mapel">Mapel</label><select id="es-mapel" class="form-select mb-2">${(mapel.includes(s.Subject) ? mapel : [s.Subject, ...mapel]).map(m => `<option${m === s.Subject ? ' selected' : ''}>${escapeHtml(m)}</option>`).join('')}</select>
                <label class="form-label small fw-bold mb-1" for="es-guru">Guru pengampu (opsional)</label><input type="text" id="es-guru" class="form-control mb-2" list="es-guru-list" value="${escapeHtml(jadwalGuru(s.RecordID))}" placeholder="Contoh: Budi Santoso, S.Pd." autocomplete="off"><datalist id="es-guru-list">${jadwalDaftarGuru().map(g => `<option value="${escapeHtml(g)}">`).join('')}</datalist>
                <label class="form-label small fw-bold mb-1" for="es-kelas">Kelas</label><select id="es-kelas" class="form-select">${db.classes.map(c => `<option value="${escapeHtml(c.ClassID)}"${String(c.ClassID) === String(s.ClassID) ? ' selected' : ''}>${escapeHtml(c.ClassName)}</option>`).join('')}${s.ClassID === 'All' ? '<option value="All" selected>Semua kelas</option>' : ''}</select></div>`,
            showCancelButton: true, showDenyButton: true, confirmButtonText: 'Simpan', denyButtonText: 'Hapus jadwal', cancelButtonText: 'Batal',
            preConfirm: () => {
                const v = { Day: document.getElementById('es-hari').value, TimeStart: document.getElementById('es-mulai').value, TimeEnd: document.getElementById('es-selesai').value, Subject: document.getElementById('es-mapel').value, ClassID: document.getElementById('es-kelas').value, guru: document.getElementById('es-guru').value };
                if (!v.TimeStart || !v.TimeEnd || agMenit(v.TimeEnd) <= agMenit(v.TimeStart)) { Swal.showValidationMessage('Jam selesai harus setelah jam mulai.'); return false; }
                return v;
            }
        });
        if (r.isConfirmed) { const { guru, ...v } = r.value; Object.assign(s, v); setJadwalGuru(s.RecordID, guru); syncDB(); renderSchedule(); }
        else if (r.isDenied) deleteSchedule(id);
    }
    function deleteSchedule(id) {
        Swal.fire({ title: 'Hapus jadwal?', text: 'Jadwal pelajaran ini akan dihapus.', icon: 'warning', showCancelButton: true, confirmButtonColor: '#C44747', confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal' })
            .then(result => {
                if (!result.isConfirmed) return;
                db.schedule = db.schedule.filter(s => s.RecordID !== id);
                setJadwalGuru(id, '');
                syncDB(); renderSchedule();
                Swal.fire({ icon: 'success', title: 'Terhapus', timer: 1200, showConfirmButton: false });
            });
    }
    function saveSchedule() { renderSchedule(); }   // nama lama; penyimpanan kini lewat jadwalSimpanBaru / editSchedule
    async function jadwalAturJam() {
        const c = jamPengaturan();
        const r = await Swal.fire({
            title: 'Atur jam pelajaran',
            html: `<div class="text-start">
                <div class="row g-2 mb-2"><div class="col-6"><label class="form-label small fw-bold mb-1" for="jp-mulai">Jam masuk</label><input type="time" id="jp-mulai" class="form-control" value="${c.mulai}"></div>
                <div class="col-6"><label class="form-label small fw-bold mb-1" for="jp-durasi">1 jam pelajaran (menit)</label><input type="number" id="jp-durasi" class="form-control" min="20" max="90" value="${c.durasi}"></div></div>
                <div class="row g-2 mb-2"><div class="col-6"><label class="form-label small fw-bold mb-1" for="jp-ist">Istirahat setelah jam ke</label><input type="number" id="jp-ist" class="form-control" min="0" max="12" value="${c.istirahatSetelah}"></div>
                <div class="col-6"><label class="form-label small fw-bold mb-1" for="jp-istm">Lama istirahat (menit)</label><input type="number" id="jp-istm" class="form-control" min="0" max="90" value="${c.istirahatMenit}"></div></div>
                <label class="form-label small fw-bold mb-1" for="jp-jml">Jumlah jam pelajaran per hari</label><input type="number" id="jp-jml" class="form-control" min="1" max="16" value="${c.jumlah}">
                <p class="small text-muted mt-2 mb-0">Jadwal yang sudah ada tidak berubah. Pengaturan ini dipakai saat menambah jadwal baru.</p></div>`,
            showCancelButton: true, confirmButtonText: 'Simpan', cancelButtonText: 'Batal',
            preConfirm: () => {
                const v = { mulai: document.getElementById('jp-mulai').value, durasi: Number(document.getElementById('jp-durasi').value), istirahatSetelah: Number(document.getElementById('jp-ist').value), istirahatMenit: Number(document.getElementById('jp-istm').value), jumlah: Number(document.getElementById('jp-jml').value) };
                if (!v.mulai || !(v.durasi >= 10) || !(v.jumlah >= 1)) { Swal.showValidationMessage('Lengkapi jam masuk, lama jam pelajaran, dan jumlah jam.'); return false; }
                return v;
            }
        });
        if (!r.isConfirmed) return;
        db.config.jamPelajaran = r.value; syncDB(); renderSchedule();
    }
    async function jadwalSalinHari() {
        const cFilter = document.getElementById('filter-sched-class').value;
        if (!cFilter || cFilter === 'All') return Swal.fire('Pilih satu kelas', 'Penyalinan jadwal dilakukan per kelas. Pilih kelasnya terlebih dahulu.', 'info');
        const opsi = AG_HARI.map(d => `<option>${d}</option>`).join('');
        const r = await Swal.fire({
            title: 'Salin jadwal', html: `<div class="text-start"><label class="form-label small fw-bold mb-1" for="sj-dari">Salin dari</label><select id="sj-dari" class="form-select mb-2">${opsi}</select>
                <label class="form-label small fw-bold mb-1" for="sj-ke">Ke hari</label><select id="sj-ke" class="form-select">${opsi.replace('<option>Selasa</option>', '<option selected>Selasa</option>')}</select></div>`,
            showCancelButton: true, confirmButtonText: 'Salin', cancelButtonText: 'Batal',
            preConfirm: () => { const v = { dari: document.getElementById('sj-dari').value, ke: document.getElementById('sj-ke').value }; if (v.dari === v.ke) { Swal.showValidationMessage('Pilih dua hari yang berbeda.'); return false; } return v; }
        });
        if (!r.isConfirmed) return;
        const sumber = db.schedule.filter(s => s.Day === r.value.dari && String(s.ClassID) === String(cFilter));
        if (!sumber.length) return Swal.fire('Tidak ada jadwal', `Belum ada jadwal di hari ${r.value.dari} untuk kelas ini.`, 'info');
        let n = 0;
        sumber.forEach((s, i) => {
            if (db.schedule.some(x => x.Day === r.value.ke && String(x.ClassID) === String(cFilter) && x.TimeStart === s.TimeStart && x.Subject === s.Subject)) return;
            const idSalin = 'SCH' + Date.now() + '_' + i;
            db.schedule.push({ RecordID: idSalin, Day: r.value.ke, TimeStart: s.TimeStart, TimeEnd: s.TimeEnd, Subject: s.Subject, ClassID: s.ClassID });
            setJadwalGuru(idSalin, jadwalGuru(s.RecordID)); n++;
        });
        syncDB(); jadwalHariHP = r.value.ke; renderSchedule();
        Swal.fire({ icon: 'success', title: `${n} jadwal disalin ke ${r.value.ke}`, timer: 1800, showConfirmButton: false });
    }

    // --- Manajemen Kelas (Pemisahan Tab Siswa/Kelas & Mata Pelajaran) ---
    let editingManajemenMapelName = null;

    function switchKelasTab(tab) {
        const m = tab === 'mapel';
        document.getElementById('kelas-subview-siswa').style.display = m ? 'none' : '';
        const mv = document.getElementById('kelas-subview-mapel'); if (mv) mv.style.display = m ? 'block' : 'none';
        document.getElementById('btn-tab-kelas-siswa').classList.toggle('active', !m);
        document.getElementById('btn-tab-kelas-mapel')?.classList.toggle('active', m);
        if (m) renderManajemenMapelTable(); else renderStudentsTable();
    }

    function renderManajemenMapelTable() {
        if (!db.subjects) db.subjects = [];
        const tbody = document.getElementById('manajemen-mapel-tbody');
        const badge = document.getElementById('manajemen-mapel-count-badge');
        if (badge) badge.innerText = `${db.subjects.length} Mata Pelajaran`;
        if (!tbody) return;

        if (db.subjects.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4"><i class="bi bi-journal-x fs-3 d-block mb-1"></i>Belum ada mata pelajaran. Silakan tambahkan melalui form di atas.</td></tr>';
            return;
        }

        let html = '';
        db.subjects.forEach((m, idx) => {
            const countNilai = db.grades.filter(g => g.Subject === m).length;
            const countJurnal = db.journal.filter(j => j.Subject === m).length;
            const countJadwal = db.schedule.filter(s => s.Subject === m).length;

            html += `<tr>
                <td class="text-center fw-bold align-middle">${idx + 1}</td>
                <td class="align-middle">
                    <span class="fw-bold" style="color: var(--navy-deep);">${escapeHtml(m)}</span>
                </td>
                <td class="text-center align-middle">
                    <div class="d-inline-flex flex-wrap gap-1 justify-content-center">
                        <span class="badge bg-light text-primary border" title="Terhubung ke Data Nilai (${countNilai} data)"><i class="bi bi-award"></i> Nilai (${countNilai})</span>
                        <span class="badge bg-light text-success border" title="Terhubung ke Jurnal Harian (${countJurnal} data)"><i class="bi bi-journal-text"></i> Jurnal (${countJurnal})</span>
                        <span class="badge bg-light text-warning text-dark border" title="Terhubung ke Jadwal Pelajaran (${countJadwal} data)"><i class="bi bi-clock"></i> Jadwal (${countJadwal})</span>
                    </div>
                </td>
                <td class="text-center align-middle text-nowrap">
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editManajemenMapel('${encodeURIComponent(m)}')" title="Edit Nama Mapel"><i class="bi bi-pencil-square"></i> Edit</button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteMapel('${encodeURIComponent(m)}')" title="Hapus Mapel"><i class="bi bi-trash"></i> Hapus</button>
                </td>
            </tr>`;
        });
        const sisa = mapelTertinggal();
        if (sisa.length) {
            html += `<tr><td colspan="4" class="py-3" style="background:#FFF8E6">
                <div class="fw-semibold mb-1"><i class="bi bi-exclamation-triangle text-warning"></i> Data mapel yang sudah dihapus masih tersimpan</div>
                <div class="small text-muted mb-2">Mapel ini tidak ada lagi di daftar, tetapi nilainya masih tersimpan dari sebelum pembaruan aplikasi. Hapus datanya agar benar-benar bersih.</div>
                <div class="d-flex flex-wrap gap-2">${sisa.map(m => `<button class="btn btn-sm btn-outline-danger" onclick="deleteMapel('${encodeURIComponent(m)}', true)"><i class="bi bi-trash"></i> ${escapeHtml(m)}</button>`).join('')}</div>
            </td></tr>`;
        }
        tbody.innerHTML = html;
    }

    function handleSaveManajemenMapel(e) {
        e.preventDefault();
        const input = document.getElementById('manajemen-mapel-input');
        if (!input) return;
        const mapelName = input.value.trim();
        if (!mapelName) return;

        if (!db.subjects) db.subjects = [];

        if (editingManajemenMapelName) {
            // Mode Edit
            const oldName = editingManajemenMapelName;
            if (mapelName !== oldName && db.subjects.includes(mapelName)) {
                return Swal.fire('Gagal', 'Nama mata pelajaran tersebut sudah ada di daftar!', 'error');
            }

            const idx = db.subjects.indexOf(oldName);
            if (idx > -1) db.subjects[idx] = mapelName;

            // Perbarui data yang terhubung ke mapel ini
            gantiNamaDataMapel(oldName, mapelName);

            cancelEditManajemenMapel();
            populateMapelSelects();
            syncDB();
            renderManajemenMapelTable();

            // Refresh tampilan lain yang mungkin aktif
            if (document.getElementById('view-nilai').classList.contains('active')) loadNilaiData();
            if (document.getElementById('view-jurnal').classList.contains('active')) renderJurnal();
            if (document.getElementById('view-jadwal').classList.contains('active')) renderSchedule();

            Swal.fire('Tersimpan', `Mata Pelajaran berhasil diubah menjadi "${mapelName}".`, 'success');
        } else {
            // Mode Tambah Baru
            if (db.subjects.includes(mapelName)) {
                return Swal.fire('Info', 'Mata Pelajaran tersebut sudah ada di daftar.', 'info');
            }

            db.subjects.push(mapelName);
            input.value = '';
            populateMapelSelects();
            syncDB();
            renderManajemenMapelTable();

            Swal.fire('Berhasil!', `Mata Pelajaran "${mapelName}" berhasil ditambahkan dan langsung terhubung ke Data Nilai, Jurnal Harian, dan Jadwal Pelajaran.`, 'success');
        }
    }

    function editManajemenMapel(encodedName) {
        const name = decodeURIComponent(encodedName);
        editingManajemenMapelName = name;

        const input = document.getElementById('manajemen-mapel-input');
        const title = document.getElementById('manajemen-mapel-form-title');
        const btnSave = document.getElementById('btn-save-manajemen-mapel');
        const btnCancel = document.getElementById('btn-cancel-manajemen-mapel');

        if (input) input.value = name;
        if (title) title.innerHTML = '<i class="bi bi-pencil-square text-warning"></i> Form Edit Mata Pelajaran';
        if (btnSave) btnSave.innerHTML = '<i class="bi bi-save me-1"></i> Perbarui Mapel';
        if (btnCancel) btnCancel.style.display = 'inline-block';

        input?.focus();
        title?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function cancelEditManajemenMapel() {
        editingManajemenMapelName = null;
        const input = document.getElementById('manajemen-mapel-input');
        const title = document.getElementById('manajemen-mapel-form-title');
        const btnSave = document.getElementById('btn-save-manajemen-mapel');
        const btnCancel = document.getElementById('btn-cancel-manajemen-mapel');

        if (input) input.value = '';
        if (title) title.innerHTML = '<i class="bi bi-plus-circle" style="color: var(--teal-accent);"></i> Form Tambah Mata Pelajaran Baru';
        if (btnSave) btnSave.innerHTML = '<i class="bi bi-plus-lg me-1"></i> Simpan Mapel';
        if (btnCancel) btnCancel.style.display = 'none';
    }

    // --- Poin Siswa (Pemisahan Tab Input Poin & Riwayat Poin) ---
    // =====================================================================
    // POIN SISWA — pilih jenis → kejadian → centang beberapa siswa sekaligus → simpan.
    // Struktur data TIDAK berubah: db.poin { RecordID, ClassID, StudentID, Tanggal, PoinReward, PoinPelanggaran, Keterangan }.
    // Daftar kejadian disimpan di db.config.poinKejadian (bisa diubah guru).
    // =====================================================================
    const POIN_KEJADIAN_BAWAAN = [
        { nama: 'Terlambat masuk kelas', poin: -5 }, { nama: 'Tidak mengerjakan PR', poin: -5 }, { nama: 'Atribut tidak lengkap', poin: -3 },
        { nama: 'Membuang sampah sembarangan', poin: -3 }, { nama: 'Alpha tanpa keterangan', poin: -10 }, { nama: 'Berkelahi', poin: -20 },
        { nama: 'Aktif di kelas', poin: 5 }, { nama: 'Membantu teman', poin: 5 }, { nama: 'Menjaga kebersihan kelas', poin: 5 },
        { nama: 'Petugas upacara', poin: 10 }, { nama: 'Juara lomba', poin: 20 }
    ];
    let poinJenis = 'neg', poinKejadianKe = 0, poinPilih = new Set(), poinCari = '';
    function poinDaftarKejadian() {
        const d = db.config && Array.isArray(db.config.poinKejadian) && db.config.poinKejadian.length ? db.config.poinKejadian : POIN_KEJADIAN_BAWAAN;
        return d.filter(k => k && k.nama && Number(k.poin));
    }
    function poinFmt(n) { return (n > 0 ? '+' : '') + n; }

    function switchPoinTab(tab) {
        const r = tab === 'riwayat';
        document.getElementById('poin-subview-input').style.display = r ? 'none' : '';
        document.getElementById('poin-subview-riwayat').style.display = r ? 'block' : 'none';
        document.getElementById('btn-tab-poin-input').classList.toggle('active', !r);
        document.getElementById('btn-tab-poin-riwayat').classList.toggle('active', r);
        if (r) {
            const f = document.getElementById('filter-poin-kelas'), cid = document.getElementById('poin-kelas')?.value;
            if (f && cid) f.value = cid;
            loadPoinData();
        } else renderPoinInput();
    }
    function populatePoinStudentSelect() { poinPilih = new Set(); renderPoinInput(); }
    function updateQuickPoinSummary() { if (document.getElementById('poin-subview-input')?.style.display !== 'none') renderPoinInput(); }

    function renderPoinInput() {
        const box = document.getElementById('poin-subview-input'); if (!box) return;
        const cid = document.getElementById('poin-kelas')?.value;
        if (!cid) { box.innerHTML = '<div class="card-custom"><div class="card-body"><div class="alert alert-secondary text-center mb-0">Pilih kelas terlebih dahulu.</div></div></div>'; return; }
        const stds = absenSiswaTgl(cid, agTglHariIni());
        if (!stds.length) { box.innerHTML = '<div class="card-custom"><div class="card-body"><div class="alert alert-secondary text-center mb-0">Belum ada siswa di kelas ini. Tambahkan siswa di menu Manajemen Kelas.</div></div></div>'; return; }
        const ids = new Set(stds.map(s => String(s.StudentID)));
        poinPilih = new Set([...poinPilih].filter(x => ids.has(x)));
        const semua = poinDaftarKejadian(), daftar = semua.filter(k => poinJenis === 'neg' ? Number(k.poin) < 0 : Number(k.poin) > 0);
        if (poinKejadianKe !== 'lain' && (poinKejadianKe >= daftar.length || poinKejadianKe < 0)) poinKejadianKe = daftar.length ? 0 : 'lain';
        const total = {}; stds.forEach(s => total[s.StudentID] = 0);
        (db.poin || []).filter(p => String(p.ClassID) === String(cid)).forEach(p => { if (total[p.StudentID] !== undefined) total[p.StudentID] += (Number(p.PoinReward) || 0) - (Number(p.PoinPelanggaran) || 0); });

        let html = `<div class="ag-split"><div class="card-custom ag-split-main"><div class="card-body ag-panel">
            <div class="ag-steptitle">1 · Jenis poin</div>
            <div class="ag-jenis">
                <button type="button" class="ag-jenis-btn neg${poinJenis === 'neg' ? ' on' : ''}" aria-pressed="${poinJenis === 'neg'}" onclick="poinSetJenis('neg')">− Pelanggaran</button>
                <button type="button" class="ag-jenis-btn pos${poinJenis === 'pos' ? ' on' : ''}" aria-pressed="${poinJenis === 'pos'}" onclick="poinSetJenis('pos')">+ Prestasi</button>
            </div>
            <div class="ag-steprow"><div class="ag-steptitle">2 · Kejadian</div><button type="button" class="ag-linkbtn" onclick="poinAturKejadian()">Atur daftar kejadian</button></div>
            <div class="ag-chips">`;
        daftar.forEach((k, i) => {
            const on = poinKejadianKe === i;
            html += `<button type="button" class="ag-chip${on ? ' on' : ''}" aria-pressed="${on}" onclick="poinSetKejadian(${i})">${escapeHtml(k.nama)} <b class="${k.poin < 0 ? 't-A' : 't-H'}">${poinFmt(Number(k.poin))}</b></button>`;
        });
        html += `<button type="button" class="ag-chip ag-chip-dash${poinKejadianKe === 'lain' ? ' on' : ''}" aria-pressed="${poinKejadianKe === 'lain'}" onclick="poinSetKejadian('lain')">Lainnya…</button></div>`;
        if (poinKejadianKe === 'lain') {
            html += `<div class="ag-newform">
                <label class="ag-grow">Keterangan<input type="text" id="poin-lain-ket" placeholder="${poinJenis === 'neg' ? 'Contoh: Bermain HP saat pelajaran' : 'Contoh: Juara kelas kaligrafi'}" oninput="poinSegarkanBar()"></label>
                <label>Poin<input type="number" id="poin-lain-nilai" min="1" value="5" style="width:96px" oninput="poinSegarkanBar()"></label>
            </div>`;
        }
        html += `<div class="ag-steprow"><div class="ag-steptitle">3 · Pilih siswa <span class="ag-steptitle-note" id="poin-jml-pilih">(${poinPilih.size} dipilih)</span></div>
                <span><button type="button" class="ag-linkbtn" onclick="poinPilihSemua(true)">Pilih semua</button> <button type="button" class="ag-linkbtn" onclick="poinPilihSemua(false)">Kosongkan</button></span></div>
            <label class="ag-search"><i class="bi bi-search"></i><span class="visually-hidden">Cari nama siswa</span>
                <input type="search" placeholder="Cari nama siswa" value="${escapeHtml(poinCari)}" oninput="poinCari=this.value; agSaringNama('poin-list', this.value)"></label>
            <div class="ag-checkgrid" role="group" aria-label="Pilih siswa" id="poin-list">`;
        const q = poinCari.trim().toLowerCase();
        stds.forEach(s => {
            const on = poinPilih.has(String(s.StudentID)), t = total[s.StudentID], sid = escapeHtml(s.StudentID);
            html += `<button type="button" role="checkbox" aria-checked="${on}" class="ag-checkrow${on ? ' on' : ''}" data-sid="${sid}" data-nama="${escapeHtml(String(s.StudentName).toLowerCase())}" onclick="poinToggleSiswa(this)"${!q || String(s.StudentName).toLowerCase().includes(q) ? '' : ' hidden'}>
                <span class="ag-checkbox"><i class="bi bi-check-lg"></i></span><span class="ag-checkname">${escapeHtml(s.StudentName)}</span>
                <span class="ag-badge ${t < 0 ? 'b-rendah' : t > 0 ? 'b-tuntas' : 'b-kosong'}">${poinFmt(t)} poin</span></button>`;
        });
        html += `</div>
            <div class="ag-savebar"><span id="poin-ringkas"></span><button type="button" class="ag-btn ag-btn-accent" id="poin-btn-simpan" onclick="poinSimpan()"><i class="bi bi-save"></i> Simpan poin</button></div>
        </div></div>`;
        // Catatan terbaru kelas ini
        const terbaru = (db.poin || []).filter(p => String(p.ClassID) === String(cid)).slice().sort((a, b) => String(b.Tanggal).localeCompare(String(a.Tanggal)) || String(b.RecordID).localeCompare(String(a.RecordID))).slice(0, 8);
        html += `<div class="card-custom ag-split-side"><div class="card-body"><div class="ag-steptitle mb-2">Catatan terbaru</div>`;
        if (!terbaru.length) html += '<p class="text-muted small mb-0">Belum ada catatan poin di kelas ini.</p>';
        terbaru.forEach(p => {
            const n = (Number(p.PoinReward) || 0) - (Number(p.PoinPelanggaran) || 0);
            const nm = db.students.find(s => String(s.StudentID) === String(p.StudentID))?.StudentName || '-';
            html += `<div class="ag-recent"><span class="ag-recent-pt ${n < 0 ? 'b-rendah' : 'b-tuntas'}">${poinFmt(n)}</span>
                <div class="ag-recent-txt"><b>${escapeHtml(nm)}</b><small>${escapeHtml(agTglPendek(p.Tanggal))} · ${escapeHtml(p.Keterangan || '-')}</small></div>
                <button type="button" class="ag-iconbtn ag-iconbtn-sm" onclick="deletePoin('${escapeHtml(p.RecordID)}')" title="Hapus catatan" aria-label="Hapus catatan ${escapeHtml(nm)}"><i class="bi bi-x-lg"></i></button></div>`;
        });
        html += `<button type="button" class="ag-linkbtn mt-2" onclick="switchPoinTab('riwayat')">Lihat semua riwayat &amp; rekap</button></div></div></div>`;
        box.innerHTML = html;
        poinSegarkanBar();
    }
    function poinKejadianAktif() {
        if (poinKejadianKe === 'lain') {
            const ket = (document.getElementById('poin-lain-ket')?.value || '').trim(), n = Math.abs(parseInt(document.getElementById('poin-lain-nilai')?.value, 10) || 0);
            return { nama: ket, poin: poinJenis === 'neg' ? -n : n };
        }
        const d = poinDaftarKejadian().filter(k => poinJenis === 'neg' ? Number(k.poin) < 0 : Number(k.poin) > 0)[poinKejadianKe];
        return d ? { nama: d.nama, poin: Number(d.poin) } : { nama: '', poin: 0 };
    }
    function poinSegarkanBar() {
        const el = document.getElementById('poin-ringkas'); if (!el) return;
        const k = poinKejadianAktif(), n = poinPilih.size, tgl = document.getElementById('poin-tanggal')?.value;
        el.textContent = !n ? 'Centang siswa yang akan diberi poin.' : (!k.nama || !k.poin) ? 'Lengkapi keterangan dan jumlah poin.' :
            `${k.nama} (${poinFmt(k.poin)}) untuk ${n} siswa · ${tgl ? formatTanggalIndo(tgl) : 'tanpa tanggal'}`;
        const j = document.getElementById('poin-jml-pilih'); if (j) j.textContent = `(${n} dipilih)`;
        document.getElementById('poin-btn-simpan')?.classList.toggle('is-off', !n || !k.nama || !k.poin);
    }
    function poinSetJenis(j) { poinJenis = j; poinKejadianKe = 0; renderPoinInput(); }
    function poinSetKejadian(i) { poinKejadianKe = i; renderPoinInput(); if (i === 'lain') document.getElementById('poin-lain-ket')?.focus(); }
    function poinToggleSiswa(btn) {
        const sid = btn.dataset.sid, on = !poinPilih.has(sid);
        if (on) poinPilih.add(sid); else poinPilih.delete(sid);
        btn.classList.toggle('on', on); btn.setAttribute('aria-checked', on); poinSegarkanBar();
    }
    function poinPilihSemua(v) {
        document.querySelectorAll('#poin-list .ag-checkrow').forEach(b => { if (b.hidden) return; if (v) poinPilih.add(b.dataset.sid); else poinPilih.delete(b.dataset.sid); b.classList.toggle('on', v); b.setAttribute('aria-checked', v); });
        poinSegarkanBar();
    }
    function poinSimpan() {
        const cid = document.getElementById('poin-kelas')?.value, tgl = document.getElementById('poin-tanggal')?.value, k = poinKejadianAktif();
        if (!cid) return Swal.fire('Kelas belum dipilih', 'Pilih kelas terlebih dahulu.', 'warning');
        if (!tgl) return Swal.fire('Tanggal belum diisi', 'Isi tanggal kejadian.', 'warning');
        if (!k.nama || !k.poin) return Swal.fire('Kejadian belum lengkap', 'Pilih kejadian atau isi keterangan dan jumlah poinnya.', 'warning');
        if (!poinPilih.size) return Swal.fire('Belum ada siswa', 'Centang minimal satu siswa.', 'warning');
        if (!db.poin) db.poin = [];
        const t = Date.now(), n = poinPilih.size;
        [...poinPilih].forEach((sid, i) => db.poin.push({
            RecordID: 'P' + t + (i ? '_' + i : ''), ClassID: cid, StudentID: sid, Tanggal: tgl,
            PoinReward: k.poin > 0 ? k.poin : 0, PoinPelanggaran: k.poin < 0 ? -k.poin : 0, Keterangan: k.nama
        }));
        poinPilih = new Set(); syncDB(); renderPoinInput();
        Swal.fire({ icon: 'success', title: 'Poin tersimpan', text: `${k.nama} (${poinFmt(k.poin)}) untuk ${n} siswa.`, timer: 1800, showConfirmButton: false });
    }
    async function poinAturKejadian() {
        const teks = poinDaftarKejadian().map(k => `${k.nama} = ${poinFmt(Number(k.poin))}`).join('\n');
        const r = await Swal.fire({
            title: 'Atur daftar kejadian',
            html: '<p class="small text-muted mb-2 text-start">Satu kejadian per baris, format: <b>Nama kejadian = poin</b>. Pakai tanda minus untuk pelanggaran, contoh <code>Terlambat = -5</code> atau <code>Juara lomba = +20</code>.</p>',
            input: 'textarea', inputValue: teks, inputAttributes: { rows: 10, 'aria-label': 'Daftar kejadian' },
            showCancelButton: true, showDenyButton: true, confirmButtonText: 'Simpan', denyButtonText: 'Kembalikan bawaan', cancelButtonText: 'Batal',
            preConfirm: v => {
                const out = [];
                for (const baris of String(v).split('\n')) {
                    if (!baris.trim()) continue;
                    const m = baris.match(/^(.*?)\s*=\s*([+-]?\d+)\s*$/);
                    if (!m || !m[1].trim() || !Number(m[2])) { Swal.showValidationMessage('Baris tidak sesuai format: ' + baris); return false; }
                    out.push({ nama: m[1].trim(), poin: Number(m[2]) });
                }
                if (!out.length) { Swal.showValidationMessage('Isi minimal satu kejadian.'); return false; }
                return out;
            }
        });
        if (r.isConfirmed) db.config.poinKejadian = r.value;
        else if (r.isDenied) delete db.config.poinKejadian;
        else return;
        poinKejadianKe = 0; syncDB(); renderPoinInput();
    }
    async function editPoin(id) {
        const p = (db.poin || []).find(x => x.RecordID === id); if (!p) return;
        const n = (Number(p.PoinReward) || 0) - (Number(p.PoinPelanggaran) || 0);
        const nm = db.students.find(s => String(s.StudentID) === String(p.StudentID))?.StudentName || '-';
        const r = await Swal.fire({
            title: 'Ubah catatan poin',
            html: `<div class="text-start"><p class="fw-bold mb-2">${escapeHtml(nm)}</p>
                <label class="form-label small fw-bold mb-1" for="ep-tgl">Tanggal</label><input type="date" id="ep-tgl" class="form-control mb-2" value="${escapeHtml(p.Tanggal || '')}">
                <label class="form-label small fw-bold mb-1" for="ep-ket">Keterangan</label><input type="text" id="ep-ket" class="form-control mb-2" value="${escapeHtml(p.Keterangan || '')}">
                <label class="form-label small fw-bold mb-1" for="ep-poin">Poin (pakai minus untuk pelanggaran)</label><input type="number" id="ep-poin" class="form-control" value="${n}"></div>`,
            showCancelButton: true, confirmButtonText: 'Simpan', cancelButtonText: 'Batal',
            preConfirm: () => {
                const v = parseInt(document.getElementById('ep-poin').value, 10);
                if (!v) { Swal.showValidationMessage('Poin tidak boleh 0.'); return false; }
                return { tgl: document.getElementById('ep-tgl').value, ket: document.getElementById('ep-ket').value.trim(), v };
            }
        });
        if (!r.isConfirmed) return;
        p.Tanggal = r.value.tgl; p.Keterangan = r.value.ket; p.PoinReward = r.value.v > 0 ? r.value.v : 0; p.PoinPelanggaran = r.value.v < 0 ? -r.value.v : 0;
        syncDB(); loadPoinData(); renderPoinInput();
    }
    function cancelEditPoin() { editingPoinId = null; }
    function deletePoin(id) {
        Swal.fire({ title: 'Hapus catatan poin?', text: 'Catatan poin siswa ini akan dihapus permanen.', icon: 'warning', showCancelButton: true, confirmButtonColor: '#C44747', confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal' })
            .then(result => {
                if (!result.isConfirmed) return;
                db.poin = db.poin.filter(p => p.RecordID !== id);
                syncDB(); loadPoinData(); renderPoinInput();
                Swal.fire({ icon: 'success', title: 'Terhapus', timer: 1200, showConfirmButton: false });
            });
    }

    function loadPoinData() {
        const cid = document.getElementById('filter-poin-kelas')?.value;
        const jenisFilter = document.getElementById('filter-poin-jenis')?.value || 'all';
        const searchQuery = (document.getElementById('search-poin-text')?.value || '').toLowerCase().trim();
        const tbody = document.getElementById('poin-tbody'), rekapTbody = document.getElementById('poin-rekap-tbody');

        if (!tbody || !rekapTbody) return;

        if (!cid) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted"><i class="bi bi-arrow-up-circle fs-3 d-block mb-1 text-primary"></i>Silakan pilih kelas terlebih dahulu untuk melihat data poin.</td></tr>';
            rekapTbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-muted">Pilih kelas terlebih dahulu.</td></tr>';
            return;
        }

        let records = db.poin.filter(p => cid === 'All' || String(p.ClassID) === String(cid))
            .slice().sort((a, b) => String(b.Tanggal).localeCompare(String(a.Tanggal)));

        // Filter berdasarkan jenis / kategori
        if (jenisFilter === 'reward') {
            records = records.filter(p => (Number(p.PoinReward) || 0) > 0);
        } else if (jenisFilter === 'pelanggaran') {
            records = records.filter(p => (Number(p.PoinPelanggaran) || 0) > 0);
        }

        // Filter pencarian
        if (searchQuery) {
            records = records.filter(p => {
                const sName = (db.students.find(s => s.StudentID === p.StudentID)?.StudentName || '').toLowerCase();
                const ket = (p.Keterangan || '').toLowerCase();
                return sName.includes(searchQuery) || ket.includes(searchQuery);
            });
        }

        if (records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted"><i class="bi bi-journal-x fs-3 d-block mb-1"></i>Belum ada catatan poin siswa yang cocok dengan filter.</td></tr>';
            rekapTbody.innerHTML = '<tr><td colspan="4" class="text-center py-3 text-muted">Belum ada data poin siswa.</td></tr>';
            return;
        }

        let html = '';
        records.forEach(p => {
            const student = db.students.find(s => s.StudentID === p.StudentID);
            const name = student ? student.StudentName : '(Siswa tidak ditemukan)';
            const className = db.classes.find(c => String(c.ClassID) === String(p.ClassID))?.ClassName || p.ClassID;
            const reward = Number(p.PoinReward) || 0, pelanggaran = Number(p.PoinPelanggaran) || 0;
            const total = reward - pelanggaran;
            const tglFormatted = formatTanggalIndo(p.Tanggal);

            html += `<tr>
                <td class="fw-bold">${tglFormatted}</td>
                <td class="fw-semibold text-primary">${escapeHtml(name)}</td>
                <td><span class="badge bg-light text-secondary border">${escapeHtml(className)}</span></td>
                <td class="text-center text-success fw-bold">${reward > 0 ? '+' + reward : '-'}</td>
                <td class="text-center text-danger fw-bold">${pelanggaran > 0 ? '-' + pelanggaran : '-'}</td>
                <td class="text-center fw-bold ${total >= 0 ? 'text-success' : 'text-danger'}">${total >= 0 ? '+' : ''}${total}</td>
                <td><small class="text-secondary">${escapeHtml(p.Keterangan || '-')}</small></td>
                <td class="text-nowrap text-center">
                    <button class="btn btn-sm btn-outline-primary me-1 mb-1" onclick="editPoin('${p.RecordID}')" title="Edit"><i class="bi bi-pencil-square"></i> Edit</button>
                    <button class="btn btn-sm btn-outline-danger mb-1" onclick="deletePoin('${p.RecordID}')" title="Hapus"><i class="bi bi-trash"></i></button>
                </td>
            </tr>`;
        });
        tbody.innerHTML = html;

        // Rekap total akumulasi poin per siswa
        let rekap = {};
        records.forEach(p => {
            if (!rekap[p.StudentID]) rekap[p.StudentID] = { reward: 0, pelanggaran: 0 };
            rekap[p.StudentID].reward += Number(p.PoinReward) || 0;
            rekap[p.StudentID].pelanggaran += Number(p.PoinPelanggaran) || 0;
        });

        let rekapHtml = '';
        Object.keys(rekap).sort((a, b) => {
            const nameA = db.students.find(s => s.StudentID === a)?.StudentName || '';
            const nameB = db.students.find(s => s.StudentID === b)?.StudentName || '';
            return nameA.localeCompare(nameB);
        }).forEach(sid => {
            const student = db.students.find(s => s.StudentID === sid);
            const name = student ? student.StudentName : '(Siswa tidak ditemukan)';
            const r = rekap[sid], total = r.reward - r.pelanggaran;
            rekapHtml += `<tr>
                <td class="fw-bold text-primary">${escapeHtml(name)}</td>
                <td class="text-center text-success fw-bold">+${r.reward}</td>
                <td class="text-center text-danger fw-bold">-${r.pelanggaran}</td>
                <td class="text-center fw-bold ${total >= 0 ? 'text-success' : 'text-danger'}">${total >= 0 ? '+' : ''}${total}</td>
            </tr>`;
        });
        rekapTbody.innerHTML = rekapHtml;
    }

    // --- Unduh Excel Poin Siswa Berformat Sekolah Profesional ---
    async function downloadPoinExcelSederhana() {
        const cid = document.getElementById('filter-poin-kelas')?.value || document.getElementById('poin-kelas')?.value;
        if (!cid) return Swal.fire('Error', 'Silakan pilih kelas terlebih dahulu sebelum mengunduh Excel!', 'error');

        const jenisFilter = document.getElementById('filter-poin-jenis')?.value || 'all';
        const searchQuery = (document.getElementById('search-poin-text')?.value || '').toLowerCase().trim();

        let records = db.poin.filter(p => cid === 'All' || String(p.ClassID) === String(cid))
            .slice().sort((a, b) => String(b.Tanggal).localeCompare(String(a.Tanggal)));

        if (jenisFilter === 'reward') records = records.filter(p => (Number(p.PoinReward) || 0) > 0);
        else if (jenisFilter === 'pelanggaran') records = records.filter(p => (Number(p.PoinPelanggaran) || 0) > 0);

        if (searchQuery) {
            records = records.filter(p => {
                const sName = (db.students.find(s => s.StudentID === p.StudentID)?.StudentName || '').toLowerCase();
                const ket = (p.Keterangan || '').toLowerCase();
                return sName.includes(searchQuery) || ket.includes(searchQuery);
            });
        }

        const className = cid === 'All' ? 'Semua Kelas' : (db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid);
        const schoolName = (db.config.userSchool || 'SEKOLAH DASAR / MENENGAH').toUpperCase();
        const teacherName = db.config.userName || RAPOR_KOSONG;

        const curDate = new Date();
        const curYear = curDate.getFullYear();
        const curMonth = curDate.getMonth() + 1;
        const academicYear = curMonth >= 7 ? `${curYear}/${curYear + 1}` : `${curYear - 1}/${curYear}`;
        const semester = curMonth >= 7 ? 'Ganjil' : 'Genap';
        const signDateStr = formatTanggalIndo(tanggalHariIni()).replace(/^[A-Za-z]+,\s*/, '');

        let filterLabel = 'Semua Kategori';
        if (jenisFilter === 'reward') filterLabel = 'Hanya Reward / Prestasi (+)';
        else if (jenisFilter === 'pelanggaran') filterLabel = 'Hanya Pelanggaran (-)';

        Swal.fire({
            title: 'Menyiapkan Excel...',
            text: 'Menyusun tabel Excel poin siswa format sekolah profesional...',
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading(); }
        });

        try {
            await ensureXLSX();
            const wb = XLSX.utils.book_new();

            // ==========================================
            // SHEET 1: REKAPITULASI POIN SISWA (TABEL UTAMA KELAS)
            // ==========================================
            let allStudentsInClass = db.students.filter(s => cid === 'All' || String(s.ClassID) === String(cid))
                .slice().sort((a, b) => a.StudentName.localeCompare(b.StudentName));

            // Jika tidak ada data siswa khusus, ambil dari record poin
            if (allStudentsInClass.length === 0 && records.length > 0) {
                let sMap = {};
                records.forEach(r => {
                    if (!sMap[r.StudentID]) {
                        sMap[r.StudentID] = true;
                        allStudentsInClass.push({ StudentID: r.StudentID, StudentName: r.StudentID, ClassID: r.ClassID });
                    }
                });
            }

            let rekapMap = {};
            allStudentsInClass.forEach(s => {
                rekapMap[s.StudentID] = {
                    id: s.StudentID,
                    name: s.StudentName,
                    classId: s.ClassID,
                    reward: 0,
                    pelanggaran: 0
                };
            });

            // Akumulasi seluruh catatan poin untuk siswa di kelas ini
            db.poin.filter(p => cid === 'All' || String(p.ClassID) === String(cid)).forEach(p => {
                if (rekapMap[p.StudentID]) {
                    rekapMap[p.StudentID].reward += Number(p.PoinReward) || 0;
                    rekapMap[p.StudentID].pelanggaran += Number(p.PoinPelanggaran) || 0;
                }
            });

            let rekapAOA = [
                [schoolName],
                ["REKAPITULASI AKUMULASI POIN & PRESTASI KARAKTER SISWA"],
                [`TAHUN PELAJARAN ${academicYear} - SEMESTER ${semester.toUpperCase()}`],
                [],
                ["", "Satuan Pendidikan", `: ${schoolName}`, "", "", "Kelas / Rombel", `: ${className}`, ""],
                ["", "Guru Pengampu / BK", `: ${teacherName}`, "", "", "Tanggal Unduh", `: ${signDateStr}`, ""],
                [],
                ["NO", "NISN / ID SISWA", "NAMA LENGKAP SISWA", "KELAS", "TOTAL REWARD (+)", "TOTAL PELANGGARAN (-)", "TOTAL AKUMULASI POIN", "PREDIKAT / STATUS PEMBINAAN"]
            ];

            let sumAllReward = 0;
            let sumAllPelanggaran = 0;
            let sumAllAkumulasi = 0;
            let studentRowIdx = 1;

            allStudentsInClass.forEach(s => {
                const r = rekapMap[s.StudentID] || { reward: 0, pelanggaran: 0 };
                const net = r.reward - r.pelanggaran;
                const sClass = db.classes.find(c => String(c.ClassID) === String(s.ClassID))?.ClassName || className;

                sumAllReward += r.reward;
                sumAllPelanggaran += r.pelanggaran;
                sumAllAkumulasi += net;

                let status = 'Baik / Tertib';
                if (net >= 20) status = 'Sangat Teladan / Berprestasi Tinggi';
                else if (net >= 10) status = 'Teladan / Berprestasi';
                else if (net < 0 && net >= -10) status = 'Perlu Pembinaan Ringan';
                else if (net < -10 && net >= -25) status = 'Perlu Bimbingan Konseling (BK)';
                else if (net < -25) status = 'Panggilan Orang Tua / Khusus';

                rekapAOA.push([
                    studentRowIdx++,
                    s.StudentID || '-',
                    s.StudentName,
                    sClass,
                    r.reward,
                    r.pelanggaran,
                    net,
                    status
                ]);
            });

            const totalRekapRowIndex = rekapAOA.length;
            // Baris Total Akumulasi
            rekapAOA.push([
                "",
                "TOTAL KESELURUHAN KELAS",
                "",
                "",
                sumAllReward,
                sumAllPelanggaran,
                sumAllAkumulasi,
                `Rata-rata: ${allStudentsInClass.length > 0 ? (sumAllAkumulasi / allStudentsInClass.length).toFixed(1) : 0} Poin/Siswa`
            ]);

            // Ruang Tanda Tangan
            rekapAOA.push([]);
            rekapAOA.push(["", "", "Mengetahui,", "", "", "", `...................., ${signDateStr}`, ""]);
            rekapAOA.push(["", "", "Kepala Sekolah,", "", "", "", "Guru Kelas / Guru Bimbingan Konseling,", ""]);
            rekapAOA.push([]);
            rekapAOA.push([]);
            rekapAOA.push(["", "", "( ................................................ )", "", "", "", `( ${teacherName} )`, ""]);
            rekapAOA.push(["", "", "NIP. ........................................", "", "", "", "NIP. ........................................", ""]);

            const wsRekap = XLSX.utils.aoa_to_sheet(rekapAOA);

            // Merges Sheet 1
            wsRekap['!merges'] = [
                { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }, // Kop 1
                { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } }, // Kop 2
                { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } }, // Kop 3
                { s: { r: 4, c: 2 }, e: { r: 4, c: 4 } }, // Info Satuan Pendidikan
                { s: { r: 5, c: 2 }, e: { r: 5, c: 4 } }, // Info Guru
                { s: { r: 4, c: 6 }, e: { r: 4, c: 7 } }, // Info Kelas
                { s: { r: 5, c: 6 }, e: { r: 5, c: 7 } }, // Info Tanggal
                { s: { r: totalRekapRowIndex, c: 1 }, e: { r: totalRekapRowIndex, c: 3 } } // Total label B:D
            ];

            // Lebar Kolom Sheet 1
            wsRekap['!cols'] = [
                { wch: 6 },  // NO
                { wch: 18 }, // NISN
                { wch: 32 }, // NAMA SISWA
                { wch: 16 }, // KELAS
                { wch: 18 }, // TOTAL REWARD
                { wch: 22 }, // TOTAL PELANGGARAN
                { wch: 22 }, // TOTAL AKUMULASI
                { wch: 34 }  // STATUS PEMBINAAN
            ];

            // Pasang Autofilter pada baris Header Tabel (Baris 8 -> index 7)
            if (allStudentsInClass.length > 0) {
                wsRekap['!autofilter'] = { ref: `A8:H${7 + allStudentsInClass.length}` };
            }

            XLSX.utils.book_append_sheet(wb, wsRekap, "Rekapitulasi Poin");

            // ==========================================
            // SHEET 2: BUKU CATATAN & RIWAYAT TRANSAKSI POIN
            // ==========================================
            let riwayatAOA = [
                [schoolName],
                ["BUKU CATATAN HARIAN POIN PELANGGARAN & REWARD SISWA"],
                [`TAHUN PELAJARAN ${academicYear} - SEMESTER ${semester.toUpperCase()}`],
                [],
                ["", "Satuan Pendidikan", `: ${schoolName}`, "", "", "Kelas / Rombel", `: ${className}`, ""],
                ["", "Guru Pengampu / BK", `: ${teacherName}`, "", "", "Kategori Filter", `: ${filterLabel}`, ""],
                [],
                ["NO", "HARI / TANGGAL", "NAMA SISWA", "KELAS", "REWARD (+)", "PELANGGARAN (-)", "TOTAL POIN", "KETERANGAN / TINDAK LANJUT"]
            ];

            let sumLogReward = 0;
            let sumLogPelanggaran = 0;
            let sumLogNet = 0;

            records.forEach((p, idx) => {
                const student = db.students.find(s => s.StudentID === p.StudentID);
                const name = student ? student.StudentName : '(Siswa tidak ditemukan)';
                const pClass = db.classes.find(c => String(c.ClassID) === String(p.ClassID))?.ClassName || p.ClassID;
                const reward = Number(p.PoinReward) || 0;
                const pelanggaran = Number(p.PoinPelanggaran) || 0;
                const total = reward - pelanggaran;

                sumLogReward += reward;
                sumLogPelanggaran += pelanggaran;
                sumLogNet += total;

                riwayatAOA.push([
                    idx + 1,
                    formatTanggalIndo(p.Tanggal),
                    name,
                    pClass,
                    reward,
                    pelanggaran,
                    total,
                    p.Keterangan || '-'
                ]);
            });

            const totalRiwayatRowIndex = riwayatAOA.length;
            // Baris Total Log
            riwayatAOA.push([
                "",
                "TOTAL SELURUH CATATAN",
                "",
                "",
                sumLogReward,
                sumLogPelanggaran,
                sumLogNet,
                `${records.length} Catatan Kejadian Poin Terdaftar`
            ]);

            // Ruang Tanda Tangan Sheet 2
            riwayatAOA.push([]);
            riwayatAOA.push(["", "", "Mengetahui,", "", "", "", `...................., ${signDateStr}`, ""]);
            riwayatAOA.push(["", "", "Kepala Sekolah,", "", "", "", "Guru Kelas / Guru Bimbingan Konseling,", ""]);
            riwayatAOA.push([]);
            riwayatAOA.push([]);
            riwayatAOA.push(["", "", "( ................................................ )", "", "", "", `( ${teacherName} )`, ""]);
            riwayatAOA.push(["", "", "NIP. ........................................", "", "", "", "NIP. ........................................", ""]);

            const wsRiwayat = XLSX.utils.aoa_to_sheet(riwayatAOA);

            // Merges Sheet 2
            wsRiwayat['!merges'] = [
                { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }, // Kop 1
                { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } }, // Kop 2
                { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } }, // Kop 3
                { s: { r: 4, c: 2 }, e: { r: 4, c: 4 } }, // Satuan Pendidikan
                { s: { r: 5, c: 2 }, e: { r: 5, c: 4 } }, // Guru
                { s: { r: 4, c: 6 }, e: { r: 4, c: 7 } }, // Kelas
                { s: { r: 5, c: 6 }, e: { r: 5, c: 7 } }, // Filter
                { s: { r: totalRiwayatRowIndex, c: 1 }, e: { r: totalRiwayatRowIndex, c: 3 } } // Total label B:D
            ];

            // Lebar Kolom Sheet 2
            wsRiwayat['!cols'] = [
                { wch: 6 },  // NO
                { wch: 24 }, // TANGGAL
                { wch: 30 }, // NAMA SISWA
                { wch: 15 }, // KELAS
                { wch: 14 }, // REWARD
                { wch: 16 }, // PELANGGARAN
                { wch: 14 }, // TOTAL
                { wch: 45 }  // KETERANGAN
            ];

            // Pasang Autofilter pada baris Header Tabel (Baris 8 -> index 7)
            if (records.length > 0) {
                wsRiwayat['!autofilter'] = { ref: `A8:H${7 + records.length}` };
            }

            XLSX.utils.book_append_sheet(wb, wsRiwayat, "Log Riwayat Poin");

            Swal.close();
            const safeClassName = className.replace(/[^a-zA-Z0-9_-]/g, '_');
            XLSX.writeFile(wb, `Rekapitulasi_Poin_Siswa_${safeClassName}.xlsx`);
            Swal.fire('Berhasil!', 'Dokumen Excel Poin Siswa tabel format sekolah profesional berhasil diunduh.', 'success');
        } catch (err) {
            console.error('Error saat download Excel poin:', err);
            Swal.fire('Error', 'Gagal memproses dokumen Excel: ' + (err.message || err), 'error');
        }
    }
    // --- Unduh PDF Poin Siswa Berformat Sekolah Profesional ---

    // =====================================
    // INTEGRASI WHATSAPP HELPER
    // =====================================
    function sendWAAbsen(sid) {
        let student = db.students.find(s => s.StudentID === sid);
        if (!student || !student.ParentPhone) return Swal.fire('Gagal', 'Nomor HP Orang Tua belum diatur untuk siswa ini.', 'error');

        // Perbaikan Bug: Membersihkan karakter selain angka (seperti spasi atau strip)
        let phone = student.ParentPhone.replace(/\D/g, '');
        if (phone.startsWith('0')) phone = phone.replace(/^0/, '62');

        const bulanKe = absenBulanAktif();
        let month = AG_NAMA_BULAN[Number(bulanKe) - 1] || '';

        // Hitung rekap dari data bulan tersebut
        let tH = 0, tS = 0, tI = 0, tA = 0;
        const rekapAbsen = absenBaca(absenCariRec(document.getElementById('absen-kelas').value, bulanKe));
        (rekapAbsen.att[sid] || []).slice(0, rekapAbsen.dates.length).forEach(v => {
            if (v === 'H') tH++; else if (v === 'S') tS++; else if (v === 'I') tI++; else if (v === 'A') tA++;
        });

        let guruName = db.config.userName || 'Guru Kelas';
        let text = `Halo Bapak/Ibu Wali Murid dari *${student.StudentName}*,\n\nBerikut adalah rekap sementara kehadiran ananda pada bulan *${month}*:\n\n✔️ Hadir (H): ${tH}\n🤒 Sakit (S): ${tS}\n📩 Izin (I): ${tI}\n❌ Alpha (A): ${tA}\n\nMohon bantuannya untuk memantau kehadiran ananda. Terima kasih,\n*${guruName}*`;

        // Perbaikan Bug: Menggunakan metode pembuatan elemen anchor (<a>) dinamis untuk menghindari pemblokiran Pop-up dari Iframe
        let waUrl = 'https://api.whatsapp.com/send?phone=' + phone + '&text=' + encodeURIComponent(text);
        let a = document.createElement('a');
        a.target = '_blank';
        a.href = waUrl;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    function sendWANilai(sid) {
        let student = db.students.find(s => s.StudentID === sid);
        if (!student || !student.ParentPhone) return Swal.fire('Gagal', 'Nomor HP Orang Tua belum diatur untuk siswa ini.', 'error');

        // Perbaikan Bug
        let phone = student.ParentPhone.replace(/\D/g, '');
        if (phone.startsWith('0')) phone = phone.replace(/^0/, '62');

        let mapel = document.getElementById('nilai-mapel').value;
        let selJenis = document.getElementById('nilai-jenis');
        let jenis = selJenis.options[selJenis.selectedIndex].text;

        const ctxWA = nilaiCtx();
        let rincian = '';
        if (ctxWA.jenis === 'Formatif') {
            const daftar = nilaiDaftar(ctxWA), pos = nilaiCari(daftar), cur = pos >= 0 ? daftar[pos] : null;
            const nums = [];
            daftar.forEach(a => { const v = (nilaiBaca(nilaiRecHarian(ctxWA, a.m)).grades[sid] || [])[a.i]; if (agIsiNilai(v) && !isNaN(parseFloat(v))) nums.push(parseFloat(v)); });
            if (cur) {
                const v = (nilaiBaca(nilaiRecHarian(ctxWA, cur.m)).grades[sid] || [])[cur.i];
                rincian += `*${cur.judul}*${cur.tgl ? ' (' + formatTanggalIndo(cur.tgl) + ')' : ''}\nNilai: *${agIsiNilai(v) ? v : '-'}*`;
            }
            if (nums.length) rincian += `\n\nRata-rata ${nums.length} penilaian harian semester ini: *${(nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1).replace('.', ',')}*`;
        } else {
            const v = (nilaiBaca(nilaiRecSumatif(ctxWA, false)).grades[sid] || [])[0];
            rincian = `Nilai: *${agIsiNilai(v) ? v : '-'}*`;
        }

        let guruName = db.config.userName || 'Guru Kelas';
        let text = `Halo Bapak/Ibu Wali Murid dari *${student.StudentName}*,\n\nBerikut adalah hasil *${jenis}* untuk mata pelajaran *${mapel}*:\n\n${rincian || 'Nilai: -'}\n\nTerima kasih atas bimbingan Bapak/Ibu di rumah,\n*${guruName}*`;

        // Perbaikan Bug
        let waUrl = 'https://api.whatsapp.com/send?phone=' + phone + '&text=' + encodeURIComponent(text);
        let a = document.createElement('a');
        a.target = '_blank';
        a.href = waUrl;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    // =====================================
    // FITUR BROADCAST WHATSAPP (UMUM - MANAJEMEN KELAS SAJA)
    // =====================================
    let broadcastQueue = [];
    let currentBroadcastIndex = 0;

    function toggleAllStudents(source) {
        const checkboxes = document.querySelectorAll('.chk-std:not(:disabled)');
        checkboxes.forEach(chk => chk.checked = source.checked);
    }

    function openBroadcastModal() {
        let selectedChks = document.querySelectorAll('.chk-std:checked');

        if (!selectedChks || selectedChks.length === 0) {
            return Swal.fire('Info', 'Pilih minimal 1 siswa dengan mencentang kotak di tabel. (Pastikan siswa tersebut memiliki No HP)', 'info');
        }

        broadcastQueue = [];
        let htmlList = '';

        selectedChks.forEach(chk => {
            let student = db.students.find(s => s.StudentID === chk.value);
            if (student && student.ParentPhone) {
                broadcastQueue.push(student);
                htmlList += `<li class="list-group-item px-3 py-2 small d-flex align-items-center" id="br-item-${student.StudentID}"><i class="bi bi-clock-history text-secondary me-2 fs-5"></i> <div><span class="fw-bold">${escapeHtml(student.StudentName)}</span><br><small class="text-muted">${escapeHtml(student.ParentPhone)}</small></div></li>`;
            }
        });

        if (broadcastQueue.length === 0) return Swal.fire('Info', 'Siswa yang dipilih tidak memiliki No HP.', 'info');

        document.getElementById('broadcast-count').innerText = broadcastQueue.length;
        document.getElementById('broadcast-list').innerHTML = htmlList;

        document.getElementById('broadcast-msg-wrapper').style.display = 'block';
        document.getElementById('broadcast-msg').value = '';

        currentBroadcastIndex = 0;
        const btnSend = document.getElementById('btn-send-broadcast');
        btnSend.innerText = `Kirim Pesan (1 dari ${broadcastQueue.length})`;
        btnSend.classList.replace('btn-secondary', 'btn-success');
        btnSend.disabled = false;

        let modalInstance = bootstrap.Modal.getInstance(document.getElementById('modalBroadcast'));
        if (!modalInstance) modalInstance = new bootstrap.Modal(document.getElementById('modalBroadcast'));
        modalInstance.show();
    }

    function sendNextBroadcast() {
        const msgTemplate = document.getElementById('broadcast-msg').value.trim();
        if (!msgTemplate) return Swal.fire('Peringatan', 'Pesan pengumuman tidak boleh kosong!', 'warning');

        if (currentBroadcastIndex >= broadcastQueue.length) {
            Swal.fire('Selesai', 'Semua pesan broadcast telah diproses!', 'success');
            return;
        }

        let student = broadcastQueue[currentBroadcastIndex];

        // Ganti placeholder [Nama] dengan nama asli siswa
        let text = msgTemplate.replace(/\[Nama\]/gi, student.StudentName);

        let phone = student.ParentPhone.replace(/\D/g, '');
        if (phone.startsWith('0')) phone = phone.replace(/^0/, '62');

        // Coret siswa dari antrean karena link WA sudah dibuka
        let liElem = document.getElementById(`br-item-${student.StudentID}`);
        if (liElem) {
            liElem.innerHTML = `<i class="bi bi-check-circle-fill text-success me-2 fs-5"></i> <div><s class="fw-bold">${escapeHtml(student.StudentName)}</s><br><small class="text-muted">${escapeHtml(student.ParentPhone)}</small></div>`;
            liElem.classList.add('bg-light');
        }

        let waUrl = 'https://api.whatsapp.com/send?phone=' + phone + '&text=' + encodeURIComponent(text);
        let a = document.createElement('a');
        a.target = '_blank';
        a.href = waUrl;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        currentBroadcastIndex++;

        const btnSend = document.getElementById('btn-send-broadcast');
        if (currentBroadcastIndex < broadcastQueue.length) {
            btnSend.innerHTML = `Kirim Selanjutnya (${currentBroadcastIndex + 1} dari ${broadcastQueue.length})`;
        } else {
            btnSend.innerHTML = `<i class="bi bi-check2-all"></i> Selesai`;
            btnSend.classList.replace('btn-success', 'btn-secondary');
        }
    }

    // =====================================================================
    // PENGOLAH NILAI
    // Mengolah nilai harian (formatif), PTS (SumatifLM), PAS (SumatifAS), dan
    // kehadiran menjadi nilai akhir rapor dengan bobot, KKM, dan penyesuaian.
    // Hasil disimpan di db.nilaiAkhir (sheet "X_nilaiAkhir") dan otomatis
    // dipakai sebagai nilai akhir di Cetak Rapor & Rekap Laporan.
    // =====================================================================
    const PN_DEFAULT = { bobot: { harian: 40, pts: 30, pas: 30, hadir: 0 }, kkm: 75, bulat: true, metode: 'none', rentangMin: 75, rentangMax: 80 };
    const PN_SETTINGS_KEY = 'agendaGuru_pnSettings';
    let pnRows = [];          // hasil hitung terakhir per siswa
    let pnSemesterTouched = false;

    function pnNum(v) { if (v === '' || v === null || v === undefined) return null; const n = parseFloat(v); return isNaN(n) ? null : n; }
    function pnFmt(v) { return v === null || v === undefined ? '-' : (Math.round(v * 10) / 10).toString().replace('.', ','); }
    function pnSameTapel(a, b) { return String(a || '').replace(/\s+/g, '') === String(b || '').replace(/\s+/g, ''); }

    // Komponen nilai mentah satu siswa (cara mengambil datanya sama dengan perhitungan rapor)
    function getNilaiKomponen(cid, sid, subj, semester, tapel) {
        const months = semester === 'ganjil' ? ['07', '08', '09', '10', '11', '12'] : ['01', '02', '03', '04', '05', '06'];
        let sum = 0, count = 0;
        months.forEach(m => {
            const rec = db.grades.find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(subj) && String(g.Type) === 'Formatif' && String(g.MonthYear) === String(m) && matchTapel(g, tapel));
            if (!rec || !rec.GradesData) return;
            try { (JSON.parse(rec.GradesData)[sid] || []).forEach(v => { const n = pnNum(v); if (n !== null) { sum += n; count++; } }); } catch (e) { }
        });
        const single = type => {
            const rec = db.grades.slice().reverse().find(g => String(g.ClassID) === String(cid) && String(g.Subject) === String(subj) && String(g.Type) === type && isGradeMatchingSemester(g, semester) && matchTapel(g, tapel));
            if (!rec) return null;
            try { return pnNum((JSON.parse(rec.GradesData)[sid] || [])[0]); } catch (e) { return null; }
        };
        const att = getStudentAttendanceSummary(cid, sid, semester, tapel);
        const totalAtt = att.H + att.S + att.I + att.A;
        return {
            harian: count > 0 ? sum / count : null,
            pts: single('SumatifLM'),
            pas: single('SumatifAS'),
            hadir: totalAtt > 0 ? (att.H / totalAtt) * 100 : null
        };
    }

    function findNilaiOlahan(cid, subj, semester, tapel) {
        return (db.nilaiAkhir || []).find(r => String(r.ClassID) === String(cid) && String(r.Subject) === String(subj) &&
            String(r.Semester || '').toLowerCase() === String(semester || '').toLowerCase() && pnSameTapel(r.TahunPelajaran, tapel));
    }
    function parseNilaiData(rec) {
        try { return typeof rec.NilaiData === 'string' ? JSON.parse(rec.NilaiData || '{}') : (rec.NilaiData || {}); } catch (e) { return {}; }
    }
    // Nilai akhir hasil Pengolah Nilai untuk satu siswa (null jika belum diolah)
    function getNilaiOlahanSiswa(cid, subj, semester, tapel, sid) {
        if (!db.nilaiAkhir || db.nilaiAkhir.length === 0) return null;
        const rec = findNilaiOlahan(cid, subj, semester, tapel || getActiveTapel());
        if (!rec) return null;
        const d = parseNilaiData(rec)[sid];
        return d ? pnNum(d.akhir) : null;
    }

    function pnReadSettings() {
        const n = (id, def) => { const v = pnNum(document.getElementById(id)?.value); return v === null ? def : v; };
        return {
            bobot: { harian: n('pn-bobot-harian', 0), pts: n('pn-bobot-pts', 0), pas: n('pn-bobot-pas', 0), hadir: n('pn-bobot-hadir', 0) },
            kkm: n('pn-kkm', 75),
            bulat: !!document.getElementById('pn-bulat')?.checked,
            metode: document.getElementById('pn-metode')?.value || 'none',
            rentangMin: n('pn-rentang-min', 75),
            rentangMax: n('pn-rentang-max', 80)
        };
    }
    function pnApplySettings(s) {
        s = Object.assign({}, PN_DEFAULT, s || {});
        s.bobot = Object.assign({}, PN_DEFAULT.bobot, s.bobot || {});
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
        set('pn-bobot-harian', s.bobot.harian); set('pn-bobot-pts', s.bobot.pts); set('pn-bobot-pas', s.bobot.pas); set('pn-bobot-hadir', s.bobot.hadir);
        set('pn-kkm', s.kkm); set('pn-metode', s.metode); set('pn-rentang-min', s.rentangMin); set('pn-rentang-max', s.rentangMax);
        const b = document.getElementById('pn-bulat'); if (b) b.checked = !!s.bulat;
        pnUpdateSettingUI();
    }
    function pnLastSettings() {
        try { return JSON.parse(localStorage.getItem(PN_SETTINGS_KEY) || 'null') || PN_DEFAULT; } catch (e) { return PN_DEFAULT; }
    }
    function pnUpdateSettingUI() {
        const s = pnReadSettings();
        const total = s.bobot.harian + s.bobot.pts + s.bobot.pas + s.bobot.hadir;
        const totEl = document.getElementById('pn-bobot-total');
        if (totEl) totEl.innerHTML = total === 100
            ? '<span class="text-success fw-semibold"><i class="bi bi-check-circle me-1"></i>Total bobot 100%</span>'
            : `<span class="text-danger fw-semibold"><i class="bi bi-exclamation-circle me-1"></i>Total bobot ${total}% (harus 100%)</span>`;
        const showRange = s.metode !== 'none';
        ['pn-rentang-wrap-min', 'pn-rentang-wrap-max'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = showRange ? '' : 'none'; });
        const help = document.getElementById('pn-metode-help');
        if (help) help.textContent = s.metode === 'kkm'
            ? `Nilai di bawah KKM (${s.kkm}) dipetakan berurutan ke rentang ${s.rentangMin}–${s.rentangMax}. Nilai yang sudah mencapai KKM tidak diubah.`
            : s.metode === 'rentang'
                ? `Nilai terendah di kelas menjadi ${s.rentangMin} dan tertinggi menjadi ${s.rentangMax}; nilai lain menyesuaikan secara proporsional.`
                : 'Nilai akhir = nilai mentah hasil pembobotan.';
    }

    function pnSelection() {
        return {
            cid: document.getElementById('pn-kelas')?.value || '',
            subj: document.getElementById('pn-mapel')?.value || '',
            sem: document.getElementById('pn-semester')?.value || 'ganjil',
            tapel: getActiveTapel()
        };
    }

    function loadPengolahView() {
        const elK = document.getElementById('pn-kelas'), elM = document.getElementById('pn-mapel');
        if (!elK || !elM) return;
        const curK = elK.value, curM = elM.value;
        elK.innerHTML = '<option value="">-- Pilih Kelas --</option>' + db.classes.map(c => `<option value="${escapeHtml(c.ClassID)}">${escapeHtml(c.ClassName)}</option>`).join('');
        if (curK && db.classes.some(c => String(c.ClassID) === String(curK))) elK.value = curK;
        else if (db.classes.length === 1) elK.value = db.classes[0].ClassID;
        const subjects = [...(db.subjects || [])];
        db.grades.forEach(g => { if (g.Subject && !subjects.includes(g.Subject) && mapelTerdaftar(g.Subject)) subjects.push(g.Subject); });
        elM.innerHTML = '<option value="">-- Pilih Mapel --</option>' + subjects.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
        if (curM && subjects.includes(curM)) elM.value = curM;
        if (!pnSemesterTouched) {
            const t = getActiveTapel(), now = new Date();
            document.getElementById('pn-semester').value = (t === getDefaultTapel() && now.getMonth() + 1 < 7) ? 'genap' : 'ganjil';
        }
        const lbl = document.getElementById('pn-tapel-label'); if (lbl) lbl.textContent = 'TP ' + getActiveTapel();
        loadPengolahNilai();
    }

    // Dipanggil saat kelas/mapel/semester berubah: pakai pengaturan tersimpan jika ada
    function loadPengolahNilai() {
        const { cid, subj, sem, tapel } = pnSelection();
        const rec = cid && subj ? findNilaiOlahan(cid, subj, sem, tapel) : null;
        let saved = null;
        if (rec) { try { saved = JSON.parse(rec.Pengaturan || 'null'); } catch (e) { } }
        pnApplySettings(saved || pnLastSettings());
        hitungPengolahNilai(true);
        if (rec) {
            // Tampilkan nilai akhir yang tersimpan apa adanya
            const data = parseNilaiData(rec);
            let changed = 0;
            pnRows.forEach(r => {
                const d = data[r.sid];
                if (!d) return;
                const savedAkhir = pnNum(d.akhir);
                if (savedAkhir !== r.akhir) { r.akhir = savedAkhir; r.manual = !!d.manual; if (!d.manual) changed++; }
                else if (d.manual) r.manual = true;
            });
            renderPengolahTable();
            pnSetStatus(rec, changed);
        } else {
            pnSetStatus(null, 0);
        }
    }

    function pnSetStatus(rec, staleCount) {
        const el = document.getElementById('pn-status-badge');
        const btnDel = document.getElementById('pn-btn-hapus');
        if (btnDel) btnDel.disabled = !rec;
        if (!el) return;
        const { cid, subj } = pnSelection();
        if (!cid || !subj) { el.className = 'badge rounded-pill bg-secondary-subtle text-secondary-emphasis px-3 py-2'; el.textContent = 'Pilih kelas & mapel'; return; }
        if (!rec) { el.className = 'badge rounded-pill bg-warning-subtle text-warning-emphasis px-3 py-2'; el.textContent = 'Belum disimpan – rapor memakai rata-rata biasa'; return; }
        const t = rec.UpdatedAt ? new Date(rec.UpdatedAt) : null;
        const when = t && !isNaN(t) ? t.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        el.className = 'badge rounded-pill bg-success-subtle text-success-emphasis px-3 py-2';
        el.textContent = 'Tersimpan di rapor' + (when ? ' · ' + when : '');
        if (staleCount > 0) {
            el.className = 'badge rounded-pill bg-info-subtle text-info-emphasis px-3 py-2';
            el.textContent = `Tersimpan · ${staleCount} nilai berubah sejak disimpan, klik Hitung Ulang lalu Simpan`;
        }
    }

    // Hitung nilai mentah & nilai akhir. resetManual=false mempertahankan ubahan manual guru.
    function hitungPengolahNilai(resetManual) {
        const { cid, subj, sem, tapel } = pnSelection();
        const tbody = document.getElementById('pn-tbody');
        if (!cid || !subj) {
            pnRows = [];
            if (tbody) tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted py-4">Pilih kelas dan mata pelajaran terlebih dahulu.</td></tr>';
            const st = document.getElementById('pn-stats'); if (st) st.innerHTML = '';
            pnSetStatus(null, 0);
            return;
        }
        const s = pnReadSettings();
        const keepManual = {};
        if (!resetManual) pnRows.forEach(r => { if (r.manual) keepManual[r.sid] = r.akhir; });

        const students = siswaKelas(cid, sem, tapel);
        pnRows = students.map(st => {
            const k = getNilaiKomponen(cid, st.StudentID, subj, sem, tapel);
            const parts = ['harian', 'pts', 'pas', 'hadir'].filter(key => k[key] !== null && s.bobot[key] > 0);
            const wsum = parts.reduce((a, key) => a + s.bobot[key], 0);
            const mentah = wsum > 0 ? parts.reduce((a, key) => a + k[key] * s.bobot[key], 0) / wsum : null;
            return { sid: st.StudentID, name: st.StudentName, nis: st.NIS || '', harian: k.harian, pts: k.pts, pas: k.pas, hadir: k.hadir, mentah, akhir: null, manual: false };
        });

        const valid = pnRows.filter(r => r.mentah !== null);
        const lo = arr => Math.min(...arr), hi = arr => Math.max(...arr);
        if (s.metode === 'kkm') {
            const below = valid.filter(r => r.mentah < s.kkm).map(r => r.mentah);
            const bLo = below.length ? lo(below) : 0, bHi = below.length ? hi(below) : 0;
            pnRows.forEach(r => {
                if (r.mentah === null) return;
                if (r.mentah >= s.kkm) { r.akhir = r.mentah; return; }
                r.akhir = bHi > bLo ? s.rentangMin + (r.mentah - bLo) / (bHi - bLo) * (s.rentangMax - s.rentangMin) : s.rentangMin;
            });
        } else if (s.metode === 'rentang') {
            const vals = valid.map(r => r.mentah);
            const aLo = vals.length ? lo(vals) : 0, aHi = vals.length ? hi(vals) : 0;
            pnRows.forEach(r => {
                if (r.mentah === null) return;
                r.akhir = aHi > aLo ? s.rentangMin + (r.mentah - aLo) / (aHi - aLo) * (s.rentangMax - s.rentangMin) : Math.min(s.rentangMax, Math.max(s.rentangMin, r.mentah));
            });
        } else {
            pnRows.forEach(r => { r.akhir = r.mentah; });
        }
        pnRows.forEach(r => {
            if (r.akhir !== null) {
                r.akhir = Math.min(100, Math.max(0, r.akhir));
                r.akhir = s.bulat ? Math.round(r.akhir) : Math.round(r.akhir * 10) / 10;
            }
            if (Object.prototype.hasOwnProperty.call(keepManual, r.sid)) { r.akhir = keepManual[r.sid]; r.manual = true; }
        });
        renderPengolahTable();
    }

    function renderPengolahTable() {
        const tbody = document.getElementById('pn-tbody');
        if (!tbody) return;
        const s = pnReadSettings();
        if (pnRows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted py-4">Belum ada siswa di kelas ini.</td></tr>';
        } else {
            tbody.innerHTML = pnRows.map((r, i) => {
                const rounded = r.mentah === null ? null : (s.bulat ? Math.round(r.mentah) : Math.round(r.mentah * 10) / 10);
                const adjusted = r.akhir !== null && rounded !== null && r.akhir !== rounded;
                let ket = '<span class="text-muted small">Belum ada nilai</span>';
                if (r.akhir !== null) {
                    ket = r.akhir >= s.kkm ? '<span class="badge bg-success-subtle text-success-emphasis">Tuntas</span>' : '<span class="badge bg-danger-subtle text-danger-emphasis">Belum tuntas</span>';
                    if (r.manual) ket += ' <span class="badge bg-secondary-subtle text-secondary-emphasis" title="Diubah manual">manual</span>';
                    else if (adjusted) ket += ' <span class="badge bg-info-subtle text-info-emphasis" title="Disesuaikan dari nilai mentah">disesuaikan</span>';
                }
                return `<tr class="text-center">
                    <td>${i + 1}</td>
                    <td class="text-start fw-semibold">${escapeHtml(r.name)}</td>
                    <td>${pnFmt(r.harian)}</td><td>${pnFmt(r.pts)}</td><td>${pnFmt(r.pas)}</td><td>${pnFmt(r.hadir)}</td>
                    <td>${pnFmt(r.mentah)}</td>
                    <td><input type="number" min="0" max="100" step="0.1" class="form-control form-control-sm text-center fw-bold pn-akhir" data-sid="${escapeHtml(r.sid)}" value="${r.akhir === null ? '' : r.akhir}" aria-label="Nilai akhir ${escapeHtml(r.name)}"></td>
                    <td class="text-nowrap">${ket}</td></tr>`;
            }).join('');
        }
        renderPengolahStats();
    }

    function renderPengolahStats() {
        const el = document.getElementById('pn-stats'); if (!el) return;
        const s = pnReadSettings();
        const vals = pnRows.map(r => r.akhir).filter(v => v !== null);
        const card = (label, value, cls) => `<div class="col-6 col-md-3"><div class="p-2 rounded-3 border text-center ${cls || ''}"><div class="small text-muted">${label}</div><div class="fs-5 fw-bold">${value}</div></div></div>`;
        if (vals.length === 0) { el.innerHTML = card('Siswa dinilai', `0 / ${pnRows.length}`); return; }
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
        const tuntas = vals.filter(v => v >= s.kkm).length;
        el.innerHTML = card('Rata-rata kelas', pnFmt(avg)) + card('Tertinggi', pnFmt(Math.max(...vals))) + card('Terendah', pnFmt(Math.min(...vals))) +
            card('Tuntas (≥ KKM)', `${tuntas} / ${vals.length}`, tuntas === vals.length ? 'bg-success-subtle' : '');
    }

    // Ubahan pengaturan -> hitung ulang (ubahan manual guru dipertahankan)
    document.addEventListener('input', e => {
        const el = e.target;
        if (!el || !el.classList) return;
        if (el.classList.contains('pn-akhir')) {
            const row = pnRows.find(r => String(r.sid) === String(el.dataset.sid));
            if (row) { row.akhir = el.value === '' ? null : Math.min(100, Math.max(0, pnNum(el.value) ?? 0)); row.manual = true; renderPengolahStats(); }
            return;
        }
        if (el.classList.contains('pn-setting') && el.id !== 'pn-metode' && el.type !== 'checkbox') { pnUpdateSettingUI(); hitungPengolahNilai(false); }
    });
    document.addEventListener('change', e => {
        const el = e.target;
        if (!el) return;
        if (el.classList && el.classList.contains('pn-akhir')) { renderPengolahTable(); return; }
        if (el.id === 'pn-semester') pnSemesterTouched = true;
        if (el.id === 'pn-metode') {
            const kkm = pnNum(document.getElementById('pn-kkm').value) ?? 75;
            if (el.value === 'kkm') { document.getElementById('pn-rentang-min').value = kkm; document.getElementById('pn-rentang-max').value = Math.min(100, kkm + 5); }
            if (el.value === 'rentang') { document.getElementById('pn-rentang-min').value = kkm; document.getElementById('pn-rentang-max').value = 95; }
        }
        if (el.classList && el.classList.contains('pn-setting') && (el.id === 'pn-metode' || el.type === 'checkbox')) { pnUpdateSettingUI(); hitungPengolahNilai(false); }
    });

    function pnServerTooOld() {
        return IS_GAS && window.AGENDA_SERVER_INFO && Number(window.AGENDA_SERVER_INFO.apiVersion || 0) < 2;
    }

    function simpanPengolahNilai() {
        const { cid, subj, sem, tapel } = pnSelection();
        if (!cid || !subj) return Swal.fire('Pilih Data', 'Pilih kelas dan mata pelajaran terlebih dahulu.', 'warning');
        const s = pnReadSettings();
        const total = s.bobot.harian + s.bobot.pts + s.bobot.pas + s.bobot.hadir;
        if (total !== 100) return Swal.fire('Bobot Belum 100%', `Total bobot saat ini ${total}%. Sesuaikan agar totalnya tepat 100%.`, 'warning');
        if (s.metode !== 'none' && s.rentangMin > s.rentangMax) return Swal.fire('Rentang Tidak Valid', 'Batas bawah tidak boleh lebih besar dari batas atas.', 'warning');
        if (!pnRows.some(r => r.akhir !== null)) return Swal.fire('Belum Ada Nilai', 'Belum ada siswa yang memiliki nilai pada mapel dan semester ini.', 'info');
        if (pnServerTooOld()) {
            return Swal.fire({ icon: 'warning', title: 'Perbarui Code.gs', html: 'Fitur Pengolah Nilai butuh <b>Code.gs versi terbaru</b> agar hasilnya tersimpan di Spreadsheet.<br><br>Salin Code.gs terbaru ke Apps Script, lalu <b>Terapkan → Kelola deployment → Edit → Versi baru</b>.' });
        }
        const data = {};
        pnRows.forEach(r => {
            data[r.sid] = { harian: r.harian === null ? '' : Math.round(r.harian * 10) / 10, pts: r.pts ?? '', pas: r.pas ?? '', hadir: r.hadir === null ? '' : Math.round(r.hadir * 10) / 10,
                mentah: r.mentah === null ? '' : Math.round(r.mentah * 10) / 10, akhir: r.akhir ?? '', manual: !!r.manual };
        });
        if (!db.nilaiAkhir) db.nilaiAkhir = [];
        let rec = findNilaiOlahan(cid, subj, sem, tapel);
        if (!rec) { rec = { RecordID: 'NA' + Date.now(), ClassID: cid, Subject: subj, Semester: sem, TahunPelajaran: tapel }; db.nilaiAkhir.push(rec); }
        rec.Pengaturan = JSON.stringify(s);
        rec.NilaiData = JSON.stringify(data);
        rec.UpdatedAt = new Date().toISOString();
        try { localStorage.setItem(PN_SETTINGS_KEY, JSON.stringify(s)); } catch (e) { }
        syncDB();
        pnSetStatus(rec, 0);
        Swal.fire({ icon: 'success', title: 'Nilai Akhir Tersimpan', text: `Nilai akhir ${subj} otomatis dipakai di Cetak Rapor dan Rekap Laporan.`, timer: 2200, showConfirmButton: false });
    }

    function hapusPengolahNilai() {
        const { cid, subj, sem, tapel } = pnSelection();
        const rec = cid && subj ? findNilaiOlahan(cid, subj, sem, tapel) : null;
        if (!rec) return;
        Swal.fire({
            icon: 'warning', title: 'Hapus hasil pengolahan?', text: `Rapor ${subj} akan kembali memakai rata-rata biasa (harian, PTS, PAS). Data nilai asli tidak terhapus.`,
            showCancelButton: true, confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal', confirmButtonColor: '#C44747'
        }).then(r => {
            if (!r.isConfirmed) return;
            db.nilaiAkhir = db.nilaiAkhir.filter(x => x !== rec);
            syncDB();
            loadPengolahNilai();
            Swal.fire({ icon: 'success', title: 'Dihapus', timer: 1500, showConfirmButton: false });
        });
    }

    function pnSafeName(s) { return String(s || '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_'); }
    function pnKelasName(cid) { return db.classes.find(c => String(c.ClassID) === String(cid))?.ClassName || cid; }
    function pnMetodeText(s) {
        return s.metode === 'kkm' ? `Nilai < KKM disesuaikan ke ${s.rentangMin}-${s.rentangMax}` : s.metode === 'rentang' ? `Konversi ke rentang ${s.rentangMin}-${s.rentangMax}` : 'Tanpa penyesuaian';
    }

    async function downloadPengolahExcelSederhana() {
        const { cid, subj, sem, tapel } = pnSelection();
        if (!cid || !subj || pnRows.length === 0) return Swal.fire('Pilih Data', 'Pilih kelas dan mata pelajaran yang memiliki siswa.', 'warning');
        await ensureXLSX();
        const s = pnReadSettings();
        const v = x => x === null || x === undefined ? '' : Math.round(x * 10) / 10;
        const aoa = [
            ['PENGOLAHAN NILAI AKHIR'],
            ['Sekolah', db.config.userSchool || ''], ['Kelas', pnKelasName(cid)], ['Mata Pelajaran', subj],
            ['Semester', sem === 'ganjil' ? '1 (Ganjil)' : '2 (Genap)'], ['Tahun Pelajaran', tapel],
            ['Bobot', `Harian ${s.bobot.harian}% | PTS ${s.bobot.pts}% | PAS ${s.bobot.pas}% | Kehadiran ${s.bobot.hadir}%`],
            ['KKM', s.kkm], ['Penyesuaian', pnMetodeText(s)], [],
            ['No', 'NIS', 'Nama Siswa', 'Harian', 'PTS', 'PAS', 'Hadir (%)', 'Nilai Mentah', 'Nilai Akhir', 'Keterangan']
        ];
        pnRows.forEach((r, i) => aoa.push([i + 1, r.nis, r.name, v(r.harian), v(r.pts), v(r.pas), v(r.hadir), v(r.mentah), r.akhir ?? '', r.akhir === null ? '' : (r.akhir >= s.kkm ? 'Tuntas' : 'Belum tuntas')]));
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 30 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 10 }, { wch: 13 }, { wch: 11 }, { wch: 14 }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Pengolahan Nilai');
        XLSX.writeFile(wb, `PengolahNilai_${pnSafeName(pnKelasName(cid))}_${pnSafeName(subj)}_${sem}_${pnSafeName(tapel)}.xlsx`);
    }

    // =====================================================================
    // REKAP LAPORAN (Excel): leger nilai akhir, kehadiran, dan detail pengolahan
    // =====================================================================
    function loadRekapView() {
        const el = document.getElementById('rekap-kelas'); if (!el) return;
        const cur = el.value;
        el.innerHTML = '<option value="">-- Pilih Kelas --</option>' + db.classes.map(c => `<option value="${escapeHtml(c.ClassID)}">${escapeHtml(c.ClassName)}</option>`).join('');
        if (cur && db.classes.some(c => String(c.ClassID) === String(cur))) el.value = cur;
        else if (db.classes.length === 1) el.value = db.classes[0].ClassID;
        const semEl = document.getElementById('rekap-semester');
        if (semEl && !semEl.dataset.touched) {
            semEl.value = (getActiveTapel() === getDefaultTapel() && new Date().getMonth() + 1 < 7) ? 'genap' : 'ganjil';
            semEl.addEventListener('change', () => { semEl.dataset.touched = '1'; }, { once: true });
        }
        const lbl = document.getElementById('rekap-tapel-label'); if (lbl) lbl.textContent = getActiveTapel();
        renderRekapLaporan();
    }

    function buildRekapData(cid, sem, tapel) {
        const students = siswaKelas(cid, sem, tapel);
        const perStudent = students.map(st => {
            const grades = getStudentAllGrades(cid, st.StudentID, sem, tapel);
            const att = getStudentAttendanceSummary(cid, st.StudentID, sem, tapel);
            return { st, grades, att };
        });
        const subjects = [];
        perStudent.forEach(p => p.grades.forEach(g => { if (g.hasScore && g.finalScore !== null && !subjects.includes(g.subject)) subjects.push(g.subject); }));
        const rows = perStudent.map(p => {
            const scores = {};
            p.grades.forEach(g => { if (subjects.includes(g.subject)) scores[g.subject] = g.finalScore; });
            const vals = subjects.map(s => scores[s]).filter(v => v !== null && v !== undefined);
            const jumlah = vals.reduce((a, b) => a + b, 0);
            const total = p.att.H + p.att.S + p.att.I + p.att.A;
            return { st: p.st, scores, jumlah: vals.length ? Math.round(jumlah * 10) / 10 : null, rata: vals.length ? Math.round(jumlah / vals.length * 100) / 100 : null, att: p.att, persenHadir: total ? Math.round(p.att.H / total * 1000) / 10 : null };
        });
        const ranked = rows.filter(r => r.rata !== null).sort((a, b) => b.rata - a.rata);
        ranked.forEach((r, i) => { r.rank = i > 0 && ranked[i - 1].rata === r.rata ? ranked[i - 1].rank : i + 1; });
        const olahanSubjects = subjects.filter(s => findNilaiOlahan(cid, s, sem, tapel));
        return { subjects, rows, olahanSubjects };
    }

    function renderRekapLaporan() {
        const cid = document.getElementById('rekap-kelas')?.value, sem = document.getElementById('rekap-semester')?.value || 'ganjil', tapel = getActiveTapel();
        const box = document.getElementById('rekap-preview'), info = document.getElementById('rekap-info');
        if (!box) return;
        if (!cid) { box.innerHTML = '<div class="text-center text-muted py-4">Pilih kelas terlebih dahulu.</div>'; if (info) info.textContent = ''; return; }
        const { subjects, rows, olahanSubjects } = buildRekapData(cid, sem, tapel);
        if (info) info.textContent = `${rows.length} siswa · ${subjects.length} mapel bernilai · ${olahanSubjects.length} mapel memakai nilai dari Pengolah Nilai` +
            (subjects.length > olahanSubjects.length ? ' (mapel lain memakai rata-rata biasa)' : '');
        if (rows.length === 0) { box.innerHTML = '<div class="text-center text-muted py-4">Belum ada siswa di kelas ini.</div>'; return; }
        const head = `<tr class="text-center small"><th>No</th><th class="text-start">Nama Siswa</th>${subjects.map(s => `<th title="${escapeHtml(s)}">${escapeHtml(s.length > 14 ? s.slice(0, 13) + '…' : s)}${olahanSubjects.includes(s) ? ' <i class="bi bi-calculator text-primary" title="Dari Pengolah Nilai"></i>' : ''}</th>`).join('')}<th>Jumlah</th><th>Rata-rata</th><th>Rank</th><th>S</th><th>I</th><th>A</th></tr>`;
        const body = rows.map((r, i) => `<tr class="text-center"><td>${i + 1}</td><td class="text-start text-nowrap fw-semibold">${escapeHtml(r.st.StudentName)}</td>${subjects.map(s => `<td>${pnFmt(r.scores[s] ?? null)}</td>`).join('')}<td>${pnFmt(r.jumlah)}</td><td class="fw-bold">${pnFmt(r.rata)}</td><td>${r.rank || '-'}</td><td>${r.att.S}</td><td>${r.att.I}</td><td>${r.att.A}</td></tr>`).join('');
        box.innerHTML = `<table class="table table-bordered table-sm align-middle mb-0"><thead class="table-light">${head}</thead><tbody>${body}</tbody></table>`;
    }

    async function downloadRekapExcelSederhana() {
        const cid = document.getElementById('rekap-kelas')?.value, sem = document.getElementById('rekap-semester')?.value || 'ganjil', tapel = getActiveTapel();
        if (!cid) return Swal.fire('Pilih Kelas', 'Pilih kelas yang akan direkap.', 'warning');
        await ensureXLSX();
        const { subjects, rows } = buildRekapData(cid, sem, tapel);
        const kelas = pnKelasName(cid), semText = sem === 'ganjil' ? '1 (Ganjil)' : '2 (Genap)';
        const header = title => [[title], ['Sekolah', db.config.userSchool || ''], ['Kelas', kelas], ['Semester', semText], ['Tahun Pelajaran', tapel], ['Wali Kelas', db.config.userName || ''], []];
        const num = x => x === null || x === undefined ? '' : x;

        const leger = header('LEGER NILAI AKHIR RAPOR');
        leger.push(['No', 'NIS', 'NISN', 'Nama Siswa', ...subjects, 'Jumlah', 'Rata-rata', 'Peringkat']);
        rows.forEach((r, i) => leger.push([i + 1, r.st.NIS || '', r.st.NISN || '', r.st.StudentName, ...subjects.map(s => num(r.scores[s])), num(r.jumlah), num(r.rata), r.rank || '']));
        const wsLeger = XLSX.utils.aoa_to_sheet(leger);
        wsLeger['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 13 }, { wch: 30 }, ...subjects.map(() => ({ wch: 12 })), { wch: 9 }, { wch: 10 }, { wch: 10 }];

        const hadir = header('REKAP KEHADIRAN SISWA');
        hadir.push(['No', 'NIS', 'Nama Siswa', 'Hadir', 'Sakit', 'Izin', 'Alpa', '% Kehadiran']);
        rows.forEach((r, i) => hadir.push([i + 1, r.st.NIS || '', r.st.StudentName, r.att.H, r.att.S, r.att.I, r.att.A, num(r.persenHadir)]));
        const wsHadir = XLSX.utils.aoa_to_sheet(hadir);
        wsHadir['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 30 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 12 }];

        const olah = header('DETAIL PENGOLAHAN NILAI');
        olah.push(['Mata Pelajaran', 'No', 'Nama Siswa', 'Harian', 'PTS', 'PAS', 'Hadir (%)', 'Nilai Mentah', 'Nilai Akhir', 'Bobot (H/PTS/PAS/Hadir)', 'KKM', 'Penyesuaian']);
        const recs = (db.nilaiAkhir || []).filter(r => String(r.ClassID) === String(cid) && String(r.Semester || '').toLowerCase() === sem && pnSameTapel(r.TahunPelajaran, tapel) && mapelTerdaftar(r.Subject));
        if (recs.length === 0) olah.push(['Belum ada mapel yang disimpan dari menu Pengolah Nilai. Nilai di leger memakai rata-rata biasa.']);
        recs.forEach(rec => {
            let s = PN_DEFAULT; try { s = Object.assign({}, PN_DEFAULT, JSON.parse(rec.Pengaturan || '{}')); } catch (e) { }
            const data = parseNilaiData(rec);
            rows.forEach((r, i) => {
                const d = data[r.st.StudentID] || {};
                olah.push([rec.Subject, i + 1, r.st.StudentName, num(pnNum(d.harian)), num(pnNum(d.pts)), num(pnNum(d.pas)), num(pnNum(d.hadir)), num(pnNum(d.mentah)), num(pnNum(d.akhir)),
                    `${s.bobot.harian}/${s.bobot.pts}/${s.bobot.pas}/${s.bobot.hadir}`, s.kkm, pnMetodeText(s)]);
            });
        });
        const wsOlah = XLSX.utils.aoa_to_sheet(olah);
        wsOlah['!cols'] = [{ wch: 24 }, { wch: 5 }, { wch: 30 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 10 }, { wch: 13 }, { wch: 11 }, { wch: 22 }, { wch: 6 }, { wch: 34 }];

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, wsLeger, 'Leger Nilai');
        XLSX.utils.book_append_sheet(wb, wsHadir, 'Rekap Kehadiran');
        XLSX.utils.book_append_sheet(wb, wsOlah, 'Pengolahan Nilai');
        XLSX.writeFile(wb, `Rekap_${pnSafeName(kelas)}_Semester-${sem}_${pnSafeName(tapel)}.xlsx`);
    }

    // =====================================================================
    // DATA SEKOLAH & PENANDATANGAN RAPOR
    // Tidak ada lagi data contoh (nama/NIP penulis, kepala sekolah contoh, dsb.).
    // Isian yang belum diisi guru tampil sebagai titik-titik di rapor, dan guru
    // diingatkan untuk melengkapinya sebelum mencetak.
    // =====================================================================
    const RAPOR_KOSONG = '..............................';

    // Versi lama menyimpan data contoh ke Spreadsheet guru secara otomatis. Bersihkan
    // hanya nilai yang persis sama dengan data contoh tersebut.
    function bersihkanDataContohRapor() {
        const c = db.config || {};
        let changed = false;
        const clear = (key, contoh) => { if (c[key] === contoh) { c[key] = ''; changed = true; } };
        const dataContohOtomatis = c.userNIP === '198501012010012001' || c.headmasterNIP === '197005121995121001';
        clear('userNIP', '198501012010012001');
        clear('headmasterNIP', '197005121995121001');
        clear('headmasterName', 'Erik Santoso, S.Pd');
        clear('userSchool', 'SMPN 1 INDONESIA');
        clear('schoolAddress', 'Jl. Raya Indonesia, No. 17');
        if (dataContohOtomatis) { clear('userName', 'Resti Novika, M.Pd.'); clear('schoolCity', 'Bandung'); }
        return changed;
    }

    function getPengaturanRaporKurang() {
        const c = db.config || {}, kurang = [];
        if (!c.userSchool || c.userSchool === 'Sekolah Saya') kurang.push('Nama sekolah');
        if (!c.schoolAddress) kurang.push('Alamat sekolah');
        if (!c.schoolCity) kurang.push('Kota (titimangsa)');
        if (!c.userName) kurang.push('Nama wali kelas');
        if (!c.headmasterName) kurang.push('Nama kepala sekolah');
        return kurang;
    }

    // Sebelum mencetak/unduh PDF: ingatkan jika data sekolah belum lengkap
    function cekPengaturanRapor(lanjut) {
        const kurang = getPengaturanRaporKurang();
        if (kurang.length === 0) return lanjut();
        Swal.fire({
            icon: 'info',
            title: 'Lengkapi Data Sekolah',
            html: `Data berikut belum diisi, sehingga di rapor tampil sebagai titik-titik:<br><b>${kurang.map(escapeHtml).join(', ')}</b>`,
            showDenyButton: true, showCancelButton: true,
            confirmButtonText: 'Isi Sekarang', denyButtonText: 'Tetap Lanjutkan', cancelButtonText: 'Batal'
        }).then(r => {
            if (r.isConfirmed) bukaProfilSekolah();
            else if (r.isDenied) lanjut();
        });
    }

    // Pemberitahuan di atas pratinjau rapor (tidak ikut tercetak)
    function tampilkanPeringatanPengaturanRapor() {
        const box = document.getElementById('rapor-preview-container');
        if (!box || !box.querySelector('.rapor-paper-sheet')) return;
        const old = document.getElementById('rapor-setting-warning'); if (old) old.remove();
        const kurang = getPengaturanRaporKurang();
        if (kurang.length === 0) return;
        const div = document.createElement('div');
        div.id = 'rapor-setting-warning';
        div.className = 'alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2 no-print';
        div.innerHTML = `<div><i class="bi bi-exclamation-triangle me-1"></i> Data sekolah belum lengkap: <b>${kurang.map(escapeHtml).join(', ')}</b>. Bagian ini tampil sebagai titik-titik di rapor.</div>` +
            '<button type="button" class="btn btn-sm btn-warning fw-semibold" onclick="bukaProfilSekolah()"><i class="bi bi-building me-1"></i> Lengkapi Profil Sekolah & Guru</button>';
        box.prepend(div);
    }
    const _previewRaporSiswaAsli = previewRaporSiswa;
    previewRaporSiswa = function () {
        const hasil = _previewRaporSiswaAsli.apply(this, arguments);
        tampilkanPeringatanPengaturanRapor();
        return hasil;
    };

    // =====================================================================
    // LISENSI
    // Code.gs pembeli mengirim "izin" bertanda tangan digital dari server lisensi
    // penjual. Tanda tangan diperiksa di sini dengan kunci publik: hanya server
    // penjual (pemegang kunci privat) yang bisa membuat izin yang sah.
    // Mode demo (tanpa server) tidak memerlukan lisensi.
    // =====================================================================
    const LICENSE_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAki4N+toJuvAs+v6EkBPs
bP5gsJd1ZV4AJiYaflloWJiM+X2JsMfh873oJwHQRj8BiBU/XcKRqIHC4mBZL7Ao
xPO+I2MQLSFyTevu8+N40G3jxIjfL1yIxepEyRIDoF4BUZLX+bMNN7rQ1FzgYHy7
inDRAjXdnNWxunyFG/4X0xz4dQbbsy15UEJJHoGHmGM94uEqJhA4bOU6cFlThMmq
l2BCG1tLkz7XfLKRdqq4Nqd0a3xBJ1yobc5abZO/6ulzxoZfQ9ZXKoCny//+27r/
AEITYTlu03HJBSUGs7Xky3o9tMexOx6eNZHN2VGLtazX6FPyqoAr+qT88HOgTlM2
gQIDAQAB
-----END PUBLIC KEY-----`;
    const LICENSE_CACHE_KEY = 'agendaGuru_license';
    const LICENSE_SUPPORT_WA = '6285788408882';
    // Samakan dengan tautan "Minta via WhatsApp" di Index.html dan waText di Code.gs
    const PESAN_MINTA_LISENSI = 'Halo Admin, saya ingin meminta Kode Lisensi AgendaGuru.\n\nNama: \nSekolah: \n\nBukti pembayaran saya lampirkan setelah pesan ini.';
    const LICENSE_KEY_RE = /^AG-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

    function normalizeLicenseKey(v) {
        let s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (s.startsWith('AG')) s = s.slice(2);
        return s.length === 12 ? `AG-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}` : String(v || '').trim().toUpperCase();
    }

    async function verifySignedLicense(lic) {
        if (!lic || !lic.payload || !lic.sig || !window.crypto || !crypto.subtle) return null;
        try {
            const der = Uint8Array.from(atob(LICENSE_PUBLIC_KEY.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
            const key = await crypto.subtle.importKey('spki', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
            const sig = Uint8Array.from(atob(lic.sig), c => c.charCodeAt(0));
            const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(lic.payload));
            if (!ok) return null;
            const p = JSON.parse(lic.payload);
            if (p.app !== 'AgendaGuru') return null;
            if (lic.scriptId && p.sid !== lic.scriptId) return null;
            return p;
        } catch (e) {
            return null;
        }
    }

    // true = boleh lanjut membuka aplikasi. false = layar aktivasi lisensi ditampilkan.
    async function licenseGate(lic, offline) {
        if (!IS_GAS) return true;
        if (offline) { try { lic = JSON.parse(localStorage.getItem(LICENSE_CACHE_KEY) || 'null'); } catch (e) { lic = null; } }
        if (!lic) { showLicenseScreen(offline ? 'offline' : 'upgrade'); return false; }
        const p = await verifySignedLicense(lic);
        if (p && p.exp > Date.now()) {
            if (!offline) { try { localStorage.setItem(LICENSE_CACHE_KEY, JSON.stringify({ payload: lic.payload, sig: lic.sig, scriptId: lic.scriptId })); } catch (e) { } }
            window.AGENDA_LICENSE = p;
            return true;
        }
        const reason = lic.reason || (p ? (lic.hasKey === false ? 'missing' : 'renew') : (lic.payload ? 'invalid' : (lic.hasKey ? 'renew' : 'missing')));
        showLicenseScreen(reason, lic.message);
        return false;
    }

    function showLicenseScreen(reason, serverMessage) {
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.display = 'none';
        ['app-view', 'login-view'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
        const texts = {
            missing: 'Akun ini belum memiliki lisensi. Masukkan kode lisensi yang Anda terima dari penjual.',
            revoked: 'Lisensi untuk aplikasi ini sudah dinonaktifkan. Hubungi penjual, atau masukkan kode lisensi lain.',
            expired: 'Masa berlaku lisensi sudah habis. Hubungi penjual untuk memperpanjang.',
            limit: 'Kode lisensi ini sudah dipakai di Spreadsheet lain.',
            invalid: 'Data lisensi tidak valid. Masukkan ulang kode lisensi Anda.',
            renew: 'Izin lisensi perlu diperbarui, tetapi server lisensi belum dapat dihubungi. Coba lagi beberapa saat, atau masukkan ulang kode lisensi.',
            offline: 'Perangkat sedang offline dan izin lisensi di perangkat ini belum ada atau sudah habis. Sambungkan internet lalu muat ulang.',
            upgrade: 'Code.gs di Spreadsheet Anda masih versi lama dan belum mendukung lisensi. Salin Code.gs terbaru ke Apps Script, lalu buat versi deployment baru.'
        };
        const canActivate = reason !== 'upgrade' && reason !== 'offline';
        const old = document.getElementById('ag-license'); if (old) old.remove();
        const wrap = document.createElement('div');
        wrap.id = 'ag-license';
        wrap.style.cssText = 'position:fixed;inset:0;z-index:4500;background:#172B4D;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
        wrap.innerHTML = `
            <div style="background:#fff;border-radius:16px;max-width:460px;width:100%;padding:28px;font-family:var(--font-family, system-ui, sans-serif);color:#172B4D">
                <div style="font-size:2rem;line-height:1">🔑</div>
                <h4 style="font-weight:800;margin:10px 0 6px">Aktivasi Lisensi AgendaGuru</h4>
                <p style="color:#5E6C84;font-size:14px;margin:0 0 4px">${escapeHtml(texts[reason] || texts.invalid)}</p>
                ${serverMessage && reason === 'limit' ? `<p style="color:#5E6C84;font-size:13px;margin:0 0 4px">${escapeHtml(serverMessage)}</p>` : ''}
                ${canActivate ? `
                <label for="ag-license-input" style="font-weight:700;font-size:13px;margin-top:12px;display:block">Kode Lisensi</label>
                <input id="ag-license-input" class="form-control form-control-lg text-uppercase" placeholder="AG-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" style="margin:6px 0">
                <div id="ag-license-msg" role="status" aria-live="polite" style="font-size:13px;min-height:20px;color:#C44747"></div>
                <button id="ag-license-btn" type="button" class="btn btn-primary w-100 fw-bold">Aktifkan</button>` :
                (reason === 'upgrade' ? `<a href="https://agendaguru-id.vercel.app/#kendala" target="_blank" rel="noopener" class="btn btn-primary w-100 fw-bold mt-3">Buka Panduan Pembaruan</a>` :
                    `<button type="button" class="btn btn-primary w-100 fw-bold mt-3" onclick="location.reload()">Muat Ulang</button>`)}
                <a href="https://wa.me/${LICENSE_SUPPORT_WA}?text=${encodeURIComponent(reason === 'missing' ? PESAN_MINTA_LISENSI : 'Halo, saya butuh bantuan lisensi AgendaGuru')}" target="_blank" rel="noopener" class="btn btn-outline-success w-100 mt-2">💬 Hubungi Penjual (WhatsApp)</a>
                <button id="ag-license-logout" type="button" class="btn btn-link w-100 text-secondary mt-1">Keluar Akun</button>
                <p style="color:#5E6C84;font-size:12px;margin:10px 0 0">Data Anda tetap aman di Google Spreadsheet milik Anda.</p>
            </div>`;
        document.body.appendChild(wrap);
        document.getElementById('ag-license-logout').onclick = () => {
            setToken('');
            try { localStorage.removeItem(LICENSE_CACHE_KEY); } catch (e) { }
            location.reload();
        };
        if (!canActivate) return;
        const input = document.getElementById('ag-license-input'), msg = document.getElementById('ag-license-msg'), btn = document.getElementById('ag-license-btn');
        const go = () => {
            const key = normalizeLicenseKey(input.value);
            input.value = key;
            if (!LICENSE_KEY_RE.test(key)) { msg.textContent = 'Format kode: AG-XXXX-XXXX-XXXX'; return; }
            btn.disabled = true; msg.style.color = '#5E6C84'; msg.textContent = 'Memeriksa kode lisensi...';
            google.script.run
                .withSuccessHandler(async res => {
                    if (res && res.authError) { setToken(''); location.reload(); return; }
                    if (res && res.ok && await verifySignedLicense(res.license)) {
                        try { localStorage.setItem(LICENSE_CACHE_KEY, JSON.stringify(res.license)); } catch (e) { }
                        msg.style.color = '#21865B'; msg.textContent = 'Lisensi aktif! Memuat aplikasi...';
                        setTimeout(() => location.reload(), 600);
                        return;
                    }
                    btn.disabled = false; msg.style.color = '#C44747';
                    msg.textContent = (res && res.message) || 'Kode lisensi tidak valid.';
                })
                .withFailureHandler(err => { btn.disabled = false; msg.style.color = '#C44747'; msg.textContent = 'Tidak dapat terhubung: ' + ((err && err.message) || err); })
                .activateLicense(getToken(), key);
        };
        btn.onclick = go;
        input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
        input.focus();
    }

    // =====================================================================
    // BANK SOAL & PAKET SOAL (Penilaian Harian, PTS, PAS)
    // Data: db.bankSoal -> sheet "X_bankSoal", db.paketSoal -> sheet "X_paketSoal".
    // Keduanya koleksi tambahan yang otomatis disimpan Code.gs (tanpa memperbarui Code.gs).
    // Semua nilai disimpan sebagai teks; daftar (opsi, ID soal, ID TP) sebagai teks JSON.
    // =====================================================================
    var BS_JENIS = [
        { k: 'PG', n: 'Pilihan ganda', s: 'PG', skor: 1, petunjuk: 'Pilihlah jawaban yang paling benar!' },
        { k: 'PGK', n: 'PG Kompleks', s: 'PG Kompleks', skor: 2, petunjuk: 'Pilihlah semua jawaban yang benar (jawaban benar bisa lebih dari satu)!' },
        { k: 'BS', n: 'Benar/Salah', s: 'B/S', skor: 1, petunjuk: 'Tulislah B jika pernyataan benar dan S jika pernyataan salah!' },
        { k: 'ISIAN', n: 'Isian', s: 'Isian', skor: 1, petunjuk: 'Isilah titik-titik berikut dengan jawaban yang tepat!' },
        { k: 'URAIAN', n: 'Uraian', s: 'Uraian', skor: 4, petunjuk: 'Jawablah pertanyaan berikut dengan jelas dan lengkap!' }
    ];
    var BS_LEVEL = [{ k: 'C1', n: 'Mengingat' }, { k: 'C2', n: 'Memahami' }, { k: 'C3', n: 'Menerapkan' }, { k: 'C4', n: 'Menganalisis' }, { k: 'C5', n: 'Mengevaluasi' }, { k: 'C6', n: 'Mencipta' }];
    var BS_PENILAIAN = {
        PH: { n: 'Penilaian Harian', judul: 'PENILAIAN HARIAN', ket: 'TP yang baru selesai diajarkan' },
        PTS: { n: 'PTS', judul: 'PENILAIAN TENGAH SEMESTER', ket: 'TP paruh pertama semester' },
        PAS: { n: 'PAS', judul: 'PENILAIAN AKHIR SEMESTER', ket: 'Semua TP semester ini' }
    };
    var BS_HURUF = ['A', 'B', 'C', 'D', 'E'];
    var BS_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    var BS_MAPEL_KEY = 'agendaGuru_bsMapel';
    var bsTabAktif = 'daftar', bsEditId = null, bsForm = null, bsPaket = null, bsTempelHasil = [], bsTempelTimer = null;

    function bsJenis(k) { return BS_JENIS.find(j => j.k === k) || BS_JENIS[0]; }
    function bsGrup(level) { const n = parseInt(String(level || '').replace(/\D/g, ''), 10) || 1; return n <= 2 ? 'mudah' : (n === 3 ? 'sedang' : 'sulit'); }
    function bsGrupNama(g) { return g === 'mudah' ? 'Mudah' : (g === 'sedang' ? 'Sedang' : 'Sulit'); }
    function bsArr(v) { if (Array.isArray(v)) return v; try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function bsObj(v) { if (v && typeof v === 'object' && !Array.isArray(v)) return v; try { const o = JSON.parse(v || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
    function bsSoalList() { if (!Array.isArray(db.bankSoal)) db.bankSoal = []; return db.bankSoal; }
    function bsPaketList() { if (!Array.isArray(db.paketSoal)) db.paketSoal = []; return db.paketSoal; }
    function bsId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
    function bsSama(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }
    function bsCap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
    function bsPotong(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
    function bsEl(id) { return document.getElementById(id); }
    function bsVal(id) { const el = bsEl(id); return el ? el.value : ''; }
    function bsToast(title, icon) {
        if (typeof Swal === 'undefined') return;
        Swal.fire({ toast: true, position: 'top-end', timer: 2200, showConfirmButton: false, icon: icon || 'success', title });
    }
    function bsModal(id) { const el = bsEl(id); return bootstrap.Modal.getInstance(el) || new bootstrap.Modal(el); }
    function bsTpMapel(mapel) { ensureTPBank(); return (db.tpBank || []).filter(t => t && t.subject && t.desc && bsSama(t.subject, mapel)); }
    function bsTpById(id) { return id ? (db.tpBank || []).find(t => t && String(t.id) === String(id)) : null; }
    function bsTpKode(s) { const t = bsTpById(s.TPID); return t ? (t.code || 'TP') : (s.TPKode || ''); }
    function bsTpDesc(s) { const t = bsTpById(s.TPID); return t ? (t.desc || '') : (s.TPDesc || ''); }
    function bsTpSemester(t) { return String((t && t.semester) || '').toLowerCase(); }
    function bsMapelList() {
        const set = [];
        (db.subjects || []).forEach(m => { if (m && !set.some(x => bsSama(x, m))) set.push(String(m)); });
        bsSoalList().forEach(s => { if (s.Mapel && !set.some(x => bsSama(x, s.Mapel))) set.push(String(s.Mapel)); });
        return set;
    }
    function bsTingkatList() { const a = []; for (let i = 1; i <= 12; i++) a.push('Kelas ' + i); return a; }
    function bsTingkatTebak() {
        const c = (db.classes || [])[0]; const nama = String((c && c.ClassName) || '');
        const m = nama.match(/\d+/);
        if (m && +m[0] >= 1 && +m[0] <= 12) return 'Kelas ' + (+m[0]);
        const r = nama.toUpperCase().match(/\b(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\b/);
        const ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
        return r ? 'Kelas ' + ROM[r[1]] : '';
    }
    function bsTingkatCocok(soalTingkat, target) { return !target || !soalTingkat || bsSama(soalTingkat, target); }
    function bsOptions(list, val, kosongLabel) {
        let h = kosongLabel !== undefined ? `<option value="">${escapeHtml(kosongLabel)}</option>` : '';
        list.forEach(o => {
            const v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o;
            h += `<option value="${escapeHtml(v)}"${String(v) === String(val) ? ' selected' : ''}>${escapeHtml(l)}</option>`;
        });
        return h;
    }
    function bsTpOptions(mapel, val, kosongLabel) {
        const list = bsTpMapel(mapel).map(t => ({ v: t.id, l: `${t.code || 'TP'} · ${bsPotong(t.desc, 80)}${bsTpSemester(t) === 'ganjil' || bsTpSemester(t) === 'genap' ? ' (' + bsTpSemester(t) + ')' : ''}` }));
        return bsOptions(list, val, kosongLabel);
    }
    function bsOpsi(s) { return bsArr(s.Opsi).map(x => String(x || '')); }
    function bsKunciHuruf(s) { return String(s.Kunci || '').split(',').map(x => x.trim().toUpperCase()).filter(x => BS_HURUF.includes(x)); }
    function bsSkor(s) { const n = parseFloat(String(s.Skor || '').replace(',', '.')); return isNaN(n) ? bsJenis(s.Jenis).skor : n; }
    function bsLabelPaket(p) {
        const j = BS_PENILAIAN[p.Jenis] || BS_PENILAIAN.PH;
        return `${j.n} · ${bsCap(p.Semester)} ${p.TahunPelajaran || ''}`.trim();
    }
    function bsPakaiMap(kecualiPaketId) {
        const m = {};
        bsPaketList().forEach(p => {
            if (kecualiPaketId && String(p.PaketID) === String(kecualiPaketId)) return;
            const lbl = bsLabelPaket(p);
            bsArr(p.SoalIDs).forEach(id => { (m[id] = m[id] || []); if (!m[id].includes(lbl)) m[id].push(lbl); });
        });
        return m;
    }
    function bsKunciRingkas(s) {
        const j = s.Jenis;
        if (j === 'PG') { const h = bsKunciHuruf(s)[0]; const o = bsOpsi(s)[BS_HURUF.indexOf(h)]; return h ? `Kunci: ${h}${o ? '. ' + bsPotong(o, 60) : ''}` : 'Kunci belum ditandai'; }
        if (j === 'PGK') { const h = bsKunciHuruf(s); return h.length ? 'Kunci: ' + h.join(', ') : 'Kunci belum ditandai'; }
        if (j === 'BS') return s.Kunci === 'B' ? 'Kunci: Benar' : (s.Kunci === 'S' ? 'Kunci: Salah' : 'Kunci belum ditandai');
        if (j === 'ISIAN') return s.Kunci ? 'Kunci: ' + bsPotong(s.Kunci, 80) : 'Kunci belum diisi';
        return (s.Kunci ? 'Ada pedoman penskoran' : 'Belum ada pedoman penskoran') + ' · skor maks. ' + bsSkor(s);
    }

    // ---------- Tampilan utama ----------
    function renderBankSoal() {
        bsSoalList(); bsPaketList();
        bsIsiFilter();
        bsTab(bsTabAktif === 'paketedit' && !bsPaket ? 'paket' : bsTabAktif);
    }
    function bsTab(t) {
        bsTabAktif = t;
        const daftar = t === 'daftar', paket = t === 'paket', edit = t === 'paketedit';
        bsEl('bs-sub-daftar').style.display = daftar ? '' : 'none';
        bsEl('bs-sub-paket').style.display = paket ? '' : 'none';
        bsEl('bs-sub-paketedit').style.display = edit ? '' : 'none';
        bsEl('bs-aksi-daftar').style.display = daftar ? '' : 'none';
        bsEl('bs-aksi-paket').style.display = paket ? '' : 'none';
        bsEl('bs-tab-daftar').classList.toggle('active', daftar);
        bsEl('bs-tab-paket').classList.toggle('active', paket || edit);
        bsEl('bs-tab-daftar').setAttribute('aria-selected', daftar ? 'true' : 'false');
        bsEl('bs-tab-paket').setAttribute('aria-selected', (paket || edit) ? 'true' : 'false');
        bsEl('bs-tab-daftar-n').textContent = bsSoalList().length ? String(bsSoalList().length) : '';
        bsEl('bs-tab-paket-n').textContent = bsPaketList().length ? String(bsPaketList().length) : '';
        if (daftar) bsRenderDaftar();
        if (paket) bsRenderPaketList();
        if (edit) bsRenderPaket();
    }
    function bsIsiFilter() {
        const elM = bsEl('bs-fl-mapel'); if (!elM) return;
        let mapel = elM.value;
        if (!elM.dataset.siap) { try { mapel = localStorage.getItem(BS_MAPEL_KEY) || ''; } catch (e) { } elM.dataset.siap = '1'; }
        const mapelList = bsMapelList();
        if (mapel && !mapelList.some(m => m === mapel)) mapel = '';
        elM.innerHTML = bsOptions(mapelList, mapel, 'Semua mapel');
        const elT = bsEl('bs-fl-tingkat'), tVal = elT.value;
        elT.innerHTML = bsOptions(bsTingkatList(), tVal, 'Semua kelas');
        const elJ = bsEl('bs-fl-jenis'), jVal = elJ.value;
        elJ.innerHTML = bsOptions(BS_JENIS.map(j => ({ v: j.k, l: j.n })), jVal, 'Semua jenis');
        bsIsiFilterTP();
    }
    function bsIsiFilterTP() {
        const mapel = bsVal('bs-fl-mapel');
        try { localStorage.setItem(BS_MAPEL_KEY, mapel); } catch (e) { }
        const el = bsEl('bs-fl-tp'), v = el.value;
        el.innerHTML = mapel ? bsTpOptions(mapel, v, 'Semua TP') + `<option value="__tanpa"${v === '__tanpa' ? ' selected' : ''}>Tanpa TP</option>` : '<option value="">Semua TP (pilih mapel dulu)</option>';
        el.disabled = !mapel;
    }
    function bsFilterSoal() {
        const mapel = bsVal('bs-fl-mapel'), tingkat = bsVal('bs-fl-tingkat'), tp = bsVal('bs-fl-tp'), jenis = bsVal('bs-fl-jenis'), level = bsVal('bs-fl-level');
        const cari = bsVal('bs-fl-cari').trim().toLowerCase();
        return bsSoalList().filter(s => {
            if (mapel && !bsSama(s.Mapel, mapel)) return false;
            if (tingkat && s.Tingkat && !bsSama(s.Tingkat, tingkat)) return false;
            if (tp === '__tanpa' && bsTpById(s.TPID)) return false;
            if (tp && tp !== '__tanpa' && String(s.TPID) !== String(tp)) return false;
            if (jenis && s.Jenis !== jenis) return false;
            if (level && bsGrup(s.Level) !== level) return false;
            if (cari && !(String(s.Pertanyaan || '') + ' ' + String(s.Bacaan || '') + ' ' + bsOpsi(s).join(' ') + ' ' + String(s.Kunci || '')).toLowerCase().includes(cari)) return false;
            return true;
        });
    }
    function bsRenderDaftar() {
        const box = bsEl('bs-daftar'); if (!box) return;
        const semua = bsSoalList(), list = bsFilterSoal();
        const stats = bsEl('bs-stats'), info = bsEl('bs-daftar-info');
        if (semua.length === 0) {
            stats.innerHTML = '';
            info.innerHTML = '';
            box.innerHTML = `<div class="ag-empty"><i class="bi bi-ui-checks" aria-hidden="true"></i>
                <div class="fw-bold" style="color: var(--navy-deep);">Bank Soal masih kosong</div>
                <p class="mb-3 mt-1">Tambahkan soal satu per satu, tempel banyak soal dari Word, atau mulai dari contoh soal.</p>
                <div class="d-flex flex-wrap gap-2 justify-content-center">
                    <button type="button" class="ag-btn ag-btn-primary" onclick="bsBukaForm()"><i class="bi bi-plus-lg"></i> Tambah soal</button>
                    <button type="button" class="ag-btn" onclick="bsBukaTempel()"><i class="bi bi-clipboard-plus"></i> Tempel banyak soal</button>
                    <button type="button" class="ag-btn ag-btn-new" onclick="bsTambahContoh()"><i class="bi bi-stars"></i> Pakai ${bsBuatContoh().length} contoh soal</button>
                </div></div>`;
            return;
        }
        const hit = {}; list.forEach(s => { hit[s.Jenis] = (hit[s.Jenis] || 0) + 1; hit[bsGrup(s.Level)] = (hit[bsGrup(s.Level)] || 0) + 1; });
        stats.innerHTML = BS_JENIS.filter(j => hit[j.k]).map(j => `<span class="bs-pill">${escapeHtml(j.n)} ${hit[j.k]}</span>`).join('') +
            (list.length ? '<span class="bs-sep" aria-hidden="true"></span>' : '') +
            ['mudah', 'sedang', 'sulit'].filter(g => hit[g]).map(g => `<span class="bs-pill ${g}">${bsGrupNama(g)}${g === 'sulit' ? ' (HOTS)' : ''} ${hit[g]}</span>`).join('');
        const nContoh = semua.filter(s => s.Contoh === '1').length;
        info.innerHTML = `Menampilkan ${list.length} dari ${semua.length} soal.` +
            (nContoh ? ` Ada ${nContoh} contoh soal bawaan. <a href="javascript:void(0)" onclick="bsHapusContoh()">Hapus semua contoh soal</a>` : '');
        if (list.length === 0) {
            box.innerHTML = '<div class="ag-empty"><i class="bi bi-search" aria-hidden="true"></i>Tidak ada soal yang cocok dengan filter. Ubah filter di atas atau tambah soal baru.</div>';
            return;
        }
        const pakai = bsPakaiMap();
        const BATAS = 300;
        box.innerHTML = '<div class="bs-list">' + list.slice(0, BATAS).map((s, i) => {
            const g = bsGrup(s.Level), tpk = bsTpKode(s);
            const pk = pakai[s.SoalID];
            return `<div class="bs-item">
                <div class="bs-item-no">${i + 1}</div>
                <div class="bs-item-main">
                    <div class="bs-item-q">${s.Bacaan ? '<i class="bi bi-book me-1" title="Ada teks bacaan" aria-label="Ada teks bacaan"></i>' : ''}${escapeHtml(bsPotong(s.Pertanyaan, 240))}</div>
                    <div class="bs-item-kunci">${escapeHtml(bsKunciRingkas(s))}</div>
                    <div class="bs-item-meta">
                        <span class="bs-tag">${escapeHtml(s.Mapel || '-')}${s.Tingkat ? ' · ' + escapeHtml(s.Tingkat) : ''}</span>
                        <span class="bs-tag" title="${escapeHtml(bsTpDesc(s))}">${escapeHtml(tpk || 'Tanpa TP')}</span>
                        <span class="bs-tag jenis">${escapeHtml(bsJenis(s.Jenis).n)}</span>
                        <span class="bs-lv ${g}">${bsGrupNama(g)} · ${escapeHtml(s.Level || 'C1')}</span>
                        ${s.Contoh === '1' ? '<span class="bs-tag contoh">Contoh</span>' : ''}
                        ${pk ? `<span class="bs-tag pakai" title="${escapeHtml(pk.join(', '))}">Dipakai: ${escapeHtml(pk[0])}${pk.length > 1 ? ' +' + (pk.length - 1) : ''}</span>` : ''}
                    </div>
                </div>
                <div class="bs-item-act">
                    <button type="button" class="ag-iconbtn" onclick="bsBukaForm('${escapeHtml(s.SoalID)}')" title="Edit soal" aria-label="Edit soal ${i + 1}"><i class="bi bi-pencil"></i></button>
                    <button type="button" class="ag-iconbtn" onclick="bsDuplikatSoal('${escapeHtml(s.SoalID)}')" title="Duplikat soal" aria-label="Duplikat soal ${i + 1}"><i class="bi bi-copy"></i></button>
                    <button type="button" class="ag-iconbtn ag-btn-danger-outline" onclick="bsHapusSoal('${escapeHtml(s.SoalID)}')" title="Hapus soal" aria-label="Hapus soal ${i + 1}"><i class="bi bi-trash"></i></button>
                </div>
            </div>`;
        }).join('') + '</div>' + (list.length > BATAS ? `<p class="ag-hint px-3 pb-3">Ditampilkan ${BATAS} soal pertama. Persempit filter untuk melihat soal lainnya.</p>` : '');
    }

    // ---------- Formulir tambah / edit soal ----------
    function bsBukaForm(id) {
        const s = id ? bsSoalList().find(x => String(x.SoalID) === String(id)) : null;
        if (id && !s) return;
        bsEditId = s ? s.SoalID : null;
        const mapelList = bsMapelList();
        const mapel = s ? s.Mapel : (bsVal('bs-fl-mapel') || mapelList[0] || '');
        const tpFilter = bsVal('bs-fl-tp');
        bsForm = s ? {
            Jenis: s.Jenis || 'PG', Level: s.Level || 'C1', opsi: bsOpsi(s), kunci: String(s.Kunci || '')
        } : { Jenis: 'PG', Level: 'C1', opsi: ['', '', '', ''], kunci: '' };
        if ((bsForm.Jenis === 'PG' || bsForm.Jenis === 'PGK') && bsForm.opsi.length < 2) bsForm.opsi = ['', '', '', ''];
        bsEl('bs-f-mapel').innerHTML = bsOptions(mapelList.includes(mapel) || !mapel ? mapelList : mapelList.concat([mapel]), mapel, mapelList.length ? undefined : '-- Tambahkan mapel dulu --');
        bsEl('bs-f-tingkat').innerHTML = bsOptions(bsTingkatList(), s ? s.Tingkat : (bsVal('bs-fl-tingkat') || bsTingkatTebak()), 'Semua kelas (umum)');
        bsFormIsiTP(s ? s.TPID : (tpFilter && tpFilter !== '__tanpa' ? tpFilter : ''));
        bsEl('bs-f-tanya').value = s ? (s.Pertanyaan || '') : '';
        bsEl('bs-f-bacaan').value = s ? (s.Bacaan || '') : '';
        bsEl('bs-f-indikator').value = s ? (s.Indikator || '') : '';
        bsEl('bs-f-bahas').value = s ? (s.Pembahasan || '') : '';
        bsEl('bs-f-skor').value = s ? bsSkor(s) : bsJenis('PG').skor;
        bsFormBacaan(!!(s && s.Bacaan));
        bsEl('bs-form-judul').textContent = s ? 'Edit soal' : 'Tambah soal';
        bsEl('bs-f-lagi').style.display = s ? 'none' : '';
        bsFormRenderPilihan();
        bsModal('modalSoal').show();
        setTimeout(() => bsEl('bs-f-tanya').focus(), 350);
    }
    function bsFormIsiTP(val) {
        const mapel = bsVal('bs-f-mapel');
        const el = bsEl('bs-f-tp');
        const v = val !== undefined ? val : el.value;
        const tps = bsTpMapel(mapel);
        el.innerHTML = bsTpOptions(mapel, v, tps.length ? '— Tanpa TP —' : '— Belum ada TP untuk mapel ini —');
        if (val && !tps.some(t => String(t.id) === String(val))) {
            // TP lama sudah tidak ada di daftar: tetap tampilkan agar tidak hilang saat disimpan
            const s = bsSoalList().find(x => String(x.SoalID) === String(bsEditId));
            if (s && s.TPDesc) el.insertAdjacentHTML('beforeend', `<option value="${escapeHtml(val)}" selected>${escapeHtml((s.TPKode || 'TP') + ' · ' + bsPotong(s.TPDesc, 80))} (tersimpan)</option>`);
        }
    }
    function bsFormBacaan(buka) {
        bsEl('bs-f-bacaan-box').style.display = buka ? '' : 'none';
        bsEl('bs-f-bacaan-link').style.display = buka ? 'none' : '';
        if (buka && bsEl('bs-f-bacaan-box').style.display === '' && !bsEl('bs-f-bacaan').value) setTimeout(() => bsEl('bs-f-bacaan').focus(), 50);
    }
    function bsFormRenderPilihan() {
        bsEl('bs-f-jenis').innerHTML = BS_JENIS.map(j => `<button type="button" class="bs-seg${bsForm.Jenis === j.k ? ' on' : ''}" aria-pressed="${bsForm.Jenis === j.k}" onclick="bsFormJenis('${j.k}')">${escapeHtml(j.n)}</button>`).join('');
        bsEl('bs-f-level').innerHTML = BS_LEVEL.map(l => `<button type="button" class="bs-seg lv ${bsGrup(l.k)}${bsForm.Level === l.k ? ' on' : ''}" aria-pressed="${bsForm.Level === l.k}" onclick="bsFormLevel('${l.k}')" title="${l.n}">${bsForm.Level === l.k ? bsGrupNama(bsGrup(l.k)) + ' · ' : ''}${l.k} ${bsForm.Level === l.k ? l.n : ''}</button>`).join('');
        bsFormRenderJawab();
    }
    function bsFormBacaJawab() {
        if (!bsForm) return;
        const j = bsForm.Jenis;
        if (j === 'PG' || j === 'PGK') bsForm.opsi = [...document.querySelectorAll('#bs-f-jawab .bs-opsi input[type=text]')].map(i => i.value);
        if (j === 'ISIAN') bsForm.kunci = (bsEl('bs-f-kunci-isian') || {}).value || '';
        if (j === 'URAIAN') bsForm.kunci = (bsEl('bs-f-kunci-uraian') || {}).value || '';
    }
    function bsFormRenderJawab() {
        const j = bsForm.Jenis, box = bsEl('bs-f-jawab');
        if (j === 'PG' || j === 'PGK') {
            const kunci = String(bsForm.kunci).split(',').map(x => x.trim());
            box.innerHTML = `<span class="bs-label">Pilihan jawaban <span class="bs-sub">· ketuk huruf untuk menandai kunci${j === 'PGK' ? ' (tandai semua jawaban yang benar)' : ''}</span></span>
                <div class="d-flex flex-column gap-2">${bsForm.opsi.map((o, i) => {
                    const on = kunci.includes(BS_HURUF[i]);
                    return `<div class="bs-opsi${on ? ' kunci' : ''}">
                        <button type="button" class="bs-huruf" onclick="bsFormKunci(${i})" aria-pressed="${on}" aria-label="${on ? BS_HURUF[i] + ' adalah kunci' : 'Jadikan ' + BS_HURUF[i] + ' kunci'}">${BS_HURUF[i]}</button>
                        <input type="text" value="${escapeHtml(o)}" aria-label="Opsi ${BS_HURUF[i]}" placeholder="Opsi ${BS_HURUF[i]}">
                        ${on ? '<span class="bs-kuncilbl">KUNCI</span>' : ''}
                        ${bsForm.opsi.length > 2 ? `<button type="button" class="ag-iconbtn" style="width:36px;height:36px;flex-basis:36px;border:0" onclick="bsFormHapusOpsi(${i})" aria-label="Hapus opsi ${BS_HURUF[i]}" title="Hapus opsi"><i class="bi bi-x-lg"></i></button>` : ''}
                    </div>`;
                }).join('')}</div>
                ${bsForm.opsi.length < 5 ? `<a href="javascript:void(0)" class="small fw-semibold d-inline-block mt-2" onclick="bsFormTambahOpsi()">+ Tambah opsi ${BS_HURUF[bsForm.opsi.length]}</a>` : ''}`;
        } else if (j === 'BS') {
            box.innerHTML = `<span class="bs-label">Kunci jawaban</span><div class="bs-segs">
                <button type="button" class="bs-seg${bsForm.kunci === 'B' ? ' on' : ''}" aria-pressed="${bsForm.kunci === 'B'}" onclick="bsFormKunciBS('B')">Benar</button>
                <button type="button" class="bs-seg${bsForm.kunci === 'S' ? ' on' : ''}" aria-pressed="${bsForm.kunci === 'S'}" onclick="bsFormKunciBS('S')">Salah</button></div>`;
        } else if (j === 'ISIAN') {
            box.innerHTML = `<label class="ag-field">Kunci jawaban <span class="bs-sub">(jika ada jawaban lain yang juga benar, pisahkan dengan garis miring: ptialin / amilase)</span>
                <input type="text" class="form-control" id="bs-f-kunci-isian" value="${escapeHtml(bsForm.kunci)}"></label>`;
        } else {
            box.innerHTML = `<label class="ag-field">Pedoman penskoran / jawaban yang diharapkan <span class="bs-sub">(tercetak di kunci jawaban)</span>
                <textarea class="form-control" id="bs-f-kunci-uraian" rows="3" placeholder="Contoh: Menyebut fungsi epiglotis (skor 2); menjelaskan makanan masuk ke saluran napas (skor 2)">${escapeHtml(bsForm.kunci)}</textarea></label>`;
        }
    }
    function bsFormJenis(k) {
        bsFormBacaJawab();
        const lama = bsForm.Jenis; if (lama === k) return;
        const elSkor = bsEl('bs-f-skor');
        if (parseFloat(elSkor.value) === bsJenis(lama).skor || !elSkor.value) elSkor.value = bsJenis(k).skor;
        const pilihan = x => x === 'PG' || x === 'PGK';
        if (pilihan(k) && !pilihan(lama)) { bsForm.opsi = bsForm.opsi.length >= 2 ? bsForm.opsi : ['', '', '', '']; bsForm.kunci = ''; }
        else if (pilihan(k) && pilihan(lama)) { if (k === 'PG') bsForm.kunci = String(bsForm.kunci).split(',')[0] || ''; }
        else if (!pilihan(k) && (pilihan(lama) || lama === 'BS' || k === 'BS')) bsForm.kunci = '';
        bsForm.Jenis = k;
        bsFormRenderPilihan();
    }
    function bsFormLevel(k) { bsFormBacaJawab(); bsForm.Level = k; bsFormRenderPilihan(); }
    function bsFormKunci(i) {
        bsFormBacaJawab();
        const h = BS_HURUF[i];
        if (bsForm.Jenis === 'PG') bsForm.kunci = h;
        else { const k = String(bsForm.kunci).split(',').map(x => x.trim()).filter(Boolean); const at = k.indexOf(h); if (at >= 0) k.splice(at, 1); else k.push(h); bsForm.kunci = k.sort().join(','); }
        bsFormRenderJawab();
    }
    function bsFormKunciBS(v) { bsForm.kunci = v; bsFormRenderJawab(); }
    function bsFormTambahOpsi() { bsFormBacaJawab(); if (bsForm.opsi.length < 5) bsForm.opsi.push(''); bsFormRenderJawab(); const ins = document.querySelectorAll('#bs-f-jawab .bs-opsi input[type=text]'); if (ins.length) ins[ins.length - 1].focus(); }
    function bsFormHapusOpsi(i) {
        bsFormBacaJawab();
        if (bsForm.opsi.length <= 2) return;
        // geser huruf kunci mengikuti opsi yang tersisa
        const kunci = String(bsForm.kunci).split(',').map(x => x.trim()).filter(Boolean).map(h => BS_HURUF.indexOf(h)).filter(x => x >= 0 && x !== i).map(x => BS_HURUF[x > i ? x - 1 : x]);
        bsForm.opsi.splice(i, 1); bsForm.kunci = kunci.join(',');
        bsFormRenderJawab();
    }
    function bsSimpanSoal(lagi) {
        bsFormBacaJawab();
        const f = bsForm, tanya = bsVal('bs-f-tanya').trim(), mapel = bsVal('bs-f-mapel');
        const gagal = msg => Swal.fire({ icon: 'warning', title: 'Belum lengkap', text: msg });
        if (!mapel) return gagal('Pilih mata pelajaran. Jika belum ada, tambahkan mapel di menu Jurnal Harian atau Data Nilai.');
        if (!tanya) return gagal('Tulis pertanyaannya dulu.');
        let opsi = [];
        if (f.Jenis === 'PG' || f.Jenis === 'PGK') {
            opsi = f.opsi.map(o => o.trim());
            while (opsi.length > 2 && !opsi[opsi.length - 1] && !String(f.kunci).includes(BS_HURUF[opsi.length - 1])) opsi.pop();
            if (opsi.filter(Boolean).length < 2 || opsi.some(o => !o)) return gagal('Isi semua pilihan jawaban (minimal 2), atau hapus pilihan yang kosong.');
            const k = String(f.kunci).split(',').filter(h => BS_HURUF.indexOf(h) >= 0 && BS_HURUF.indexOf(h) < opsi.length);
            if (k.length === 0) return gagal('Tandai kunci jawaban dengan mengetuk hurufnya.');
            if (f.Jenis === 'PGK' && k.length < 2) return gagal('PG Kompleks perlu minimal 2 jawaban benar. Jika hanya satu, pilih jenis Pilihan ganda.');
            f.kunci = k.join(',');
        } else if (f.Jenis === 'BS') {
            if (f.kunci !== 'B' && f.kunci !== 'S') return gagal('Pilih kunci jawaban: Benar atau Salah.');
        } else if (f.Jenis === 'ISIAN') {
            if (!String(f.kunci).trim()) return gagal('Isi kunci jawaban soal isian.');
        }
        const tpId = bsVal('bs-f-tp'), tp = bsTpById(tpId);
        const lama = bsEditId ? bsSoalList().find(x => String(x.SoalID) === String(bsEditId)) : null;
        const skor = parseFloat(String(bsVal('bs-f-skor')).replace(',', '.'));
        const row = {
            SoalID: lama ? lama.SoalID : bsId('SO'), Mapel: mapel, Tingkat: bsVal('bs-f-tingkat'),
            TPID: tpId, TPKode: tp ? (tp.code || '') : (tpId && lama ? lama.TPKode || '' : ''), TPDesc: tp ? (tp.desc || '') : (tpId && lama ? lama.TPDesc || '' : ''),
            Jenis: f.Jenis, Level: f.Level, Bacaan: bsVal('bs-f-bacaan').trim(), Pertanyaan: tanya,
            Opsi: JSON.stringify(opsi), Kunci: String(f.kunci || '').trim(), Pembahasan: bsVal('bs-f-bahas').trim(),
            Indikator: bsVal('bs-f-indikator').trim(), Skor: String(isNaN(skor) || skor < 0 ? bsJenis(f.Jenis).skor : skor),
            Contoh: '', Dibuat: lama ? (lama.Dibuat || '') : new Date().toISOString(), Diubah: new Date().toISOString()
        };
        if (lama) Object.assign(lama, row); else bsSoalList().push(row);
        syncDB();
        bsEl('bs-tab-daftar-n').textContent = String(bsSoalList().length);
        const fm = bsEl('bs-fl-mapel');
        if (fm && fm.value && !bsSama(fm.value, mapel)) { fm.value = mapel; bsIsiFilterTP(); }
        if (!bsMapelList().length || ![...fm.options].some(o => o.value === mapel)) bsIsiFilter();
        bsRenderDaftar();
        if (lagi) {
            bsEditId = null;
            bsForm = { Jenis: f.Jenis, Level: f.Level, opsi: (f.Jenis === 'PG' || f.Jenis === 'PGK') ? opsi.map(() => '') : [], kunci: '' };
            if (bsForm.opsi.length < 2) bsForm.opsi = ['', '', '', ''];
            ['bs-f-tanya', 'bs-f-indikator', 'bs-f-bahas', 'bs-f-bacaan'].forEach(id => bsEl(id).value = '');
            bsFormBacaan(false);
            bsFormRenderPilihan();
            bsToast('Soal tersimpan. Silakan tulis soal berikutnya.');
            setTimeout(() => bsEl('bs-f-tanya').focus(), 50);
        } else {
            bsModal('modalSoal').hide();
            bsToast(lama ? 'Perubahan soal tersimpan' : 'Soal tersimpan ke Bank Soal');
        }
    }
    function bsDuplikatSoal(id) {
        const s = bsSoalList().find(x => String(x.SoalID) === String(id)); if (!s) return;
        const salin = Object.assign({}, s, { SoalID: bsId('SO'), Contoh: '', Dibuat: new Date().toISOString(), Diubah: new Date().toISOString() });
        const at = bsSoalList().indexOf(s);
        bsSoalList().splice(at + 1, 0, salin);
        syncDB(); bsTab('daftar');
        bsBukaForm(salin.SoalID);
        bsToast('Salinan dibuat. Ubah seperlunya lalu simpan.', 'info');
    }
    function bsHapusSoal(id) {
        const s = bsSoalList().find(x => String(x.SoalID) === String(id)); if (!s) return;
        const dipakai = bsPaketList().filter(p => bsArr(p.SoalIDs).includes(s.SoalID));
        Swal.fire({
            icon: 'warning', title: 'Hapus soal ini?',
            html: `<div class="text-start small">${escapeHtml(bsPotong(s.Pertanyaan, 160))}</div>` + (dipakai.length ? `<div class="mt-2 small text-danger">Soal ini ada di ${dipakai.length} paket soal dan akan dikeluarkan dari paket tersebut.</div>` : ''),
            showCancelButton: true, confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal', confirmButtonColor: '#C44747'
        }).then(r => {
            if (!r.isConfirmed) return;
            db.bankSoal = bsSoalList().filter(x => x !== s);
            dipakai.forEach(p => { p.SoalIDs = JSON.stringify(bsArr(p.SoalIDs).filter(x => x !== s.SoalID)); });
            syncDB(); bsTab('daftar');
            bsToast('Soal dihapus');
        });
    }

    // ---------- Contoh soal bawaan ----------
    function bsBuatContoh() {
        const tp = id => { const t = DEFAULT_TP_BANK.find(x => x.id === id); return { TPID: id, TPKode: t ? t.code : '', TPDesc: t ? t.desc : '' }; };
        const S = (mapel, tpId, jenis, level, tanya, opsi, kunci, extra) => Object.assign({
            Mapel: mapel, Tingkat: '', Jenis: jenis, Level: level, Bacaan: '', Pertanyaan: tanya, Opsi: JSON.stringify(opsi || []), Kunci: kunci,
            Pembahasan: '', Indikator: '', Skor: String(bsJenis(jenis).skor), Contoh: '1'
        }, tp(tpId), extra || {});
        return [
            S('Matematika', 'TP-MAT-01', 'PG', 'C1', 'Hasil dari 125 × 8 adalah …', ['900', '1.000', '1.025', '1.250'], 'B', { Indikator: 'Menghitung hasil perkalian bilangan cacah' }),
            S('Matematika', 'TP-MAT-01', 'PG', 'C3', 'Ibu membeli 4 kotak kue. Setiap kotak berisi 15 kue. Semua kue dibagikan sama banyak kepada 6 anak. Setiap anak mendapat … kue.', ['8', '10', '12', '15'], 'B', { Indikator: 'Menyelesaikan masalah sehari-hari dengan perkalian dan pembagian', Pembahasan: '4 × 15 = 60 kue, lalu 60 : 6 = 10 kue.' }),
            S('Matematika', 'TP-MAT-02', 'ISIAN', 'C2', 'Pecahan yang senilai dengan 2/3 dan berpenyebut 12 adalah …', [], '8/12', { Indikator: 'Menentukan pecahan senilai' }),
            S('Matematika', 'TP-MAT-02', 'BS', 'C2', 'Pecahan 3/4 lebih besar daripada 2/3.', [], 'B', { Indikator: 'Membandingkan dua pecahan', Pembahasan: '3/4 = 9/12 dan 2/3 = 8/12, jadi 3/4 lebih besar.' }),
            S('Matematika', 'TP-MAT-02', 'PGK', 'C3', 'Pilih semua pecahan yang senilai dengan 1/2.', ['2/4', '3/5', '4/8', '5/12'], 'A,C', { Indikator: 'Mengidentifikasi pecahan-pecahan senilai' }),
            S('Matematika', 'TP-MAT-03', 'PG', 'C3', 'Sebuah persegi panjang memiliki panjang 12 cm dan lebar 5 cm. Keliling persegi panjang tersebut adalah …', ['17 cm', '34 cm', '60 cm', '120 cm'], 'B', { Indikator: 'Menghitung keliling persegi panjang', Pembahasan: 'K = 2 × (12 + 5) = 34 cm.' }),
            S('Matematika', 'TP-MAT-03', 'PG', 'C4', 'Luas sebuah persegi adalah 64 cm². Jika setiap sisinya diperpanjang 2 cm, luas persegi yang baru adalah …', ['66 cm²', '72 cm²', '80 cm²', '100 cm²'], 'D', { Indikator: 'Menganalisis perubahan luas persegi', Pembahasan: 'Sisi awal 8 cm, sisi baru 10 cm, luas baru 10 × 10 = 100 cm².' }),
            S('Matematika', 'TP-MAT-03', 'URAIAN', 'C3', 'Pak Budi akan memasang pagar di sekeliling kebun berbentuk persegi dengan panjang sisi 9 m. Harga pagar Rp25.000 per meter. Berapa biaya yang diperlukan? Tuliskan cara pengerjaannya!', [], 'Menghitung keliling kebun: 4 × 9 m = 36 m (skor 2). Menghitung biaya: 36 × Rp25.000 = Rp900.000 (skor 2).', { Indikator: 'Menyelesaikan masalah keliling persegi dalam kehidupan sehari-hari' }),
            S('Bahasa Indonesia', 'TP-BIN-01', 'PG', 'C2', 'Ide pokok paragraf tersebut adalah …', ['Bulu kucing lembut', 'Kucing adalah hewan peliharaan yang banyak disukai', 'Kucing perlu dimandikan', 'Kucing mudah diberi makan'], 'B', { Bacaan: 'Kucing adalah hewan peliharaan yang banyak disukai. Bulunya lembut dan tingkahnya lucu. Kucing juga mudah dirawat. Cukup diberi makan secara teratur dan dimandikan sesekali.', Indikator: 'Menentukan ide pokok paragraf' }),
            S('Bahasa Indonesia', 'TP-BIN-01', 'PG', 'C1', 'Paragraf yang kalimat utamanya terletak di awal paragraf disebut paragraf …', ['deduktif', 'induktif', 'campuran', 'naratif'], 'A', { Indikator: 'Mengenali jenis paragraf berdasarkan letak kalimat utama' }),
            S('Bahasa Indonesia', 'TP-BIN-04', 'PG', 'C2', 'Arti ungkapan "panjang tangan" adalah …', ['suka menolong', 'suka mencuri', 'rajin bekerja', 'pandai berbicara'], 'B', { Indikator: 'Menjelaskan makna ungkapan' }),
            S('Bahasa Indonesia', 'TP-BIN-04', 'BS', 'C1', 'Ungkapan "buah tangan" berarti oleh-oleh.', [], 'B', { Indikator: 'Mengenali makna ungkapan' }),
            S('Bahasa Indonesia', 'TP-BIN-02', 'URAIAN', 'C6', 'Tulislah tiga kalimat laporan hasil pengamatanmu terhadap tanaman di halaman sekolah! Perhatikan penggunaan huruf kapital dan tanda baca.', [], 'Isi sesuai hasil pengamatan tanaman (skor 2). Huruf kapital dan tanda baca tepat (skor 1). Kalimat runtut dan jelas (skor 1).', { Indikator: 'Menulis kalimat laporan hasil pengamatan' }),
            S('IPAS', 'TP-IPA-01', 'PG', 'C1', 'Bagian tumbuhan yang berfungsi menyerap air dan mineral dari dalam tanah adalah …', ['akar', 'batang', 'daun', 'bunga'], 'A', { Indikator: 'Menyebutkan fungsi akar' }),
            S('IPAS', 'TP-IPA-01', 'PG', 'C2', 'Paruh burung elang yang tajam dan melengkung berguna untuk …', ['menghisap nektar', 'mencabik daging', 'menyaring makanan di air', 'memecah biji'], 'B', { Indikator: 'Menjelaskan hubungan bentuk paruh dengan fungsinya' }),
            S('IPAS', 'TP-IPA-01', 'PGK', 'C3', 'Pilih dua hewan yang bernapas dengan insang.', ['ikan mas', 'katak dewasa', 'kucing', 'udang'], 'A,D', { Indikator: 'Mengelompokkan hewan berdasarkan alat pernapasannya' }),
            S('IPAS', 'TP-IPA-02', 'PG', 'C1', 'Peristiwa berubahnya air menjadi uap karena panas matahari disebut …', ['evaporasi', 'kondensasi', 'presipitasi', 'infiltrasi'], 'A', { Indikator: 'Menyebutkan tahap evaporasi pada siklus air' }),
            S('IPAS', 'TP-IPA-02', 'BS', 'C2', 'Kondensasi adalah proses uap air berubah menjadi titik-titik air dan membentuk awan.', [], 'B', { Indikator: 'Menjelaskan tahap kondensasi' }),
            S('IPAS', 'TP-IPA-02', 'ISIAN', 'C1', 'Air hujan yang meresap ke dalam tanah disebut proses …', [], 'infiltrasi', { Indikator: 'Menyebutkan tahap infiltrasi' }),
            S('IPAS', 'TP-IPA-02', 'URAIAN', 'C4', 'Banyak pohon di daerah perbukitan ditebang. Jelaskan dampaknya terhadap siklus air dan bencana yang mungkin terjadi!', [], 'Air hujan sulit meresap ke tanah karena tidak ada akar pohon (skor 2). Menyebut banjir atau tanah longsor (skor 1). Menyebut cadangan air tanah berkurang sehingga kekeringan saat kemarau (skor 1).', { Indikator: 'Menganalisis dampak penebangan pohon terhadap siklus air' })
        ].map((s, i) => Object.assign({ SoalID: 'SOC' + String(i + 1).padStart(2, '0'), Dibuat: new Date().toISOString(), Diubah: new Date().toISOString() }, s));
    }
    function bsTambahContoh() {
        const ada = new Set(bsSoalList().map(s => s.SoalID));
        const baru = bsBuatContoh().filter(s => !ada.has(s.SoalID));
        if (!baru.length) return bsToast('Contoh soal sudah ada di Bank Soal', 'info');
        baru.forEach(s => bsSoalList().push(s));
        syncDB(); bsIsiFilter(); bsTab('daftar');
        bsToast(baru.length + ' contoh soal ditambahkan');
    }
    function bsHapusContoh() {
        const contoh = bsSoalList().filter(s => s.Contoh === '1');
        if (!contoh.length) return;
        Swal.fire({ icon: 'question', title: 'Hapus semua contoh soal?', text: `${contoh.length} contoh soal bawaan dihapus. Soal buatan Anda tidak terhapus.`, showCancelButton: true, confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal', confirmButtonColor: '#C44747' })
            .then(r => {
                if (!r.isConfirmed) return;
                const ids = new Set(contoh.map(s => s.SoalID));
                db.bankSoal = bsSoalList().filter(s => !ids.has(s.SoalID));
                bsPaketList().forEach(p => { const a = bsArr(p.SoalIDs); if (a.some(x => ids.has(x))) p.SoalIDs = JSON.stringify(a.filter(x => !ids.has(x))); });
                syncDB(); bsIsiFilter(); bsTab('daftar');
                bsToast('Contoh soal dihapus');
            });
    }
    // Mode demo (halaman coba gratis): isi contoh soal dan satu paket agar pengunjung bisa langsung mencoba.
    function bsIsiContohDemo() {
        db.bankSoal = bsBuatContoh();
        const ipas = db.bankSoal.filter(s => s.Mapel === 'IPAS');
        const now = new Date().toISOString();
        db.paketSoal = [{
            PaketID: 'PKDEMO1', Nama: 'PTS Ganjil · IPAS Kelas 5', Mapel: 'IPAS', Tingkat: 'Kelas 5', Jenis: 'PTS', Semester: 'ganjil',
            TahunPelajaran: getActiveTapel(), Tanggal: '', Waktu: '60 menit', Petunjuk: 'Berdoalah sebelum mengerjakan. Bacalah setiap soal dengan teliti.',
            TPIDs: JSON.stringify(['TP-IPA-01', 'TP-IPA-02']), TanpaTP: '', Komposisi: JSON.stringify({ PG: 3, PGK: 1, BS: 1, ISIAN: 1, URAIAN: 1 }),
            Cara: 'otomatis', Utamakan: '1', SoalIDs: JSON.stringify(ipas.map(s => s.SoalID)), DuaPaket: '1', AcakSoal: '1', AcakOpsi: '1', Dibuat: now, Diubah: now
        }];
        db.config.bsContohDemo = '1';
    }

    // ---------- Tempel banyak soal ----------
    function bsBukaTempel() {
        const mapelList = bsMapelList(), mapel = bsVal('bs-fl-mapel') || mapelList[0] || '';
        bsEl('bs-t-mapel').innerHTML = bsOptions(mapelList, mapel, mapelList.length ? undefined : '-- Tambahkan mapel dulu --');
        bsEl('bs-t-tingkat').innerHTML = bsOptions(bsTingkatList(), bsVal('bs-fl-tingkat') || bsTingkatTebak(), 'Semua kelas (umum)');
        bsEl('bs-t-level').innerHTML = bsOptions(BS_LEVEL.map(l => ({ v: l.k, l: `${bsGrupNama(bsGrup(l.k))} · ${l.k} ${l.n}` })), 'C2');
        bsTempelIsiTP();
        bsEl('bs-t-teks').value = '';
        bsTempelPratinjau(true);
        bsModal('modalTempelSoal').show();
        setTimeout(() => bsEl('bs-t-teks').focus(), 350);
    }
    function bsTempelIsiTP() {
        const mapel = bsVal('bs-t-mapel'), tpF = bsVal('bs-fl-tp');
        bsEl('bs-t-tp').innerHTML = bsTpOptions(mapel, tpF && tpF !== '__tanpa' ? tpF : '', bsTpMapel(mapel).length ? '— Tanpa TP —' : '— Belum ada TP untuk mapel ini —');
    }
    function bsParseTempel(teks, levelAwal) {
        const lines = String(teks || '').replace(/\r/g, '').split('\n');
        const items = []; let cur = null, field = null;
        const reNo = /^(\d{1,3})\s*[.)]\s*(.+)$/;
        const reOp = /^([A-Ea-e])\s*[.)]\s*(.+)$/;
        const reKunci = /^(kunci(\s+jawaban)?|jawaban)\s*[:=]\s*(.*)$/i;
        const reRubrik = /^(rubrik|pedoman(\s+penskoran)?|kriteria(\s+penilaian)?)\s*[:=]\s*(.*)$/i;
        const reBahas = /^pembahasan\s*[:=]\s*(.*)$/i;
        const reSkor = /^skor(\s+maks(imal)?)?\s*[:=]\s*(\d+(?:[.,]\d+)?)$/i;
        const reJudul = /^([A-E]|I{1,3}|IV|V)\s*[.)]\s*(soal\s+)?(pilihan\s+ganda|pg\b|isian|uraian|esai|essay|benar|menjodohkan|jawablah|pilihlah|isilah)/i;
        const reInline = /^[A-Ea-e]\s*[.)]\s*\S.*\s[B-Eb-e]\s*[.)]\s*\S/;
        lines.forEach(raw => {
            const line = raw.trim(); if (!line) return;
            let m;
            if (reJudul.test(line)) { field = null; return; }
            m = line.match(reNo);
            if (m && (!cur || +m[1] === +cur.no + 1 || field === 'kunci' || field === 'opsi' || field === null)) {
                cur = { no: m[1], tanya: m[2], opsi: [], kunci: '', rubrik: '', bahas: '', skor: '' }; items.push(cur); field = 'tanya'; return;
            }
            if (!cur) return;
            if ((m = line.match(reKunci))) { cur.kunci = m[3].trim(); field = 'kunci'; return; }
            if ((m = line.match(reRubrik))) { cur.rubrik = m[4].trim(); field = 'rubrik'; return; }
            if ((m = line.match(reBahas))) { cur.bahas = m[1].trim(); field = 'bahas'; return; }
            if ((m = line.match(reSkor))) { cur.skor = m[3].replace(',', '.'); return; }
            if ((field === 'tanya' || field === 'opsi') && reInline.test(line)) {
                line.split(/\s+(?=[B-Eb-e]\s*[.)]\s*\S)/).forEach(part => { const mm = part.match(reOp); if (mm && cur.opsi.length < 5) cur.opsi.push(mm[2].trim()); });
                field = 'opsi'; return;
            }
            if ((field === 'tanya' || field === 'opsi') && (m = line.match(reOp)) && BS_HURUF.indexOf(m[1].toUpperCase()) === cur.opsi.length) {
                cur.opsi.push(m[2].trim()); field = 'opsi'; return;
            }
            if (field === 'opsi') cur.opsi[cur.opsi.length - 1] += ' ' + line;
            else if (field === 'kunci') cur.kunci += ' ' + line;
            else if (field === 'rubrik') cur.rubrik += '\n' + line;
            else if (field === 'bahas') cur.bahas += ' ' + line;
            else if (field === 'tanya') cur.tanya += '\n' + line;
        });
        const reUraian = /^(jelaskan|uraikan|mengapa|bagaimana|tuliskan|tulislah|deskripsikan|bandingkan|berikan|buatlah|analisislah|analisis|sebutkan dan jelaskan|ceritakan|apa yang akan)/i;
        return items.map(c => {
            let tanya = c.tanya.trim(), level = levelAwal || 'C2', masalah = '';
            const lv = tanya.match(/\[\s*(C[1-6])\s*\]/i); if (lv) { level = lv[1].toUpperCase(); tanya = tanya.replace(lv[0], '').trim(); }
            const bsTag = /\(\s*(B\s*\/\s*S|benar\s*\/\s*salah)\s*\)/i;
            const isBS = bsTag.test(tanya); tanya = tanya.replace(bsTag, '').trim();
            const opsi = c.opsi.map(o => o.trim()).filter(Boolean);
            const kunciTeks = c.kunci.trim();
            let jenis, kunci = '';
            if (isBS) {
                jenis = 'BS';
                if (/^(b|benar|true|ya)\b/i.test(kunciTeks)) kunci = 'B'; else if (/^(s|salah|false|tidak)\b/i.test(kunciTeks)) kunci = 'S';
                else masalah = 'Kunci belum ada. Tambahkan baris "Kunci: B" atau "Kunci: S".';
            } else if (opsi.length >= 2) {
                let huruf = [];
                const kecil = kunciTeks.toUpperCase();
                const awal = kecil.match(/^([A-E])(\s*[.)]|\s*$|\s*,|\s+DAN\s|\s*&)/);
                if (awal || /^[A-E](\s*[,&/]\s*[A-E]|\s+DAN\s+[A-E])+\s*$/.test(kecil) || /^[A-E]$/.test(kecil)) huruf = (kecil.match(/\b[A-E]\b/g) || []);
                if (!huruf.length && kunciTeks) { const at = opsi.findIndex(o => bsSama(o, kunciTeks)); if (at >= 0) huruf = [BS_HURUF[at]]; }
                huruf = [...new Set(huruf)].filter(h => BS_HURUF.indexOf(h) < opsi.length).sort();
                jenis = huruf.length > 1 ? 'PGK' : 'PG'; kunci = huruf.join(',');
                if (!huruf.length) masalah = 'Kunci belum ada atau tidak cocok dengan pilihan. Tambahkan baris "Kunci: B".';
            } else if (opsi.length === 1) {
                jenis = 'PG'; masalah = 'Pilihan jawaban hanya terbaca satu. Pastikan setiap pilihan diawali huruf A., B., C., dan seterusnya.';
            } else if (c.rubrik || (reUraian.test(tanya) && (!kunciTeks || kunciTeks.length > 30))) {
                jenis = 'URAIAN'; kunci = (c.rubrik || kunciTeks).trim();
            } else if (kunciTeks) {
                jenis = 'ISIAN'; kunci = kunciTeks;
            } else if (/(\.\.\.|…|_{3,})/.test(tanya)) {
                jenis = 'ISIAN'; masalah = 'Kunci belum ada. Tambahkan baris "Kunci: ..." di bawah soal.';
            } else {
                jenis = 'URAIAN';
            }
            if (!tanya) masalah = 'Pertanyaan kosong.';
            return { no: c.no, Jenis: jenis, Level: level, Pertanyaan: tanya, Opsi: JSON.stringify(jenis === 'PG' || jenis === 'PGK' ? opsi : []), Kunci: kunci, Pembahasan: c.bahas.trim(), Skor: c.skor || String(bsJenis(jenis).skor), masalah };
        });
    }
    function bsTempelPratinjau(segera) {
        clearTimeout(bsTempelTimer);
        const jalan = () => {
            const box = bsEl('bs-t-hasil'), ringkas = bsEl('bs-t-ringkas');
            const teks = bsVal('bs-t-teks');
            bsTempelHasil = bsParseTempel(teks, bsVal('bs-t-level'));
            if (!teks.trim() || bsTempelHasil.length === 0) {
                box.innerHTML = `<div class="ag-empty"><i class="bi bi-clipboard" aria-hidden="true"></i>${teks.trim() ? 'Belum ada soal yang terbaca. Pastikan setiap soal diawali nomor dan titik, misalnya "1."' : 'Hasil pemisahan soal muncul di sini.'}</div>`;
                ringkas.innerHTML = ''; bsTempelUpdateTombol(); return;
            }
            const nMasalah = bsTempelHasil.filter(x => x.masalah).length;
            ringkas.innerHTML = `<span class="bs-pill">${bsTempelHasil.length} soal terbaca</span>` + (nMasalah ? ` <span class="bs-pill sedang">${nMasalah} perlu diperbaiki</span>` : '');
            box.innerHTML = bsTempelHasil.map((x, i) => {
                const opsi = bsArr(x.Opsi);
                const det = x.Jenis === 'PG' || x.Jenis === 'PGK' ? `${bsJenis(x.Jenis).n} · ${opsi.length} opsi${x.Kunci ? ' · Kunci ' + x.Kunci.replace(/,/g, ', ') : ''}`
                    : x.Jenis === 'BS' ? `Benar/Salah${x.Kunci ? ' · Kunci: ' + (x.Kunci === 'B' ? 'Benar' : 'Salah') : ''}`
                        : x.Jenis === 'ISIAN' ? `Isian${x.Kunci ? ' · Kunci: ' + bsPotong(x.Kunci, 50) : ''}`
                            : `Uraian · ${x.Kunci ? 'ada pedoman penskoran' : 'tanpa pedoman penskoran'} · skor maks. ${x.Skor}`;
                return `<label class="bs-prev${x.masalah ? ' masalah' : ''}">
                    <input type="checkbox" data-i="${i}" ${x.masalah ? '' : 'checked'} onchange="bsTempelUpdateTombol()" aria-label="Simpan soal ${escapeHtml(x.no)}">
                    <span style="flex:1;min-width:0"><span class="d-block fw-semibold" style="font-size:.88rem">${escapeHtml(x.no)}. ${escapeHtml(bsPotong(x.Pertanyaan, 140))}</span>
                    <span class="d-block small ${x.masalah ? 'fw-bold' : 'text-muted'}" style="${x.masalah ? 'color:#8A5A12' : ''}">${escapeHtml(x.masalah || det)} · ${escapeHtml(x.Level)}</span></span>
                </label>`;
            }).join('');
            bsTempelUpdateTombol();
        };
        if (segera === true) jalan(); else bsTempelTimer = setTimeout(jalan, 250);
    }
    function bsTempelUpdateTombol() {
        const n = document.querySelectorAll('#bs-t-hasil input[type=checkbox]:checked').length;
        const b = bsEl('bs-t-simpan'); b.disabled = n === 0;
        b.textContent = n ? `Simpan ${n} soal ke Bank Soal` : 'Simpan ke Bank Soal';
    }
    function bsTempelSimpan() {
        const mapel = bsVal('bs-t-mapel');
        if (!mapel) return Swal.fire({ icon: 'warning', title: 'Pilih mata pelajaran', text: 'Jika belum ada, tambahkan mapel di menu Jurnal Harian atau Data Nilai.' });
        const idx = [...document.querySelectorAll('#bs-t-hasil input[type=checkbox]:checked')].map(c => +c.dataset.i);
        const tpId = bsVal('bs-t-tp'), tp = bsTpById(tpId), tingkat = bsVal('bs-t-tingkat'), now = new Date().toISOString();
        const tanpaKunci = idx.filter(i => bsTempelHasil[i] && bsTempelHasil[i].masalah).length;
        const simpan = () => {
            idx.forEach(i => {
                const x = bsTempelHasil[i]; if (!x) return;
                bsSoalList().push({
                    SoalID: bsId('SO'), Mapel: mapel, Tingkat: tingkat, TPID: tp ? tp.id : '', TPKode: tp ? (tp.code || '') : '', TPDesc: tp ? (tp.desc || '') : '',
                    Jenis: x.Jenis, Level: x.Level, Bacaan: '', Pertanyaan: x.Pertanyaan, Opsi: x.Opsi, Kunci: x.Kunci, Pembahasan: x.Pembahasan,
                    Indikator: '', Skor: x.Skor, Contoh: '', Dibuat: now, Diubah: now
                });
            });
            syncDB();
            bsModal('modalTempelSoal').hide();
            const fm = bsEl('bs-fl-mapel'); bsIsiFilter(); if (fm.value && !bsSama(fm.value, mapel)) { fm.value = mapel; bsIsiFilterTP(); }
            bsTab('daftar');
            bsToast(idx.length + ' soal tersimpan ke Bank Soal');
        };
        if (tanpaKunci) {
            Swal.fire({ icon: 'question', title: 'Ada soal yang belum lengkap', text: `${tanpaKunci} soal yang dicentang belum punya kunci. Tetap simpan? Kuncinya bisa dilengkapi nanti lewat tombol Edit.`, showCancelButton: true, confirmButtonText: 'Tetap simpan', cancelButtonText: 'Perbaiki dulu' })
                .then(r => { if (r.isConfirmed) simpan(); });
        } else simpan();
    }

    // ---------- Paket soal: daftar ----------
    function bsRenderPaketList() {
        const box = bsEl('bs-paket-list'); if (!box) return;
        const list = bsPaketList().slice().sort((a, b) => String(b.Diubah || '').localeCompare(String(a.Diubah || '')));
        if (!list.length) {
            box.innerHTML = `<div class="ag-empty"><i class="bi bi-file-earmark-text" aria-hidden="true"></i>
                <div class="fw-bold" style="color: var(--navy-deep);">Belum ada paket soal</div>
                <p class="mb-3 mt-1">Paket soal adalah naskah PH, PTS, atau PAS yang disusun dari soal di Bank Soal.</p>
                <button type="button" class="ag-btn ag-btn-primary" onclick="bsPaketBaru()"><i class="bi bi-plus-lg"></i> Buat paket soal</button></div>`;
            return;
        }
        const peta = {}; bsSoalList().forEach(s => peta[s.SoalID] = s);
        box.innerHTML = list.map(p => {
            const ids = bsArr(p.SoalIDs).filter(id => peta[id]);
            const skor = ids.reduce((t, id) => t + bsSkor(peta[id]), 0);
            const id = escapeHtml(p.PaketID);
            return `<div class="bs-paket-card">
                <div style="flex: 999 1 280px; min-width: 0;">
                    <div class="fw-bold" style="color: var(--navy-deep);">${escapeHtml(p.Nama || 'Paket soal')}</div>
                    <div class="bs-item-meta">
                        <span class="bs-tag jenis">${escapeHtml((BS_PENILAIAN[p.Jenis] || BS_PENILAIAN.PH).n)}</span>
                        <span class="bs-tag">${escapeHtml(p.Mapel || '-')}${p.Tingkat ? ' · ' + escapeHtml(p.Tingkat) : ''}</span>
                        <span class="bs-tag">${escapeHtml(bsCap(p.Semester))} ${escapeHtml(p.TahunPelajaran || '')}</span>
                        <span class="bs-tag">${ids.length} soal · skor maks. ${skor}</span>
                        ${p.DuaPaket === '1' ? '<span class="bs-tag">Paket A &amp; B</span>' : ''}
                        ${p.Tanggal ? `<span class="bs-tag">${escapeHtml(bsTglPanjang(p.Tanggal))}</span>` : ''}
                    </div>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <button type="button" class="ag-btn ag-btn-primary" onclick="bsPaketBuka('${id}')"><i class="bi bi-pencil-square"></i> Buka</button>
                    <button type="button" class="ag-btn" onclick="bsCetak('${id}','naskah')"><i class="bi bi-printer"></i> Naskah</button>
                    <button type="button" class="ag-btn" onclick="bsCetak('${id}','kunci')">Kunci</button>
                    <button type="button" class="ag-btn" onclick="bsCetak('${id}','kisi')">Kisi-kisi</button>
                    <button type="button" class="ag-btn" onclick="bsCetak('${id}','lj')">Lembar jawaban</button>
                    <button type="button" class="ag-iconbtn" onclick="bsPaketDuplikat('${id}')" title="Duplikat paket" aria-label="Duplikat paket"><i class="bi bi-copy"></i></button>
                    <button type="button" class="ag-iconbtn ag-btn-danger-outline" onclick="bsPaketHapus('${id}')" title="Hapus paket" aria-label="Hapus paket"><i class="bi bi-trash"></i></button>
                </div>
            </div>`;
        }).join('');
    }
    function bsTglPanjang(iso) {
        const p = String(iso || '').split('-'); if (p.length !== 3) return String(iso || '');
        const d = new Date(+p[0], +p[1] - 1, +p[2]); if (isNaN(d)) return String(iso);
        return BS_HARI[d.getDay()] + ', ' + exTglPanjang(d);
    }
    function bsPaketDariRow(p) {
        return {
            PaketID: p.PaketID, Nama: p.Nama || '', namaOtomatis: false, Mapel: p.Mapel || '', Tingkat: p.Tingkat || '', Jenis: p.Jenis || 'PH',
            Semester: p.Semester || 'ganjil', TahunPelajaran: p.TahunPelajaran || getActiveTapel(), Tanggal: p.Tanggal || '', Waktu: p.Waktu || '',
            Petunjuk: p.Petunjuk || '', TPIDs: bsArr(p.TPIDs), TanpaTP: p.TanpaTP === '1', Komposisi: Object.assign({ PG: 0, PGK: 0, BS: 0, ISIAN: 0, URAIAN: 0 }, bsObj(p.Komposisi)),
            Cara: p.Cara || 'otomatis', Utamakan: p.Utamakan !== '', SoalIDs: bsArr(p.SoalIDs).filter(id => bsSoalList().some(s => s.SoalID === id)),
            DuaPaket: p.DuaPaket === '1', AcakSoal: p.AcakSoal !== '', AcakOpsi: p.AcakOpsi !== '', Dibuat: p.Dibuat || '', step: 2, dirty: false
        };
    }
    function bsPaketBaru() {
        const mapelList = bsMapelList();
        const tgl = typeof agTglHariIni === 'function' ? agTglHariIni() : tanggalHariIni();
        bsPaket = {
            PaketID: '', Nama: '', namaOtomatis: true, Mapel: bsVal('bs-fl-mapel') || mapelList[0] || '', Tingkat: bsVal('bs-fl-tingkat') || bsTingkatTebak(),
            Jenis: 'PH', Semester: semesterDariTanggal(tgl), TahunPelajaran: getActiveTapel(), Tanggal: tgl, Waktu: '60 menit',
            Petunjuk: 'Berdoalah sebelum mengerjakan. Bacalah setiap soal dengan teliti sebelum menjawab.',
            TPIDs: [], TanpaTP: false, Komposisi: { PG: 10, PGK: 0, BS: 0, ISIAN: 5, URAIAN: 3 }, Cara: 'otomatis', Utamakan: true,
            SoalIDs: [], DuaPaket: false, AcakSoal: true, AcakOpsi: true, Dibuat: '', step: 1, dirty: true
        };
        bsPaketNamaOtomatis();
        bsTab('paketedit');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function bsPaketBuka(id) {
        const p = bsPaketList().find(x => String(x.PaketID) === String(id)); if (!p) return;
        bsPaket = bsPaketDariRow(p);
        bsTab('paketedit');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function bsPaketDuplikat(id) {
        const p = bsPaketList().find(x => String(x.PaketID) === String(id)); if (!p) return;
        const now = new Date().toISOString();
        bsPaketList().push(Object.assign({}, p, { PaketID: bsId('PK'), Nama: (p.Nama || 'Paket soal') + ' (salinan)', Dibuat: now, Diubah: now }));
        syncDB(); bsTab('paket'); bsToast('Paket diduplikat');
    }
    function bsPaketHapus(id) {
        const p = bsPaketList().find(x => String(x.PaketID) === String(id)); if (!p) return;
        Swal.fire({ icon: 'warning', title: 'Hapus paket soal?', text: `"${p.Nama || 'Paket soal'}" dihapus. Soal-soalnya tetap ada di Bank Soal.`, showCancelButton: true, confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal', confirmButtonColor: '#C44747' })
            .then(r => { if (!r.isConfirmed) return; db.paketSoal = bsPaketList().filter(x => x !== p); syncDB(); bsTab('paket'); bsToast('Paket dihapus'); });
    }

    // ---------- Paket soal: editor ----------
    function bsPaketNamaOtomatis() {
        const p = bsPaket; if (!p || !p.namaOtomatis) return;
        const kelas = p.Tingkat ? ' ' + p.Tingkat : '';
        if (p.Jenis === 'PH') {
            const kode = p.TPIDs.map(id => (bsTpById(id) || {}).code).filter(Boolean);
            p.Nama = `Penilaian Harian${kode.length ? ' ' + kode.join(', ') : ''} · ${p.Mapel}${kelas}`;
        } else p.Nama = `${BS_PENILAIAN[p.Jenis].n} ${bsCap(p.Semester)} · ${p.Mapel}${kelas}`;
    }
    function bsPaketTpSemester() { const p = bsPaket; return bsTpMapel(p.Mapel).filter(t => { const s = bsTpSemester(t); return !s || s === 'semua' || s === p.Semester; }); }
    function bsPaketTPOtomatis() {
        const p = bsPaket, tps = bsPaketTpSemester();
        if (p.Jenis === 'PTS') p.TPIDs = tps.slice(0, Math.ceil(tps.length / 2)).map(t => t.id);
        else if (p.Jenis === 'PAS') p.TPIDs = tps.map(t => t.id);
        else p.TPIDs = p.TPIDs.filter(id => tps.some(t => t.id === id));
    }
    function bsPool(p) {
        p = p || bsPaket;
        return bsSoalList().filter(s => bsSama(s.Mapel, p.Mapel) && bsTingkatCocok(s.Tingkat, p.Tingkat) &&
            (p.TPIDs.includes(String(s.TPID)) || (p.TanpaTP && !bsTpById(s.TPID))));
    }
    function bsPaketUbah(field, value, renderUlang) {
        const p = bsPaket; if (!p) return;
        p[field] = value; p.dirty = true;
        if (field === 'Jenis' || field === 'Semester' || field === 'Mapel') {
            if (field === 'Mapel') { p.TPIDs = []; p.TanpaTP = false; }
            if (p.Jenis !== 'PH' || field === 'Mapel') bsPaketTPOtomatis();
            if (field === 'Jenis' && p.Komposisi) {
                if (value === 'PH') p.Komposisi = { PG: 10, PGK: 0, BS: 0, ISIAN: 5, URAIAN: 3 };
                else p.Komposisi = { PG: 20, PGK: 0, BS: 5, ISIAN: 5, URAIAN: 5 };
                p.Waktu = value === 'PH' ? '60 menit' : '90 menit';
            }
        }
        if (field === 'Nama') p.namaOtomatis = false;
        bsPaketNamaOtomatis();
        if (renderUlang === false) { bsRenderPaketRingkas(); const n = bsEl('bs-pk-nama'); if (n && field !== 'Nama') n.value = p.Nama; }
        else bsRenderPaket();
    }
    function bsPaketTP(id, on) {
        const p = bsPaket;
        if (id === '__tanpa') p.TanpaTP = on;
        else { p.TPIDs = p.TPIDs.filter(x => x !== id); if (on) p.TPIDs.push(id); const urut = bsTpMapel(p.Mapel).map(t => t.id); p.TPIDs.sort((a, b) => urut.indexOf(a) - urut.indexOf(b)); }
        p.dirty = true; bsPaketNamaOtomatis();
        const n = bsEl('bs-pk-nama'); if (n) n.value = p.Nama;
        bsRenderPaketRingkas();
    }
    function bsPaketKomp(k, v) { const n = Math.max(0, Math.min(200, parseInt(v, 10) || 0)); bsPaket.Komposisi[k] = n; bsPaket.dirty = true; bsRenderPaketRingkas(); }
    function bsRenderPaket() {
        const box = bsEl('bs-sub-paketedit'); if (!box || !bsPaket) return;
        if (bsPaket.step === 1) bsRenderPaket1(box); else bsRenderPaket2(box);
    }
    function bsLangkah(step) {
        const li = (n, t) => `<li class="${step === n ? 'on' : (step > n ? 'done' : '')}">${n} · ${t}${step > n ? ' ✓' : ''}</li>`;
        return `<ol class="bs-steps" aria-label="Langkah">${li(1, 'Jenis &amp; TP')}${li(2, 'Susun soal')}${li(3, 'Cetak')}</ol>`;
    }
    function bsRenderPaket1(box) {
        const p = bsPaket, mapelList = bsMapelList();
        const tpsAll = bsTpMapel(p.Mapel), tpsSem = bsPaketTpSemester();
        const poolDasar = bsSoalList().filter(s => bsSama(s.Mapel, p.Mapel) && bsTingkatCocok(s.Tingkat, p.Tingkat));
        const nPerTP = {}; let nTanpa = 0;
        poolDasar.forEach(s => { if (bsTpById(s.TPID)) nPerTP[s.TPID] = (nPerTP[s.TPID] || 0) + 1; else nTanpa++; });
        const tpRow = (t, redup) => `<label class="bs-tprow${redup ? ' redup' : ''}"><input type="checkbox" ${p.TPIDs.includes(t.id) ? 'checked' : ''} onchange="bsPaketTP('${escapeHtml(t.id)}', this.checked)">
            <span style="flex:1;min-width:0"><b>${escapeHtml(t.code || 'TP')}</b> · ${escapeHtml(t.desc)}${redup ? ` <i>(semester ${escapeHtml(bsTpSemester(t))})</i>` : ''}</span><span class="bs-tpcount">${nPerTP[t.id] || 0} soal</span></label>`;
        const lain = tpsAll.filter(t => !tpsSem.includes(t));
        const ketTP = p.Jenis === 'PTS' ? 'Untuk PTS, TP paruh pertama semester tercentang otomatis. Bisa diubah.'
            : p.Jenis === 'PAS' ? 'Untuk PAS, semua TP semester ini tercentang otomatis. Bisa diubah.' : 'Centang TP yang baru selesai diajarkan.';
        box.innerHTML = `<div class="card-custom mb-3"><div class="card-body d-flex flex-wrap justify-content-between align-items-end gap-3">
                <div><a href="javascript:void(0)" class="small fw-semibold text-decoration-none" onclick="bsPaketKembali()">← Paket Soal</a>
                <h5 class="fw-bold mb-0 mt-1" style="color: var(--navy-deep);">${p.PaketID ? 'Ubah paket soal' : 'Buat paket soal baru'}</h5></div>${bsLangkah(1)}</div></div>
            <div class="ag-split">
                <div class="ag-split-main ag-panel">
                    <div class="card-custom"><div class="card-body ag-panel">
                        <h6 class="fw-bold mb-0" style="color: var(--navy-deep);">Jenis penilaian</h6>
                        <div class="bs-jeniscards">${Object.keys(BS_PENILAIAN).map(k => `<button type="button" class="bs-jeniscard${p.Jenis === k ? ' on' : ''}" aria-pressed="${p.Jenis === k}" onclick="bsPaketUbah('Jenis','${k}')"><b>${BS_PENILAIAN[k].n}</b><span>${BS_PENILAIAN[k].ket}</span></button>`).join('')}</div>
                        <div class="bs-filters">
                            <label class="ag-field">Mata pelajaran<select class="form-select" onchange="bsPaketUbah('Mapel', this.value)">${bsOptions(mapelList, p.Mapel, mapelList.length ? undefined : '-- Belum ada mapel --')}</select></label>
                            <label class="ag-field">Kelas<select class="form-select" onchange="bsPaketUbah('Tingkat', this.value)">${bsOptions(bsTingkatList(), p.Tingkat, 'Semua kelas')}</select></label>
                            <label class="ag-field">Semester<select class="form-select" onchange="bsPaketUbah('Semester', this.value)">${bsOptions([{ v: 'ganjil', l: 'Ganjil' }, { v: 'genap', l: 'Genap' }], p.Semester)}</select></label>
                            <label class="ag-field">Tahun pelajaran<input type="text" class="form-control" value="${escapeHtml(p.TahunPelajaran)}" onchange="bsPaketUbah('TahunPelajaran', this.value.trim(), false)"></label>
                        </div>
                        <div class="bs-filters">
                            <label class="ag-field" style="grid-column: span 2;">Nama paket<input type="text" class="form-control" id="bs-pk-nama" value="${escapeHtml(p.Nama)}" oninput="bsPaketUbah('Nama', this.value, false)"></label>
                            <label class="ag-field">Tanggal<input type="date" class="form-control" value="${escapeHtml(p.Tanggal)}" onchange="bsPaketUbah('Tanggal', this.value, false)"></label>
                            <label class="ag-field">Waktu<input type="text" class="form-control" value="${escapeHtml(p.Waktu)}" placeholder="60 menit" onchange="bsPaketUbah('Waktu', this.value.trim(), false)"></label>
                        </div>
                    </div></div>
                    <div class="card-custom"><div class="card-body ag-panel" style="gap:10px">
                        <div class="d-flex flex-wrap justify-content-between align-items-baseline gap-2"><h6 class="fw-bold mb-0" style="color: var(--navy-deep);">Tujuan Pembelajaran yang diujikan</h6><span class="small text-muted">${ketTP}</span></div>
                        ${tpsAll.length ? tpsSem.map(t => tpRow(t, false)).join('') : `<div class="bs-warn">Belum ada TP untuk ${escapeHtml(p.Mapel || 'mapel ini')}. Tambahkan TP lewat tombol Bank TP di menu Data Nilai, atau centang "Soal tanpa TP" di bawah.</div>`}
                        ${lain.length ? `<details><summary class="small fw-semibold" style="cursor:pointer">TP semester lain (${lain.length})</summary><div class="d-flex flex-column gap-2 mt-2">${lain.map(t => tpRow(t, true)).join('')}</div></details>` : ''}
                        ${nTanpa ? `<label class="bs-tprow redup"><input type="checkbox" ${p.TanpaTP ? 'checked' : ''} onchange="bsPaketTP('__tanpa', this.checked)"><span style="flex:1">Soal tanpa TP</span><span class="bs-tpcount">${nTanpa} soal</span></label>` : ''}
                    </div></div>
                    <div class="card-custom"><div class="card-body ag-panel">
                        <h6 class="fw-bold mb-0" style="color: var(--navy-deep);">Cara memilih soal</h6>
                        <div class="bs-segs">
                            <button type="button" class="bs-seg${p.Cara === 'otomatis' ? ' on' : ''}" aria-pressed="${p.Cara === 'otomatis'}" onclick="bsPaketUbah('Cara','otomatis')">Pilih otomatis</button>
                            <button type="button" class="bs-seg${p.Cara === 'manual' ? ' on' : ''}" aria-pressed="${p.Cara === 'manual'}" onclick="bsPaketUbah('Cara','manual')">Pilih sendiri</button>
                        </div>
                        ${p.Cara === 'otomatis' ? `<p class="small text-muted mb-0">Isi jumlah soal per jenis. Aplikasi mengambil soal merata dari setiap TP dengan campuran mudah 30%, sedang 50%, sulit 20%.</p>
                            <div class="bs-komp">${BS_JENIS.map(j => `<label class="ag-field">${escapeHtml(j.n)}<input type="number" min="0" max="200" class="form-control" value="${p.Komposisi[j.k] || 0}" oninput="bsPaketKomp('${j.k}', this.value)"></label>`).join('')}</div>
                            <label class="ag-checkline"><input type="checkbox" ${p.Utamakan ? 'checked' : ''} onchange="bsPaket.Utamakan=this.checked"> Utamakan soal yang belum pernah dipakai di paket lain</label>`
                : '<p class="small text-muted mb-0">Anda memilih soal sendiri di langkah berikutnya lewat tombol "Ambil dari bank".</p>'}
                    </div></div>
                </div>
                <div class="ag-split-side"><div class="card-custom"><div class="card-body ag-panel" id="bs-pk-ringkas"></div></div></div>
            </div>`;
        bsRenderPaketRingkas();
    }
    function bsRenderPaketRingkas() {
        const box = bsEl('bs-pk-ringkas'); if (!box || !bsPaket || bsPaket.step !== 1) return;
        const p = bsPaket, pool = bsPool(p);
        const minta = BS_JENIS.reduce((t, j) => t + (p.Komposisi[j.k] || 0), 0);
        const skor = BS_JENIS.reduce((t, j) => t + (p.Komposisi[j.k] || 0) * j.skor, 0);
        const kurang = p.Cara === 'otomatis' ? BS_JENIS.map(j => ({ j, minta: p.Komposisi[j.k] || 0, ada: pool.filter(s => s.Jenis === j.k).length })).filter(x => x.minta > x.ada) : [];
        const adaTP = p.TPIDs.length || p.TanpaTP;
        box.innerHTML = `<h6 class="fw-bold mb-0" style="color: var(--navy-deep);">Ringkasan</h6>
            <div class="d-flex flex-column gap-1 small">
                <div class="d-flex justify-content-between"><span class="text-muted">TP dipilih</span><b>${p.TPIDs.length}${p.TanpaTP ? ' + tanpa TP' : ''}</b></div>
                <div class="d-flex justify-content-between"><span class="text-muted">Soal tersedia di TP ini</span><b>${pool.length}</b></div>
                ${p.Cara === 'otomatis' ? `<div class="d-flex justify-content-between"><span class="text-muted">Soal diminta</span><b>${minta}</b></div>
                <div class="d-flex justify-content-between"><span class="text-muted">Perkiraan skor maks.</span><b>${skor}</b></div>` : ''}
            </div>
            ${p.Cara === 'otomatis' ? `<div class="small fw-bold text-uppercase" style="color:#475569;letter-spacing:.04em">Target sebaran level</div>
            <div class="bs-bar" aria-hidden="true"><div style="flex:30;background:#21865B"></div><div style="flex:50;background:#D6A84F"></div><div style="flex:20;background:#C44747"></div></div>
            <div class="d-flex justify-content-between small fw-semibold" style="color:#334155"><span>Mudah 30%</span><span>Sedang 50%</span><span>Sulit 20%</span></div>` : ''}
            ${!adaTP ? '<div class="bs-warn" role="status">Centang minimal satu TP.</div>' : ''}
            ${kurang.map(x => `<div class="bs-warn" role="status"><b>${escapeHtml(x.j.n)} kurang ${x.minta - x.ada}.</b> Diminta ${x.minta}, tersedia ${x.ada}. Kurangi jumlahnya atau tambah soal dulu.</div>`).join('')}
            <button type="button" class="ag-btn ag-btn-primary w-100" onclick="bsPaketLanjut()" ${adaTP ? '' : 'disabled'}>Lanjut: susun soal →</button>`;
    }
    function bsPilihOtomatis(p) {
        const pool = bsPool(p), dipakai = bsPakaiMap(p.PaketID), hasil = [];
        const urutTP = p.TPIDs.slice();
        BS_JENIS.forEach(j => {
            const n = Math.max(0, parseInt(p.Komposisi[j.k], 10) || 0); if (!n) return;
            let cand = pool.filter(s => s.Jenis === j.k);
            for (let i = cand.length - 1; i > 0; i--) { const r = Math.floor(Math.random() * (i + 1)); [cand[i], cand[r]] = [cand[r], cand[i]]; }
            const target = { mudah: Math.round(n * 0.3), sulit: Math.round(n * 0.2) }; target.sedang = Math.max(0, n - target.mudah - target.sulit);
            const pilih = [], perTP = {};
            const ambil = (cocok, k) => {
                for (let i = 0; i < k; i++) {
                    const c = cand.filter(s => !pilih.includes(s) && cocok(s)); if (!c.length) return;
                    c.sort((a, b) => ((perTP[a.TPID] || 0) - (perTP[b.TPID] || 0)) || (p.Utamakan ? ((dipakai[a.SoalID] ? 1 : 0) - (dipakai[b.SoalID] ? 1 : 0)) : 0));
                    pilih.push(c[0]); perTP[c[0].TPID] = (perTP[c[0].TPID] || 0) + 1;
                }
            };
            ['mudah', 'sedang', 'sulit'].forEach(g => ambil(s => bsGrup(s.Level) === g, target[g]));
            ambil(() => true, n - pilih.length);
            pilih.sort((a, b) => ((urutTP.indexOf(String(a.TPID)) + 1 || 999) - (urutTP.indexOf(String(b.TPID)) + 1 || 999)) || (parseInt(String(a.Level).slice(1), 10) - parseInt(String(b.Level).slice(1), 10)));
            pilih.forEach(s => hasil.push(s.SoalID));
        });
        return hasil;
    }
    function bsPaketLanjut() {
        const p = bsPaket;
        if (!p.Mapel) return Swal.fire({ icon: 'warning', title: 'Pilih mata pelajaran' });
        const lanjut = () => {
            if (p.Cara === 'otomatis') {
                p.SoalIDs = bsPilihOtomatis(p);
                const minta = BS_JENIS.reduce((t, j) => t + (p.Komposisi[j.k] || 0), 0);
                if (p.SoalIDs.length < minta) bsToast(`Terpilih ${p.SoalIDs.length} dari ${minta} soal karena soal yang tersedia kurang`, 'warning');
            } else {
                const pool = bsPool(p).map(s => s.SoalID);
                p.SoalIDs = p.SoalIDs.filter(id => pool.includes(id));
            }
            p.step = 2; p.dirty = true; bsRenderPaket();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            if (p.Cara === 'manual' && !p.SoalIDs.length) setTimeout(() => bsPilihBuka(), 200);
        };
        if (p.Cara === 'otomatis' && p.SoalIDs.length) {
            Swal.fire({ icon: 'question', title: 'Pilih ulang soal otomatis?', text: 'Susunan soal paket ini akan diganti dengan pilihan baru.', showDenyButton: true, showCancelButton: true, confirmButtonText: 'Ya, pilih ulang', denyButtonText: 'Pakai susunan lama', cancelButtonText: 'Batal' })
                .then(r => { if (r.isConfirmed) lanjut(); else if (r.isDenied) { p.step = 2; bsRenderPaket(); } });
        } else lanjut();
    }
    function bsPaketKembali() {
        if (bsPaket && bsPaket.dirty && (bsPaket.PaketID || bsPaket.SoalIDs.length)) {
            Swal.fire({ icon: 'question', title: 'Simpan perubahan paket?', showDenyButton: true, showCancelButton: true, confirmButtonText: 'Simpan', denyButtonText: 'Buang perubahan', cancelButtonText: 'Batal' })
                .then(r => { if (r.isConfirmed) { if (bsPaketSimpan(true)) { bsPaket = null; bsTab('paket'); } } else if (r.isDenied) { bsPaket = null; bsTab('paket'); } });
        } else { bsPaket = null; bsTab('paket'); }
    }
    function bsPaketSoalUrut(p) {
        // Soal dikelompokkan per jenis sesuai urutan BS_JENIS; urutan di dalam jenis mengikuti SoalIDs
        const peta = {}; bsSoalList().forEach(s => peta[s.SoalID] = s);
        const items = p.SoalIDs.map(id => peta[id]).filter(Boolean);
        return BS_JENIS.map(j => ({ j, soal: items.filter(s => s.Jenis === j.k) })).filter(g => g.soal.length);
    }
    function bsRenderPaket2(box) {
        const p = bsPaket, grup = bsPaketSoalUrut(p), dipakai = bsPakaiMap(p.PaketID);
        const semua = grup.flatMap(g => g.soal), skor = semua.reduce((t, s) => t + bsSkor(s), 0);
        let no = 0;
        const perTP = {}, perG = { mudah: 0, sedang: 0, sulit: 0 };
        semua.forEach(s => { const k = bsTpKode(s) || 'Tanpa TP'; perTP[k] = (perTP[k] || 0) + 1; perG[bsGrup(s.Level)]++; });
        const maxTP = Math.max(1, ...Object.values(perTP));
        const huruf = 'ABCDEFG';
        box.innerHTML = `<div class="card-custom mb-3"><div class="card-body d-flex flex-wrap justify-content-between align-items-end gap-3">
                <div style="min-width:0"><a href="javascript:void(0)" class="small fw-semibold text-decoration-none" onclick="bsPaket.step=1; bsRenderPaket()">← Kembali ke jenis &amp; TP</a>
                <h5 class="fw-bold mb-0 mt-1" style="color: var(--navy-deep);">${escapeHtml(p.Nama || 'Paket soal')}</h5>
                <div class="small text-muted">${semua.length} soal · skor maks. ${skor}${p.Waktu ? ' · ' + escapeHtml(p.Waktu) : ''}</div></div>${bsLangkah(2)}</div></div>
            <div class="ag-split">
                <div class="ag-split-main"><div class="card-custom"><div class="card-body p-0">
                    ${grup.length ? grup.map((g, gi) => `<div class="bs-sect-head"><h6>${huruf[gi]}. ${escapeHtml(g.j.n)} · ${g.soal.length} soal</h6>
                        <button type="button" class="ag-btn" style="min-height:36px" onclick="bsPilihBuka('${g.j.k}')"><i class="bi bi-plus-lg"></i> Ambil dari bank</button></div>` +
                        g.soal.map((s, si) => { no++; const pk = dipakai[s.SoalID], gr = bsGrup(s.Level), sid = escapeHtml(s.SoalID);
                            return `<div class="bs-item"><div class="bs-item-no">${no}.</div><div class="bs-item-main">
                                <div class="bs-item-q">${s.Bacaan ? '<i class="bi bi-book me-1" aria-label="Ada teks bacaan"></i>' : ''}${escapeHtml(bsPotong(s.Pertanyaan, 200))}</div>
                                <div class="bs-item-meta"><span class="bs-tag">${escapeHtml(bsTpKode(s) || 'Tanpa TP')}</span><span class="bs-lv ${gr}">${bsGrupNama(gr)} · ${escapeHtml(s.Level)}</span>
                                ${pk ? `<span class="bs-tag pakai" title="${escapeHtml(pk.join(', '))}">Pernah dipakai: ${escapeHtml(pk[0])}</span>` : ''}</div></div>
                                <div class="bs-item-act">
                                    <button type="button" class="ag-iconbtn" onclick="bsPaketGeser('${sid}',-1)" ${si === 0 ? 'disabled' : ''} aria-label="Naikkan soal ${no}" title="Naikkan"><i class="bi bi-arrow-up"></i></button>
                                    <button type="button" class="ag-iconbtn" onclick="bsPaketGeser('${sid}',1)" ${si === g.soal.length - 1 ? 'disabled' : ''} aria-label="Turunkan soal ${no}" title="Turunkan"><i class="bi bi-arrow-down"></i></button>
                                    <button type="button" class="ag-btn" style="min-height:38px" onclick="bsPaketTukar('${sid}')" title="Ganti dengan soal lain yang setara">Tukar</button>
                                    <button type="button" class="ag-iconbtn ag-btn-danger-outline" onclick="bsPaketKeluar('${sid}')" aria-label="Keluarkan soal ${no} dari paket" title="Keluarkan dari paket"><i class="bi bi-x-lg"></i></button>
                                </div></div>`; }).join('')).join('')
                : `<div class="ag-empty"><i class="bi bi-inbox" aria-hidden="true"></i>Paket ini belum berisi soal.<div class="mt-2"><button type="button" class="ag-btn ag-btn-primary" onclick="bsPilihBuka()"><i class="bi bi-plus-lg"></i> Ambil dari bank</button></div></div>`}
                    ${grup.length ? `<div class="p-3 border-top"><button type="button" class="ag-btn ag-btn-new" onclick="bsPilihBuka()"><i class="bi bi-plus-lg"></i> Ambil soal jenis lain dari bank</button></div>` : ''}
                </div></div></div>
                <div class="ag-split-side ag-panel">
                    <div class="card-custom"><div class="card-body ag-panel" style="gap:10px">
                        <h6 class="fw-bold mb-0" style="color: var(--navy-deep);">Sebaran soal</h6>
                        ${Object.keys(perTP).map(k => `<div class="bs-tpbar"><span>${escapeHtml(k)}</span><div class="bs-bar"><div style="width:${Math.round(perTP[k] / maxTP * 100)}%"></div></div><span style="width:24px;text-align:right">${perTP[k]}</span></div>`).join('') || '<span class="small text-muted">Belum ada soal.</span>'}
                        ${semua.length ? `<div class="bs-bar mt-1" aria-hidden="true"><div style="flex:${perG.mudah};background:#21865B"></div><div style="flex:${perG.sedang};background:#D6A84F"></div><div style="flex:${perG.sulit};background:#C44747"></div></div>
                        <div class="d-flex justify-content-between small fw-semibold" style="color:#334155"><span>Mudah ${perG.mudah}</span><span>Sedang ${perG.sedang}</span><span>Sulit ${perG.sulit}</span></div>` : ''}
                    </div></div>
                    <div class="card-custom"><div class="card-body ag-panel" style="gap:10px">
                        <h6 class="fw-bold mb-0" style="color: var(--navy-deep);">Pengaturan naskah</h6>
                        <label class="ag-field">Petunjuk umum<textarea class="form-control" rows="3" oninput="bsPaket.Petunjuk=this.value; bsPaket.dirty=true">${escapeHtml(p.Petunjuk)}</textarea></label>
                        <label class="ag-checkline"><input type="checkbox" ${p.DuaPaket ? 'checked' : ''} onchange="bsPaket.DuaPaket=this.checked; bsPaket.dirty=true; bsRenderPaket()"> Buat Paket A dan Paket B</label>
                        ${p.DuaPaket ? `<div class="ps-4 d-flex flex-column gap-1">
                            <span class="small text-muted">Paket A sesuai urutan di kiri. Paket B:</span>
                            <label class="ag-checkline"><input type="checkbox" ${p.AcakSoal ? 'checked' : ''} onchange="bsPaket.AcakSoal=this.checked; bsPaket.dirty=true"> Acak urutan soal</label>
                            <label class="ag-checkline"><input type="checkbox" ${p.AcakOpsi ? 'checked' : ''} onchange="bsPaket.AcakOpsi=this.checked; bsPaket.dirty=true"> Acak urutan pilihan jawaban</label></div>` : ''}
                    </div></div>
                    <div class="card-custom"><div class="card-body ag-panel" style="gap:8px">
                        <button type="button" class="ag-btn ag-btn-primary w-100" onclick="bsPaketSimpan()"><i class="bi bi-save"></i> Simpan paket</button>
                        <div class="small fw-bold text-uppercase mt-1" style="color:#475569;letter-spacing:.04em">3 · Cetak</div>
                        <div class="d-grid gap-2" style="grid-template-columns: repeat(2, minmax(0,1fr));">
                            <button type="button" class="ag-btn" onclick="bsCetakDariEditor('naskah')"><i class="bi bi-printer"></i> Naskah</button>
                            <button type="button" class="ag-btn" onclick="bsCetakDariEditor('kunci')">Kunci &amp; skor</button>
                            <button type="button" class="ag-btn" onclick="bsCetakDariEditor('kisi')">Kisi-kisi</button>
                            <button type="button" class="ag-btn" onclick="bsCetakDariEditor('lj')">Lembar jawaban</button>
                        </div>
                        <span class="small text-muted">Pilih "Simpan sebagai PDF" di jendela cetak untuk menyimpan file.</span>
                    </div></div>
                </div>
            </div>`;
    }
    function bsPaketGeser(id, arah) {
        const p = bsPaket, s = bsSoalList().find(x => x.SoalID === id); if (!s) return;
        const sama = p.SoalIDs.filter(x => { const t = bsSoalList().find(y => y.SoalID === x); return t && t.Jenis === s.Jenis; });
        const i = sama.indexOf(id), j = i + arah; if (j < 0 || j >= sama.length) return;
        const a = p.SoalIDs.indexOf(id), b = p.SoalIDs.indexOf(sama[j]);
        [p.SoalIDs[a], p.SoalIDs[b]] = [p.SoalIDs[b], p.SoalIDs[a]];
        p.dirty = true; bsRenderPaket();
    }
    function bsPaketKeluar(id) { const p = bsPaket; p.SoalIDs = p.SoalIDs.filter(x => x !== id); p.dirty = true; bsRenderPaket(); }
    function bsPaketTukar(id) {
        const p = bsPaket, s = bsSoalList().find(x => x.SoalID === id); if (!s) return;
        const dipakai = bsPakaiMap(p.PaketID);
        const cand = bsPool(p).filter(x => x.Jenis === s.Jenis && !p.SoalIDs.includes(x.SoalID));
        if (!cand.length) return bsToast('Tidak ada soal pengganti dengan jenis yang sama di TP paket ini', 'info');
        const nilai = x => (String(x.TPID) === String(s.TPID) ? 0 : 2) + (bsGrup(x.Level) === bsGrup(s.Level) ? 0 : 1) + (p.Utamakan && dipakai[x.SoalID] ? 0.5 : 0) + Math.random() * 0.1;
        cand.sort((a, b) => nilai(a) - nilai(b));
        p.SoalIDs[p.SoalIDs.indexOf(id)] = cand[0].SoalID;
        p.dirty = true; bsRenderPaket();
        bsToast('Soal ditukar');
    }
    function bsPilihBuka(jenis) {
        const p = bsPaket; if (!p) return;
        bsEl('bs-p-jenis').innerHTML = bsOptions(BS_JENIS.map(j => ({ v: j.k, l: j.n })), jenis || '', 'Semua jenis');
        bsEl('bs-p-cari').value = '';
        bsPilihRender();
        bsModal('modalPilihSoal').show();
    }
    function bsPilihRender() {
        const p = bsPaket, jenis = bsVal('bs-p-jenis'), cari = bsVal('bs-p-cari').trim().toLowerCase();
        const dipakai = bsPakaiMap(p.PaketID);
        const list = bsPool(p).filter(s => !p.SoalIDs.includes(s.SoalID) && (!jenis || s.Jenis === jenis) && (!cari || String(s.Pertanyaan).toLowerCase().includes(cari)));
        bsEl('bs-p-info').textContent = `Soal ${p.Mapel}${p.Tingkat ? ' ' + p.Tingkat : ''} dari TP yang dipilih di langkah 1, yang belum ada di paket: ${list.length} soal.`;
        bsEl('bs-p-list').innerHTML = list.length ? list.map(s => { const g = bsGrup(s.Level); return `<label class="bs-prev"><input type="checkbox" value="${escapeHtml(s.SoalID)}">
            <span style="flex:1;min-width:0"><span class="d-block fw-semibold" style="font-size:.88rem">${escapeHtml(bsPotong(s.Pertanyaan, 180))}</span>
            <span class="bs-item-meta"><span class="bs-tag">${escapeHtml(bsTpKode(s) || 'Tanpa TP')}</span><span class="bs-tag jenis">${escapeHtml(bsJenis(s.Jenis).n)}</span><span class="bs-lv ${g}">${bsGrupNama(g)} · ${escapeHtml(s.Level)}</span>${dipakai[s.SoalID] ? `<span class="bs-tag pakai">Pernah dipakai</span>` : ''}</span></span></label>`; }).join('')
            : '<div class="ag-empty"><i class="bi bi-inbox" aria-hidden="true"></i>Tidak ada soal lain yang cocok. Tambah soal di Daftar Soal, atau centang TP lain di langkah 1.</div>';
    }
    function bsPilihTambahkan() {
        const ids = [...document.querySelectorAll('#bs-p-list input[type=checkbox]:checked')].map(c => c.value);
        bsModal('modalPilihSoal').hide();
        if (!ids.length) return;
        bsPaket.SoalIDs = bsPaket.SoalIDs.concat(ids.filter(id => !bsPaket.SoalIDs.includes(id)));
        bsPaket.dirty = true; bsRenderPaket();
        bsToast(ids.length + ' soal ditambahkan ke paket');
    }
    function bsPaketSimpan(diam) {
        const p = bsPaket; if (!p) return false;
        if (!p.SoalIDs.length) { Swal.fire({ icon: 'warning', title: 'Paket masih kosong', text: 'Tambahkan minimal satu soal ke paket.' }); return false; }
        const now = new Date().toISOString();
        const row = {
            PaketID: p.PaketID || bsId('PK'), Nama: (p.Nama || '').trim() || 'Paket soal', Mapel: p.Mapel, Tingkat: p.Tingkat, Jenis: p.Jenis, Semester: p.Semester,
            TahunPelajaran: p.TahunPelajaran, Tanggal: p.Tanggal, Waktu: p.Waktu, Petunjuk: p.Petunjuk, TPIDs: JSON.stringify(p.TPIDs), TanpaTP: p.TanpaTP ? '1' : '',
            Komposisi: JSON.stringify(p.Komposisi), Cara: p.Cara, Utamakan: p.Utamakan ? '1' : '', SoalIDs: JSON.stringify(p.SoalIDs),
            DuaPaket: p.DuaPaket ? '1' : '', AcakSoal: p.AcakSoal ? '1' : '', AcakOpsi: p.AcakOpsi ? '1' : '', Dibuat: p.Dibuat || now, Diubah: now
        };
        const lama = bsPaketList().find(x => String(x.PaketID) === String(row.PaketID));
        if (lama) Object.assign(lama, row); else bsPaketList().push(row);
        p.PaketID = row.PaketID; p.Dibuat = row.Dibuat; p.dirty = false;
        syncDB();
        bsEl('bs-tab-paket-n').textContent = String(bsPaketList().length);
        if (!diam) bsToast('Paket soal tersimpan');
        return true;
    }
    function bsCetakDariEditor(jenis) { if (bsPaketSimpan(true)) bsCetak(bsPaket.PaketID, jenis); }

    // ---------- Cetak: naskah, kunci, kisi-kisi, lembar jawaban ----------
    function bsRng(seedTeks) {
        let h = 1779033703 ^ String(seedTeks).length;
        for (let i = 0; i < String(seedTeks).length; i++) { h = Math.imul(h ^ String(seedTeks).charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
        let a = h >>> 0;
        return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    }
    function bsAcak(arr, rnd) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const r = Math.floor(rnd() * (i + 1)); [a[i], a[r]] = [a[r], a[i]]; } return a; }
    // Hasil: [{ j, soal: [{ s, no, opsi: [teks], kunci }] }] — kunci sudah disesuaikan dengan opsi yang diacak
    function bsSusun(row, varian) {
        const p = bsPaketDariRow(row), grup = bsPaketSoalUrut(p);
        const acak = varian === 'B', rnd = bsRng(row.PaketID + '|' + varian);
        let no = 0;
        return grup.map(g => {
            const list = acak && p.AcakSoal ? bsAcak(g.soal, rnd) : g.soal;
            return {
                j: g.j, soal: list.map(s => {
                    no++;
                    let opsi = bsOpsi(s).map((t, i) => ({ t, h: BS_HURUF[i] }));
                    const pilihan = s.Jenis === 'PG' || s.Jenis === 'PGK';
                    const rujukSilang = opsi.some(o => /\b(semua (jawaban|pilihan)?\s*(di atas)?\s*benar|[a-e] dan [a-e] benar|jawaban [a-e]\b)/i.test(o.t));
                    if (acak && p.AcakOpsi && pilihan && !rujukSilang) opsi = bsAcak(opsi, rnd);
                    const kAsli = bsKunciHuruf(s);
                    const kunci = pilihan ? opsi.map((o, i) => kAsli.includes(o.h) ? BS_HURUF[i] : null).filter(Boolean).join(', ') : s.Kunci;
                    return { s, no, opsi: opsi.map(o => o.t), kunci };
                })
            };
        });
    }
    function bsKopHtml() {
        const p = profilSekolah();
        const alamat = [p.alamat, p.npsn ? 'NPSN ' + p.npsn : ''].filter(Boolean).join(' · ');
        return `<div class="kop">${p.logo ? `<img src="${p.logo}" alt="">` : '<div class="kop-sp"></div>'}<div class="kop-t">
            ${p.kop1 ? `<div class="k1">${escapeHtml(p.kop1.toUpperCase())}</div>` : ''}${p.kop2 ? `<div class="k1">${escapeHtml(p.kop2.toUpperCase())}</div>` : ''}
            <div class="k2">${escapeHtml((p.sekolah || 'NAMA SEKOLAH').toUpperCase())}</div>
            ${alamat ? `<div class="k3">${escapeHtml(alamat)}</div>` : ''}${p.kontak ? `<div class="k3">${escapeHtml(p.kontak)}</div>` : ''}
        </div><div class="kop-sp"></div></div>`;
    }
    function bsJudulPenilaian(row) {
        const j = BS_PENILAIAN[row.Jenis] || BS_PENILAIAN.PH;
        return `${j.judul}${row.Jenis !== 'PH' && row.Semester ? ' ' + String(row.Semester).toUpperCase() : ''}`;
    }
    function bsKelasTeks(row) { return row.Tingkat ? String(row.Tingkat).replace(/^Kelas\s+/i, '') : '..........'; }
    function bsIdentitasHtml(row, varian, dua) {
        return `<table class="ident"><tr><td>Mata Pelajaran</td><td>: ${escapeHtml(row.Mapel || '')}</td><td>Nama</td><td>: ........................................</td></tr>
            <tr><td>Kelas</td><td>: ${escapeHtml(bsKelasTeks(row))}</td><td>No. Absen</td><td>: ..........</td></tr>
            <tr><td>Hari, Tanggal</td><td>: ${row.Tanggal ? escapeHtml(bsTglPanjang(row.Tanggal)) : '........................................'}</td><td>Waktu</td><td>: ${escapeHtml(row.Waktu || '..........')}</td></tr></table>
            ${dua ? `<div class="paket">Paket ${varian}</div>` : ''}`;
    }
    function bsOpsiHtml(opsi) {
        const pendek = opsi.every(o => o.length <= 22);
        return `<div class="${pendek ? 'op2' : 'op1'}">${opsi.map((o, i) => `<div><span class="oh">${BS_HURUF[i].toLowerCase()}.</span> ${escapeHtml(o)}</div>`).join('')}</div>`;
    }
    function bsNaskahHtml(row, varian, dua) {
        const susun = bsSusun(row, varian);
        const huruf = 'ABCDEFG';
        let html = `<div class="lembar">${bsKopHtml()}
            <div class="judul">${escapeHtml(bsJudulPenilaian(row))}<br>TAHUN PELAJARAN ${escapeHtml(row.TahunPelajaran || '')}</div>
            ${bsIdentitasHtml(row, varian, dua)}
            ${row.Petunjuk ? `<div class="petunjuk"><b>Petunjuk:</b> ${escapeHtml(row.Petunjuk)}</div>` : ''}`;
        susun.forEach((g, gi) => {
            html += `<div class="sec-h">${huruf[gi]}. ${escapeHtml(g.j.petunjuk)}</div>`;
            const lebar = g.j.k === 'URAIAN';
            html += `<div class="${lebar ? 'kol1' : 'kol2'}">` + g.soal.map(x => {
                const s = x.s;
                let isi = s.Bacaan ? `<div class="bacaan">${escapeHtml(s.Bacaan)}</div>` : '';
                if (g.j.k === 'BS') isi += `<div class="q"><span class="no">${x.no}.</span><span class="qt">( ..... ) ${escapeHtml(s.Pertanyaan)}</span></div>`;
                else {
                    let tanya = escapeHtml(s.Pertanyaan);
                    if (g.j.k === 'ISIAN' && !/(\.\.\.|…|_{3,})/.test(s.Pertanyaan)) tanya += ' ........................';
                    isi += `<div class="q"><span class="no">${x.no}.</span><span class="qt">${tanya}${(g.j.k === 'PG' || g.j.k === 'PGK') ? bsOpsiHtml(x.opsi) : ''}</span></div>`;
                }
                if (lebar) isi += '<div class="garis"></div><div class="garis"></div><div class="garis"></div>';
                return `<div class="soal">${isi}</div>`;
            }).join('') + '</div>';
        });
        return html + '<div class="selesai">— Selamat mengerjakan —</div></div>';
    }
    function bsKunciHtml(row, varian, dua) {
        const susun = bsSusun(row, varian), huruf = 'ABCDEFG';
        let total = 0;
        let html = `<div class="lembar">${bsKopHtml()}<div class="judul">KUNCI JAWABAN DAN PEDOMAN PENSKORAN<br>${escapeHtml(bsJudulPenilaian(row))} · ${escapeHtml(row.Mapel || '')} · KELAS ${escapeHtml(bsKelasTeks(row).toUpperCase())}${dua ? ' · PAKET ' + varian : ''}</div>`;
        susun.forEach((g, gi) => {
            const adaBahas = g.soal.some(x => x.s.Pembahasan);
            html += `<div class="sec-h">${huruf[gi]}. ${escapeHtml(g.j.n)}</div><table class="tbl"><thead><tr><th style="width:44px">No</th><th${g.j.k === 'URAIAN' ? '' : ' style="width:26%"'}>${g.j.k === 'URAIAN' ? 'Pedoman penskoran / jawaban yang diharapkan' : 'Kunci'}</th>${adaBahas && g.j.k !== 'URAIAN' ? '<th>Pembahasan</th>' : ''}<th style="width:56px">Skor</th></tr></thead><tbody>` +
                g.soal.map(x => {
                    const sk = bsSkor(x.s); total += sk;
                    const k = g.j.k === 'BS' ? (x.kunci === 'B' ? 'B (Benar)' : x.kunci === 'S' ? 'S (Salah)' : '-')
                        : g.j.k === 'PG' || g.j.k === 'PGK' ? (x.kunci ? x.kunci.toLowerCase() : '-') : (x.kunci || '-');
                    return `<tr><td class="c">${x.no}</td><td style="white-space:pre-line">${escapeHtml(k)}${g.j.k === 'URAIAN' && x.s.Pembahasan ? '\n' + escapeHtml(x.s.Pembahasan) : ''}</td>${adaBahas && g.j.k !== 'URAIAN' ? `<td>${escapeHtml(x.s.Pembahasan || '')}</td>` : ''}<td class="c">${sk}</td></tr>`;
                }).join('') + '</tbody></table>';
        });
        return html + `<p class="catatan"><b>Skor maksimal: ${total}.</b> Nilai = (jumlah skor yang diperoleh ÷ ${total}) × 100.</p></div>`;
    }
    function bsKisiHtml(row) {
        const susun = bsSusun(row, 'A'), semua = susun.flatMap(g => g.soal.map(x => Object.assign({ j: g.j }, x)));
        const prof = profilSekolah(), ttd = ttdTeks('Guru Mata Pelajaran');
        const kelompok = [];
        semua.forEach(x => {
            const key = bsTpById(x.s.TPID) ? String(x.s.TPID) : (x.s.TPDesc ? 'L:' + x.s.TPDesc : '__');
            let k = kelompok.find(g => g.key === key);
            if (!k) { k = { key, kode: bsTpKode(x.s), desc: bsTpDesc(x.s) || '(Tanpa TP)', baris: [] }; kelompok.push(k); }
            k.baris.push(x);
        });
        kelompok.forEach(k => k.baris.sort((a, b) => a.no - b.no));
        const total = semua.reduce((t, x) => t + bsSkor(x.s), 0);
        const bentuk = susun.map(g => g.j.s).join(', ');
        let rows = '', n = 0;
        kelompok.forEach(k => {
            n++;
            k.baris.forEach((x, i) => {
                rows += `<tr>${i === 0 ? `<td class="c" rowspan="${k.baris.length}">${n}</td><td rowspan="${k.baris.length}">${k.kode ? '<b>' + escapeHtml(k.kode) + '</b> · ' : ''}${escapeHtml(bsCap(k.desc))}</td>` : ''}
                    <td>${escapeHtml(x.s.Indikator || bsPotong(x.s.Pertanyaan, 110))}</td><td class="c">${escapeHtml(x.s.Level || '')}</td><td class="c">${escapeHtml(x.j.s)}</td><td class="c">${x.no}</td><td class="c">${bsSkor(x.s)}</td></tr>`;
            });
        });
        return `<div class="lembar"><div class="judul">KISI-KISI ${escapeHtml(bsJudulPenilaian(row))}<br>TAHUN PELAJARAN ${escapeHtml(row.TahunPelajaran || '')}</div>
            <table class="ident ident3"><tr><td>Satuan Pendidikan</td><td>: ${escapeHtml(prof.sekolah || '..........')}</td><td>Mata Pelajaran</td><td>: ${escapeHtml(row.Mapel || '')}</td><td>Kelas / Semester</td><td>: ${escapeHtml(bsKelasTeks(row))} / ${escapeHtml(bsCap(row.Semester))}</td></tr>
            <tr><td>Jumlah Soal</td><td>: ${semua.length}</td><td>Bentuk Soal</td><td>: ${escapeHtml(bentuk)}</td><td>Alokasi Waktu</td><td>: ${escapeHtml(row.Waktu || '-')}</td></tr></table>
            <table class="tbl"><thead><tr><th style="width:34px">No</th><th style="width:30%">Tujuan Pembelajaran</th><th>Indikator Soal</th><th style="width:52px">Level</th><th style="width:86px">Bentuk</th><th style="width:58px">No. Soal</th><th style="width:46px">Skor</th></tr></thead>
            <tbody>${rows}<tr><td colspan="6" style="text-align:right"><b>Jumlah skor maksimal</b></td><td class="c"><b>${total}</b></td></tr></tbody></table>
            <table class="ttd"><tr><td>Mengetahui,<br>${escapeHtml(ttd.jabatanKiri)}<br><br><br><br><b><u>${escapeHtml(ttd.namaKiri)}</u></b><br>${escapeHtml(ttd.nipKiri)}</td>
            <td>${escapeHtml(ttd.tempatTanggal)}<br>${escapeHtml(ttd.jabatanKanan)}<br><br><br><br><b><u>${escapeHtml(ttd.namaKanan)}</u></b><br>${escapeHtml(ttd.nipKanan)}</td></tr></table></div>`;
    }
    function bsLjHtml(row, dua) {
        const susun = bsSusun(row, 'A'), huruf = 'ABCDEFG';
        let html = `<div class="lembar">${bsKopHtml()}<div class="judul">LEMBAR JAWABAN<br>${escapeHtml(bsJudulPenilaian(row))} · TAHUN PELAJARAN ${escapeHtml(row.TahunPelajaran || '')}</div>
            <table class="ident"><tr><td>Nama</td><td>: ........................................</td><td>Mata Pelajaran</td><td>: ${escapeHtml(row.Mapel || '')}</td></tr>
            <tr><td>Kelas / No. Absen</td><td>: .......... / ..........</td><td>${dua ? 'Paket' : 'Tanggal'}</td><td>: ${dua ? '<span class="bul">A</span> <span class="bul">B</span> (lingkari)' : (row.Tanggal ? escapeHtml(bsTglPanjang(row.Tanggal)) : '....................')}</td></tr></table>
            <p class="catatan">${susun.some(g => g.j.k === 'PG' || g.j.k === 'PGK') ? 'Pilihan ganda: berilah tanda silang (X) pada huruf jawaban. ' : ''}${susun.some(g => g.j.k === 'PGK') ? 'PG Kompleks: silang semua jawaban yang benar. ' : ''}</p>`;
        susun.forEach((g, gi) => {
            html += `<div class="sec-h">${huruf[gi]}. ${escapeHtml(g.j.n)}</div>`;
            if (g.j.k === 'PG' || g.j.k === 'PGK' || g.j.k === 'BS') {
                const maxOp = Math.max(2, ...g.soal.map(x => x.opsi.length));
                const pil = g.j.k === 'BS' ? ['B', 'S'] : BS_HURUF.slice(0, maxOp).map(h => h.toLowerCase());
                html += '<div class="ljgrid">' + g.soal.map(x => `<div class="ljrow"><span class="no">${x.no}.</span>${pil.map(h => `<span class="bul">${h}</span>`).join('')}</div>`).join('') + '</div>';
            } else if (g.j.k === 'ISIAN') {
                html += '<div class="kol2">' + g.soal.map(x => `<div class="ljisi"><span class="no">${x.no}.</span><span class="garis-in"></span></div>`).join('') + '</div>';
            } else {
                html += g.soal.map(x => `<div class="soal"><div class="q"><span class="no">${x.no}.</span><span class="qt"></span></div><div class="garis"></div><div class="garis"></div><div class="garis"></div><div class="garis"></div></div>`).join('');
            }
        });
        return html + '</div>';
    }
    function bsCetak(id, jenis) {
        const row = bsPaketList().find(x => String(x.PaketID) === String(id)); if (!row) return;
        const ids = bsArr(row.SoalIDs).filter(i => bsSoalList().some(s => s.SoalID === i));
        if (!ids.length) return Swal.fire({ icon: 'info', title: 'Paket masih kosong', text: 'Tambahkan soal ke paket ini dulu.' });
        const dua = row.DuaPaket === '1';
        let body = '', judul = '', mendatar = false;
        if (jenis === 'naskah') { body = bsNaskahHtml(row, 'A', dua) + (dua ? bsNaskahHtml(row, 'B', dua) : ''); judul = 'Naskah'; }
        else if (jenis === 'kunci') { body = bsKunciHtml(row, 'A', dua) + (dua ? bsKunciHtml(row, 'B', dua) : ''); judul = 'Kunci'; }
        else if (jenis === 'kisi') { body = bsKisiHtml(row); judul = 'Kisi-kisi'; mendatar = true; }
        else { body = bsLjHtml(row, dua); judul = 'Lembar jawaban'; }
        const docTitle = `${judul} ${row.Nama || 'Paket soal'}`.replace(/[\\/:*?"<>|]+/g, '-');
        const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${escapeHtml(docTitle)}</title><style>
            @page { size: A4 ${mendatar ? 'landscape' : 'portrait'}; margin: 14mm 15mm; }
            html, body { margin: 0; padding: 0; background: #fff; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            body { font-family: 'Times New Roman', Times, serif; font-size: 12pt; line-height: 1.4; }
            .lembar { break-after: page; page-break-after: always; }
            .lembar:last-child { break-after: auto; page-break-after: auto; }
            .kop { display: flex; align-items: center; gap: 12px; border-bottom: 3px double #000; padding-bottom: 6px; margin-bottom: 8px; }
            .kop img, .kop-sp { width: 62px; height: 62px; object-fit: contain; flex: 0 0 62px; }
            .kop-t { flex: 1; text-align: center; line-height: 1.25; }
            .kop .k1 { font-size: 11pt; font-weight: bold; } .kop .k2 { font-size: 15pt; font-weight: bold; } .kop .k3 { font-size: 9.5pt; }
            .judul { text-align: center; font-weight: bold; font-size: 12.5pt; margin: 6px 0 10px; line-height: 1.35; }
            .ident { width: 100%; border-collapse: collapse; font-size: 11pt; margin-bottom: 8px; }
            .ident td { padding: 1px 4px; vertical-align: top; } .ident td:nth-child(odd) { white-space: nowrap; width: 1%; }
            .paket { display: inline-block; border: 2px solid #000; font: bold 13pt Arial, sans-serif; padding: 2px 14px; margin-bottom: 8px; }
            .petunjuk { border: 1px solid #000; padding: 5px 9px; font-size: 11pt; margin-bottom: 8px; }
            .sec-h { font-weight: bold; margin: 12px 0 6px; break-after: avoid; page-break-after: avoid; }
            .kol2 { column-count: 2; column-gap: 9mm; } .kol1 { }
            .soal { break-inside: avoid; page-break-inside: avoid; margin-bottom: 8px; }
            .q { display: flex; gap: 6px; } .q .no { flex: 0 0 auto; min-width: 22px; } .q .qt { flex: 1; min-width: 0; white-space: pre-line; }
            .op2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 10px; margin-top: 2px; white-space: normal; }
            .op1 { margin-top: 2px; white-space: normal; } .oh { display: inline-block; min-width: 18px; }
            .bacaan { border: 1px solid #555; padding: 5px 8px; margin-bottom: 5px; font-size: 11pt; white-space: pre-line; }
            .garis { border-bottom: 1px dotted #000; height: 22px; margin-left: 28px; }
            .selesai { text-align: center; font-style: italic; margin-top: 14px; font-size: 11pt; }
            .tbl { width: 100%; border-collapse: collapse; font-size: 11pt; margin-bottom: 6px; }
            .tbl th, .tbl td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; }
            .tbl th { background: #EEF2F7; } .c { text-align: center; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            .catatan { font-size: 11pt; margin: 6px 0; }
            .ttd { width: 100%; margin-top: 18px; font-size: 11pt; } .ttd td { width: 50%; text-align: center; vertical-align: top; }
            .ljgrid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px 12px; }
            .ljrow { display: flex; align-items: center; gap: 6px; } .ljrow .no { min-width: 26px; text-align: right; }
            .bul { display: inline-flex; width: 22px; height: 22px; border: 1px solid #000; border-radius: 50%; align-items: center; justify-content: center; font-size: 10pt; }
            .ljisi { display: flex; gap: 6px; align-items: flex-end; margin-bottom: 10px; break-inside: avoid; } .ljisi .no { min-width: 26px; } .garis-in { flex: 1; border-bottom: 1px dotted #000; height: 20px; }
            .ident3 td:nth-child(odd) { width: auto; }
            img { max-width: 100%; }
        </style></head><body>${body}</body></html>`;
        const old = document.getElementById('bs-print-frame'); if (old) old.remove();
        const frame = document.createElement('iframe');
        frame.id = 'bs-print-frame'; frame.setAttribute('aria-hidden', 'true');
        frame.style.cssText = 'position:fixed; right:0; bottom:0; width:0; height:0; border:0; visibility:hidden;';
        document.body.appendChild(frame);
        const fdoc = frame.contentWindow.document; fdoc.open(); fdoc.write(html); fdoc.close();
        const prevTitle = document.title; document.title = docTitle;
        setTimeout(() => {
            try { frame.contentWindow.focus(); frame.contentWindow.print(); }
            catch (e) { Swal.fire({ icon: 'error', title: 'Gagal membuka jendela cetak', text: String(e && e.message || e) }); }
            finally { document.title = prevTitle; }
        }, 300);
    }