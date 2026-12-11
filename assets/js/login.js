/**
 * DesaWise — Logika Halaman Login Admin (login.html)
 * Siap dihubungkan ke endpoint autentikasi Backend tanpa mengubah atribut input (`name="username"`, `name="password"`).
 */

(function () {
  'use strict';

  const DW = window.DesaWise;
  if (!DW) return;

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('admin-login-form');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.getElementById('toggle-password');
    const alertBox = document.getElementById('login-alert');

    function showAlert(message, type) {
      if (!alertBox) return;
      alertBox.textContent = message;
      alertBox.className = 'mb-5 rounded-xl px-4 py-3 text-xs font-medium border animate-fade-in';
      if (type === 'error') {
        alertBox.classList.add('bg-rose-50', 'border-rose-200', 'text-rose-700');
      } else {
        alertBox.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-800');
      }
      alertBox.classList.remove('hidden');
    }

    if (toggleBtn && passwordInput) {
      toggleBtn.addEventListener('click', () => {
        const isHidden = passwordInput.type === 'password';
        passwordInput.type = isHidden ? 'text' : 'password';
      });
    }

    if (form) {
      form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        if (!username || !password) {
          showAlert('Username dan password wajib diisi sebelum melanjutkan.', 'error');
          if (!username) usernameInput.focus();
          else passwordInput.focus();
          return;
        }

        const payload = { username, password };

        if (DW.API_CONFIG.USE_LIVE_API) {
          try {
            const res = await fetch(DW.API_CONFIG.ENDPOINTS.LOGIN, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) {
              showAlert(data.message || 'Username atau password tidak valid.', 'error');
              return;
            }
            localStorage.setItem(
              DW.STORAGE_KEYS.AUTH_SESSION,
              JSON.stringify({ username, loggedInAt: new Date().toISOString(), token: data.token || null })
            );
            window.location.href = 'dashboard.html';
          } catch {
            showAlert('Gagal menghubungi server API Backend. Pastikan layanan Backend berjalan.', 'error');
          }
          return;
        }

        // Mode Simulasi Frontend (Tanpa DB)
        localStorage.setItem(
          DW.STORAGE_KEYS.AUTH_SESSION,
          JSON.stringify({
            username,
            role: 'Admin Operasional',
            loggedInAt: new Date().toISOString(),
            mode: 'frontend_preview',
          })
        );
        showAlert(`Login berhasil sebagai "${username}". Mengalihkan ke Dashboard...`, 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 450);
      });
    }
  });
})();
