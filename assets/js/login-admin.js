/**
 * DesaWise / Puncak Ratu — Logika Login Admin (login-admin.html)
 * Terhubung ke api/auth.php (action=login_admin) untuk role 'admin' / 'pengelola'.
 */

(function () {
  'use strict';

  const App = window.DesaWiseApp;
  if (!App) return;

  document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('admin-login-form');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.getElementById('toggle-password');
    const alertBox = document.getElementById('admin-login-alert');
    const submitBtn = document.getElementById('btn-admin-submit');

    function showAlert(msg, type = 'error') {
      alertBox.textContent = msg;
      alertBox.className = 'mb-5 rounded-xl px-4 py-3 text-xs font-semibold border animate-fade-in';
      if (type === 'success') {
        alertBox.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-800');
      } else {
        alertBox.classList.add('bg-rose-50', 'border-rose-200', 'text-rose-700');
      }
      alertBox.classList.remove('hidden');
    }

    // Jika sudah login sebagai admin/pengelola, langsung arahkan ke dashboard
    const existing = await App.fetchCurrentUser();
    if (existing && (existing.role === 'admin' || existing.role === 'pengelola')) {
      window.location.href = 'dashboard.html';
      return;
    }

    toggleBtn?.addEventListener('click', () => {
      passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = usernameInput.value.trim();
      const password = passwordInput.value;

      if (!username || !password) {
        showAlert('Username dan password admin wajib diisi.');
        return;
      }

      submitBtn.disabled = true;
      try {
        await App.apiRequest('api/auth.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'login_admin',
            username,
            password,
          }),
        });
        showAlert('Login admin berhasil! Mengalihkan ke Dashboard Operasional...', 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 350);
      } catch (err) {
        showAlert(err.message || 'Username atau password admin tidak valid.');
        submitBtn.disabled = false;
      }
    });
  });
})();
