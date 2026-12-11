<?php
/**
 * DesaWise / Puncak Ratu — API Transaksi Tiket Kunjungan (Admin/Pengelola)
 * GET  api/kunjungan.php -> Daftar transaksi_kunjungan harian baru (tidak dicampur baseline 21.369)
 * POST api/kunjungan.php -> Catat transaksi kunjungan baru sesuai kontrak DE/BI
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

requireAuth(['admin', 'pengelola']);
$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $rows = $pdo->query(
        "SELECT id_kunjungan, tanggal_kunjungan, waktu_masuk, id_tarif, jumlah_orang,
                tarif_satuan_idr, total_tiket_idr, tipe_hari, created_at
         FROM transaksi_kunjungan
         ORDER BY created_at DESC, id_kunjungan DESC"
    )->fetchAll();

    foreach ($rows as &$r) {
        $r['jumlah_orang'] = (int) $r['jumlah_orang'];
        $r['tarif_satuan_idr'] = (int) $r['tarif_satuan_idr'];
        $r['total_tiket_idr'] = (int) $r['total_tiket_idr'];
    }
    unset($r);

    jsonResponse(['status' => 'success', 'data' => $rows]);
}

if ($method !== 'POST') {
    jsonError('Method tidak diizinkan.', 405, 'METHOD_NOT_ALLOWED');
}

$data = getRequestData();
$tanggal = trim((string) ($data['tanggal_kunjungan'] ?? ''));
$waktu = normalizeTimeHMS((string) ($data['waktu_masuk'] ?? ''));
$idTarif = trim((string) ($data['id_tarif'] ?? 'TRF-01'));
$tipeHari = trim((string) ($data['tipe_hari'] ?? ''));
$jumlahOrang = filter_var($data['jumlah_orang'] ?? null, FILTER_VALIDATE_INT);

$today = date('Y-m-d');
$errors = [];

if (!isValidDateISO($tanggal)) {
    $errors[] = ['field' => 'tanggal_kunjungan', 'detail' => 'Wajib diisi dengan format YYYY-MM-DD.'];
} elseif ($tanggal > $today) {
    $errors[] = ['field' => 'tanggal_kunjungan', 'detail' => "Tidak boleh tanggal masa depan (maksimal {$today})."];
}

if (!isValidTimeHMS($waktu)) {
    $errors[] = ['field' => 'waktu_masuk', 'detail' => 'Wajib diisi dengan format 24-jam HH:MM:SS.'];
}

if (!in_array($tipeHari, ['weekday', 'weekend_libur'], true)) {
    $errors[] = ['field' => 'tipe_hari', 'detail' => 'Nilai harus salah satu dari: weekday, weekend_libur.'];
}

if ($jumlahOrang === false || $jumlahOrang < 1) {
    $errors[] = ['field' => 'jumlah_orang', 'detail' => 'Wajib bilangan bulat positif (>= 1).'];
}

$tarifStmt = $pdo->prepare(
    "SELECT id_tarif, tarif_idr FROM master_tarif_layanan WHERE id_tarif = ? AND kategori_item = 'tiket' AND status_aktif = 1 LIMIT 1"
);
$tarifStmt->execute([$idTarif]);
$tarif = $tarifStmt->fetch();
if (!$tarif) {
    $errors[] = ['field' => 'id_tarif', 'detail' => 'Tarif tiket aktif tidak ditemukan (gunakan TRF-01).'];
}

if (!empty($errors)) {
    jsonError('Data input kunjungan tidak valid.', 400, 'VALIDATION_ERROR', $errors);
}

$tarifSatuan = (int) $tarif['tarif_idr'];
$totalTiket = (int) $jumlahOrang * $tarifSatuan;
$idKunjungan = generateNextTransactionId($pdo, 'transaksi_kunjungan', 'id_kunjungan', 'KJN', $tanggal);

$ins = $pdo->prepare(
    "INSERT INTO transaksi_kunjungan
        (id_kunjungan, tanggal_kunjungan, waktu_masuk, id_tarif, jumlah_orang, tarif_satuan_idr, total_tiket_idr, tipe_hari)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
);
$ins->execute([
    $idKunjungan,
    $tanggal,
    $waktu,
    $idTarif,
    (int) $jumlahOrang,
    $tarifSatuan,
    $totalTiket,
    $tipeHari,
]);

jsonResponse([
    'status'  => 'success',
    'message' => 'Transaksi kunjungan berhasil dicatat',
    'data'    => [
        'id_kunjungan'      => $idKunjungan,
        'tanggal_kunjungan' => $tanggal,
        'waktu_masuk'       => $waktu,
        'id_tarif'          => $idTarif,
        'jumlah_orang'      => (int) $jumlahOrang,
        'tarif_satuan_idr'  => $tarifSatuan,
        'total_tiket_idr'   => $totalTiket,
        'tipe_hari'         => $tipeHari,
    ],
], 201);
