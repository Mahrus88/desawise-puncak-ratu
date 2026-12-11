<?php
/**
 * DesaWise / Puncak Ratu — API Transaksi Sewa Rumah Camping + Upload KTP/KTM
 * GET  api/sewa-camping.php                    -> Admin/Pengelola: semua reservasi
 * GET  api/sewa-camping.php?mine=1             -> Pengunjung: pesanan milik sendiri
 * GET  api/sewa-camping.php?check_availability=1&tanggal_checkin=...&tanggal_checkout=... -> Publik: cek slot
 * POST api/sewa-camping.php                    -> Buat reservasi baru (multipart/form-data atau JSON)
 * POST api/sewa-camping.php (action=update_status) -> Admin/Pengelola: ubah status booked/checkin/selesai/batal
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

const VALID_CAMPING_STATUSES = ['booked', 'checkin', 'selesai', 'batal'];
const LOCKING_STATUSES = ['booked', 'checkin', 'selesai'];
const MAX_KTP_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Cek konflik rentang tanggal [checkin, checkout) untuk unit camping tertentu.
 */
function findConflict(PDO $pdo, string $idUnit, string $checkin, string $checkout, ?string $excludeId = null): ?array
{
    $sql = "SELECT id_sewa_camping, id_unit, tanggal_checkin, tanggal_checkout, status_sewa
            FROM transaksi_sewa_camping
            WHERE id_unit = ?
              AND status_sewa IN ('booked', 'checkin', 'selesai')
              AND tanggal_checkin < ?
              AND tanggal_checkout > ?";
    $params = [$idUnit, $checkout, $checkin];

    if ($excludeId !== null) {
        $sql .= " AND id_sewa_camping <> ?";
        $params[] = $excludeId;
    }
    $sql .= " LIMIT 1";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();
    return $row ?: null;
}

