<?php
/**
 * DesaWise / Puncak Ratu — API Autentikasi (Pengunjung & Admin)
 * Endpoints:
 *   GET  api/auth.php?action=me
 *   POST api/auth.php  { action: "register_pengunjung", nama, username, no_whatsapp, password }
 *   POST api/auth.php  { action: "login_pengunjung", username, password }
 *   POST api/auth.php  { action: "login_admin", username, password }
 *   POST api/auth.php  { action: "logout" }
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$data = $method === 'GET' ? $_GET : getRequestData();
$action = trim((string) ($data['action'] ?? ($_GET['action'] ?? '')));

if ($method === 'GET' && ($action === '' || $action === 'me')) {
    $user = getCurrentUser();
    if ($user) {
        // Sinkronisasi data terbaru dari DB jika masih ada
        $pdo = getDB();
        $stmt = $pdo->prepare('SELECT id, nama, username, no_whatsapp, role FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([$user['id']]);
        $fresh = $stmt->fetch();
        if ($fresh) {
            $_SESSION['desawise_user'] = $fresh;
            $user = $fresh;
        } else {
            unset($_SESSION['desawise_user']);
            $user = null;
        }
    }
    jsonResponse([
        'status' => 'success',
        'data'   => ['user' => $user],
    ]);
}

if ($method !== 'POST') {
    jsonError('Method tidak diizinkan.', 405, 'METHOD_NOT_ALLOWED');
}

$pdo = getDB();

switch ($action) {
    case 'register_pengunjung':
        $nama = trim((string) ($data['nama'] ?? ''));
        $username = trim((string) ($data['username'] ?? ''));
        $noWa = trim((string) ($data['no_whatsapp'] ?? ''));
        $password = (string) ($data['password'] ?? '');

        $errors = [];
        if (mb_strlen($nama) < 3) {
            $errors[] = ['field' => 'nama', 'detail' => 'Nama lengkap minimal 3 karakter.'];
        }
        if (!preg_match('/^[a-zA-Z0-9._-]{3,50}$/', $username)) {
            $errors[] = ['field' => 'username', 'detail' => 'Username harus 3–50 karakter (huruf, angka, titik, garis bawah, atau strip).'];
        }
        $cleanWa = preg_replace('/[^0-9+]/', '', $noWa);
        if (strlen($cleanWa) < 9 || strlen($cleanWa) > 18) {
            $errors[] = ['field' => 'no_whatsapp', 'detail' => 'Nomor WhatsApp tidak valid (9–18 digit).'];
        }
        if (strlen($password) < 6) {
            $errors[] = ['field' => 'password', 'detail' => 'Password minimal 6 karakter.'];
        }

        if (!empty($errors)) {
            jsonError('Data registrasi tidak valid.', 400, 'VALIDATION_ERROR', $errors);
        }

        // Cek duplikasi username
        $check = $pdo->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
        $check->execute([$username]);
        if ($check->fetch()) {
            jsonError('Username sudah terdaftar. Silakan gunakan username lain atau langsung login.', 409, 'USERNAME_EXISTS', [
                ['field' => 'username', 'detail' => 'Username sudah digunakan.'],
            ]);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $insert = $pdo->prepare(
            "INSERT INTO users (nama, username, no_whatsapp, password, role) VALUES (?, ?, ?, ?, 'pengunjung')"
        );
        $insert->execute([$nama, $username, $cleanWa, $hash]);
        $newId = (int) $pdo->lastInsertId();

        $userSession = [
            'id'          => $newId,
            'nama'        => $nama,
            'username'    => $username,
            'no_whatsapp' => $cleanWa,
            'role'        => 'pengunjung',
        ];
        $_SESSION['desawise_user'] = $userSession;

        jsonResponse([
            'status'  => 'success',
            'message' => 'Registrasi berhasil! Anda telah masuk sebagai pengunjung.',
            'data'    => ['user' => $userSession],
        ], 201);

    case 'login_pengunjung':
        $identifier = trim((string) ($data['username'] ?? ($data['identifier'] ?? '')));
        $password = (string) ($data['password'] ?? '');

        if ($identifier === '' || $password === '') {
            jsonError('Username / No. WhatsApp dan password wajib diisi.', 400, 'VALIDATION_ERROR');
        }

        $stmt = $pdo->prepare(
            "SELECT id, nama, username, no_whatsapp, password, role
             FROM users
             WHERE (username = ? OR no_whatsapp = ?) AND role = 'pengunjung'
             LIMIT 1"
        );
        $stmt->execute([$identifier, $identifier]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, (string) $user['password'])) {
            jsonError('Username/WhatsApp atau password pengunjung tidak cocok.', 401, 'INVALID_CREDENTIALS');
        }

        $userSession = [
            'id'          => (int) $user['id'],
            'nama'        => $user['nama'],
            'username'    => $user['username'],
            'no_whatsapp' => $user['no_whatsapp'] ?? '',
            'role'        => $user['role'],
        ];
        $_SESSION['desawise_user'] = $userSession;

        jsonResponse([
            'status'  => 'success',
            'message' => 'Login pengunjung berhasil.',
            'data'    => ['user' => $userSession],
        ]);

    case 'login_admin':
        $username = trim((string) ($data['username'] ?? ''));
        $password = (string) ($data['password'] ?? '');

        if ($username === '' || $password === '') {
            jsonError('Username dan password admin wajib diisi.', 400, 'VALIDATION_ERROR');
        }

        $stmt = $pdo->prepare(
            "SELECT id, nama, username, no_whatsapp, password, role
             FROM users
             WHERE username = ? AND role IN ('admin', 'pengelola')
             LIMIT 1"
        );
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, (string) $user['password'])) {
            jsonError('Username atau password admin/pengelola tidak valid.', 401, 'INVALID_CREDENTIALS');
        }

        $userSession = [
            'id'          => (int) $user['id'],
            'nama'        => $user['nama'],
            'username'    => $user['username'],
            'no_whatsapp' => $user['no_whatsapp'] ?? '',
            'role'        => $user['role'],
        ];
        $_SESSION['desawise_user'] = $userSession;

        jsonResponse([
            'status'  => 'success',
            'message' => 'Login admin berhasil.',
            'data'    => ['user' => $userSession],
        ]);

    case 'logout':
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();

        jsonResponse([
            'status'  => 'success',
            'message' => 'Anda telah keluar dari sesi.',
        ]);

    default:
        jsonError('Action autentikasi tidak dikenal.', 400, 'INVALID_ACTION');
}
