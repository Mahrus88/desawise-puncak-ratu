<?php
/**
 * DesaWise / Puncak Ratu — API Transaksi Parkir Kendaraan (Admin/Pengelola)
 * GET  api/parkir.php -> Daftar transaksi_parkir harian baru
 * POST api/parkir.php -> Catat transaksi parkir baru sesuai kontrak DE/BI
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

requireAuth(['admin', 'pengelola']);
$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $rows = $pdo->query(
        "SELECT id_parkir, id_kunjungan, tanggal_parkir, id_tarif, jenis_kendaraan,
                jumlah_unit_kendaraan, tarif_satuan_idr, total_parkir_idr, created_at
         FROM transaksi_parkir
         ORDER BY created_at DESC, id_parkir DESC"
    )->fetchAll();

    foreach ($rows as &$r) {
        $r['jumlah_unit_kendaraan'] = (int) $r['jumlah_unit_kendaraan'];
        $r['tarif_satuan_idr'] = (int) $r['tarif_satuan_idr'];
        $r['total_parkir_idr'] = (int) $r['total_parkir_idr'];
    }
    unset($r);

    jsonResponse(['status' => 'success', 'data' => $rows]);
}

if ($method !== 'POST') {
    jsonError('Method tidak diizinkan.', 405, 'METHOD_NOT_ALLOWED');
}

$data = getRequestData();
$idKunjungan = isset($data['id_kunjungan']) && trim((string) $data['id_kunjungan']) !== ''
    ? trim((string) $data['id_kunjungan'])
    : null;
$tanggal = trim((string) ($data['tanggal_parkir'] ?? ''));
$idTarif = trim((string) ($data['id_tarif'] ?? 'TRF-02'));
$jenis = trim((string) ($data['jenis_kendaraan'] ?? ''));
$jumlahUnit = filter_var($data['jumlah_unit_kendaraan'] ?? null, FILTER_VALIDATE_INT);

$errors = [];

if (!isValidDateISO($tanggal)) {
    $errors[] = ['field' => 'tanggal_parkir', 'detail' => 'Wajib diisi dengan format YYYY-MM-DD.'];
}

if (!in_array($jenis, ['motor', 'mobil'], true)) {
    $errors[] = ['field' => 'jenis_kendaraan', 'detail' => 'Nilai harus salah satu dari: motor, mobil.'];
}

if ($jumlahUnit === false || $jumlahUnit < 1) {
    $errors[] = ['field' => 'jumlah_unit_kendaraan', 'detail' => 'Wajib bilangan bulat positif (>= 1).'];
}

if ($idKunjungan !== null) {
    $kStmt = $pdo->prepare('SELECT id_kunjungan FROM transaksi_kunjungan WHERE id_kunjungan = ? LIMIT 1');
    $kStmt->execute([$idKunjungan]);
    if (!$kStmt->fetch()) {
        $errors[] = ['field' => 'id_kunjungan', 'detail' => 'ID Kunjungan terkait tidak ditemukan.'];
    }
}

$tarifStmt = $pdo->prepare(
    "SELECT id_tarif, tarif_idr FROM master_tarif_layanan WHERE id_tarif = ? AND kategori_item = 'parkir' AND status_aktif = 1 LIMIT 1"
);
$tarifStmt->execute([$idTarif]);
$tarif = $tarifStmt->fetch();
if (!$tarif) {
    $errors[] = ['field' => 'id_tarif', 'detail' => 'Tarif parkir aktif tidak ditemukan (gunakan TRF-02).'];
}

if (!empty($errors)) {
    jsonError('Data input parkir tidak valid.', 400, 'VALIDATION_ERROR', $errors);
}

$tarifSatuan = (int) $tarif['tarif_idr'];
$totalParkir = (int) $jumlahUnit * $tarifSatuan;
$idParkir = generateNextTransactionId($pdo, 'transaksi_parkir', 'id_parkir', 'PRK', $tanggal);

$ins = $pdo->prepare(
    "INSERT INTO transaksi_parkir
        (id_parkir, id_kunjungan, tanggal_parkir, id_tarif, jenis_kendaraan, jumlah_unit_kendaraan, tarif_satuan_idr, total_parkir_idr)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
);
$ins->execute([
    $idParkir,
    $idKunjungan,
    $tanggal,
    $idTarif,
    $jenis,
    (int) $jumlahUnit,
    $tarifSatuan,
    $totalParkir,
]);

jsonResponse([
    'status'  => 'success',
    'message' => 'Transaksi parkir berhasil dicatat',
    'data'    => [
        'id_parkir'             => $idParkir,
        'id_kunjungan'          => $idKunjungan,
        'tanggal_parkir'        => $tanggal,
        'id_tarif'              => $idTarif,
        'jenis_kendaraan'       => $jenis,
        'jumlah_unit_kendaraan' => (int) $jumlahUnit,
        'tarif_satuan_idr'      => $tarifSatuan,
        'total_parkir_idr'      => $totalParkir,
    ],
], 201);