if ($method === 'GET') {
    // 1. Cek ketersediaan publik tanpa mengekspos data pribadi pengunjung
    if (!empty($_GET['check_availability'])) {
        $checkin = trim((string) ($_GET['tanggal_checkin'] ?? ''));
        $checkout = trim((string) ($_GET['tanggal_checkout'] ?? ''));
        if (!isValidDateISO($checkin) || !isValidDateISO($checkout) || $checkout <= $checkin) {
            jsonError('Rentang tanggal check-in dan check-out tidak valid.', 400, 'VALIDATION_ERROR');
        }

        $units = $pdo->query(
            "SELECT u.id_unit, u.kode_unit, u.nama_unit, u.tipe_unit, u.id_tarif, u.kapasitas_orang, u.status_unit,
                    t.tarif_idr AS tarif_malam_idr
             FROM master_unit_camping u
             JOIN master_tarif_layanan t ON t.id_tarif = u.id_tarif
             ORDER BY FIELD(u.tipe_unit, 'kecil', 'besar'), u.id_unit ASC"
        )->fetchAll();

        foreach ($units as &$u) {
            $conflict = findConflict($pdo, $u['id_unit'], $checkin, $checkout);
            $u['kapasitas_orang'] = (int) $u['kapasitas_orang'];
            $u['tarif_malam_idr'] = (int) $u['tarif_malam_idr'];
            $u['is_available'] = ($u['status_unit'] === 'tersedia') && ($conflict === null);
            $u['conflict'] = $conflict ? [
                'tanggal_checkin'  => $conflict['tanggal_checkin'],
                'tanggal_checkout' => $conflict['tanggal_checkout'],
                'status_sewa'      => $conflict['status_sewa'],
            ] : null;
        }
        unset($u);

        jsonResponse(['status' => 'success', 'data' => $units]);
    }

    // 2. Pesanan milik pengunjung yang sedang login
    if (!empty($_GET['mine'])) {
        $user = requireAuth(['pengunjung', 'admin', 'pengelola']);
        $stmt = $pdo->prepare(
            "SELECT s.id_sewa_camping, s.id_unit, u.kode_unit, u.nama_unit, u.tipe_unit, u.kapasitas_orang,
                    s.id_tarif, s.tanggal_checkin, s.tanggal_checkout, s.jumlah_malam,
                    s.tarif_malam_idr, s.total_sewa_idr, s.status_sewa,
                    s.nama_pemesan, s.no_whatsapp, s.jumlah_orang, s.foto_ktp, s.created_at
             FROM transaksi_sewa_camping s
             JOIN master_unit_camping u ON u.id_unit = s.id_unit
             WHERE s.user_id = ?
             ORDER BY s.created_at DESC"
        );
        $stmt->execute([$user['id']]);
        $rows = $stmt->fetchAll();

        foreach ($rows as &$r) {
            $r['jumlah_malam'] = (int) $r['jumlah_malam'];
            $r['tarif_malam_idr'] = (int) $r['tarif_malam_idr'];
            $r['total_sewa_idr'] = (int) $r['total_sewa_idr'];
            $r['jumlah_orang'] = $r['jumlah_orang'] !== null ? (int) $r['jumlah_orang'] : null;
        }
        unset($r);

        jsonResponse(['status' => 'success', 'data' => $rows]);
    }

    // 3. Semua reservasi untuk Admin / Pengelola
    requireAuth(['admin', 'pengelola']);
    $rows = $pdo->query(
        "SELECT s.id_sewa_camping, s.id_unit, u.kode_unit, u.nama_unit, u.tipe_unit, u.kapasitas_orang,
                s.id_tarif, s.tanggal_checkin, s.tanggal_checkout, s.jumlah_malam,
                s.tarif_malam_idr, s.total_sewa_idr, s.status_sewa,
                s.user_id, s.nama_pemesan, s.no_whatsapp, s.jumlah_orang, s.foto_ktp, s.setuju_tata_tertib, s.created_at
         FROM transaksi_sewa_camping s
         JOIN master_unit_camping u ON u.id_unit = s.id_unit
         ORDER BY s.created_at DESC"
    )->fetchAll();

    foreach ($rows as &$r) {
        $r['jumlah_malam'] = (int) $r['jumlah_malam'];
        $r['tarif_malam_idr'] = (int) $r['tarif_malam_idr'];
        $r['total_sewa_idr'] = (int) $r['total_sewa_idr'];
        $r['jumlah_orang'] = $r['jumlah_orang'] !== null ? (int) $r['jumlah_orang'] : null;
    }
    unset($r);

    jsonResponse(['status' => 'success', 'data' => $rows]);
}

if ($method !== 'POST' && $method !== 'PATCH') {
    jsonError('Method tidak diizinkan.', 405, 'METHOD_NOT_ALLOWED');
}

$data = getRequestData();
$action = trim((string) ($data['action'] ?? ''));

// ==================== UPDATE STATUS (ADMIN ONLY) ====================
if ($method === 'PATCH' || $action === 'update_status') {
    requireAuth(['admin', 'pengelola']);

    $idSewa = trim((string) ($data['id_sewa_camping'] ?? ''));
    $nextStatus = trim((string) ($data['status_sewa'] ?? ''));

    if ($idSewa === '' || !in_array($nextStatus, VALID_CAMPING_STATUSES, true)) {
        jsonError('Parameter id_sewa_camping atau status_sewa tidak valid.', 400, 'VALIDATION_ERROR', [
            ['field' => 'status_sewa', 'detail' => 'Nilai harus salah satu dari: booked, checkin, selesai, batal.'],
        ]);
    }

    $stmt = $pdo->prepare('SELECT * FROM transaksi_sewa_camping WHERE id_sewa_camping = ? LIMIT 1');
    $stmt->execute([$idSewa]);
    $current = $stmt->fetch();
    if (!$current) {
        jsonError('Reservasi tidak ditemukan.', 404, 'NOT_FOUND');
    }

    if (in_array($nextStatus, LOCKING_STATUSES, true)) {
        $conflict = findConflict(
            $pdo,
            (string) $current['id_unit'],
            (string) $current['tanggal_checkin'],
            (string) $current['tanggal_checkout'],
            $idSewa
        );
        if ($conflict) {
            jsonError(
                'Tidak dapat mengaktifkan status karena jadwal bentrok dengan reservasi ' . $conflict['id_sewa_camping'] . '.',
                409,
                'DOUBLE_BOOKING_CONFLICT'
            );
        }
    }

    $upd = $pdo->prepare('UPDATE transaksi_sewa_camping SET status_sewa = ? WHERE id_sewa_camping = ?');
    $upd->execute([$nextStatus, $idSewa]);

    jsonResponse([
        'status'  => 'success',
        'message' => "Status reservasi {$idSewa} diperbarui menjadi {$nextStatus}.",
        'data'    => [
            'id_sewa_camping' => $idSewa,
            'status_sewa'     => $nextStatus,
        ],
    ]);
}

