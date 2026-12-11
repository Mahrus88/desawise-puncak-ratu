<?php
/**
 * DesaWise / Puncak Ratu — Konfigurasi Koneksi MySQL (PDO) & Helper API PHP Native
 * Database: db_desawise (host: 127.0.0.1, user: root, pass: "")
 */

declare(strict_types=1);

date_default_timezone_set('Asia/Jakarta');

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 86400 * 7,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

const DB_HOST = '127.0.0.1';
const DB_PORT = '3306';
const DB_NAME = 'db_desawise';
const DB_USER = 'root';
const DB_PASS = '';

/**
 * Mengembalikan koneksi PDO tunggal ke db_desawise dan memastikan kolom ekstensi tersedia.
 */
function getDB(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', DB_HOST, DB_PORT, DB_NAME);
    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        ensureSchemaExtensions($pdo);
        return $pdo;
    } catch (PDOException $e) {
        jsonError(
            'Gagal terhubung ke database MySQL db_desawise. Pastikan layanan MySQL XAMPP aktif.',
            500,
            'DB_CONNECTION_ERROR',
            [['field' => 'database', 'detail' => $e->getMessage()]]
        );
    }
}

/**
 * Migrasi ringan idempoten agar kolom pengunjung & KTP selalu tersedia di db_desawise
 * tanpa mengubah kolom inti kontrak DE/BI.
 */
function ensureSchemaExtensions(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    try {
        // 1. Cek enum role di users
        $roleCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'role'")->fetch();
        if ($roleCol && stripos((string) $roleCol['Type'], 'pengunjung') === false) {
            $pdo->exec("ALTER TABLE users MODIFY COLUMN role ENUM('admin','pengelola','pengunjung') NOT NULL DEFAULT 'pengunjung'");
        }

        // 2. Cek kolom no_whatsapp di users
        $waCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'no_whatsapp'")->fetch();
        if (!$waCol) {
            $pdo->exec("ALTER TABLE users ADD COLUMN no_whatsapp VARCHAR(30) NULL AFTER username");
        }

        // 3. Cek kolom tambahan pada transaksi_sewa_camping
        $existingCols = [];
        foreach ($pdo->query("SHOW COLUMNS FROM transaksi_sewa_camping")->fetchAll() as $col) {
            $existingCols[$col['Field']] = true;
        }

        $alterParts = [];
        if (empty($existingCols['user_id'])) {
            $alterParts[] = "ADD COLUMN user_id INT(11) NULL AFTER status_sewa";
        }
        if (empty($existingCols['nama_pemesan'])) {
            $alterParts[] = "ADD COLUMN nama_pemesan VARCHAR(120) NULL";
        }
        if (empty($existingCols['no_whatsapp'])) {
            $alterParts[] = "ADD COLUMN no_whatsapp VARCHAR(30) NULL";
        }
        if (empty($existingCols['jumlah_orang'])) {
            $alterParts[] = "ADD COLUMN jumlah_orang INT(11) NULL DEFAULT 2";
        }
        if (empty($existingCols['foto_ktp'])) {
            $alterParts[] = "ADD COLUMN foto_ktp VARCHAR(255) NULL";
        }
        if (empty($existingCols['setuju_tata_tertib'])) {
            $alterParts[] = "ADD COLUMN setuju_tata_tertib TINYINT(1) NOT NULL DEFAULT 1";
        }

        if (!empty($alterParts)) {
            $pdo->exec("ALTER TABLE transaksi_sewa_camping " . implode(', ', $alterParts));
        }
    } catch (Throwable $e) {
        // Jangan gagalkan request jika user DB tidak punya hak ALTER; error akan terlaporkan saat query jika perlu
    }
}

function jsonResponse(array $payload, int $statusCode = 200): never
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonError(string $message, int $statusCode = 400, string $code = 'VALIDATION_ERROR', array $errors = []): never
{
    $payload = [
        'status'  => 'error',
        'code'    => $code,
        'message' => $message,
    ];
    if (!empty($errors)) {
        $payload['errors'] = $errors;
    }
    jsonResponse($payload, $statusCode);
}

/**
 * Membaca payload dari JSON body atau $_POST secara otomatis.
 */
function getRequestData(): array
{
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($contentType, 'application/json') !== false) {
        $raw = file_get_contents('php://input');
        $decoded = json_decode($raw ?: '{}', true);
        return is_array($decoded) ? $decoded : [];
    }
    return $_POST;
}

function getCurrentUser(): ?array
{
    $u = $_SESSION['desawise_user'] ?? null;
    return is_array($u) ? $u : null;
}

function requireAuth(array $allowedRoles = []): array
{
    $user = getCurrentUser();
    if (!$user) {
        jsonError('Silakan login terlebih dahulu untuk mengakses fitur ini.', 401, 'AUTH_REQUIRED');
    }
    if (!empty($allowedRoles) && !in_array($user['role'] ?? '', $allowedRoles, true)) {
        jsonError('Anda tidak memiliki izin untuk mengakses resource ini.', 403, 'FORBIDDEN');
    }
    return $user;
}

function isValidDateISO(string $date): bool
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        return false;
    }
    $dt = DateTime::createFromFormat('Y-m-d', $date);
    return $dt !== false && $dt->format('Y-m-d') === $date;
}

function normalizeTimeHMS(string $time): string
{
    $t = trim($time);
    if (preg_match('/^\d{2}:\d{2}$/', $t)) {
        return $t . ':00';
    }
    return $t;
}

function isValidTimeHMS(string $time): bool
{
    return (bool) preg_match('/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/', $time);
}

/**
 * Menghasilkan ID transaksi unik berurutan sesuai kontrak DE/BI:
 * KJN-YYYYMMDD-001, PRK-YYYYMMDD-001, CMP-YYYYMMDD-001
 */
function generateNextTransactionId(PDO $pdo, string $table, string $idColumn, string $prefix, string $dateISO): string
{
    $cleanDate = str_replace('-', '', $dateISO);
    $base = $prefix . '-' . $cleanDate . '-';

    $stmt = $pdo->prepare("SELECT {$idColumn} FROM {$table} WHERE {$idColumn} LIKE ? ORDER BY {$idColumn} DESC LIMIT 1");
    $stmt->execute([$base . '%']);
    $lastId = $stmt->fetchColumn();

    $nextSeq = 1;
    if ($lastId && is_string($lastId) && str_starts_with($lastId, $base)) {
        $seqPart = (int) substr($lastId, strlen($base));
        if ($seqPart > 0) {
            $nextSeq = $seqPart + 1;
        }
    }

    return $base . str_pad((string) $nextSeq, 3, '0', STR_PAD_LEFT);
}
