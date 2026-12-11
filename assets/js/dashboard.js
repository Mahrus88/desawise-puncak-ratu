/**
 * DesaWise — Logika Dashboard & Pencatatan Operasional Admin (dashboard.html)
 * Mengikuti kontrak field, enum huruf kecil, kalkulasi otomatis, validasi, dan pencegahan double booking
 * dari dokumen frontend_handover_package_de_bi.md.
 */

(function () {
  'use strict';

  const DW = window.DesaWise;
  if (!DW) return;

  let activeFormTab = 'kunjungan';
  let activeHistoryTab = 'kunjungan';
  let toastTimeout = null;

  /* ---------- State Helpers ---------- */

  function getKunjunganList() {
    return DW.loadRecords(DW.STORAGE_KEYS.KUNJUNGAN);
  }
  function getParkirList() {
    return DW.loadRecords(DW.STORAGE_KEYS.PARKIR);
  }
  function getCampingList() {
    return DW.loadRecords(DW.STORAGE_KEYS.SEWA_CAMPING);
  }

  /* ---------- UI Notification & Validation Helpers ---------- */

  function showToast(message, variant = 'success') {
    const el = document.getElementById('dashboard-toast');
    if (!el) return;
    clearTimeout(toastTimeout);
    el.textContent = message;
    el.className =
      'fixed bottom-5 right-5 z-50 max-w-md rounded-2xl px-4 py-3.5 shadow-2xl border text-xs sm:text-sm font-semibold animate-fade-in';
    if (variant === 'error') {
      el.classList.add('bg-rose-600', 'text-white', 'border-rose-700');
    } else if (variant === 'warning') {
      el.classList.add('bg-amber-500', 'text-slate-950', 'border-amber-600');
    } else {
      el.classList.add('bg-brand-950', 'text-emerald-100', 'border-emerald-700');
    }
    toastTimeout = setTimeout(() => {
      el.classList.add('hidden');
    }, 3800);
  }

  function showFormErrors(containerId, errors) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!errors || errors.length === 0) {
      el.classList.add('hidden');
      el.innerHTML = '';
      return;
    }
    el.innerHTML = `
      <p class="font-bold mb-1">Validasi Input Gagal:</p>
      <ul class="list-disc pl-4 space-y-0.5">
        ${errors.map((e) => `<li><code class="font-mono-code font-semibold">${e.field}</code>: ${e.detail}</li>`).join('')}
      </ul>
    `;
    el.classList.remove('hidden');
  }

  /* ---------- Session Header ---------- */

  function initSessionHeader() {
    let username = 'admin';
    try {
      const session = JSON.parse(localStorage.getItem(DW.STORAGE_KEYS.AUTH_SESSION) || 'null');
      if (session && session.username) username = session.username;
    } catch {
      // Fallback to default admin label
    }

    const nameEl = document.getElementById('admin-username');
    const avatarEl = document.getElementById('admin-avatar');
    const todayEl = document.getElementById('today-label');

    if (nameEl) nameEl.textContent = username;
    if (avatarEl) avatarEl.textContent = username.slice(0, 2).toUpperCase();
    if (todayEl) todayEl.textContent = `Tanggal Sistem: ${DW.getTodayLocalISO()}`;

    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        localStorage.removeItem(DW.STORAGE_KEYS.AUTH_SESSION);
        window.location.href = 'login.html';
      });
    }

    const resetDemoBtn = document.getElementById('btn-reset-demo');
    if (resetDemoBtn) {
      resetDemoBtn.addEventListener('click', () => {
        if (!window.confirm('Hapus seluruh data transaksi simulasi harian baru? (Baseline historis 21.369 tidak terpengaruh)')) {
          return;
        }
        DW.saveRecords(DW.STORAGE_KEYS.KUNJUNGAN, []);
        DW.saveRecords(DW.STORAGE_KEYS.PARKIR, []);
        DW.saveRecords(DW.STORAGE_KEYS.SEWA_CAMPING, []);
        refreshAllUI();
        showToast('Data simulasi harian baru telah direset.', 'warning');
      });
    }
  }

  /* ---------- Summary Cards (Baseline Terpisah dari Transaksi Baru) ---------- */

  function renderSummaryCards() {
    const kunjungan = getKunjunganList();
    const parkir = getParkirList();
    const camping = getCampingList();

    // Baseline Historis (selalu tetap 21.369, terpisah dari transaksi baru)
    const baselineEl = document.getElementById('stat-baseline-pengunjung');
    if (baselineEl) baselineEl.textContent = DW.formatNumber(DW.BASELINE_HISTORIS.total_pengunjung);

    // Transaksi Harian Baru
    const totalPengunjungBaru = kunjungan.reduce((acc, r) => acc + (Number(r.jumlah_orang) || 0), 0);
    const totalTiketIDR = kunjungan.reduce((acc, r) => acc + (Number(r.total_tiket_idr) || 0), 0);

    const totalKendaraanBaru = parkir.reduce((acc, r) => acc + (Number(r.jumlah_unit_kendaraan) || 0), 0);
    const totalMotor = parkir
      .filter((r) => r.jenis_kendaraan === 'motor')
      .reduce((acc, r) => acc + (Number(r.jumlah_unit_kendaraan) || 0), 0);
    const totalMobil = parkir
      .filter((r) => r.jenis_kendaraan === 'mobil')
      .reduce((acc, r) => acc + (Number(r.jumlah_unit_kendaraan) || 0), 0);
    const totalParkirIDR = parkir.reduce((acc, r) => acc + (Number(r.total_parkir_idr) || 0), 0);

    const activeCamping = camping.filter((r) => r.status_sewa === 'booked' || r.status_sewa === 'checkin');
    const billableCamping = camping.filter((r) => r.status_sewa !== 'batal');
    const totalCampingIDR = billableCamping.reduce((acc, r) => acc + (Number(r.total_sewa_idr) || 0), 0);

    const totalPendapatanBaru = totalTiketIDR + totalParkirIDR + totalCampingIDR;

    document.getElementById('stat-new-pengunjung').textContent = DW.formatNumber(totalPengunjungBaru);
    document.getElementById('stat-new-kunjungan-count').textContent = `${kunjungan.length} transaksi tiket`;

    document.getElementById('stat-new-kendaraan').textContent = DW.formatNumber(totalKendaraanBaru);
    document.getElementById('stat-new-kendaraan-detail').textContent = `${totalMotor} motor • ${totalMobil} mobil`;

    document.getElementById('stat-new-camping').textContent = DW.formatNumber(camping.length);
    document.getElementById('stat-new-camping-detail').textContent = `${activeCamping.length} aktif (booked/checkin)`;

    document.getElementById('stat-new-pendapatan').textContent = DW.formatIDR(totalPendapatanBaru);

    // Tab counters
    document.getElementById('count-tab-kunjungan').textContent = kunjungan.length;
    document.getElementById('count-tab-parkir').textContent = parkir.length;
    document.getElementById('count-tab-camping').textContent = camping.length;
  }

  /* ---------- Mini Unit Availability Panel ---------- */

  function renderMiniUnitList() {
    const container = document.getElementById('mini-unit-list');
    const countEl = document.getElementById('mini-unit-avail-count');
    if (!container) return;

    const bookings = getCampingList();
    let availCount = 0;

    container.innerHTML = DW.MASTER_UNIT_CAMPING.map((unit) => {
      const avail = DW.getUnitAvailabilityToday(unit.id_unit, bookings);
      if (avail.available) availCount += 1;

      const badge = avail.available
        ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">tersedia</span>`
        : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">${avail.status}</span>`;

      return `
        <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
          <div class="min-w-0">
            <p class="text-xs font-bold text-slate-800 truncate">${unit.nama_unit}</p>
            <p class="text-[10px] font-mono-code text-slate-400">${unit.id_unit} &bull; ${unit.kapasitas_orang} org</p>
          </div>
          ${badge}
        </div>
      `;
    }).join('');

    if (countEl) countEl.textContent = `${availCount}/${DW.MASTER_UNIT_CAMPING.length} Tersedia`;
  }

  /* ---------- Form 1: Tiket Kunjungan ---------- */

  function updateKunjunganCalculations() {
    const tanggalEl = document.getElementById('kjn-tanggal');
    const idEl = document.getElementById('kjn-id');
    const jumlahEl = document.getElementById('kjn-jumlah-orang');
    const tarifEl = document.getElementById('kjn-tarif-satuan');
    const totalEl = document.getElementById('kjn-total');
    const formattedEl = document.getElementById('kjn-total-formatted');

    const tarif = DW.getTarifById('TRF-01').tarif_idr;
    const jumlah = Math.max(0, parseInt(jumlahEl.value, 10) || 0);
    const total = jumlah * tarif;

    tarifEl.value = tarif;
    totalEl.value = total;
    formattedEl.textContent = DW.formatIDR(total);

    const existing = getKunjunganList();
    idEl.value = DW.generateTransactionId('KJN', tanggalEl.value || DW.getTodayLocalISO(), existing, 'id_kunjungan');

    updateJSONPreview();
  }

  function initFormKunjungan() {
    const form = document.getElementById('form-kunjungan');
    const tanggalEl = document.getElementById('kjn-tanggal');
    const waktuEl = document.getElementById('kjn-waktu');
    const tipeHariEl = document.getElementById('kjn-tipe-hari');
    const jumlahEl = document.getElementById('kjn-jumlah-orang');
    const btnNow = document.getElementById('btn-set-now');

    const setDefaults = () => {
      const today = DW.getTodayLocalISO();
      tanggalEl.value = today;
      tanggalEl.max = today;
      waktuEl.value = DW.getCurrentTimeHMS();
      tipeHariEl.value = DW.detectTipeHari(today);
      jumlahEl.value = 1;
      showFormErrors('error-kunjungan', []);
      updateKunjunganCalculations();
    };

    setDefaults();

    tanggalEl.addEventListener('change', () => {
      if (tanggalEl.value) {
        tipeHariEl.value = DW.detectTipeHari(tanggalEl.value);
      }
      updateKunjunganCalculations();
    });

    waktuEl.addEventListener('change', updateJSONPreview);
    tipeHariEl.addEventListener('change', updateJSONPreview);
    jumlahEl.addEventListener('input', updateKunjunganCalculations);

    if (btnNow) {
      btnNow.addEventListener('click', () => {
        waktuEl.value = DW.getCurrentTimeHMS();
        updateJSONPreview();
      });
    }

    form.addEventListener('reset', () => {
      setTimeout(setDefaults, 0);
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const tanggal = tanggalEl.value.trim();
      const waktu = DW.normalizeTimeHMS(waktuEl.value);
      const idTarif = 'TRF-01';
      const tipeHari = tipeHariEl.value;
      const jumlahRaw = Number(jumlahEl.value);
      const today = DW.getTodayLocalISO();
      const errors = [];

      if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
        errors.push({ field: 'tanggal_kunjungan', detail: 'Wajib diisi dengan format YYYY-MM-DD.' });
      } else if (tanggal > today) {
        errors.push({ field: 'tanggal_kunjungan', detail: `Tidak boleh tanggal masa depan (maksimal ${today}).` });
      }

      if (!DW.isValidTimeHMS(waktu)) {
        errors.push({ field: 'waktu_masuk', detail: 'Wajib diisi dengan format jam 24-jam valid (HH:MM:SS).' });
      }

      if (!DW.ENUMS.TIPE_HARI.includes(tipeHari)) {
        errors.push({ field: 'tipe_hari', detail: 'Nilai harus salah satu dari: weekday, weekend_libur.' });
      }

      if (!Number.isInteger(jumlahRaw) || jumlahRaw < 1) {
        errors.push({ field: 'jumlah_orang', detail: 'Wajib bilangan bulat positif (>= 1).' });
      }

      if (errors.length > 0) {
        showFormErrors('error-kunjungan', errors);
        return;
      }

      showFormErrors('error-kunjungan', []);

      const requestPayload = {
        tanggal_kunjungan: tanggal,
        waktu_masuk: waktu,
        id_tarif: idTarif,
        jumlah_orang: jumlahRaw,
        tipe_hari: tipeHari,
      };

      const tarifSatuan = DW.getTarifById(idTarif).tarif_idr;
      const existing = getKunjunganList();
      const record = {
        id_kunjungan: DW.generateTransactionId('KJN', tanggal, existing, 'id_kunjungan'),
        ...requestPayload,
        tarif_satuan_idr: tarifSatuan,
        total_tiket_idr: jumlahRaw * tarifSatuan,
      };

      if (DW.API_CONFIG.USE_LIVE_API) {
        const ok = await postToBackend(DW.API_CONFIG.ENDPOINTS.KUNJUNGAN, requestPayload, 'error-kunjungan');
        if (!ok) return;
      }

      existing.unshift(record);
      DW.saveRecords(DW.STORAGE_KEYS.KUNJUNGAN, existing);
      setDefaults();
      refreshAllUI();
      showToast(`Transaksi kunjungan ${record.id_kunjungan} berhasil dicatat (${DW.formatIDR(record.total_tiket_idr)}).`);
    });
  }

  /* ---------- Form 2: Parkir Kendaraan ---------- */

  function populateKunjunganDropdown() {
    const select = document.getElementById('prk-id-kunjungan');
    if (!select) return;
    const currentValue = select.value;
    const kunjunganList = getKunjunganList();

    select.innerHTML =
      `<option value="">-- Tidak terhubung (null) --</option>` +
      kunjunganList
        .map(
          (k) =>
            `<option value="${k.id_kunjungan}">${k.id_kunjungan} (${k.tanggal_kunjungan} • ${k.jumlah_orang} org)</option>`
        )
        .join('');

    if (currentValue && kunjunganList.some((k) => k.id_kunjungan === currentValue)) {
      select.value = currentValue;
    }
  }

  function updateParkirCalculations() {
    const tanggalEl = document.getElementById('prk-tanggal');
    const idEl = document.getElementById('prk-id');
    const jumlahEl = document.getElementById('prk-jumlah-unit');
    const tarifEl = document.getElementById('prk-tarif-satuan');
    const totalEl = document.getElementById('prk-total');
    const formattedEl = document.getElementById('prk-total-formatted');

    const tarif = DW.getTarifById('TRF-02').tarif_idr;
    const jumlah = Math.max(0, parseInt(jumlahEl.value, 10) || 0);
    const total = jumlah * tarif;

    tarifEl.value = tarif;
    totalEl.value = total;
    formattedEl.textContent = DW.formatIDR(total);

    const existing = getParkirList();
    idEl.value = DW.generateTransactionId('PRK', tanggalEl.value || DW.getTodayLocalISO(), existing, 'id_parkir');

    updateJSONPreview();
  }

  function initFormParkir() {
    const form = document.getElementById('form-parkir');
    const tanggalEl = document.getElementById('prk-tanggal');
    const idKunjunganEl = document.getElementById('prk-id-kunjungan');
    const jumlahEl = document.getElementById('prk-jumlah-unit');
    const jenisRadios = form.querySelectorAll('input[name="jenis_kendaraan"]');

    const setDefaults = () => {
      tanggalEl.value = DW.getTodayLocalISO();
      idKunjunganEl.value = '';
      jumlahEl.value = 1;
      const motorRadio = form.querySelector('input[name="jenis_kendaraan"][value="motor"]');
      if (motorRadio) motorRadio.checked = true;
      showFormErrors('error-parkir', []);
      updateParkirCalculations();
    };

    populateKunjunganDropdown();
    setDefaults();

    tanggalEl.addEventListener('change', updateParkirCalculations);
    idKunjunganEl.addEventListener('change', updateJSONPreview);
    jumlahEl.addEventListener('input', updateParkirCalculations);
    jenisRadios.forEach((r) => r.addEventListener('change', updateJSONPreview));

    form.addEventListener('reset', () => {
      setTimeout(setDefaults, 0);
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const tanggal = tanggalEl.value.trim();
      const idKunjungan = idKunjunganEl.value.trim() || null;
      const idTarif = 'TRF-02';
      const checkedJenis = form.querySelector('input[name="jenis_kendaraan"]:checked');
      const jenisKendaraan = checkedJenis ? checkedJenis.value : '';
      const jumlahRaw = Number(jumlahEl.value);
      const errors = [];

      if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
        errors.push({ field: 'tanggal_parkir', detail: 'Wajib diisi dengan format YYYY-MM-DD.' });
      }

      if (!DW.ENUMS.JENIS_KENDARAAN.includes(jenisKendaraan)) {
        errors.push({ field: 'jenis_kendaraan', detail: 'Nilai harus salah satu dari: motor, mobil.' });
      }

      if (!Number.isInteger(jumlahRaw) || jumlahRaw < 1) {
        errors.push({ field: 'jumlah_unit_kendaraan', detail: 'Wajib bilangan bulat positif (>= 1).' });
      }

      if (errors.length > 0) {
        showFormErrors('error-parkir', errors);
        return;
      }

      showFormErrors('error-parkir', []);

      const requestPayload = {
        id_kunjungan: idKunjungan,
        tanggal_parkir: tanggal,
        id_tarif: idTarif,
        jenis_kendaraan: jenisKendaraan,
        jumlah_unit_kendaraan: jumlahRaw,
      };

      const tarifSatuan = DW.getTarifById(idTarif).tarif_idr;
      const existing = getParkirList();
      const record = {
        id_parkir: DW.generateTransactionId('PRK', tanggal, existing, 'id_parkir'),
        ...requestPayload,
        tarif_satuan_idr: tarifSatuan,
        total_parkir_idr: jumlahRaw * tarifSatuan,
      };

      if (DW.API_CONFIG.USE_LIVE_API) {
        const ok = await postToBackend(DW.API_CONFIG.ENDPOINTS.PARKIR, requestPayload, 'error-parkir');
        if (!ok) return;
      }

      existing.unshift(record);
      DW.saveRecords(DW.STORAGE_KEYS.PARKIR, existing);
      setDefaults();
      refreshAllUI();
      showToast(`Transaksi parkir ${record.id_parkir} berhasil dicatat (${DW.formatIDR(record.total_parkir_idr)}).`);
    });
  }

  /* ---------- Form 3: Sewa Rumah Camping ---------- */

  function populateCampingUnitDropdown() {
    const select = document.getElementById('cmp-unit');
    const checkinEl = document.getElementById('cmp-checkin');
    const checkoutEl = document.getElementById('cmp-checkout');
    if (!select) return;

    const prevValue = select.value;
    const checkin = checkinEl.value;
    const checkout = checkoutEl.value;
    const bookings = getCampingList();

    select.innerHTML = DW.MASTER_UNIT_CAMPING.filter((u) => u.status_unit === 'tersedia')
      .map((unit) => {
        const tarif = DW.getTarifById(unit.id_tarif);
        const conflict = DW.findCampingConflict(unit.id_unit, checkin, checkout, bookings);
        const conflictLabel = conflict
          ? ` — [TERISI: ${conflict.tanggal_checkin} s.d. ${conflict.tanggal_checkout} (${conflict.status_sewa})]`
          : ' — [Tersedia]';
        return `<option value="${unit.id_unit}">${unit.nama_unit} (${unit.kode_unit} • ${unit.kapasitas_orang} org • ${DW.formatIDR(tarif.tarif_idr)}/mlm)${conflictLabel}</option>`;
      })
      .join('');

    if (prevValue && DW.MASTER_UNIT_CAMPING.some((u) => u.id_unit === prevValue)) {
      select.value = prevValue;
    }
  }

  function updateCampingCalculations() {
    const idEl = document.getElementById('cmp-id');
    const unitEl = document.getElementById('cmp-unit');
    const checkinEl = document.getElementById('cmp-checkin');
    const checkoutEl = document.getElementById('cmp-checkout');
    const malamEl = document.getElementById('cmp-malam');
    const idTarifEl = document.getElementById('cmp-tarif-id');
    const tarifMalamEl = document.getElementById('cmp-tarif-malam');
    const totalEl = document.getElementById('cmp-total');
    const formattedEl = document.getElementById('cmp-total-formatted');
    const statusEl = document.getElementById('cmp-status');
    const conflictBanner = document.getElementById('conflict-banner-camping');

    const unit = DW.getUnitById(unitEl.value) || DW.MASTER_UNIT_CAMPING[0];
    const tarif = DW.getTarifById(unit.id_tarif);
    const nights = DW.diffDaysISO(checkinEl.value, checkoutEl.value);
    const validNights = nights > 0 ? nights : 0;
    const total = validNights * tarif.tarif_idr;

    idTarifEl.value = tarif.id_tarif;
    tarifMalamEl.value = tarif.tarif_idr;
    malamEl.value = validNights;
    totalEl.value = total;
    formattedEl.textContent = validNights > 0 ? DW.formatIDR(total) : 'Rp 0 (Cek tanggal)';

    const existing = getCampingList();
    idEl.value = DW.generateTransactionId(
      'CMP',
      checkinEl.value || DW.getTodayLocalISO(),
      existing,
      'id_sewa_camping'
    );

    // Real-time double booking check (status 'batal' tidak mengunci unit)
    const statusVal = statusEl.value;
    const conflict =
      validNights >= 1 && statusVal !== 'batal'
        ? DW.findCampingConflict(unit.id_unit, checkinEl.value, checkoutEl.value, existing)
        : null;

    if (conflict) {
      conflictBanner.innerHTML = `
        <strong>Peringatan Double Booking (409 Conflict):</strong> Unit <code class="font-mono-code font-bold">${unit.id_unit}</code> (${unit.nama_unit}) sudah memiliki reservasi aktif <strong>${conflict.id_sewa_camping}</strong> (${conflict.tanggal_checkin} s.d. ${conflict.tanggal_checkout}, status: <code class="font-mono-code">${conflict.status_sewa}</code>). Pilih unit lain atau ubah tanggal.
      `;
      conflictBanner.classList.remove('hidden');
    } else {
      conflictBanner.classList.add('hidden');
      conflictBanner.innerHTML = '';
    }

    updateJSONPreview();
  }

  function initFormCamping() {
    const form = document.getElementById('form-camping');
    const unitEl = document.getElementById('cmp-unit');
    const checkinEl = document.getElementById('cmp-checkin');
    const checkoutEl = document.getElementById('cmp-checkout');
    const statusEl = document.getElementById('cmp-status');

    const setDefaults = () => {
      const today = DW.getTodayLocalISO();
      checkinEl.value = today;
      checkoutEl.value = DW.addDaysISO(today, 1);
      statusEl.value = 'booked';
      populateCampingUnitDropdown();
      showFormErrors('error-camping', []);
      updateCampingCalculations();
    };

    setDefaults();

    checkinEl.addEventListener('change', () => {
      if (checkinEl.value && checkoutEl.value <= checkinEl.value) {
        checkoutEl.value = DW.addDaysISO(checkinEl.value, 1);
      }
      populateCampingUnitDropdown();
      updateCampingCalculations();
    });

    checkoutEl.addEventListener('change', () => {
      populateCampingUnitDropdown();
      updateCampingCalculations();
    });

    unitEl.addEventListener('change', updateCampingCalculations);
    statusEl.addEventListener('change', updateCampingCalculations);

    form.addEventListener('reset', () => {
      setTimeout(setDefaults, 0);
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const idUnit = unitEl.value;
      const unit = DW.getUnitById(idUnit);
      const checkin = checkinEl.value.trim();
      const checkout = checkoutEl.value.trim();
      const statusSewa = statusEl.value;
      const nights = DW.diffDaysISO(checkin, checkout);
      const errors = [];

      if (!unit) {
        errors.push({ field: 'id_unit', detail: 'Pilih unit rumah camping yang valid.' });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(checkin)) {
        errors.push({ field: 'tanggal_checkin', detail: 'Wajib diisi dengan format YYYY-MM-DD.' });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(checkout)) {
        errors.push({ field: 'tanggal_checkout', detail: 'Wajib diisi dengan format YYYY-MM-DD.' });
      } else if (nights < 1) {
        errors.push({
          field: 'tanggal_checkout',
          detail: 'tanggal_checkout harus lebih besar dari tanggal_checkin (minimal 1 malam).',
        });
      }
      if (!DW.ENUMS.STATUS_SEWA.includes(statusSewa)) {
        errors.push({ field: 'status_sewa', detail: 'Nilai harus salah satu dari: booked, checkin, selesai, batal.' });
      }

      const existing = getCampingList();
      if (unit && nights >= 1 && statusSewa !== 'batal') {
        const conflict = DW.findCampingConflict(idUnit, checkin, checkout, existing);
        if (conflict) {
          errors.push({
            field: 'id_unit',
            detail: `Double booking terdeteksi! Unit ${idUnit} sudah terisi oleh ${conflict.id_sewa_camping} (${conflict.tanggal_checkin} s.d. ${conflict.tanggal_checkout}, status: ${conflict.status_sewa}).`,
          });
        }
      }

      if (errors.length > 0) {
        showFormErrors('error-camping', errors);
        return;
      }

      showFormErrors('error-camping', []);

      const idTarif = unit.id_tarif;
      const tarifMalam = DW.getTarifById(idTarif).tarif_idr;

      const requestPayload = {
        id_unit: idUnit,
        id_tarif: idTarif,
        tanggal_checkin: checkin,
        tanggal_checkout: checkout,
        status_sewa: statusSewa,
      };

      const record = {
        id_sewa_camping: DW.generateTransactionId('CMP', checkin, existing, 'id_sewa_camping'),
        ...requestPayload,
        jumlah_malam: nights,
        tarif_malam_idr: tarifMalam,
        total_sewa_idr: nights * tarifMalam,
      };

      if (DW.API_CONFIG.USE_LIVE_API) {
        const ok = await postToBackend(DW.API_CONFIG.ENDPOINTS.SEWA_CAMPING, requestPayload, 'error-camping');
        if (!ok) return;
      }

      existing.unshift(record);
      DW.saveRecords(DW.STORAGE_KEYS.SEWA_CAMPING, existing);
      setDefaults();
      refreshAllUI();
      showToast(`Reservasi ${record.id_sewa_camping} (${unit.nama_unit}) berhasil disimpan.`);
    });
  }

  /* ---------- Optional Live Backend POST Helper ---------- */

  async function postToBackend(endpoint, payload, errorContainerId) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        const errList = Array.isArray(json.errors)
          ? json.errors
          : [{ field: 'api', detail: json.message || 'Gagal menyimpan data ke server.' }];
        showFormErrors(errorContainerId, errList);
        return false;
      }
      return true;
    } catch {
      showFormErrors(errorContainerId, [{ field: 'network', detail: 'Tidak dapat terhubung ke REST API Backend.' }]);
      return false;
    }
  }

  /* ---------- Live JSON Request Preview ---------- */

  function updateJSONPreview() {
    const preEl = document.getElementById('json-payload-preview');
    const badgeEl = document.getElementById('json-endpoint-badge');
    if (!preEl || !badgeEl) return;

    let endpoint = 'POST /api/v1/transaksi/kunjungan';
    let payload = {};

    if (activeFormTab === 'kunjungan') {
      endpoint = 'POST /api/v1/transaksi/kunjungan';
      payload = {
        tanggal_kunjungan: document.getElementById('kjn-tanggal')?.value || '',
        waktu_masuk: DW.normalizeTimeHMS(document.getElementById('kjn-waktu')?.value || ''),
        id_tarif: document.getElementById('kjn-tarif-id')?.value || 'TRF-01',
        jumlah_orang: parseInt(document.getElementById('kjn-jumlah-orang')?.value, 10) || 0,
        tipe_hari: document.getElementById('kjn-tipe-hari')?.value || 'weekday',
      };
    } else if (activeFormTab === 'parkir') {
      endpoint = 'POST /api/v1/transaksi/parkir';
      const checkedJenis = document.querySelector('#form-parkir input[name="jenis_kendaraan"]:checked');
      const idKunjungan = document.getElementById('prk-id-kunjungan')?.value || '';
      payload = {
        id_kunjungan: idKunjungan || null,
        tanggal_parkir: document.getElementById('prk-tanggal')?.value || '',
        id_tarif: document.getElementById('prk-tarif-id')?.value || 'TRF-02',
        jenis_kendaraan: checkedJenis ? checkedJenis.value : 'motor',
        jumlah_unit_kendaraan: parseInt(document.getElementById('prk-jumlah-unit')?.value, 10) || 0,
      };
    } else if (activeFormTab === 'camping') {
      endpoint = 'POST /api/v1/transaksi/sewa-camping';
      payload = {
        id_unit: document.getElementById('cmp-unit')?.value || 'UNT-K01',
        id_tarif: document.getElementById('cmp-tarif-id')?.value || 'TRF-03',
        tanggal_checkin: document.getElementById('cmp-checkin')?.value || '',
        tanggal_checkout: document.getElementById('cmp-checkout')?.value || '',
        status_sewa: document.getElementById('cmp-status')?.value || 'booked',
      };
    }

    badgeEl.textContent = endpoint;
    preEl.textContent = JSON.stringify(payload, null, 2);
  }

  /* ---------- History Table (Hanya Transaksi Harian Baru) ---------- */

  function renderHistoryTable() {
    const thead = document.getElementById('history-thead');
    const tbody = document.getElementById('history-tbody');
    if (!thead || !tbody) return;

    if (activeHistoryTab === 'kunjungan') {
      const rows = getKunjunganList();
      thead.innerHTML = `
        <tr>
          <th class="px-5 py-3">ID Kunjungan</th>
          <th class="px-5 py-3">Tanggal &amp; Jam</th>
          <th class="px-5 py-3">Tipe Hari</th>
          <th class="px-5 py-3 text-right">Pengunjung</th>
          <th class="px-5 py-3 text-right">Total Tiket</th>
        </tr>
      `;
      if (rows.length === 0) {
        tbody.innerHTML = emptyRowHTML(5, 'Belum ada transaksi tiket kunjungan harian baru yang dicatat.');
        return;
      }
      tbody.innerHTML = rows
        .map(
          (r) => `
          <tr class="hover:bg-slate-50/80 transition-colors">
            <td class="px-5 py-3.5 font-mono-code font-semibold text-brand-900">${r.id_kunjungan}</td>
            <td class="px-5 py-3.5">${r.tanggal_kunjungan} <span class="font-mono-code text-slate-400 ml-1">${r.waktu_masuk}</span></td>
            <td class="px-5 py-3.5">
              <span class="px-2 py-0.5 rounded-md text-[11px] font-mono-code font-semibold ${
                r.tipe_hari === 'weekend_libur' ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-700'
              }">${r.tipe_hari}</span>
            </td>
            <td class="px-5 py-3.5 text-right font-semibold">${r.jumlah_orang} orang</td>
            <td class="px-5 py-3.5 text-right font-bold text-slate-900">${DW.formatIDR(r.total_tiket_idr)}</td>
          </tr>
        `
        )
        .join('');
    } else if (activeHistoryTab === 'parkir') {
      const rows = getParkirList();
      thead.innerHTML = `
        <tr>
          <th class="px-5 py-3">ID Parkir</th>
          <th class="px-5 py-3">Tanggal</th>
          <th class="px-5 py-3">ID Kunjungan</th>
          <th class="px-5 py-3">Jenis</th>
          <th class="px-5 py-3 text-right">Unit</th>
          <th class="px-5 py-3 text-right">Total Parkir</th>
        </tr>
      `;
      if (rows.length === 0) {
        tbody.innerHTML = emptyRowHTML(6, 'Belum ada transaksi parkir kendaraan baru yang dicatat.');
        return;
      }
      tbody.innerHTML = rows
        .map(
          (r) => `
          <tr class="hover:bg-slate-50/80 transition-colors">
            <td class="px-5 py-3.5 font-mono-code font-semibold text-sky-900">${r.id_parkir}</td>
            <td class="px-5 py-3.5">${r.tanggal_parkir}</td>
            <td class="px-5 py-3.5 font-mono-code text-slate-500">${r.id_kunjungan || 'null'}</td>
            <td class="px-5 py-3.5">
              <span class="px-2 py-0.5 rounded-md text-[11px] font-mono-code font-semibold bg-sky-50 text-sky-800 border border-sky-200">${r.jenis_kendaraan}</span>
            </td>
            <td class="px-5 py-3.5 text-right font-semibold">${r.jumlah_unit_kendaraan} unit</td>
            <td class="px-5 py-3.5 text-right font-bold text-slate-900">${DW.formatIDR(r.total_parkir_idr)}</td>
          </tr>
        `
        )
        .join('');
    } else if (activeHistoryTab === 'camping') {
      const rows = getCampingList();
      thead.innerHTML = `
        <tr>
          <th class="px-5 py-3">ID Reservasi</th>
          <th class="px-5 py-3">Unit</th>
          <th class="px-5 py-3">Check-in &rarr; Check-out</th>
          <th class="px-5 py-3 text-right">Malam</th>
          <th class="px-5 py-3 text-right">Total Sewa</th>
          <th class="px-5 py-3">Status Sewa</th>
        </tr>
      `;
      if (rows.length === 0) {
        tbody.innerHTML = emptyRowHTML(6, 'Belum ada reservasi sewa rumah camping yang dicatat.');
        return;
      }
      tbody.innerHTML = rows
        .map((r) => {
          const unit = DW.getUnitById(r.id_unit);
          return `
            <tr class="hover:bg-slate-50/80 transition-colors">
              <td class="px-5 py-3.5 font-mono-code font-semibold text-amber-900">${r.id_sewa_camping}</td>
              <td class="px-5 py-3.5">
                <span class="font-semibold text-slate-800">${unit ? unit.nama_unit : r.id_unit}</span>
                <span class="block text-[10px] font-mono-code text-slate-400">${r.id_unit} • ${r.id_tarif}</span>
              </td>
              <td class="px-5 py-3.5 font-mono-code text-xs">${r.tanggal_checkin} &rarr; ${r.tanggal_checkout}</td>
              <td class="px-5 py-3.5 text-right font-semibold">${r.jumlah_malam} malam</td>
              <td class="px-5 py-3.5 text-right font-bold text-slate-900">${DW.formatIDR(r.total_sewa_idr)}</td>
              <td class="px-5 py-3.5">
                <select
                  data-camping-status-id="${r.id_sewa_camping}"
                  aria-label="Ubah status sewa ${r.id_sewa_camping}"
                  class="camping-status-inline font-mono-code text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-300 bg-white"
                >
                  ${DW.ENUMS.STATUS_SEWA.map(
                    (st) => `<option value="${st}" ${r.status_sewa === st ? 'selected' : ''}>${st}</option>`
                  ).join('')}
                </select>
              </td>
            </tr>
          `;
        })
        .join('');

      // Attach inline status update handlers with double-booking check on reactivation
      tbody.querySelectorAll('.camping-status-inline').forEach((sel) => {
        sel.addEventListener('change', () => {
          const id = sel.dataset.campingStatusId;
          const nextStatus = sel.value;
          const list = getCampingList();
          const idx = list.findIndex((item) => item.id_sewa_camping === id);
          if (idx === -1) return;

          const current = list[idx];
          if (nextStatus !== 'batal') {
            const conflict = DW.findCampingConflict(
              current.id_unit,
              current.tanggal_checkin,
              current.tanggal_checkout,
              list,
              current.id_sewa_camping
            );
            if (conflict) {
              sel.value = current.status_sewa;
              showToast(
                `Gagal mengubah status ke "${nextStatus}": bentrok dengan ${conflict.id_sewa_camping}.`,
                'error'
              );
              return;
            }
          }

          list[idx].status_sewa = nextStatus;
          DW.saveRecords(DW.STORAGE_KEYS.SEWA_CAMPING, list);
          refreshAllUI();
          showToast(`Status ${id} diperbarui menjadi "${nextStatus}".`);
        });
      });
    }
  }

  function emptyRowHTML(colspan, message) {
    return `
      <tr>
        <td colspan="${colspan}" class="px-5 py-10 text-center text-xs text-slate-400">
          ${message}
        </td>
      </tr>
    `;
  }

  /* ---------- Tabs Initialization ---------- */

  function initTabs() {
    const formTabBtns = document.querySelectorAll('.form-tab-btn');
    const panels = {
      kunjungan: document.getElementById('panel-kunjungan'),
      parkir: document.getElementById('panel-parkir'),
      camping: document.getElementById('panel-camping'),
    };

    formTabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFormTab = btn.dataset.tab;
        formTabBtns.forEach((b) => {
          const active = b === btn;
          b.setAttribute('aria-selected', String(active));
          b.classList.toggle('bg-white', active);
          b.classList.toggle('border-brand-700', active);
          b.classList.toggle('text-brand-800', active);
          b.classList.toggle('font-bold', active);
          b.classList.toggle('border-transparent', !active);
          b.classList.toggle('text-slate-600', !active);
          b.classList.toggle('font-semibold', !active);
        });
        Object.entries(panels).forEach(([key, panel]) => {
          if (panel) panel.classList.toggle('hidden', key !== activeFormTab);
        });
        updateJSONPreview();
      });
    });

    const historyTabBtns = document.querySelectorAll('.history-tab-btn');
    historyTabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeHistoryTab = btn.dataset.historyTab;
        historyTabBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('bg-white', active);
          b.classList.toggle('text-brand-900', active);
          b.classList.toggle('shadow-sm', active);
          b.classList.toggle('font-bold', active);
          b.classList.toggle('text-slate-600', !active);
          b.classList.toggle('font-semibold', !active);
        });
        renderHistoryTable();
      });
    });
  }

  function refreshAllUI() {
    renderSummaryCards();
    renderMiniUnitList();
    populateKunjunganDropdown();
    populateCampingUnitDropdown();
    updateKunjunganCalculations();
    updateParkirCalculations();
    updateCampingCalculations();
    renderHistoryTable();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initSessionHeader();
    initTabs();
    initFormKunjungan();
    initFormParkir();
    initFormCamping();
    refreshAllUI();
  });
})();
