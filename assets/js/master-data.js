/**
 * DesaWise — Master Data Katalog, Baseline Historis & Kontrak API Frontend
 * Sumber Kontrak: frontend_handover_package_de_bi.md (DE/BI Handover)
 *
 * Catatan Integrasi Backend:
 * - Ubah `API_CONFIG.USE_LIVE_API = true` dan sesuaikan `BASE_URL` saat REST API Backend sudah aktif.
 * - Saat ini menggunakan penyimpanan lokal (localStorage) sebagai simulasi interaktif tanpa menyentuh DB.
 */

(function (global) {
  'use strict';

  const API_CONFIG = {
    BASE_URL: '/api/v1',
    USE_LIVE_API: false,
    ENDPOINTS: {
      LOGIN: '/api/v1/auth/login',
      KUNJUNGAN: '/api/v1/transaksi/kunjungan',
      PARKIR: '/api/v1/transaksi/parkir',
      SEWA_CAMPING: '/api/v1/transaksi/sewa-camping',
    },
  };

  /**
   * Data Baseline Historis Pengelola (TERPISAH dari transaksi harian baru)
   * Jangan dicampurkan ke dalam tabel/riwayat transaksi harian baru di UI.
   */
  const BASELINE_HISTORIS = Object.freeze({
    periode: 'Januari – November 2026',
    kode_periode: '2026-01 s.d. 2026-11',
    total_pengunjung: 21369,
    sumber: 'Rekap Historis Pengelola (Pra-Sistem)',
    catatan: 'Angka baseline historis tidak dicampur ke dalam daftar transaksi harian baru.',
  });

  /**
   * 2.1 Master Tarif & Layanan (master_tarif_layanan)
   */
  const MASTER_TARIF_LAYANAN = Object.freeze([
    {
      id_tarif: 'TRF-01',
      kode_item: 'TIKET_MASUK',
      nama_item: 'Tiket Masuk Perorangan',
      kategori_item: 'tiket',
      satuan_hitung: 'orang',
      label_satuan: '/ orang',
      tarif_idr: 10000,
      status_aktif: true,
      tanggal_berlaku: '2026-01-01',
      deskripsi: 'Akses masuk kawasan wisata alam DesaWise untuk perorangan.',
    },
    {
      id_tarif: 'TRF-02',
      kode_item: 'PARKIR_KENDARAAN',
      nama_item: 'Parkir Kendaraan (Motor/Mobil)',
      kategori_item: 'parkir',
      satuan_hitung: 'kendaraan',
      label_satuan: '/ kendaraan',
      tarif_idr: 5000,
      status_aktif: true,
      tanggal_berlaku: '2026-01-01',
      deskripsi: 'Tarif retribusi parkir seragam untuk sepeda motor maupun mobil.',
    },
    {
      id_tarif: 'TRF-03',
      kode_item: 'CAMPING_KECIL',
      nama_item: 'Rumah Camping Kecil',
      kategori_item: 'sewa_camping',
      satuan_hitung: 'unit_malam',
      label_satuan: '/ malam',
      tarif_idr: 30000,
      status_aktif: true,
      tanggal_berlaku: '2026-01-01',
      deskripsi: 'Unit rumah camping kapasitas 4 orang, cocok untuk keluarga kecil atau sahabat.',
    },
    {
      id_tarif: 'TRF-04',
      kode_item: 'CAMPING_BESAR',
      nama_item: 'Rumah Camping Besar',
      kategori_item: 'sewa_camping',
      satuan_hitung: 'unit_malam',
      label_satuan: '/ malam',
      tarif_idr: 100000,
      status_aktif: true,
      tanggal_berlaku: '2026-01-01',
      deskripsi: 'Unit rumah camping kapasitas 10 orang, ideal untuk rombongan atau gathering.',
    },
  ]);

  /**
   * 2.2 Master Unit Camping (master_unit_camping)
   * 6 unit kecil (kapasitas 4 orang) + 1 unit besar (kapasitas 10 orang)
   */
  const MASTER_UNIT_CAMPING = Object.freeze([
    {
      id_unit: 'UNT-K01',
      kode_unit: 'RC-KECIL-01',
      nama_unit: 'Rumah Camping Kecil 1',
      tipe_unit: 'kecil',
      id_tarif: 'TRF-03',
      kapasitas_orang: 4,
      status_unit: 'tersedia',
      keterangan: 'Unit kecil #1 dari 6 unit',
    },
    {
      id_unit: 'UNT-K02',
      kode_unit: 'RC-KECIL-02',
      nama_unit: 'Rumah Camping Kecil 2',
      tipe_unit: 'kecil',
      id_tarif: 'TRF-03',
      kapasitas_orang: 4,
      status_unit: 'tersedia',
      keterangan: 'Unit kecil #2 dari 6 unit',
    },
    {
      id_unit: 'UNT-K03',
      kode_unit: 'RC-KECIL-03',
      nama_unit: 'Rumah Camping Kecil 3',
      tipe_unit: 'kecil',
      id_tarif: 'TRF-03',
      kapasitas_orang: 4,
      status_unit: 'tersedia',
      keterangan: 'Unit kecil #3 dari 6 unit',
    },
    {
      id_unit: 'UNT-K04',
      kode_unit: 'RC-KECIL-04',
      nama_unit: 'Rumah Camping Kecil 4',
      tipe_unit: 'kecil',
      id_tarif: 'TRF-03',
      kapasitas_orang: 4,
      status_unit: 'tersedia',
      keterangan: 'Unit kecil #4 dari 6 unit',
    },
    {
      id_unit: 'UNT-K05',
      kode_unit: 'RC-KECIL-05',
      nama_unit: 'Rumah Camping Kecil 5',
      tipe_unit: 'kecil',
      id_tarif: 'TRF-03',
      kapasitas_orang: 4,
      status_unit: 'tersedia',
      keterangan: 'Unit kecil #5 dari 6 unit',
    },
    {
      id_unit: 'UNT-K06',
      kode_unit: 'RC-KECIL-06',
      nama_unit: 'Rumah Camping Kecil 6',
      tipe_unit: 'kecil',
      id_tarif: 'TRF-03',
      kapasitas_orang: 4,
      status_unit: 'tersedia',
      keterangan: 'Unit kecil #6 dari 6 unit',
    },
    {
      id_unit: 'UNT-B01',
      kode_unit: 'RC-BESAR-01',
      nama_unit: 'Rumah Camping Besar 1',
      tipe_unit: 'besar',
      id_tarif: 'TRF-04',
      kapasitas_orang: 10,
      status_unit: 'tersedia',
      keterangan: 'Unit besar #1 dari 1 unit',
    },
  ]);

  /**
   * 2.3 Master Fasilitas (master_fasilitas)
   */
  const MASTER_FASILITAS = Object.freeze([
    {
      id_fasilitas: 'FAS-01',
      kode_fasilitas: 'MUSHOLLA',
      nama_fasilitas: 'Musholla',
      kategori_fasilitas: 'ibadah',
      label_kategori: 'Ibadah',
      jumlah_unit: 1,
      kapasitas_est: null,
      status_operasional: 'aktif',
      keterangan: 'Fasilitas umum tersedia di area wisata',
    },
    {
      id_fasilitas: 'FAS-02',
      kode_fasilitas: 'TOILET',
      nama_fasilitas: 'Toilet',
      kategori_fasilitas: 'sanitasi',
      label_kategori: 'Sanitasi',
      jumlah_unit: 1,
      kapasitas_est: null,
      status_operasional: 'aktif',
      keterangan: 'Fasilitas umum tersedia di area wisata',
    },
    {
      id_fasilitas: 'FAS-03',
      kode_fasilitas: 'KAMAR_MANDI',
      nama_fasilitas: 'Kamar Mandi',
      kategori_fasilitas: 'sanitasi',
      label_kategori: 'Sanitasi',
      jumlah_unit: 1,
      kapasitas_est: null,
      status_operasional: 'aktif',
      keterangan: 'Fasilitas umum tersedia di area wisata',
    },
    {
      id_fasilitas: 'FAS-04',
      kode_fasilitas: 'CAMPING_GROUND',
      nama_fasilitas: 'Camping Ground',
      kategori_fasilitas: 'area_camping',
      label_kategori: 'Area Camping',
      jumlah_unit: 1,
      kapasitas_est: null,
      status_operasional: 'aktif',
      keterangan: 'Area camping ground tersedia',
    },
  ]);

  /**
   * Nilai Enum Standar DE/BI (WAJIB huruf kecil persis)
   */
  const ENUMS = Object.freeze({
    TIPE_HARI: ['weekday', 'weekend_libur'],
    JENIS_KENDARAAN: ['motor', 'mobil'],
    STATUS_SEWA: ['booked', 'checkin', 'selesai', 'batal'],
    LOCKING_CAMPING_STATUSES: ['booked', 'checkin', 'selesai'],
  });

  const STORAGE_KEYS = {
    KUNJUNGAN: 'desawise_tx_kunjungan',
    PARKIR: 'desawise_tx_parkir',
    SEWA_CAMPING: 'desawise_tx_sewa_camping',
    AUTH_SESSION: 'desawise_admin_session',
  };

  /* ---------- Utility Helpers ---------- */

  function formatIDR(amount) {
    const num = Number(amount) || 0;
    return 'Rp ' + num.toLocaleString('id-ID');
  }

  function formatNumber(num) {
    return (Number(num) || 0).toLocaleString('id-ID');
  }

  function getTarifById(idTarif) {
    return MASTER_TARIF_LAYANAN.find((t) => t.id_tarif === idTarif) || null;
  }

  function getUnitById(idUnit) {
    return MASTER_UNIT_CAMPING.find((u) => u.id_unit === idUnit) || null;
  }

  function getTodayLocalISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysISO(isoDate, days) {
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3) return isoDate;
    const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getCurrentTimeHMS() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  function normalizeTimeHMS(timeStr) {
    if (!timeStr) return '';
    const trimmed = String(timeStr).trim();
    if (/^\d{2}:\d{2}$/.test(trimmed)) {
      return `${trimmed}:00`;
    }
    return trimmed;
  }

  function isValidTimeHMS(timeStr) {
    return /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/.test(timeStr);
  }

  function detectTipeHari(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return 'weekday';
    const [y, m, d] = isoDate.split('-').map(Number);
    const dayOfWeek = new Date(y, m - 1, d).getDay(); // 0 = Sun, 6 = Sat
    return dayOfWeek === 0 || dayOfWeek === 6 ? 'weekend_libur' : 'weekday';
  }

  function diffDaysISO(checkinISO, checkoutISO) {
    if (!checkinISO || !checkoutISO) return 0;
    const [y1, m1, d1] = checkinISO.split('-').map(Number);
    const [y2, m2, d2] = checkoutISO.split('-').map(Number);
    if (!y1 || !y2) return 0;
    const utc1 = Date.UTC(y1, m1 - 1, d1);
    const utc2 = Date.UTC(y2, m2 - 1, d2);
    return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
  }

  function loadRecords(storageKey) {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveRecords(storageKey, records) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }

  /**
   * Generate preview ID sesuai format kontrak DE/BI:
   * - KJN-YYYYMMDD-001
   * - PRK-YYYYMMDD-001
   * - CMP-YYYYMMDD-001
   */
  function generateTransactionId(prefix, isoDate, existingRecords, idField) {
    const cleanDate = (isoDate || getTodayLocalISO()).replace(/-/g, '');
    const base = `${prefix}-${cleanDate}-`;
    let maxSeq = 0;
    existingRecords.forEach((rec) => {
      const val = rec[idField] || '';
      if (val.startsWith(base)) {
        const seq = parseInt(val.slice(base.length), 10);
        if (!Number.isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    });
    return `${base}${String(maxSeq + 1).padStart(3, '0')}`;
  }

  /**
   * Cek apakah rentang tanggal [checkin, checkout) bentrok dengan reservasi aktif
   * Aturan DE/BI: status 'booked', 'checkin', 'selesai' mengunci unit; 'batal' TIDAK mengunci unit.
   */
  function findCampingConflict(idUnit, checkinISO, checkoutISO, existingBookings, excludeId = null) {
    if (!idUnit || !checkinISO || !checkoutISO || checkoutISO <= checkinISO) return null;
    return (
      existingBookings.find((b) => {
        if (excludeId && b.id_sewa_camping === excludeId) return false;
        if (b.id_unit !== idUnit) return false;
        if (!ENUMS.LOCKING_CAMPING_STATUSES.includes(b.status_sewa)) return false;
        // Overlap check for half-open intervals [checkin, checkout)
        return checkinISO < b.tanggal_checkout && checkoutISO > b.tanggal_checkin;
      }) || null
    );
  }

  /**
   * Cek apakah sebuah unit camping sedang aktif dibooking/checkin pada tanggal hari ini
   * (untuk menampilkan status ketersediaan real-time di Portal Pengunjung & Dashboard).
   */
  function getUnitAvailabilityToday(idUnit, existingBookings) {
    const today = getTodayLocalISO();
    const activeBooking = existingBookings.find(
      (b) =>
        b.id_unit === idUnit &&
        (b.status_sewa === 'booked' || b.status_sewa === 'checkin') &&
        today >= b.tanggal_checkin &&
        today < b.tanggal_checkout
    );
    if (activeBooking) {
      return {
        available: false,
        status: activeBooking.status_sewa,
        booking: activeBooking,
      };
    }
    return { available: true, status: 'tersedia', booking: null };
  }

  global.DesaWise = {
    API_CONFIG,
    BASELINE_HISTORIS,
    MASTER_TARIF_LAYANAN,
    MASTER_UNIT_CAMPING,
    MASTER_FASILITAS,
    ENUMS,
    STORAGE_KEYS,
    formatIDR,
    formatNumber,
    getTarifById,
    getUnitById,
    getTodayLocalISO,
    addDaysISO,
    getCurrentTimeHMS,
    normalizeTimeHMS,
    isValidTimeHMS,
    detectTipeHari,
    diffDaysISO,
    loadRecords,
    saveRecords,
    generateTransactionId,
    findCampingConflict,
    getUnitAvailabilityToday,
  };
})(window);