// ==================== CREATE RESERVASI CAMPING ====================
$user = requireAuth(['pengunjung', 'admin', 'pengelola']);
$isAdmin = in_array($user['role'], ['admin', 'pengelola'], true);

$idUnit = trim((string) ($data['id_unit'] ?? ''));
$checkin = trim((string) ($data['tanggal_checkin'] ?? ''));
$checkout = trim((string) ($data['tanggal_checkout'] ?? ''));
$requestedStatus = trim((string) ($data['status_sewa'] ?? 'booked'));
$statusSewa = $isAdmin ? $requestedStatus : 'booked';

$namaPemesan = trim((string) ($data['nama_pemesan'] ?? ($isAdmin ? '' : ($user['nama'] ?? ''))));
$noWhatsapp = trim((string) ($data['no_whatsapp'] ?? ($isAdmin ? '' : ($user['no_whatsapp'] ?? ''))));
$jumlahOrang = isset($data['jumlah_orang']) && $data['jumlah_orang'] !== '' ? (int) $data['jumlah_orang'] : 2;
$setujuTataTertib = isset($data['setuju_tata_tertib'])
    ? in_array((string) $data['setuju_tata_tertib'], ['1', 'true', 'on', 'yes'], true)
    : $isAdmin;

$errors = [];

// Validasi Unit
$unitStmt = $pdo->prepare(
    "SELECT u.*, t.tarif_idr
     FROM master_unit_camping u
     JOIN master_tarif_layanan t ON t.id_tarif = u.id_tarif
     WHERE u.id_unit = ? AND u.status_unit = 'tersedia'
     LIMIT 1"
);
$unitStmt->execute([$idUnit]);
$unit = $unitStmt->fetch();
if (!$unit) {
    $errors[] = ['field' => 'id_unit', 'detail' => 'Unit rumah camping tidak valid atau sedang tidak tersedia.'];
}

// Validasi Tanggal
$jumlahMalam = 0;
if (!isValidDateISO($checkin)) {
    $errors[] = ['field' => 'tanggal_checkin', 'detail' => 'Tanggal check-in wajib format YYYY-MM-DD.'];
}
if (!isValidDateISO($checkout)) {
    $errors[] = ['field' => 'tanggal_checkout', 'detail' => 'Tanggal check-out wajib format YYYY-MM-DD.'];
}
if (isValidDateISO($checkin) && isValidDateISO($checkout)) {
    $d1 = new DateTime($checkin);
    $d2 = new DateTime($checkout);
    $jumlahMalam = (int) $d1->diff($d2)->format('%r%a');
    if ($jumlahMalam < 1) {
        $errors[] = [
            'field'  => 'tanggal_checkout',
            'detail' => 'tanggal_checkout harus lebih besar dari tanggal_checkin (minimal 1 malam).',
        ];
    }
}

// Validasi Status Enum
if (!in_array($statusSewa, VALID_CAMPING_STATUSES, true)) {
    $errors[] = ['field' => 'status_sewa', 'detail' => 'Nilai harus salah satu dari: booked, checkin, selesai, batal.'];
}

