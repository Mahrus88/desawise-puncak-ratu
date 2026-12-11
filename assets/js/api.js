/**
 * DesaWise / Puncak Ratu — Shared PHP API Client, Master Fallback & Visitor Auth Modal
 * Terhubung ke Backend PHP Native (api/*.php) dan MySQL db_desawise.
 */

(function (global) {
  'use strict';

  const FALLBACK_MASTER = {
    master_tarif_layanan: [
      { id_tarif: 'TRF-01', kode_item: 'TIKET_MASUK', nama_item: 'Tiket Masuk Perorangan', kategori_item: 'tiket', satuan_hitung: 'orang', tarif_idr: 10000, status_aktif: true, tanggal_berlaku: '2026-01-01' },
      { id_tarif: 'TRF-02', kode_item: 'PARKIR_KENDARAAN', nama_item: 'Parkir Kendaraan (Motor/Mobil)', kategori_item: 'parkir', satuan_hitung: 'kendaraan', tarif_idr: 5000, status_aktif: true, tanggal_berlaku: '2026-01-01' },
      { id_tarif: 'TRF-03', kode_item: 'CAMPING_KECIL', nama_item: 'Rumah Camping Kecil', kategori_item: 'sewa_camping', satuan_hitung: 'unit_malam', tarif_idr: 30000, status_aktif: true, tanggal_berlaku: '2026-01-01' },
      { id_tarif: 'TRF-04', kode_item: 'CAMPING_BESAR', nama_item: 'Rumah Camping Besar', kategori_item: 'sewa_camping', satuan_hitung: 'unit_malam', tarif_idr: 100000, status_aktif: true, tanggal_berlaku: '2026-01-01' },
    ],
    master_unit_camping: [
      { id_unit: 'UNT-K01', kode_unit: 'RC-KECIL-01', nama_unit: 'Rumah Camping Kecil 1', tipe_unit: 'kecil', id_tarif: 'TRF-03', kapasitas_orang: 4, tarif_malam_idr: 30000, status_unit: 'tersedia', is_available: true, keterangan: 'Unit kecil #1 dari 6 unit' },
      { id_unit: 'UNT-K02', kode_unit: 'RC-KECIL-02', nama_unit: 'Rumah Camping Kecil 2', tipe_unit: 'kecil', id_tarif: 'TRF-03', kapasitas_orang: 4, tarif_malam_idr: 30000, status_unit: 'tersedia', is_available: true, keterangan: 'Unit kecil #2 dari 6 unit' },
      { id_unit: 'UNT-K03', kode_unit: 'RC-KECIL-03', nama_unit: 'Rumah Camping Kecil 3', tipe_unit: 'kecil', id_tarif: 'TRF-03', kapasitas_orang: 4, tarif_malam_idr: 30000, status_unit: 'tersedia', is_available: true, keterangan: 'Unit kecil #3 dari 6 unit' },
      { id_unit: 'UNT-K04', kode_unit: 'RC-KECIL-04', nama_unit: 'Rumah Camping Kecil 4', tipe_unit: 'kecil', id_tarif: 'TRF-03', kapasitas_orang: 4, tarif_malam_idr: 30000, status_unit: 'tersedia', is_available: true, keterangan: 'Unit kecil #4 dari 6 unit' },
      { id_unit: 'UNT-K05', kode_unit: 'RC-KECIL-05', nama_unit: 'Rumah Camping Kecil 5', tipe_unit: 'kecil', id_tarif: 'TRF-03', kapasitas_orang: 4, tarif_malam_idr: 30000, status_unit: 'tersedia', is_available: true, keterangan: 'Unit kecil #5 dari 6 unit' },
      { id_unit: 'UNT-K06', kode_unit: 'RC-KECIL-06', nama_unit: 'Rumah Camping Kecil 6', tipe_unit: 'kecil', id_tarif: 'TRF-03', kapasitas_orang: 4, tarif_malam_idr: 30000, status_unit: 'tersedia', is_available: true, keterangan: 'Unit kecil #6 dari 6 unit' },
      { id_unit: 'UNT-B01', kode_unit: 'RC-BESAR-01', nama_unit: 'Rumah Camping Besar 1', tipe_unit: 'besar', id_tarif: 'TRF-04', kapasitas_orang: 8, tarif_malam_idr: 100000, status_unit: 'tersedia', is_available: true, keterangan: 'Unit besar #1 dari 1 unit' },
    ],
    master_fasilitas: [
      { id_fasilitas: 'FAS-01', kode_fasilitas: 'MUSHOLLA', nama_fasilitas: 'Musholla', kategori_fasilitas: 'ibadah', jumlah_unit: 1, status_operasional: 'aktif', keterangan: 'Fasilitas umum tersedia di area wisata' },
      { id_fasilitas: 'FAS-02', kode_fasilitas: 'TOILET', nama_fasilitas: 'Toilet', kategori_fasilitas: 'sanitasi', jumlah_unit: 1, status_operasional: 'aktif', keterangan: 'Fasilitas umum tersedia di area wisata' },
      { id_fasilitas: 'FAS-03', kode_fasilitas: 'KAMAR_MANDI', nama_fasilitas: 'Kamar Mandi', kategori_fasilitas: 'sanitasi', jumlah_unit: 1, status_operasional: 'aktif', keterangan: 'Fasilitas umum tersedia di area wisata' },
      { id_fasilitas: 'FAS-04', kode_fasilitas: 'CAMPING_GROUND', nama_fasilitas: 'Camping Ground', kategori_fasilitas: 'area_camping', jumlah_unit: 1, status_operasional: 'aktif', keterangan: 'Area camping ground tersedia' },
    ],
    rekap_baseline: {
      id_rekap: 'RKP-2026-01-11',
      periode_mulai: '2026-01-01',
      periode_selesai: '2026-11-30',
      jumlah_kunjungan: 21369,
      rata_rata_bulanan: 1942.64,
      estimasi_tiket_idr: 213690000,
      sumber_data: 'pengelola_wisata',
      catatan: 'Akumulasi Jan-Nov; belum terpecah harian atau jenis kendaraan',
    },
  };

  let currentUser = null;
  let authModalOnSuccess = null;

  /* ---------- Formatting & Date Utilities ---------- */

  function formatIDR(amount) {
    return 'Rp ' + (Number(amount) || 0).toLocaleString('id-ID');
  }

  function formatNumber(num) {
    return (Number(num) || 0).toLocaleString('id-ID');
  }

  function getTodayLocalISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysISO(isoDate, days) {
    const parts = String(isoDate || getTodayLocalISO()).split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function diffDaysISO(checkinISO, checkoutISO) {
    if (!checkinISO || !checkoutISO) return 0;
    const [y1, m1, d1] = checkinISO.split('-').map(Number);
    const [y2, m2, d2] = checkoutISO.split('-').map(Number);
    if (!y1 || !y2) return 0;
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  }

  function formatDateIndo(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '-';
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];
    const [y, m, d] = isoDate.split('-').map(Number);
    return `${d} ${months[m - 1]} ${y}`;
  }

  function getCurrentTimeHMS() {
    const now = new Date();
    return [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map((n) => String(n).padStart(2, '0'))
      .join(':');
  }

  function normalizeTimeHMS(timeStr) {
    const trimmed = String(timeStr || '').trim();
    if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00`;
    return trimmed;
  }

  function isValidTimeHMS(timeStr) {
    return /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/.test(timeStr);
  }

  function detectTipeHari(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return 'weekday';
    const [y, m, d] = isoDate.split('-').map(Number);
    const day = new Date(y, m - 1, d).getDay();
    return day === 0 || day === 6 ? 'weekend_libur' : 'weekday';
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------- Core Fetch Helper ---------- */

  async function apiRequest(url, options = {}) {
    const fetchOpts = {
      credentials: 'same-origin',
      ...options,
    };
    const res = await fetch(url, fetchOpts);
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw {
        status: res.status,
        code: 'NON_JSON_RESPONSE',
        message: 'Server PHP tidak mengembalikan JSON. Pastikan aplikasi diakses melalui server PHP/Apache (XAMPP), bukan file://.',
      };
    }
    if (!res.ok || json.status === 'error') {
      throw {
        status: res.status,
        code: json.code || 'API_ERROR',
        message: json.message || 'Terjadi kesalahan pada server.',
        errors: json.errors || [],
      };
    }
    return json;
  }

  /* ---------- Auth & Master API Wrappers ---------- */

  async function fetchCurrentUser() {
    try {
      const res = await apiRequest('api/auth.php?action=me');
      currentUser = res.data?.user || null;
      return currentUser;
    } catch {
      currentUser = null;
      return null;
    }
  }

  function getCachedUser() {
    return currentUser;
  }

  async function logout() {
    try {
      await apiRequest('api/auth.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
    } catch {
      // Ignore network errors on logout
    }
    currentUser = null;
  }

  async function fetchMasterData(checkin, checkout) {
    const params = new URLSearchParams();
    if (checkin) params.set('tanggal_checkin', checkin);
    if (checkout) params.set('tanggal_checkout', checkout);
    const qs = params.toString() ? `?${params.toString()}` : '';
    try {
      const res = await apiRequest(`api/master.php${qs}`);
      return { live: true, data: res.data };
    } catch {
      return { live: false, data: FALLBACK_MASTER };
    }
  }

  /* ---------- Shared Visitor Login / Register Modal ---------- */

  function ensureVisitorAuthModal() {
    if (document.getElementById('visitor-auth-modal')) return;

    const modalHtml = `
      <div id="visitor-auth-modal" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
        <div class="w-full max-w-md rounded-2xl bg-[#13291B] border border-white/15 shadow-2xl overflow-hidden animate-fade-in text-[#F3F8F5]">
          <!-- Header -->
          <div class="px-6 py-4 bg-[#2E6F40] flex items-center justify-between">
            <div>
              <p class="text-[11px] uppercase tracking-wider text-emerald-100/90 font-semibold">Akun Pengunjung Puncak Ratu</p>
              <h3 class="text-base font-extrabold text-white" id="auth-modal-title">Masuk untuk Melanjutkan Booking</h3>
            </div>
            <button type="button" id="auth-modal-close" class="w-8 h-8 rounded-lg bg-black/20 hover:bg-black/35 text-white flex items-center justify-center transition-colors" aria-label="Tutup modal">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div class="p-6">
            <p id="auth-modal-subtitle" class="text-xs text-[#A8C0B0] mb-4 leading-relaxed">
              Masuk atau daftar akun pengunjung agar Nama Lengkap dan No. WhatsApp terisi otomatis serta pesanan Anda tercatat rapi.
            </p>

            <!-- Switcher Login / Daftar -->
            <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0D1E13] border border-white/10 mb-5">
              <button type="button" data-auth-tab="login" class="visitor-auth-tab py-2 rounded-lg text-xs font-bold bg-[#2E6F40] text-white transition-all">
                Masuk Pengunjung
              </button>
              <button type="button" data-auth-tab="register" class="visitor-auth-tab py-2 rounded-lg text-xs font-semibold text-[#9DB5A6] hover:text-white transition-all">
                Daftar Akun Baru
              </button>
            </div>

            <div id="visitor-auth-alert" class="hidden mb-4 rounded-xl px-3.5 py-2.5 text-xs border"></div>

            <!-- Form Login Pengunjung -->
            <form id="form-visitor-login" class="space-y-3.5" novalidate>
              <div>
                <label class="block text-xs font-semibold text-emerald-100 mb-1">Username atau Nomor WhatsApp</label>
                <input type="text" name="username" required placeholder="Contoh: budi_camp atau 081234567890" class="dw-input w-full px-3.5 py-2.5 rounded-xl bg-[#0D1E13] border border-white/15 text-sm text-white placeholder:text-slate-400" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-emerald-100 mb-1">Password</label>
                <input type="password" name="password" required placeholder="Masukkan password Anda" class="dw-input w-full px-3.5 py-2.5 rounded-xl bg-[#0D1E13] border border-white/15 text-sm text-white placeholder:text-slate-400" />
              </div>
              <button type="submit" class="btn-forest w-full py-2.5 rounded-xl text-sm font-bold shadow-md mt-2">
                Masuk &amp; Lanjutkan
              </button>
            </form>

            <!-- Form Daftar Pengunjung -->
            <form id="form-visitor-register" class="hidden space-y-3.5" novalidate>
              <div>
                <label class="block text-xs font-semibold text-emerald-100 mb-1">Nama Lengkap (Sesuai KTP) *</label>
                <input type="text" name="nama" required placeholder="Masukkan nama lengkap Anda" class="dw-input w-full px-3.5 py-2.5 rounded-xl bg-[#0D1E13] border border-white/15 text-sm text-white placeholder:text-slate-400" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-emerald-100 mb-1">Username *</label>
                  <input type="text" name="username" required placeholder="Contoh: rina_26" class="dw-input w-full px-3.5 py-2.5 rounded-xl bg-[#0D1E13] border border-white/15 text-sm text-white placeholder:text-slate-400" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-emerald-100 mb-1">No. WhatsApp *</label>
                  <input type="tel" name="no_whatsapp" required placeholder="081234567890" class="dw-input w-full px-3.5 py-2.5 rounded-xl bg-[#0D1E13] border border-white/15 text-sm text-white placeholder:text-slate-400" />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-emerald-100 mb-1">Password (min. 6 karakter) *</label>
                <input type="password" name="password" required minlength="6" placeholder="Buat password akun" class="dw-input w-full px-3.5 py-2.5 rounded-xl bg-[#0D1E13] border border-white/15 text-sm text-white placeholder:text-slate-400" />
              </div>
              <button type="submit" class="btn-forest w-full py-2.5 rounded-xl text-sm font-bold shadow-md mt-2">
                Daftar &amp; Masuk Otomatis
              </button>
            </form>

            <p class="mt-4 pt-3.5 border-t border-white/10 text-center text-[11px] text-[#9DB5A6]">
              Ingin membuka halaman penuh?
              <a id="auth-modal-fullpage-link" href="login.html" class="text-emerald-300 font-semibold hover:underline">Buka Halaman Login &amp; Daftar</a>
            </p>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    const modal = document.getElementById('visitor-auth-modal');
    const closeBtn = document.getElementById('auth-modal-close');
    const alertBox = document.getElementById('visitor-auth-alert');
    const loginForm = document.getElementById('form-visitor-login');
    const regForm = document.getElementById('form-visitor-register');
    const tabs = modal.querySelectorAll('.visitor-auth-tab');

    function setAlert(msg, type = 'error') {
      if (!msg) {
        alertBox.classList.add('hidden');
        return;
      }
      alertBox.textContent = msg;
      alertBox.className = 'mb-4 rounded-xl px-3.5 py-2.5 text-xs border';
      if (type === 'success') {
        alertBox.classList.add('bg-emerald-950/80', 'border-emerald-500/40', 'text-emerald-200');
      } else {
        alertBox.classList.add('bg-rose-950/80', 'border-rose-500/40', 'text-rose-200');
      }
      alertBox.classList.remove('hidden');
    }

    function switchTab(tabName) {
      setAlert('');
      tabs.forEach((btn) => {
        const active = btn.dataset.authTab === tabName;
        btn.classList.toggle('bg-[#2E6F40]', active);
        btn.classList.toggle('text-white', active);
        btn.classList.toggle('font-bold', active);
        btn.classList.toggle('text-[#9DB5A6]', !active);
      });
      loginForm.classList.toggle('hidden', tabName !== 'login');
      regForm.classList.toggle('hidden', tabName !== 'register');
    }

    tabs.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.authTab)));

    closeBtn.addEventListener('click', closeVisitorAuthModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeVisitorAuthModal();
    });

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      setAlert('');
      const fd = new FormData(loginForm);
      try {
        const res = await apiRequest('api/auth.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'login_pengunjung',
            username: fd.get('username'),
            password: fd.get('password'),
          }),
        });
        currentUser = res.data.user;
        setAlert('Login berhasil! Menyiapkan formulir...', 'success');
        setTimeout(() => {
          closeVisitorAuthModal();
          if (typeof authModalOnSuccess === 'function') {
            const cb = authModalOnSuccess;
            authModalOnSuccess = null;
            cb(currentUser);
          }
        }, 300);
      } catch (err) {
        setAlert(err.message || 'Login gagal. Periksa kembali data Anda.');
      }
    });

    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      setAlert('');
      const fd = new FormData(regForm);
      try {
        const res = await apiRequest('api/auth.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'register_pengunjung',
            nama: fd.get('nama'),
            username: fd.get('username'),
            no_whatsapp: fd.get('no_whatsapp'),
            password: fd.get('password'),
          }),
        });
        currentUser = res.data.user;
        setAlert('Pendaftaran berhasil! Mengisi data otomatis...', 'success');
        setTimeout(() => {
          closeVisitorAuthModal();
          if (typeof authModalOnSuccess === 'function') {
            const cb = authModalOnSuccess;
            authModalOnSuccess = null;
            cb(currentUser);
          }
        }, 350);
      } catch (err) {
        const detail = err.errors && err.errors.length ? ' ' + err.errors[0].detail : '';
        setAlert((err.message || 'Registrasi gagal.') + detail);
      }
    });
  }

  function openVisitorAuthModal(opts = {}) {
    ensureVisitorAuthModal();
    const modal = document.getElementById('visitor-auth-modal');
    const titleEl = document.getElementById('auth-modal-title');
    const subEl = document.getElementById('auth-modal-subtitle');
    const fullLink = document.getElementById('auth-modal-fullpage-link');
    if (opts.title && titleEl) titleEl.textContent = opts.title;
    if (opts.subtitle && subEl) subEl.textContent = opts.subtitle;
    if (fullLink) {
      fullLink.href = opts.redirectUrl
        ? `login.html?redirect=${encodeURIComponent(opts.redirectUrl)}`
        : 'login.html';
    }
    authModalOnSuccess = opts.onSuccess || null;
    modal.classList.remove('hidden');
  }

  function closeVisitorAuthModal() {
    const modal = document.getElementById('visitor-auth-modal');
    if (modal) modal.classList.add('hidden');
  }

  global.DesaWiseApp = {
    FALLBACK_MASTER,
    formatIDR,
    formatNumber,
    getTodayLocalISO,
    addDaysISO,
    diffDaysISO,
    formatDateIndo,
    getCurrentTimeHMS,
    normalizeTimeHMS,
    isValidTimeHMS,
    detectTipeHari,
    escapeHtml,
    apiRequest,
    fetchCurrentUser,
    getCachedUser,
    logout,
    fetchMasterData,
    openVisitorAuthModal,
    closeVisitorAuthModal,
  };
})(window);
