/**
 * DesaWise / Puncak Ratu — Dashboard Operasional Admin (dashboard.html)
 * Terhubung penuh ke MySQL lokal db_desawise via api/dashboard-data.php, api/sewa-camping.php,
 * api/kunjungan.php, api/parkir.php, dan api/master.php.
 */

(function () {
  'use strict';

  const App = window.DesaWiseApp;
  if (!App) return;

  let dashboardData = null;
  let kunjunganList = [];
  let parkirList = [];
  let campingList = [];
  let activeHistoryTab = 'kunjungan';
  let toastTimer = null;

  function showToast(message, variant = 'success') {
    const el = document.getElementById('dashboard-toast');
    if (!el) return;
    clearTimeout(toastTimer);
    el.textContent = message;
    el.className =
      'fixed bottom-5 right-5 z-50 max-w-md rounded-2xl px-4 py-3.5 shadow-2xl border text-xs sm:text-sm font-semibold animate-fade-in';
    if (variant === 'error') {
      el.classList.add('bg-rose-600', 'text-white', 'border-rose-700');
    } else {
      el.classList.add('bg-[#0F2316]', 'text-emerald-200', 'border-emerald-700');
    }
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3800);
  }

  function showFormErrors(containerId, message, errors = []) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!message && errors.length === 0) {
      el.classList.add('hidden');
      el.innerHTML = '';
      return;
    }
    const listHtml = errors.length
      ? `<ul class="list-disc pl-4 mt-1 space-y-0.5">${errors
          .map((e) => `<li><code class="font-mono-code font-semibold">${App.escapeHtml(e.field)}</code>: ${App.escapeHtml(e.detail)}</li>`)
          .join('')}</ul>`
      : '';
    el.innerHTML = `<p class="font-bold">${App.escapeHtml(message || 'Validasi gagal:')}</p>${listHtml}`;
    el.classList.remove('hidden');
  }

  function openKtpLightbox(src, title, meta) {
    const modal = document.getElementById('ktp-lightbox-modal');
    if (!modal) return;
    document.getElementById('ktp-lightbox-img').src = src;
    document.getElementById('ktp-lightbox-title').textContent = `KTP / KTM — ${title}`;
    document.getElementById('ktp-lightbox-meta').textContent = meta;
    document.getElementById('ktp-lightbox-open').href = src;
    modal.classList.remove('hidden');
  }

  /* ---------- Load Live Data from MySQL via api/dashboard-data.php ---------- */

  async function loadAllDashboardData() {
    const res = await App.apiRequest('api/dashboard-data.php');
    dashboardData = res.data;
    kunjunganList = dashboardData.kunjungan || [];
    parkirList = dashboardData.parkir || [];
    campingList = dashboardData.sewa_camping || [];

    renderSummary();
    renderIncomingCampingTable();
    renderMiniUnits();
    renderMasterManagementTables();
    syncDynamicTarifInputs();
    populateKunjunganDropdown();
    populateAdminCampingUnits();
    renderHistoryTable();
  }

  function getTarifById(idTarif, fallback) {
    const found = (dashboardData?.master_tarif_layanan || []).find((t) => t.id_tarif === idTarif);
    return found ? Number(found.tarif_idr) : fallback;
  }

  function syncDynamicTarifInputs() {
    const tTiket = getTarifById('TRF-01', 10000);
    const tParkir = getTarifById('TRF-02', 5000);

    const kjnSatuan = document.getElementById('kjn-tarif-satuan');
    const badgeKjn = document.getElementById('badge-kjn-tarif');
    if (kjnSatuan) kjnSatuan.value = tTiket;
    if (badgeKjn) badgeKjn.textContent = `TRF-01 • ${App.formatIDR(tTiket)}/org`;
    const kjnOrg = Math.max(0, parseInt(document.getElementById('kjn-jumlah-orang')?.value, 10) || 0);
    if (document.getElementById('kjn-total')) document.getElementById('kjn-total').value = kjnOrg * tTiket;
    if (document.getElementById('kjn-total-formatted')) document.getElementById('kjn-total-formatted').textContent = App.formatIDR(kjnOrg * tTiket);

    const prkSatuan = document.getElementById('prk-tarif-satuan');
    const badgePrk = document.getElementById('badge-prk-tarif');
    if (prkSatuan) prkSatuan.value = tParkir;
    if (badgePrk) badgePrk.textContent = `TRF-02 • ${App.formatIDR(tParkir)}/unit`;
    const prkUnit = Math.max(0, parseInt(document.getElementById('prk-jumlah-unit')?.value, 10) || 0);
    if (document.getElementById('prk-total')) document.getElementById('prk-total').value = prkUnit * tParkir;
    if (document.getElementById('prk-total-formatted')) document.getElementById('prk-total-formatted').textContent = App.formatIDR(prkUnit * tParkir);
  }

  /* ---------- Render Summary Cards ---------- */

  function renderSummary() {
    const s = dashboardData?.summary || {};
    const baseline = dashboardData?.rekap_baseline;

    const todayLabel = document.getElementById('today-label');
    if (todayLabel && dashboardData?.server_date) {
      todayLabel.textContent = `Tanggal Server: ${App.formatDateIndo(dashboardData.server_date)}`;
    }

    if (baseline) {
      document.getElementById('stat-baseline-pengunjung').textContent = App.formatNumber(baseline.jumlah_kunjungan);
      document.getElementById('stat-baseline-meta').textContent = `Rekap Historis (${baseline.periode_mulai} s.d. ${baseline.periode_selesai})`;
    }

    document.getElementById('stat-new-pengunjung').textContent = App.formatNumber(s.total_pengunjung_tiket || 0);
    document.getElementById('stat-new-kunjungan-count').textContent =
      `${App.formatNumber(s.total_transaksi_kunjungan || 0)} tiket • ${App.formatNumber(s.total_akun_pengunjung || 0)} akun terdaftar`;

    document.getElementById('stat-new-kendaraan').textContent = App.formatNumber(s.total_kendaraan || 0);
    document.getElementById('stat-new-kendaraan-detail').textContent =
      `${App.formatNumber(s.total_motor || 0)} motor • ${App.formatNumber(s.total_mobil || 0)} mobil`;

    document.getElementById('stat-new-camping').textContent = App.formatNumber(s.total_reservasi_camping_aktif || 0);
    document.getElementById('stat-new-camping-detail').textContent =
      `${App.formatNumber(s.total_reservasi_camping_aktif || 0)} aktif dari ${App.formatNumber(s.total_reservasi_camping_semua || 0)} pesanan`;

    document.getElementById('stat-new-pendapatan').textContent = App.formatIDR(s.total_pendapatan_idr || 0);

    document.getElementById('count-tab-kunjungan').textContent = kunjunganList.length;
    document.getElementById('count-tab-parkir').textContent = parkirList.length;
    document.getElementById('count-tab-camping').textContent = campingList.length;
    const tabBadge = document.getElementById('badge-tab-camping');
    if (tabBadge) tabBadge.textContent = campingList.length;
  }

  /* ---------- Reusable Camping Row Builder + Handlers ---------- */

  const STATUS_STYLE = {
    booked: 'border-amber-300 bg-amber-50 text-amber-900',
    checkin: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    selesai: 'border-sky-300 bg-sky-50 text-sky-900',
    batal: 'border-rose-300 bg-rose-50 text-rose-800',
  };

  function buildCampingRowsHtml(rows) {
    if (rows.length === 0) {
      return `<tr><td colspan="5" class="px-4 py-8 text-center text-xs text-slate-400">Belum ada pesanan camping pada filter ini.</td></tr>`;
    }

    return rows
      .map((r) => {
        const waDigits = String(r.no_whatsapp || '').replace(/[^0-9]/g, '');
        const waLink = waDigits
          ? `<a href="https://wa.me/${waDigits.replace(/^0/, '62')}" target="_blank" rel="noopener" class="text-[#2E6F40] font-mono-code text-[11px] hover:underline">${App.escapeHtml(r.no_whatsapp)}</a>`
          : '<span class="text-slate-400 text-[11px]">Walk-in / -</span>';

        const ktpCell = r.foto_ktp
          ? `<button type="button" data-ktp-src="${App.escapeHtml(r.foto_ktp)}" data-ktp-title="${App.escapeHtml(r.nama_pemesan || r.id_sewa_camping)}" data-ktp-meta="${App.escapeHtml(r.id_sewa_camping)} • ${App.escapeHtml(r.nama_unit || r.id_unit)}" class="btn-ktp-preview inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold text-[#1F542E] transition-colors">
               <img src="${App.escapeHtml(r.foto_ktp)}" alt="KTP" class="w-7 h-5 rounded object-cover border border-emerald-300" />
               <span>Lihat KTP</span>
             </button>`
          : `<span class="text-[11px] text-slate-400">Tidak ada</span>`;

        return `
          <tr class="hover:bg-slate-50/80 transition-colors">
            <td class="px-3.5 py-3">
              <p class="font-bold text-slate-800">${App.escapeHtml(r.nama_pemesan || 'Walk-in Loket')}</p>
              <div class="mt-0.5 flex flex-wrap items-center gap-1.5">
                ${waLink}
                ${r.jumlah_orang ? `<span class="text-[10px] text-slate-500">&bull; ${r.jumlah_orang} org</span>` : ''}
              </div>
              <p class="font-mono-code text-[10px] text-slate-400 mt-0.5">${App.escapeHtml(r.id_sewa_camping)}</p>
            </td>
            <td class="px-3.5 py-3">
              <p class="font-semibold text-slate-800">${App.escapeHtml(r.nama_unit || r.id_unit)}</p>
              <p class="font-mono-code text-[11px] text-slate-600 mt-0.5">${App.escapeHtml(r.tanggal_checkin)} &rarr; ${App.escapeHtml(r.tanggal_checkout)}</p>
              <p class="text-[10px] text-slate-400">${r.jumlah_malam} malam</p>
            </td>
            <td class="px-3.5 py-3 text-right font-extrabold text-slate-900 whitespace-nowrap">
              ${App.formatIDR(r.total_sewa_idr)}
            </td>
            <td class="px-3.5 py-3 text-center">
              ${ktpCell}
            </td>
            <td class="px-3.5 py-3">
              <select
                data-status-id="${App.escapeHtml(r.id_sewa_camping)}"
                class="camping-status-select font-mono-code text-xs font-bold px-2.5 py-1.5 rounded-xl border ${STATUS_STYLE[r.status_sewa] || 'border-slate-300'}"
              >
                ${['booked', 'checkin', 'selesai', 'batal']
                  .map((st) => `<option value="${st}" ${r.status_sewa === st ? 'selected' : ''}>${st}</option>`)
                  .join('')}
              </select>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function bindCampingTableInteractions(container) {
    if (!container) return;

    container.querySelectorAll('.btn-ktp-preview').forEach((btn) => {
      btn.addEventListener('click', () => {
        openKtpLightbox(btn.dataset.ktpSrc, btn.dataset.ktpTitle, btn.dataset.ktpMeta);
      });
    });

    container.querySelectorAll('.camping-status-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const idSewa = sel.dataset.statusId;
        const nextStatus = sel.value;
        sel.disabled = true;
        try {
          await App.apiRequest('api/sewa-camping.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'update_status',
              id_sewa_camping: idSewa,
              status_sewa: nextStatus,
            }),
          });
          showToast(`Status ${idSewa} diperbarui menjadi "${nextStatus}".`);
          await loadAllDashboardData();
        } catch (err) {
          showToast(err.message || 'Gagal memperbarui status reservasi.', 'error');
          await loadAllDashboardData();
        }
      });
    });
  }

  function renderIncomingCampingTable() {
    const tbody = document.getElementById('camping-incoming-tbody');
    const filterVal = document.getElementById('filter-camping-status')?.value || 'all';
    if (!tbody) return;

    const filtered =
      filterVal === 'all' ? campingList : campingList.filter((r) => r.status_sewa === filterVal);

    tbody.innerHTML = buildCampingRowsHtml(filtered);
    bindCampingTableInteractions(tbody);
  }

  /* ---------- Mini Unit Availability ---------- */

  function renderMiniUnits() {
    const container = document.getElementById('mini-unit-list');
    const countEl = document.getElementById('mini-unit-avail-count');
    const units = dashboardData?.master_unit_camping || [];
    if (!container) return;

    const availCount = units.filter((u) => u.is_available !== false).length;
    if (countEl) countEl.textContent = `${availCount}/${units.length} Tersedia`;

    container.innerHTML = units
      .map((u) => {
        const isAvail = u.is_available !== false;
        const badge = isAvail
          ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#1F542E] border border-emerald-200">tersedia</span>`
          : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">${App.escapeHtml(u.active_booking?.status_sewa || u.status_unit)}</span>`;
        return `
          <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-800 truncate">${App.escapeHtml(u.nama_unit)}</p>
              <p class="text-[10px] font-mono-code text-slate-400">${App.escapeHtml(u.id_unit)} &bull; ${u.kapasitas_orang} org &bull; ${App.formatIDR(u.tarif_malam_idr)}</p>
            </div>
            ${badge}
          </div>
        `;
      })
      .join('');
  }

  /* ---------- Master Tarif & Unit Management ---------- */

  function renderMasterManagementTables() {
    const tarifTbody = document.getElementById('master-tarif-tbody');
    const unitTbody = document.getElementById('master-unit-tbody');
    const tarifList = dashboardData?.master_tarif_layanan || [];
    const unitList = dashboardData?.master_unit_camping || [];

    if (tarifTbody) {
      tarifTbody.innerHTML = tarifList
        .map(
          (t) => `
          <tr class="hover:bg-slate-50/70" data-tarif-row="${App.escapeHtml(t.id_tarif)}">
            <td class="px-5 py-3">
              <p class="font-mono-code font-bold text-[#14351E] text-xs">${App.escapeHtml(t.id_tarif)}</p>
              <p class="font-mono-code text-[10px] text-slate-400">${App.escapeHtml(t.kode_item)}</p>
            </td>
            <td class="px-5 py-3">
              <input type="text" class="tarif-nama-input dw-input w-full min-w-[180px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 bg-white" value="${App.escapeHtml(t.nama_item)}" />
            </td>
            <td class="px-5 py-3">
              <span class="px-2 py-0.5 rounded bg-slate-100 font-mono-code text-[11px] font-semibold text-slate-700">${App.escapeHtml(t.kategori_item)}</span>
              <span class="text-[11px] text-slate-400 ml-1">/ ${App.escapeHtml(t.satuan_hitung)}</span>
            </td>
            <td class="px-5 py-3">
              <input type="number" min="0" step="1000" class="tarif-idr-input dw-input font-mono-code w-32 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-900 bg-white" value="${Number(t.tarif_idr)}" />
            </td>
            <td class="px-5 py-3 text-right">
              <button type="button" data-save-tarif="${App.escapeHtml(t.id_tarif)}" class="btn-save-tarif btn-forest px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm">Simpan</button>
            </td>
          </tr>
        `
        )
        .join('');

      tarifTbody.querySelectorAll('.btn-save-tarif').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const idTarif = btn.dataset.saveTarif;
          const row = tarifTbody.querySelector(`tr[data-tarif-row="${idTarif}"]`);
          const namaItem = row.querySelector('.tarif-nama-input').value.trim();
          const tarifIdr = parseInt(row.querySelector('.tarif-idr-input').value, 10);
          btn.disabled = true;
          try {
            const res = await App.apiRequest('api/master.php', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'update_tarif', id_tarif: idTarif, nama_item: namaItem, tarif_idr: tarifIdr }),
            });
            showToast(res.message || `Tarif ${idTarif} diperbarui.`);
            await loadAllDashboardData();
          } catch (err) {
            showToast(err.message || 'Gagal memperbarui tarif.', 'error');
            btn.disabled = false;
          }
        });
      });
    }

    if (unitTbody) {
      unitTbody.innerHTML = unitList
        .map(
          (u) => `
          <tr class="hover:bg-slate-50/70" data-unit-row="${App.escapeHtml(u.id_unit)}">
            <td class="px-5 py-3">
              <p class="font-mono-code font-bold text-[#14351E] text-xs">${App.escapeHtml(u.id_unit)}</p>
              <p class="font-mono-code text-[10px] text-slate-400">${App.escapeHtml(u.kode_unit)}</p>
            </td>
            <td class="px-5 py-3">
              <input type="text" class="unit-nama-input dw-input w-full min-w-[170px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 bg-white" value="${App.escapeHtml(u.nama_unit)}" />
            </td>
            <td class="px-5 py-3">
              <span class="px-2 py-0.5 rounded bg-emerald-50 text-[#1F542E] border border-emerald-200 font-mono-code text-[11px] font-semibold">${App.escapeHtml(u.tipe_unit)}</span>
              <span class="block text-[11px] font-bold text-slate-600 mt-0.5">${App.formatIDR(u.tarif_malam_idr)}/mlm</span>
            </td>
            <td class="px-5 py-3">
              <input type="number" min="1" max="50" class="unit-cap-input dw-input font-mono-code w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-900 bg-white" value="${Number(u.kapasitas_orang)}" />
            </td>
            <td class="px-5 py-3">
              <select class="unit-status-input dw-input font-mono-code px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white">
                ${['tersedia', 'perbaikan', 'nonaktif']
                  .map((st) => `<option value="${st}" ${u.status_unit === st ? 'selected' : ''}>${st}</option>`)
                  .join('')}
              </select>
            </td>
            <td class="px-5 py-3 text-right">
              <button type="button" data-save-unit="${App.escapeHtml(u.id_unit)}" class="btn-save-unit btn-forest px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm">Simpan</button>
            </td>
          </tr>
        `
        )
        .join('');

      unitTbody.querySelectorAll('.btn-save-unit').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const idUnit = btn.dataset.saveUnit;
          const row = unitTbody.querySelector(`tr[data-unit-row="${idUnit}"]`);
          const namaUnit = row.querySelector('.unit-nama-input').value.trim();
          const kapasitas = parseInt(row.querySelector('.unit-cap-input').value, 10);
          const statusUnit = row.querySelector('.unit-status-input').value;
          btn.disabled = true;
          try {
            const res = await App.apiRequest('api/master.php', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'update_unit', id_unit: idUnit, nama_unit: namaUnit, kapasitas_orang: kapasitas, status_unit: statusUnit }),
            });
            showToast(res.message || `Unit ${idUnit} diperbarui.`);
            await loadAllDashboardData();
          } catch (err) {
            showToast(err.message || 'Gagal memperbarui unit.', 'error');
            btn.disabled = false;
          }
        });
      });
    }
  }

  /* ---------- Form 1: Tiket Kunjungan ---------- */

  function initFormKunjungan() {
    const form = document.getElementById('form-kunjungan');
    if (!form) return;
    const tglEl = document.getElementById('kjn-tanggal');
    const wktEl = document.getElementById('kjn-waktu');
    const tipeEl = document.getElementById('kjn-tipe-hari');
    const orgEl = document.getElementById('kjn-jumlah-orang');
    const totalEl = document.getElementById('kjn-total');
    const fmtEl = document.getElementById('kjn-total-formatted');

    const recalc = () => {
      const n = Math.max(0, parseInt(orgEl.value, 10) || 0);
      const total = n * getTarifById('TRF-01', 10000);
      totalEl.value = total;
      fmtEl.textContent = App.formatIDR(total);
    };

    const resetDefaults = () => {
      const today = App.getTodayLocalISO();
      tglEl.value = today;
      tglEl.max = today;
      wktEl.value = App.getCurrentTimeHMS();
      tipeEl.value = App.detectTipeHari(today);
      orgEl.value = 1;
      showFormErrors('error-kunjungan', '');
      recalc();
    };

    resetDefaults();
    tglEl.addEventListener('change', () => {
      if (tglEl.value) tipeEl.value = App.detectTipeHari(tglEl.value);
    });
    orgEl.addEventListener('input', recalc);
    document.getElementById('btn-set-now')?.addEventListener('click', () => {
      wktEl.value = App.getCurrentTimeHMS();
    });
    form.addEventListener('reset', () => setTimeout(resetDefaults, 0));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      showFormErrors('error-kunjungan', '');
      try {
        const res = await App.apiRequest('api/kunjungan.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tanggal_kunjungan: tglEl.value,
            waktu_masuk: App.normalizeTimeHMS(wktEl.value),
            id_tarif: 'TRF-01',
            tipe_hari: tipeEl.value,
            jumlah_orang: parseInt(orgEl.value, 10),
          }),
        });
        showToast(`Tiket kunjungan ${res.data.id_kunjungan} tersimpan (${App.formatIDR(res.data.total_tiket_idr)}).`);
        resetDefaults();
        await loadAllDashboardData();
      } catch (err) {
        showFormErrors('error-kunjungan', err.message, err.errors);
      }
    });
  }

  /* ---------- Form 2: Parkir Kendaraan ---------- */

  function populateKunjunganDropdown() {
    const sel = document.getElementById('prk-id-kunjungan');
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML =
      `<option value="">-- Tidak terhubung (null) --</option>` +
      kunjunganList
        .map((k) => `<option value="${App.escapeHtml(k.id_kunjungan)}">${App.escapeHtml(k.id_kunjungan)} (${k.tanggal_kunjungan} • ${k.jumlah_orang} org)</option>`)
        .join('');
    if (prev) sel.value = prev;
  }

  function initFormParkir() {
    const form = document.getElementById('form-parkir');
    if (!form) return;
    const tglEl = document.getElementById('prk-tanggal');
    const kjnEl = document.getElementById('prk-id-kunjungan');
    const unitEl = document.getElementById('prk-jumlah-unit');
    const totalEl = document.getElementById('prk-total');
    const fmtEl = document.getElementById('prk-total-formatted');

    const recalc = () => {
      const n = Math.max(0, parseInt(unitEl.value, 10) || 0);
      const total = n * getTarifById('TRF-02', 5000);
      totalEl.value = total;
      fmtEl.textContent = App.formatIDR(total);
    };

    const resetDefaults = () => {
      tglEl.value = App.getTodayLocalISO();
      kjnEl.value = '';
      unitEl.value = 1;
      const motor = form.querySelector('input[name="jenis_kendaraan"][value="motor"]');
      if (motor) motor.checked = true;
      showFormErrors('error-parkir', '');
      recalc();
    };

    resetDefaults();
    unitEl.addEventListener('input', recalc);
    form.addEventListener('reset', () => setTimeout(resetDefaults, 0));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      showFormErrors('error-parkir', '');
      const jenis = form.querySelector('input[name="jenis_kendaraan"]:checked')?.value || 'motor';
      try {
        const res = await App.apiRequest('api/parkir.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_kunjungan: kjnEl.value || null,
            tanggal_parkir: tglEl.value,
            id_tarif: 'TRF-02',
            jenis_kendaraan: jenis,
            jumlah_unit_kendaraan: parseInt(unitEl.value, 10),
          }),
        });
        showToast(`Parkir ${res.data.id_parkir} tersimpan (${App.formatIDR(res.data.total_parkir_idr)}).`);
        resetDefaults();
        await loadAllDashboardData();
      } catch (err) {
        showFormErrors('error-parkir', err.message, err.errors);
      }
    });
  }

  /* ---------- Form 3: Sewa Camping (Admin Walk-in) ---------- */

  function populateAdminCampingUnits() {
    const sel = document.getElementById('cmp-unit');
    const units = dashboardData?.master_unit_camping || [];
    if (!sel || units.length === 0) return;
    const prev = sel.value;
    sel.innerHTML = units
      .map(
        (u) =>
          `<option value="${App.escapeHtml(u.id_unit)}" data-tarif="${u.tarif_malam_idr}">${App.escapeHtml(u.nama_unit)} (${App.escapeHtml(u.id_unit)} • ${App.formatIDR(u.tarif_malam_idr)}/mlm)</option>`
      )
      .join('');
    if (prev && units.some((u) => u.id_unit === prev)) sel.value = prev;
    recalcAdminCamping();
  }

  function recalcAdminCamping() {
    const unitSel = document.getElementById('cmp-unit');
    const inEl = document.getElementById('cmp-checkin');
    const outEl = document.getElementById('cmp-checkout');
    if (!unitSel || !inEl || !outEl) return;
    const nights = Math.max(0, App.diffDaysISO(inEl.value, outEl.value));
    const opt = unitSel.options[unitSel.selectedIndex];
    const tarif = Number(opt?.dataset.tarif || 30000);
    const total = nights * tarif;

    document.getElementById('cmp-malam').value = nights;
    document.getElementById('cmp-tarif-malam').value = tarif;
    document.getElementById('cmp-total').value = total;
    document.getElementById('cmp-total-formatted').textContent = App.formatIDR(total);
  }

  function initFormCampingAdmin() {
    const form = document.getElementById('form-camping-admin');
    if (!form) return;
    const unitSel = document.getElementById('cmp-unit');
    const inEl = document.getElementById('cmp-checkin');
    const outEl = document.getElementById('cmp-checkout');

    const resetDefaults = () => {
      const today = App.getTodayLocalISO();
      inEl.value = today;
      outEl.value = App.addDaysISO(today, 1);
      showFormErrors('error-camping', '');
      recalcAdminCamping();
    };

    resetDefaults();
    unitSel.addEventListener('change', recalcAdminCamping);
    inEl.addEventListener('change', () => {
      if (inEl.value && outEl.value <= inEl.value) outEl.value = App.addDaysISO(inEl.value, 1);
      recalcAdminCamping();
    });
    outEl.addEventListener('change', recalcAdminCamping);
    form.addEventListener('reset', () => setTimeout(resetDefaults, 0));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      showFormErrors('error-camping', '');
      try {
        const fd = new FormData(form);
        fd.set('setuju_tata_tertib', '1');
        const res = await App.apiRequest('api/sewa-camping.php', {
          method: 'POST',
          body: fd,
        });
        showToast(`Reservasi ${res.data.id_sewa_camping} tersimpan (${App.formatIDR(res.data.total_sewa_idr)}).`);
        form.reset();
        resetDefaults();
        await loadAllDashboardData();
      } catch (err) {
        showFormErrors('error-camping', err.message, err.errors);
      }
    });
  }

  /* ---------- History Table (Kunjungan, Parkir, & Sewa Camping) ---------- */

  function renderHistoryTable() {
    const thead = document.getElementById('history-thead');
    const tbody = document.getElementById('history-tbody');
    if (!thead || !tbody) return;

    if (activeHistoryTab === 'kunjungan') {
      thead.innerHTML = `
        <tr>
          <th class="px-5 py-3">ID Kunjungan</th>
          <th class="px-5 py-3">Tanggal &amp; Jam</th>
          <th class="px-5 py-3">Tipe Hari</th>
          <th class="px-5 py-3 text-right">Pengunjung</th>
          <th class="px-5 py-3 text-right">Total Tiket</th>
        </tr>
      `;
      if (kunjunganList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="px-5 py-8 text-center text-xs text-slate-400">Belum ada transaksi tiket kunjungan harian baru.</td></tr>`;
        return;
      }
      tbody.innerHTML = kunjunganList
        .map(
          (r) => `
          <tr class="hover:bg-slate-50">
            <td class="px-5 py-3 font-mono-code font-bold text-[#163C21]">${App.escapeHtml(r.id_kunjungan)}</td>
            <td class="px-5 py-3">${App.escapeHtml(r.tanggal_kunjungan)} <span class="font-mono-code text-slate-400 ml-1">${App.escapeHtml(r.waktu_masuk)}</span></td>
            <td class="px-5 py-3"><span class="px-2 py-0.5 rounded bg-slate-100 font-mono-code text-[11px] font-semibold">${App.escapeHtml(r.tipe_hari)}</span></td>
            <td class="px-5 py-3 text-right font-semibold">${r.jumlah_orang} org</td>
            <td class="px-5 py-3 text-right font-bold text-slate-900">${App.formatIDR(r.total_tiket_idr)}</td>
          </tr>
        `
        )
        .join('');
    } else if (activeHistoryTab === 'parkir') {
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
      if (parkirList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="px-5 py-8 text-center text-xs text-slate-400">Belum ada transaksi parkir kendaraan harian baru.</td></tr>`;
        return;
      }
      tbody.innerHTML = parkirList
        .map(
          (r) => `
          <tr class="hover:bg-slate-50">
            <td class="px-5 py-3 font-mono-code font-bold text-sky-900">${App.escapeHtml(r.id_parkir)}</td>
            <td class="px-5 py-3">${App.escapeHtml(r.tanggal_parkir)}</td>
            <td class="px-5 py-3 font-mono-code text-slate-500">${App.escapeHtml(r.id_kunjungan || 'null')}</td>
            <td class="px-5 py-3"><span class="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-mono-code text-[11px] font-semibold">${App.escapeHtml(r.jenis_kendaraan)}</span></td>
            <td class="px-5 py-3 text-right font-semibold">${r.jumlah_unit_kendaraan} unit</td>
            <td class="px-5 py-3 text-right font-bold text-slate-900">${App.formatIDR(r.total_parkir_idr)}</td>
          </tr>
        `
        )
        .join('');
    } else {
      thead.innerHTML = `
        <tr>
          <th class="px-3.5 py-3">Pemesan &amp; WhatsApp</th>
          <th class="px-3.5 py-3">Unit &amp; Jadwal</th>
          <th class="px-3.5 py-3 text-right">Total Sewa</th>
          <th class="px-3.5 py-3 text-center">Foto KTP</th>
          <th class="px-3.5 py-3">Status Sewa</th>
        </tr>
      `;
      tbody.innerHTML = buildCampingRowsHtml(campingList);
      bindCampingTableInteractions(tbody);
    }
  }

  /* ---------- Tabs & Modal Handlers ---------- */

  function setHistoryTab(tabName) {
    activeHistoryTab = tabName;
    document.querySelectorAll('.history-tab-btn').forEach((b) => {
      const active = b.dataset.historyTab === tabName;
      b.classList.toggle('bg-white', active);
      b.classList.toggle('text-[#1E4F2C]', active);
      b.classList.toggle('font-bold', active);
      b.classList.toggle('shadow-sm', active);
      b.classList.toggle('text-slate-600', !active);
      b.classList.toggle('font-semibold', !active);
    });
    renderHistoryTable();
  }

  function initTabsAndModals() {
    const formTabs = document.querySelectorAll('.form-tab-btn');
    const panels = {
      kunjungan: document.getElementById('panel-kunjungan'),
      parkir: document.getElementById('panel-parkir'),
      camping: document.getElementById('panel-camping'),
    };

    formTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        formTabs.forEach((b) => {
          const active = b === btn;
          b.setAttribute('aria-selected', active ? 'true' : 'false');
          b.classList.toggle('bg-white', active);
          b.classList.toggle('border-[#2E6F40]', active);
          b.classList.toggle('text-[#1E4F2C]', active);
          b.classList.toggle('font-bold', active);
          b.classList.toggle('border-transparent', !active);
          b.classList.toggle('text-slate-600', !active);
          b.classList.toggle('font-semibold', !active);
        });
        Object.entries(panels).forEach(([k, p]) => p?.classList.toggle('hidden', k !== target));
        // Sinkronkan tab tabel riwayat di bawah agar langsung menampilkan data yang sesuai
        if (target === 'kunjungan' || target === 'parkir' || target === 'camping') {
          setHistoryTab(target);
        }
      });
    });

    document.querySelectorAll('.history-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => setHistoryTab(btn.dataset.historyTab));
    });

    const masterTabs = document.querySelectorAll('.master-tab-btn');
    const masterPanels = {
      tarif: document.getElementById('master-panel-tarif'),
      unit: document.getElementById('master-panel-unit'),
    };
    masterTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.masterTab;
        masterTabs.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('bg-[#2E6F40]', active);
          b.classList.toggle('text-white', active);
          b.classList.toggle('font-bold', active);
          b.classList.toggle('shadow-sm', active);
          b.classList.toggle('text-emerald-200/80', !active);
          b.classList.toggle('font-semibold', !active);
        });
        Object.entries(masterPanels).forEach(([k, p]) => p?.classList.toggle('hidden', k !== target));
      });
    });

    document.getElementById('filter-camping-status')?.addEventListener('change', renderIncomingCampingTable);
    document.getElementById('btn-refresh-data')?.addEventListener('click', async () => {
      await loadAllDashboardData();
      showToast('Data dashboard diperbarui dari db_desawise.');
    });

    const lightbox = document.getElementById('ktp-lightbox-modal');
    document.getElementById('close-ktp-lightbox')?.addEventListener('click', () => lightbox?.classList.add('hidden'));
    lightbox?.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.classList.add('hidden');
    });

    document.getElementById('btn-logout')?.addEventListener('click', async () => {
      await App.logout();
      window.location.href = 'login-admin.html';
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    // Pasang tab & form listener lebih dulu agar interaksi UI selalu responsif
    initTabsAndModals();
    initFormKunjungan();
    initFormParkir();
    initFormCampingAdmin();

    const user = await App.fetchCurrentUser();
    if (!user || (user.role !== 'admin' && user.role !== 'pengelola')) {
      window.location.href = 'login-admin.html';
      return;
    }

    document.getElementById('admin-name').textContent = user.nama || user.username;
    document.getElementById('admin-role').textContent = user.role;
    document.getElementById('admin-avatar').textContent = (user.nama || user.username).slice(0, 2).toUpperCase();

    try {
      await loadAllDashboardData();
    } catch (err) {
      showToast(err.message || 'Gagal memuat data dari MySQL db_desawise.', 'error');
    }
  });
})();
