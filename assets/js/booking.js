/**
 * DesaWise / Puncak Ratu — Logika Halaman Pemesanan 2 Kolom (booking.html)
 * - Proteksi Login Pengunjung otomatis + auto-fill Nama Lengkap & No. WhatsApp dari sesi login
 * - Sinkronisasi real-time ketersediaan unit & anti-double booking via api/master.php
 * - Upload foto KTP/KTM (drag & drop + preview) -> POST multipart/form-data ke api/sewa-camping.php
 */

(function () {
  'use strict';

  const App = window.DesaWiseApp;
  if (!App) return;

  let unitsCache = [];
  let selectedUnit = null;
  let selectedPaket = 'aframe';
  let jumlahOrang = 2;

  function getCurrentRelativeUrl() {
    return 'booking.html' + (window.location.search || '');
  }

  function applyUserAutoFill(user) {
    const authPill = document.getElementById('booking-auth-pill');
    const guestBanner = document.getElementById('guest-login-banner');
    const loginPageLink = document.getElementById('link-banner-login-page');
    const namaInput = document.getElementById('bk-nama');
    const waInput = document.getElementById('bk-whatsapp');

    if (loginPageLink) {
      loginPageLink.href = `login.html?redirect=${encodeURIComponent(getCurrentRelativeUrl())}`;
    }

    if (user && user.role === 'pengunjung') {
      if (authPill) {
        authPill.textContent = `${user.nama || user.username} (Pengunjung)`;
        authPill.className =
          'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#183322] border border-emerald-400/30 text-emerald-200 text-xs font-bold';
      }
      if (guestBanner) guestBanner.classList.add('hidden');
      if (namaInput && !namaInput.value.trim()) namaInput.value = user.nama || '';
      if (waInput && !waInput.value.trim()) waInput.value = user.no_whatsapp || '';
    } else {
      if (authPill) {
        authPill.textContent = 'Login / Daftar Pengunjung';
        authPill.className =
          'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2E6F40] hover:bg-[#39864E] text-white text-xs font-bold transition-colors';
      }
      if (guestBanner) guestBanner.classList.remove('hidden');
    }
  }

  function showError(message, errors = []) {
    const box = document.getElementById('booking-error-box');
    if (!box) return;
    if (!message) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    const items = errors.length
      ? `<ul class="list-disc pl-4 mt-1.5 space-y-0.5">${errors
          .map((e) => `<li><code class="font-mono-code font-semibold">${App.escapeHtml(e.field)}</code>: ${App.escapeHtml(e.detail)}</li>`)
          .join('')}</ul>`
      : '';
    box.innerHTML = `<p class="font-bold">${App.escapeHtml(message)}</p>${items}`;
    box.classList.remove('hidden');
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function populateUnitSelect(preferredUnitId, preferredTipe) {
    const select = document.getElementById('bk-unit');
    if (!select) return;

    const currentVal = select.value;
    select.innerHTML = unitsCache
      .map((u) => {
        let statusTag = ' [Tersedia]';
        if (u.status_unit !== 'tersedia') {
          statusTag = ` [${String(u.status_unit || 'nonaktif').toUpperCase()}]`;
        } else if (u.is_available === false) {
          statusTag = ' [TERISI pada tanggal ini]';
        }
        return `<option value="${App.escapeHtml(u.id_unit)}">${App.escapeHtml(u.nama_unit)} (${App.escapeHtml(u.kode_unit)} &bull; Maks ${u.kapasitas_orang} org &bull; ${App.formatIDR(u.tarif_malam_idr)}/mlm)${statusTag}</option>`;
      })
      .join('');

    if (currentVal && unitsCache.some((u) => u.id_unit === currentVal)) {
      select.value = currentVal;
    } else if (preferredUnitId && unitsCache.some((u) => u.id_unit === preferredUnitId)) {
      select.value = preferredUnitId;
    } else if (preferredTipe) {
      const match =
        unitsCache.find((u) => u.tipe_unit === preferredTipe && u.is_available !== false) ||
        unitsCache.find((u) => u.tipe_unit === preferredTipe);
      if (match) select.value = match.id_unit;
    }

    syncSelectedUnitUI();
  }

  function syncSelectedUnitUI() {
    const select = document.getElementById('bk-unit');
    const unitId = select?.value;
    selectedUnit = unitsCache.find((u) => u.id_unit === unitId) || unitsCache[0] || null;
    if (!selectedUnit) return;

    const isBesar = selectedUnit.tipe_unit === 'besar';
    const isKavlingView = selectedPaket === 'kavling';
    const maxCap = Number(selectedUnit.kapasitas_orang) || 4;
    if (jumlahOrang > maxCap) jumlahOrang = maxCap;
    if (jumlahOrang < 1) jumlahOrang = 1;

    // Update Left Column Preview
    const photoEl = document.getElementById('booking-unit-photo');
    const badgeEl = document.getElementById('booking-photo-badge');
    const captionEl = document.getElementById('booking-photo-caption');
    const fas2El = document.getElementById('booking-fas-2');

    if (photoEl) {
      photoEl.src = isKavlingView || isBesar
        ? 'assets/images/camping-ground.jpg'
        : 'assets/images/aframe-camping.jpg';
    }
    if (badgeEl) {
      badgeEl.textContent = isKavlingView
        ? 'Kavling & Area Camping'
        : isBesar
        ? 'A-Frame Unit Besar'
        : 'A-Frame Camping';
    }
    if (captionEl) {
      captionEl.textContent = isKavlingView
        ? 'Area Camping Ground Puncak Ratu'
        : isBesar
        ? `${selectedUnit.nama_unit} — Rombongan`
        : 'Rumah Camping Segitiga';
    }
    if (fas2El) {
      fas2El.textContent = isKavlingView
        ? 'Lampu Penerangan, Listrik & Akses Camping Ground tersedia'
        : 'Kasur / Matras & Listrik tersedia';
    }

    document.getElementById('booking-unit-code').textContent =
      `${selectedUnit.id_unit} • ${selectedUnit.nama_unit} (${selectedUnit.kode_unit})`;
    document.getElementById('booking-unit-price').textContent = App.formatIDR(selectedUnit.tarif_malam_idr);
    document.getElementById('booking-cap-text').textContent = isBesar
      ? `Kapasitas: hingga ${maxCap} Orang (Unit Besar)`
      : `Kapasitas: 2 – ${maxCap} Orang`;

    // Update Orang Stepper
    document.getElementById('bk-jumlah-orang').value = jumlahOrang;
    document.getElementById('bk-orang-label').textContent = `${jumlahOrang} Orang`;
    document.getElementById('bk-orang-helper').textContent = `Maks. ${maxCap} orang sesuai kapasitas unit`;

    // Conflict or inactive unit warning
    const conflictBox = document.getElementById('booking-conflict-box');
    if (selectedUnit.status_unit !== 'tersedia') {
      conflictBox.innerHTML = `
        <strong>Unit Sedang Tidak Aktif (${App.escapeHtml(selectedUnit.status_unit)}):</strong>
        ${App.escapeHtml(selectedUnit.nama_unit)} saat ini berstatus <strong>${App.escapeHtml(selectedUnit.status_unit)}</strong> oleh pengelola.
        Silakan pilih unit lain yang bertanda <strong>[Tersedia]</strong>.
      `;
      conflictBox.classList.remove('hidden');
    } else if (selectedUnit.is_available === false && selectedUnit.active_booking) {
      conflictBox.innerHTML = `
        <strong>Unit Tidak Tersedia (Double Booking Dicegah):</strong>
        ${App.escapeHtml(selectedUnit.nama_unit)} sudah terisi pada tanggal
        <strong>${App.escapeHtml(selectedUnit.active_booking.tanggal_checkin)}</strong> s.d.
        <strong>${App.escapeHtml(selectedUnit.active_booking.tanggal_checkout)}</strong>
        (status: <code class="font-mono-code">${App.escapeHtml(selectedUnit.active_booking.status_sewa)}</code>).
        Silakan pilih unit lain yang bertanda <strong>[Tersedia]</strong> atau ubah tanggal check-in/check-out.
      `;
      conflictBox.classList.remove('hidden');
    } else {
      conflictBox.classList.add('hidden');
      conflictBox.innerHTML = '';
    }

    recalcCosts();
  }

  function recalcCosts() {
    if (!selectedUnit) return;
    const checkin = document.getElementById('bk-checkin').value;
    const checkout = document.getElementById('bk-checkout').value;
    const nights = App.diffDaysISO(checkin, checkout);
    const validNights = nights > 0 ? nights : 0;
    const total = validNights * Number(selectedUnit.tarif_malam_idr);

    document.getElementById('bk-date-summary').textContent = `${App.formatDateIndo(checkin)}  →  ${App.formatDateIndo(checkout)}`;
    const durEl = document.getElementById('bk-duration-badge');
    durEl.textContent = validNights >= 1 ? `Durasi: ${validNights} malam` : 'Tanggal check-out harus setelah check-in';
    durEl.className = validNights >= 1 ? 'text-[11px] font-semibold text-slate-500' : 'text-[11px] font-bold text-rose-600';

    document.getElementById('bk-cost-label').textContent = `Sewa ${selectedUnit.nama_unit} (${validNights} malam)`;
    document.getElementById('bk-cost-subtotal').textContent = App.formatIDR(total);
    document.getElementById('bk-cost-note').textContent = `Biaya sewa untuk ${validNights} malam (${App.formatIDR(selectedUnit.tarif_malam_idr)}/malam)`;
    document.getElementById('bk-cost-total').textContent = App.formatIDR(total);
  }

  async function refreshUnitsAvailability(preferredUnitId = '', preferredTipe = '') {
    const checkin = document.getElementById('bk-checkin').value;
    const checkout = document.getElementById('bk-checkout').value;
    const res = await App.fetchMasterData(checkin, checkout);
    unitsCache = res.data.master_unit_camping || [];
    populateUnitSelect(preferredUnitId, preferredTipe);
  }

  /* ---------- KTP Upload Dropzone ---------- */

  function initKtpDropzone() {
    const dropzone = document.getElementById('ktp-dropzone');
    const fileInput = document.getElementById('bk-ktp');
    const placeholder = document.getElementById('ktp-placeholder');
    const previewWrap = document.getElementById('ktp-preview-wrap');
    const previewImg = document.getElementById('ktp-preview-img');
    const fileNameEl = document.getElementById('ktp-file-name');
    const removeBtn = document.getElementById('btn-remove-ktp');

    function handleFile(file) {
      if (!file) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        showError('Format foto KTP/KTM harus JPG, PNG, atau WEBP.');
        fileInput.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        showError('Ukuran file foto KTP/KTM maksimal 5 MB.');
        fileInput.value = '';
        return;
      }
      showError('');
      const reader = new FileReader();
      reader.onload = (e) => {
        previewImg.src = e.target.result;
        fileNameEl.textContent = `${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
        placeholder.classList.add('hidden');
        previewWrap.classList.remove('hidden');
      };
      reader.readAsDataURL(file);
    }

    dropzone.addEventListener('click', (e) => {
      if (e.target === removeBtn) return;
      fileInput.click();
    });

    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files[0]) {
        handleFile(fileInput.files[0]);
      }
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove('drag-over');
      });
    });

    dropzone.addEventListener('drop', (e) => {
      const files = e.dataTransfer?.files;
      if (files && files[0]) {
        const dt = new DataTransfer();
        dt.items.add(files[0]);
        fileInput.files = dt.files;
        handleFile(files[0]);
      }
    });

    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.value = '';
      previewImg.src = '';
      previewWrap.classList.add('hidden');
      placeholder.classList.remove('hidden');
    });
  }

  /* ---------- Submit Booking Handler ---------- */

  async function submitBookingForm() {
    showError('');

    const user = App.getCachedUser();
    if (!user || user.role !== 'pengunjung') {
      App.openVisitorAuthModal({
        title: 'Login Pengunjung Diperlukan',
        subtitle: 'Silakan masuk atau daftar terlebih dahulu untuk mengirim pesanan. Nama dan No. WhatsApp akan otomatis terisi.',
        redirectUrl: getCurrentRelativeUrl(),
        onSuccess: (loggedUser) => {
          applyUserAutoFill(loggedUser);
        },
      });
      return;
    }

    const form = document.getElementById('visitor-booking-form');
    const checkin = document.getElementById('bk-checkin').value;
    const checkout = document.getElementById('bk-checkout').value;
    const nama = document.getElementById('bk-nama').value.trim();
    const wa = document.getElementById('bk-whatsapp').value.trim();
    const fileInput = document.getElementById('bk-ktp');
    const setuju = document.getElementById('bk-setuju').checked;

    const clientErrors = [];
    if (App.diffDaysISO(checkin, checkout) < 1) {
      clientErrors.push({ field: 'tanggal_checkout', detail: 'Harus lebih besar dari tanggal check-in (minimal 1 malam).' });
    }
    if (selectedUnit && selectedUnit.is_available === false) {
      clientErrors.push({ field: 'id_unit', detail: 'Unit yang dipilih sudah terisi pada tanggal ini. Pilih unit lain atau ubah tanggal.' });
    }
    if (nama.length < 3) {
      clientErrors.push({ field: 'nama_pemesan', detail: 'Nama lengkap sesuai KTP minimal 3 karakter.' });
    }
    if (wa.replace(/[^0-9+]/g, '').length < 9) {
      clientErrors.push({ field: 'no_whatsapp', detail: 'Masukkan nomor WhatsApp aktif yang valid.' });
    }
    if (!fileInput.files || !fileInput.files[0]) {
      clientErrors.push({ field: 'foto_ktp', detail: 'Wajib mengunggah foto KTP / KTM untuk verifikasi identitas.' });
    }
    if (!setuju) {
      clientErrors.push({ field: 'setuju_tata_tertib', detail: 'Centang persetujuan tata tertib camping terlebih dahulu.' });
    }

    if (clientErrors.length > 0) {
      showError('Mohon lengkapi seluruh kolom wajib berikut:', clientErrors);
      return;
    }

    const btn = document.getElementById('btn-submit-booking');
    const origText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span>Mengirim Pesanan &amp; Mengunggah KTP...</span>';

    try {
      const fd = new FormData(form);
      fd.set('setuju_tata_tertib', '1');
      fd.set('jumlah_orang', String(jumlahOrang));

      const res = await App.apiRequest('api/sewa-camping.php', {
        method: 'POST',
        body: fd,
      });

      const d = res.data;
      const summaryBody = document.getElementById('success-summary-body');
      summaryBody.innerHTML = `
        <div class="flex justify-between"><span class="text-[#9DB5A6]">ID Reservasi</span><span class="font-mono-code font-bold text-emerald-300">${App.escapeHtml(d.id_sewa_camping)}</span></div>
        <div class="flex justify-between"><span class="text-[#9DB5A6]">Unit</span><span class="font-bold text-white">${App.escapeHtml(d.nama_unit)}</span></div>
        <div class="flex justify-between"><span class="text-[#9DB5A6]">Pemesan</span><span class="font-semibold text-white">${App.escapeHtml(d.nama_pemesan)} (${App.escapeHtml(d.no_whatsapp)})</span></div>
        <div class="flex justify-between"><span class="text-[#9DB5A6]">Jadwal</span><span class="font-mono-code">${App.escapeHtml(d.tanggal_checkin)} &rarr; ${App.escapeHtml(d.tanggal_checkout)} (${d.jumlah_malam} mlm)</span></div>
        <div class="flex justify-between"><span class="text-[#9DB5A6]">Status</span><span class="font-mono-code font-bold text-amber-300">${App.escapeHtml(d.status_sewa)}</span></div>
        <div class="flex justify-between pt-2 border-t border-white/10"><span class="text-[#9DB5A6] font-bold">Total Biaya</span><span class="text-base font-extrabold text-[#4ADE80]">${App.formatIDR(d.total_sewa_idr)}</span></div>
      `;
      document.getElementById('booking-success-modal').classList.remove('hidden');

      await refreshUnitsAvailability();
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED' || err.status === 401) {
        window.location.href = `login.html?redirect=${encodeURIComponent(getCurrentRelativeUrl())}`;
      } else {
        showError(err.message || 'Gagal mengirim pemesanan.', err.errors || []);
      }
    } finally {
      btn.disabled = false;
      btn.innerHTML = origText;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const qs = new URLSearchParams(window.location.search);
    selectedPaket = qs.get('paket') === 'kavling' ? 'kavling' : 'aframe';
    const paramTipe = qs.get('tipe') || 'kecil';
    const paramUnit = qs.get('unit') || '';
    const today = App.getTodayLocalISO();
    const paramIn = qs.get('checkin') && /^\d{4}-\d{2}-\d{2}$/.test(qs.get('checkin')) ? qs.get('checkin') : today;
    const paramOut =
      qs.get('checkout') && /^\d{4}-\d{2}-\d{2}$/.test(qs.get('checkout')) && qs.get('checkout') > paramIn
        ? qs.get('checkout')
        : App.addDaysISO(paramIn, 1);

    const checkinEl = document.getElementById('bk-checkin');
    const checkoutEl = document.getElementById('bk-checkout');
    checkinEl.value = paramIn;
    checkinEl.min = today;
    checkoutEl.value = paramOut;

    checkinEl.addEventListener('change', () => {
      if (checkinEl.value && checkoutEl.value <= checkinEl.value) {
        checkoutEl.value = App.addDaysISO(checkinEl.value, 1);
      }
      refreshUnitsAvailability();
    });
    checkoutEl.addEventListener('change', () => refreshUnitsAvailability());
    document.getElementById('bk-unit').addEventListener('change', syncSelectedUnitUI);

    // Stepper buttons
    document.getElementById('btn-orang-minus').addEventListener('click', () => {
      if (jumlahOrang > 1) {
        jumlahOrang -= 1;
        syncSelectedUnitUI();
      }
    });
    document.getElementById('btn-orang-plus').addEventListener('click', () => {
      const maxCap = Number(selectedUnit?.kapasitas_orang) || 4;
      if (jumlahOrang < maxCap) {
        jumlahOrang += 1;
        syncSelectedUnitUI();
      }
    });

    // Auth modal triggers
    const openAuth = () => {
      App.openVisitorAuthModal({
        title: 'Masuk / Daftar Pengunjung',
        subtitle: 'Setelah berhasil login atau mendaftar, Nama Lengkap dan No. WhatsApp akan otomatis diisikan ke formulir pemesanan.',
        redirectUrl: getCurrentRelativeUrl(),
        onSuccess: (u) => applyUserAutoFill(u),
      });
    };
    document.getElementById('booking-auth-pill')?.addEventListener('click', () => {
      if (!App.getCachedUser() || App.getCachedUser().role !== 'pengunjung') openAuth();
    });
    document.getElementById('btn-banner-login')?.addEventListener('click', openAuth);

    document.getElementById('btn-book-again')?.addEventListener('click', () => {
      document.getElementById('booking-success-modal').classList.add('hidden');
      document.getElementById('bk-ktp').value = '';
      document.getElementById('ktp-preview-wrap').classList.add('hidden');
      document.getElementById('ktp-placeholder').classList.remove('hidden');
      document.getElementById('bk-setuju').checked = false;
    });

    initKtpDropzone();

    document.getElementById('visitor-booking-form').addEventListener('submit', (e) => {
      e.preventDefault();
      submitBookingForm();
    });

    const user = await App.fetchCurrentUser();
    if (!user || user.role !== 'pengunjung') {
      window.location.href = `login.html?redirect=${encodeURIComponent(getCurrentRelativeUrl())}`;
      return;
    }

    applyUserAutoFill(user);
    await refreshUnitsAvailability(paramUnit, paramTipe);
  });
})();
