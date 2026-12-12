/**
 * DesaWise / Puncak Ratu — Logika Halaman Utama (index.html)
 * Terhubung langsung ke api/master.php, api/auth.php, dan api/sewa-camping.php?mine=1.
 * Menjalankan gerbang Login/Registrasi Pengunjung saat tombol "Lihat Detail & Booking" diklik.
 */

(function () {
  'use strict';

  const App = window.DesaWiseApp;
  if (!App) return;

  function renderNavAuth(user) {
    const guestEl = document.getElementById('nav-visitor-guest');
    const loggedEl = document.getElementById('nav-visitor-logged');
    const nameEl = document.getElementById('nav-visitor-name');

    if (user && user.role === 'pengunjung') {
      guestEl?.classList.add('hidden');
      loggedEl?.classList.remove('hidden');
      if (nameEl) nameEl.textContent = user.nama || user.username;
    } else {
      guestEl?.classList.remove('hidden');
      loggedEl?.classList.add('hidden');
    }
  }

  function renderMasterCatalog(masterData) {
    const tarifList = masterData.master_tarif_layanan || [];
    const unitList = masterData.master_unit_camping || [];

    const findTarif = (id) => tarifList.find((t) => t.id_tarif === id);
    const tTiket = findTarif('TRF-01');
    const tKecil = findTarif('TRF-03');
    const tBesar = findTarif('TRF-04');

    if (tTiket) {
      const formatted = App.formatIDR(tTiket.tarif_idr);
      const barTiket = document.getElementById('bar-harga-tiket');
      const footerTiket = document.getElementById('footer-harga-tiket');
      if (barTiket) barTiket.textContent = formatted;
      if (footerTiket) footerTiket.textContent = formatted;
    }

    if (tKecil) {
      const formatted = App.formatIDR(tKecil.tarif_idr);
      const cardKecil = document.getElementById('card-harga-kecil');
      const footerKecil = document.getElementById('footer-harga-kecil');
      if (cardKecil) cardKecil.textContent = formatted;
      if (footerKecil) footerKecil.textContent = formatted;
    }

    if (tBesar) {
      const cardBesar = document.getElementById('card-harga-besar');
      if (cardBesar) cardBesar.textContent = App.formatIDR(tBesar.tarif_idr);
    }

    // Sinkronkan kapasitas & ketersediaan real-time dari master_unit_camping
    const kecilUnits = unitList.filter((u) => u.tipe_unit === 'kecil');
    const besarUnits = unitList.filter((u) => u.tipe_unit === 'besar');
    const totalAvail = unitList.filter((u) => u.is_available !== false && u.status_unit === 'tersedia').length;

    const badgeAframe = document.getElementById('badge-avail-aframe');
    if (badgeAframe && unitList.length > 0) {
      badgeAframe.textContent = `${totalAvail}/${unitList.length} Unit Tersedia`;
    }

    if (kecilUnits.length > 0) {
      const capK = kecilUnits[0].kapasitas_orang || 4;
      const availK = kecilUnits.filter((u) => u.is_available !== false && u.status_unit === 'tersedia').length;
      const capKecilEl = document.getElementById('tier-cap-kecil');
      if (capKecilEl) capKecilEl.textContent = `Kapasitas 2-${capK} orang • ${availK}/${kecilUnits.length} tersedia`;
    }

    if (besarUnits.length > 0) {
      const capB = besarUnits[0].kapasitas_orang || 8;
      const availB = besarUnits.filter((u) => u.is_available !== false && u.status_unit === 'tersedia').length;
      const capBesarEl = document.getElementById('tier-cap-besar');
      if (capBesarEl) capBesarEl.textContent = `Kapasitas hingga ${capB} orang • ${availB}/${besarUnits.length} tersedia`;
    }

    // Jika ada tarif kavling di master_tarif_layanan, sinkronkan otomatis
    const tKavling = tarifList.find((t) => /kavling|tenda/i.test(String(t.kode_item || '') + ' ' + String(t.nama_item || '')));
    if (tKavling) {
      const cardKavling = document.getElementById('card-harga-kavling');
      if (cardKavling) cardKavling.textContent = App.formatIDR(tKavling.tarif_idr);
    }
  }

  async function handleBookingNavigation(paket, tipe, unitId) {
    const today = App.getTodayLocalISO();
    const tomorrow = App.addDaysISO(today, 1);

    const params = new URLSearchParams();
    if (paket) params.set('paket', paket);
    if (tipe) params.set('tipe', tipe);
    if (unitId) params.set('unit', unitId);
    params.set('checkin', today);
    params.set('checkout', tomorrow);
    const targetUrl = `booking.html?${params.toString()}`;

    // Verifikasi sesi login pengunjung secara real-time melalui api/auth.php?action=me
    const user = await App.fetchCurrentUser();
    renderNavAuth(user);
    if (!user || user.role !== 'pengunjung') {
      window.location.href = `login.html?redirect=${encodeURIComponent(targetUrl)}`;
      return;
    }

    window.location.href = targetUrl;
  }

  function initTierSelection() {
    const tierRows = document.querySelectorAll('[data-tier-select]');
    const btnAframe = document.getElementById('btn-book-aframe');

    function selectTier(tier) {
      tierRows.forEach((row) => {
        row.classList.toggle('is-selected', row.dataset.tierSelect === tier);
      });
      if (btnAframe) {
        btnAframe.dataset.bookTipe = tier;
      }
    }

    tierRows.forEach((row) => {
      row.addEventListener('click', () => selectTier(row.dataset.tierSelect));
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectTier(row.dataset.tierSelect);
        }
      });
    });
  }

  function attachBookingTriggers() {
    document.querySelectorAll('.btn-booking-trigger').forEach((btn) => {
      if (btn.dataset.bound === '1') return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        handleBookingNavigation(
          btn.dataset.bookPaket || 'aframe',
          btn.dataset.bookTipe || 'kecil',
          btn.dataset.bookUnit || ''
        );
      });
    });
  }

  async function openMyBookingsModal() {
    const modal = document.getElementById('my-bookings-modal');
    const listEl = document.getElementById('my-bookings-list');
    if (!modal || !listEl) return;

    modal.classList.remove('hidden');
    listEl.innerHTML = `<p class="text-xs text-[#9DB5A6] text-center py-8">Memuat riwayat pesanan Anda...</p>`;

    try {
      const res = await App.apiRequest('api/sewa-camping.php?mine=1');
      const rows = res.data || [];
      if (rows.length === 0) {
        listEl.innerHTML = `
          <div class="text-center py-8 space-y-2">
            <p class="text-sm font-bold text-white">Belum Ada Pesanan Camping</p>
            <p class="text-xs text-[#9DB5A6]">Pilih paket pada katalog untuk membuat reservasi pertama Anda.</p>
          </div>
        `;
        return;
      }

      const statusBadgeMap = {
        booked: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
        checkin: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
        selesai: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
        batal: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
      };

      listEl.innerHTML = rows
        .map(
          (r) => `
          <div class="forest-card-inner rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="font-mono-code text-xs font-bold text-emerald-300">${App.escapeHtml(r.id_sewa_camping)}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-mono-code font-bold border ${statusBadgeMap[r.status_sewa] || 'bg-white/10 text-white'}">${App.escapeHtml(r.status_sewa)}</span>
              </div>
              <p class="text-sm font-bold text-white mt-1">${App.escapeHtml(r.nama_unit)} <span class="text-xs font-normal text-[#9DB5A6]">(${r.jumlah_orang || '-'} org)</span></p>
              <p class="text-xs text-[#9DB5A6] mt-0.5">${App.formatDateIndo(r.tanggal_checkin)} &rarr; ${App.formatDateIndo(r.tanggal_checkout)} (${r.jumlah_malam} malam)</p>
            </div>
            <div class="text-left sm:text-right">
              <p class="text-base font-extrabold text-[#4ADE80]">${App.formatIDR(r.total_sewa_idr)}</p>
              <p class="text-[11px] text-[#9DB5A6]">${r.foto_ktp ? 'KTP/KTM Terunggah' : 'Tanpa Lampiran'}</p>
            </div>
          </div>
        `
        )
        .join('');
    } catch (err) {
      listEl.innerHTML = `<p class="text-xs text-rose-300 text-center py-6">${App.escapeHtml(err.message || 'Gagal memuat pesanan.')}</p>`;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const today = App.getTodayLocalISO();
    const tomorrow = App.addDaysISO(today, 1);

    initTierSelection();
    attachBookingTriggers();

    document.getElementById('btn-nav-visitor-auth')?.addEventListener('click', () => {
      App.openVisitorAuthModal({
        title: 'Masuk / Daftar Pengunjung',
        subtitle: 'Kelola reservasi Wisata & Camping Mandiri Puncak Ratu dan pantau status pesanan Anda.',
        redirectUrl: 'index.html',
        onSuccess: (user) => renderNavAuth(user),
      });
    });

    document.getElementById('btn-visitor-logout')?.addEventListener('click', async () => {
      await App.logout();
      renderNavAuth(null);
    });

    document.getElementById('btn-my-bookings')?.addEventListener('click', openMyBookingsModal);
    document.getElementById('close-my-bookings')?.addEventListener('click', () => {
      document.getElementById('my-bookings-modal')?.classList.add('hidden');
    });

    const [user, masterRes] = await Promise.all([
      App.fetchCurrentUser(),
      App.fetchMasterData(today, tomorrow),
    ]);

    renderNavAuth(user);
    renderMasterCatalog(masterRes.data);
  });
})();
