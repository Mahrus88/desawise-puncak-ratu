/**
 * DesaWise — Portal Pengunjung (index.html)
 * Merender Master Tarif, Katalog 7 Unit Rumah Camping, 4 Fasilitas Wisata, dan Simulasi Estimasi Biaya.
 */

(function () {
  'use strict';

  const DW = window.DesaWise;
  if (!DW) return;

  let activeFilter = 'all';

  const TARIF_META = {
    'TRF-01': {
      badge: 'Tiket Masuk',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 010 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 010-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375z" /></svg>`,
    },
    'TRF-02': {
      badge: 'Retribusi Parkir',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" /></svg>`,
    },
    'TRF-03': {
      badge: 'Camping Kecil',
      badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 20l9-16 9 16H3zm9-9v9" /></svg>`,
    },
    'TRF-04': {
      badge: 'Camping Besar',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" /></svg>`,
    },
  };

  const FASILITAS_ICONS = {
    'FAS-01': `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3c-2.5 2-4 4.2-4 6.5V20h8V9.5C16 7.2 14.5 5 12 3zM5 20h14M9 20v-4a3 3 0 016 0v4" /></svg>`,
    'FAS-02': `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7 4h10a2 2 0 012 2v12a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2zm5 3v10M8.5 10.5h.01M15.5 10.5h.01" /></svg>`,
    'FAS-03': `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 12h16M6 12V7a3 3 0 016 0v1m-6 4v4a4 4 0 004 4h4a4 4 0 004-4v-4M14 16v.01M10 16v.01" /></svg>`,
    'FAS-04': `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 20l6.5-12L16 20H3zm10.5 0L18 11.5 21 20h-7.5zM2 20h20" /></svg>`,
  };

  function renderTarifCards() {
    const container = document.getElementById('tarif-grid');
    if (!container) return;

    container.innerHTML = DW.MASTER_TARIF_LAYANAN.map((item) => {
      const meta = TARIF_META[item.id_tarif] || TARIF_META['TRF-01'];
      return `
        <article class="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-4">
              <span class="w-10 h-10 rounded-xl bg-emerald-50 text-brand-700 flex items-center justify-center">
                ${meta.icon}
              </span>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold border ${meta.badgeClass}">
                ${meta.badge}
              </span>
            </div>
            <h3 class="text-base font-bold text-slate-900">${item.nama_item}</h3>
            <p class="text-xs text-slate-500 mt-1.5 leading-relaxed">${item.deskripsi}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100">
            <div class="flex items-baseline gap-1.5">
              <span class="text-2xl font-extrabold text-brand-950">${DW.formatIDR(item.tarif_idr)}</span>
              <span class="text-xs font-medium text-slate-500">${item.label_satuan}</span>
            </div>
            <div class="mt-2.5 flex items-center justify-between text-[11px] text-slate-400 font-mono-code">
              <span>${item.id_tarif}</span>
              <span>${item.kode_item}</span>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderCampingUnits() {
    const container = document.getElementById('camping-grid');
    const heroBadge = document.getElementById('hero-available-badge');
    const infoEl = document.getElementById('portal-cek-info');
    if (!container) return;

    const checkinInput = document.getElementById('portal-cek-checkin');
    const checkoutInput = document.getElementById('portal-cek-checkout');
    const checkin = checkinInput ? checkinInput.value : DW.getTodayLocalISO();
    const checkout = checkoutInput ? checkoutInput.value : DW.addDaysISO(checkin, 1);
    const nights = DW.diffDaysISO(checkin, checkout);

    const bookings = DW.loadRecords(DW.STORAGE_KEYS.SEWA_CAMPING);

    if (infoEl) {
      if (nights >= 1) {
        infoEl.innerHTML = `Ketersediaan untuk <strong>${checkin}</strong> s.d. <strong>${checkout}</strong> (<strong>${nights} malam</strong>).`;
      } else {
        infoEl.innerHTML = `<span class="text-rose-600 font-semibold">Tanggal check-out harus lebih besar dari check-in (minimal 1 malam).</span>`;
      }
    }

    let availableCountAll = 0;
    const enrichedUnits = DW.MASTER_UNIT_CAMPING.map((unit) => {
      const tarif = DW.getTarifById(unit.id_tarif);
      const conflict = nights >= 1 ? DW.findCampingConflict(unit.id_unit, checkin, checkout, bookings) : null;
      const isAvailable = unit.status_unit === 'tersedia' && !conflict;
      if (isAvailable) availableCountAll += 1;
      return { unit, tarif, conflict, isAvailable };
    });

    if (heroBadge) {
      heroBadge.textContent = `${availableCountAll}/${DW.MASTER_UNIT_CAMPING.length} Unit Tersedia`;
    }

    const filtered = enrichedUnits.filter(({ unit }) => {
      if (activeFilter === 'all') return true;
      return unit.tipe_unit === activeFilter;
    });

    container.innerHTML = filtered
      .map(({ unit, tarif, conflict, isAvailable }) => {
        const isLarge = unit.tipe_unit === 'besar';
        const statusBadge = isAvailable
          ? `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
               <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>Tersedia
             </span>`
          : `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
               <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>Terisi (${conflict.status_sewa})
             </span>`;

        const typePill = isLarge
          ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900">Tipe Besar</span>`
          : `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold bg-teal-100 text-teal-900">Tipe Kecil</span>`;

        const estimatedStay =
          nights >= 1 && tarif
            ? `<p class="text-[11px] text-slate-500 mt-1">Estimasi ${nights} malam: <strong class="text-slate-700">${DW.formatIDR(nights * tarif.tarif_idr)}</strong></p>`
            : '';

        return `
          <article class="rounded-2xl border ${isLarge ? 'border-amber-200 bg-gradient-to-b from-amber-50/40 to-white' : 'border-slate-200 bg-white'} p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between animate-fade-in">
            <div>
              <div class="flex items-start justify-between gap-2 mb-3">
                ${typePill}
                ${statusBadge}
              </div>

              <h3 class="text-base font-bold text-slate-900">${unit.nama_unit}</h3>
              <p class="text-xs font-mono-code text-slate-400 mt-0.5">${unit.kode_unit} &bull; ${unit.id_unit}</p>

              <div class="mt-4 space-y-2 text-xs text-slate-600">
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4 text-brand-600 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>
                  <span>Kapasitas: <strong class="text-slate-800">${unit.kapasitas_orang} orang</strong></span>
                </div>
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4 text-brand-600 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" /></svg>
                  <span>${unit.keterangan}</span>
                </div>
              </div>
            </div>

            <div class="mt-5 pt-3.5 border-t border-slate-100">
              <div class="flex items-baseline justify-between">
                <span class="text-lg font-extrabold text-brand-900">${tarif ? DW.formatIDR(tarif.tarif_idr) : '-'}</span>
                <span class="text-[11px] font-medium text-slate-500">/ malam</span>
              </div>
              ${estimatedStay}
              ${
                conflict
                  ? `<p class="text-[11px] text-amber-700 mt-1.5 bg-amber-50 rounded-lg px-2 py-1">Terjadwal: ${conflict.tanggal_checkin} s.d. ${conflict.tanggal_checkout}</p>`
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderFasilitas() {
    const container = document.getElementById('fasilitas-grid');
    if (!container) return;

    container.innerHTML = DW.MASTER_FASILITAS.map((fas) => {
      const icon = FASILITAS_ICONS[fas.id_fasilitas] || FASILITAS_ICONS['FAS-01'];
      return `
        <article class="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:border-emerald-300 transition-all">
          <div class="flex items-center justify-between mb-4">
            <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-brand-700 flex items-center justify-center">
              ${icon}
            </div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>${fas.status_operasional === 'aktif' ? 'Aktif' : fas.status_operasional}
            </span>
          </div>
          <h3 class="text-base font-bold text-slate-900">${fas.nama_fasilitas}</h3>
          <p class="text-xs text-slate-500 mt-1.5 leading-relaxed">${fas.keterangan}</p>
          <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">${fas.label_kategori}</span>
            <span class="font-mono-code text-slate-400">${fas.id_fasilitas} &bull; ${fas.jumlah_unit} unit</span>
          </div>
        </article>
      `;
    }).join('');
  }

  function initFiltersAndDateChecker() {
    const buttons = document.querySelectorAll('.camping-filter-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter || 'all';
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('bg-white', active);
          b.classList.toggle('text-brand-900', active);
          b.classList.toggle('shadow-sm', active);
          b.classList.toggle('text-slate-600', !active);
        });
        renderCampingUnits();
      });
    });

    const checkinInput = document.getElementById('portal-cek-checkin');
    const checkoutInput = document.getElementById('portal-cek-checkout');
    const resetBtn = document.getElementById('portal-reset-dates');

    const setDefaultDates = () => {
      const today = DW.getTodayLocalISO();
      if (checkinInput) checkinInput.value = today;
      if (checkoutInput) checkoutInput.value = DW.addDaysISO(today, 1);
    };

    setDefaultDates();

    if (checkinInput) {
      checkinInput.addEventListener('change', () => {
        if (checkoutInput && checkinInput.value && checkoutInput.value <= checkinInput.value) {
          checkoutInput.value = DW.addDaysISO(checkinInput.value, 1);
        }
        renderCampingUnits();
      });
    }
    if (checkoutInput) {
      checkoutInput.addEventListener('change', renderCampingUnits);
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        setDefaultDates();
        renderCampingUnits();
      });
    }
  }

  function initEstimator() {
    const orangEl = document.getElementById('sim-orang');
    const kendaraanEl = document.getElementById('sim-kendaraan');
    const tipeEl = document.getElementById('sim-tipe-camping');
    const malamEl = document.getElementById('sim-malam');
    const totalEl = document.getElementById('sim-total');
    const breakdownEl = document.getElementById('sim-breakdown');

    const tarifTiket = DW.getTarifById('TRF-01').tarif_idr;
    const tarifParkir = DW.getTarifById('TRF-02').tarif_idr;

    const recalc = () => {
      const orang = Math.max(0, parseInt(orangEl.value, 10) || 0);
      const kendaraan = Math.max(0, parseInt(kendaraanEl.value, 10) || 0);
      const tipe = tipeEl.value;
      const malam = tipe === 'none' ? 0 : Math.max(0, parseInt(malamEl.value, 10) || 0);
      malamEl.disabled = tipe === 'none';

      const biayaTiket = orang * tarifTiket;
      const biayaParkir = kendaraan * tarifParkir;
      const tarifCamping = tipe === 'none' ? 0 : (DW.getTarifById(tipe)?.tarif_idr || 0);
      const biayaCamping = malam * tarifCamping;
      const total = biayaTiket + biayaParkir + biayaCamping;

      if (totalEl) totalEl.textContent = DW.formatIDR(total);
      if (breakdownEl) {
        const parts = [
          `Tiket ${DW.formatIDR(biayaTiket)}`,
          `Parkir ${DW.formatIDR(biayaParkir)}`,
        ];
        if (biayaCamping > 0) parts.push(`Camping ${DW.formatIDR(biayaCamping)}`);
        breakdownEl.textContent = parts.join(' + ');
      }
    };

    [orangEl, kendaraanEl, tipeEl, malamEl].forEach((el) => {
      if (el) el.addEventListener('input', recalc);
      if (el) el.addEventListener('change', recalc);
    });
    recalc();
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderTarifCards();
    initFiltersAndDateChecker();
    renderCampingUnits();
    initEstimator();
    renderFasilitas();
  });
})();