// Validasi Kapasitas & Identitas (wajib bagi pengunjung)
if ($unit && ($jumlahOrang < 1 || $jumlahOrang > (int) $unit['kapasitas_orang'])) {
    $errors[] = [
        'field'  => 'jumlah_orang',
        'detail' => 'Jumlah pengunjung harus antara 1 hingga ' . (int) $unit['kapasitas_orang'] . ' orang sesuai kapasitas unit.',
    ];
}

if (!$isAdmin) {
    if (mb_strlen($namaPemesan) < 3) {
        $errors[] = ['field' => 'nama_pemesan', 'detail' => 'Nama lengkap sesuai KTP wajib diisi (minimal 3 karakter).'];
    }
    $cleanWa = preg_replace('/[^0-9+]/', '', $noWhatsapp);
    if (strlen($cleanWa) < 9 || strlen($cleanWa) > 18) {
        $errors[] = ['field' => 'no_whatsapp', 'detail' => 'Nomor WhatsApp aktif wajib diisi dengan benar.'];
    }
    $noWhatsapp = $cleanWa;
    if (!$setujuTataTertib) {
        $errors[] = ['field' => 'setuju_tata_tertib', 'detail' => 'Anda wajib menyetujui tata tertib camping di Puncak Ratu.'];
    }
    if (empty($_FILES['foto_ktp']) || ($_FILES['foto_ktp']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        $errors[] = ['field' => 'foto_ktp', 'detail' => 'Foto KTP / KTM wajib diunggah untuk verifikasi identitas.'];
    }
}

if (!empty($errors)) {
    jsonError('Data pemesanan camping tidak valid.', 400, 'VALIDATION_ERROR', $errors);
}

// Validasi Anti-Double Booking (status 'batal' tidak mengunci unit)
if (in_array($statusSewa, LOCKING_STATUSES, true)) {
    $conflict = findConflict($pdo, $idUnit, $checkin, $checkout);
    if ($conflict) {
        jsonError(
            "Unit {$unit['nama_unit']} ({$idUnit}) sudah terisi pada tanggal {$conflict['tanggal_checkin']} s.d. {$conflict['tanggal_checkout']} ({$conflict['status_sewa']}). Silakan pilih unit lain atau ubah tanggal.",
            409,
            'DOUBLE_BOOKING_CONFLICT',
            [['field' => 'id_unit', 'detail' => 'Jadwal bentrok dengan reservasi ' . $conflict['id_sewa_camping'] . '.']]
        );
    }
}

// Generate ID Reservasi sesuai kontrak DE/BI
$idSewa = generateNextTransactionId($pdo, 'transaksi_sewa_camping', 'id_sewa_camping', 'CMP', $checkin);

// Proses Upload File KTP/KTM jika ada
$fotoKtpRelPath = null;
$savedAbsolutePath = null;

if (!empty($_FILES['foto_ktp']) && ($_FILES['foto_ktp']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    $file = $_FILES['foto_ktp'];
    if ($file['error'] !== UPLOAD_ERR_OK) {
        jsonError('Gagal mengunggah file KTP/KTM. Silakan coba lagi.', 400, 'UPLOAD_ERROR');
    }
    if ((int) $file['size'] > MAX_KTP_BYTES) {
        jsonError('Ukuran file KTP/KTM melebihi batas maksimal 5 MB.', 400, 'FILE_TOO_LARGE', [
            ['field' => 'foto_ktp', 'detail' => 'Maksimal ukuran file adalah 5 MB.'],
        ]);
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    $allowedMimes = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];
    if (!isset($allowedMimes[$mime])) {
        jsonError('Format file KTP/KTM harus berupa JPG, PNG, atau WEBP.', 400, 'INVALID_FILE_TYPE', [
            ['field' => 'foto_ktp', 'detail' => 'Hanya mendukung gambar JPG, PNG, atau WEBP.'],
        ]);
    }

    $uploadDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'ktp';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true)) {
        jsonError('Direktori uploads/ktp tidak dapat dibuat.', 500, 'UPLOAD_DIR_ERROR');
    }

    $ext = $allowedMimes[$mime];
    $safeName = sprintf('ktp_%s_%s.%s', $idSewa, bin2hex(random_bytes(4)), $ext);
    $savedAbsolutePath = $uploadDir . DIRECTORY_SEPARATOR . $safeName;

    if (!move_uploaded_file($file['tmp_name'], $savedAbsolutePath)) {
        // Fallback jika dijalankan dari environment test CLI/non-SAPI tertentu
        if (!rename($file['tmp_name'], $savedAbsolutePath)) {
            jsonError('Gagal menyimpan file foto KTP/KTM ke server.', 500, 'UPLOAD_SAVE_ERROR');
        }
    }
    $fotoKtpRelPath = 'uploads/ktp/' . $safeName;
}

// Kalkulasi Otoritatif dari Master Tarif
$idTarif = (string) $unit['id_tarif'];
$tarifMalam = (int) $unit['tarif_idr'];
$totalSewa = $jumlahMalam * $tarifMalam;

try {
    $pdo->beginTransaction();

    // Cek ulang konflik dalam transaksi agar aman dari race condition
    if (in_array($statusSewa, LOCKING_STATUSES, true)) {
        $recheck = findConflict($pdo, $idUnit, $checkin, $checkout);
        if ($recheck) {
            $pdo->rollBack();
            if ($savedAbsolutePath && file_exists($savedAbsolutePath)) {
                @unlink($savedAbsolutePath);
            }
            jsonError('Unit baru saja dipesan oleh pengunjung lain pada tanggal tersebut.', 409, 'DOUBLE_BOOKING_CONFLICT');
        }
    }

    $ins = $pdo->prepare(
        "INSERT INTO transaksi_sewa_camping
            (id_sewa_camping, id_unit, id_tarif, tanggal_checkin, tanggal_checkout, jumlah_malam,
             tarif_malam_idr, total_sewa_idr, status_sewa, user_id, nama_pemesan, no_whatsapp,
             jumlah_orang, foto_ktp, setuju_tata_tertib)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $ins->execute([
        $idSewa,
        $idUnit,
        $idTarif,
        $checkin,
        $checkout,
        $jumlahMalam,
        $tarifMalam,
        $totalSewa,
        $statusSewa,
        (int) $user['id'],
        $namaPemesan !== '' ? $namaPemesan : null,
        $noWhatsapp !== '' ? $noWhatsapp : null,
        $jumlahOrang,
        $fotoKtpRelPath,
        $setujuTataTertib ? 1 : 0,
    ]);

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($savedAbsolutePath && file_exists($savedAbsolutePath)) {
        @unlink($savedAbsolutePath);
    }
    jsonError('Gagal menyimpan reservasi ke database.', 500, 'DB_INSERT_ERROR', [
        ['field' => 'database', 'detail' => $e->getMessage()],
    ]);
}

jsonResponse([
    'status'  => 'success',
    'message' => 'Reservasi unit camping berhasil disimpan',
    'data'    => [
        'id_sewa_camping'  => $idSewa,
        'id_unit'          => $idUnit,
        'nama_unit'        => $unit['nama_unit'],
        'id_tarif'         => $idTarif,
        'tanggal_checkin'  => $checkin,
        'tanggal_checkout' => $checkout,
        'jumlah_malam'     => $jumlahMalam,
        'tarif_malam_idr'  => $tarifMalam,
        'total_sewa_idr'   => $totalSewa,
        'status_sewa'      => $statusSewa,
        'nama_pemesan'     => $namaPemesan,
        'no_whatsapp'      => $noWhatsapp,
        'jumlah_orang'     => $jumlahOrang,
        'foto_ktp'         => $fotoKtpRelPath,
    ],
], 201);
