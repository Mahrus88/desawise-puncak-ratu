<?php
/**
 * DesaWise / Puncak Ratu — API Master Data, Baseline Historis & Kelola Tarif/Unit (Admin)
 * GET  api/master.php                                -> Publik: tarif aktif, 7 unit (+ ketersediaan), fasilitas, baseline
 * POST api/master.php { action: "update_tarif", ... } -> Admin/Pengelola: ubah tarif di master_tarif_layanan
 * POST api/master.php { action: "update_unit", ... }  -> Admin/Pengelola: ubah nama/kapasitas/status unit di master_unit_camping
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

$pdo = getDB();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST' || $method === 'PATCH') {
    requireAuth(['admin', 'pengelola']);
    $data = getRequestData();
    $action = trim((string) ($data['action'] ?? ''));

    if ($action === 'update_tarif') {
        $idTarif = trim((string) ($data['id_tarif'] ?? ''));
        $tarifIdr = filter_var($data['tarif_idr'] ?? null, FILTER_VALIDATE_INT);
        $namaItem = isset($data['nama_item']) ? trim((string) $data['nama_item']) : null;

        $errors = [];
        if ($idTarif === '') {
            $errors[] = ['field' => 'id_tarif', 'detail' => 'ID tarif wajib diisi.'];
        }
        if ($tarifIdr === false || $tarifIdr < 0) {
            $errors[] = ['field' => 'tarif_idr', 'detail' => 'Tarif harus berupa angka bulat >= 0.'];
        }
        if ($namaItem !== null && mb_strlen($namaItem) < 3) {
            $errors[] = ['field' => 'nama_item', 'detail' => 'Nama item minimal 3 karakter.'];
        }
        if (!empty($errors)) {
            jsonError('Data pembaruan tarif tidak valid.', 400, 'VALIDATION_ERROR', $errors);
        }

        $check = $pdo->prepare('SELECT id_tarif, nama_item FROM master_tarif_layanan WHERE id_tarif = ? LIMIT 1');
        $check->execute([$idTarif]);
        $existing = $check->fetch();
        if (!$existing) {
            jsonError('Data tarif tidak ditemukan.', 404, 'NOT_FOUND');
        }

        $finalNama = ($namaItem !== null && $namaItem !== '') ? $namaItem : (string) $existing['nama_item'];
        $upd = $pdo->prepare('UPDATE master_tarif_layanan SET nama_item = ?, tarif_idr = ? WHERE id_tarif = ?');
        $upd->execute([$finalNama, (int) $tarifIdr, $idTarif]);

        jsonResponse([
            'status'  => 'success',
            'message' => "Tarif {$idTarif} ({$finalNama}) berhasil diperbarui.",
            'data'    => ['id_tarif' => $idTarif, 'nama_item' => $finalNama, 'tarif_idr' => (int) $tarifIdr],
        ]);
    }

    if ($action === 'update_unit') {
        $idUnit = trim((string) ($data['id_unit'] ?? ''));
        $namaUnit = trim((string) ($data['nama_unit'] ?? ''));
        $kapasitas = filter_var($data['kapasitas_orang'] ?? null, FILTER_VALIDATE_INT);
        $statusUnit = trim((string) ($data['status_unit'] ?? ''));
        $keterangan = isset($data['keterangan']) ? trim((string) $data['keterangan']) : null;

        $errors = [];
        if ($idUnit === '') {
            $errors[] = ['field' => 'id_unit', 'detail' => 'ID unit wajib diisi.'];
        }
        if (mb_strlen($namaUnit) < 3) {
            $errors[] = ['field' => 'nama_unit', 'detail' => 'Nama unit minimal 3 karakter.'];
        }
        if ($kapasitas === false || $kapasitas < 1 || $kapasitas > 50) {
            $errors[] = ['field' => 'kapasitas_orang', 'detail' => 'Kapasitas unit harus 1–50 orang.'];
        }
        if (!in_array($statusUnit, ['tersedia', 'perbaikan', 'nonaktif'], true)) {
            $errors[] = ['field' => 'status_unit', 'detail' => 'Status unit harus: tersedia, perbaikan, atau nonaktif.'];
        }
        if (!empty($errors)) {
            jsonError('Data pembaruan unit tidak valid.', 400, 'VALIDATION_ERROR', $errors);
        }

        $check = $pdo->prepare('SELECT id_unit, keterangan FROM master_unit_camping WHERE id_unit = ? LIMIT 1');
        $check->execute([$idUnit]);
        $existing = $check->fetch();
        if (!$existing) {
            jsonError('Unit camping tidak ditemukan.', 404, 'NOT_FOUND');
        }

        $finalKet = $keterangan !== null ? $keterangan : (string) ($existing['keterangan'] ?? '');
        $upd = $pdo->prepare('UPDATE master_unit_camping SET nama_unit = ?, kapasitas_orang = ?, status_unit = ?, keterangan = ? WHERE id_unit = ?');
        $upd->execute([$namaUnit, (int) $kapasitas, $statusUnit, $finalKet, $idUnit]);

        jsonResponse([
            'status'  => 'success',
            'message' => "Unit {$idUnit} ({$namaUnit}) berhasil diperbarui.",
            'data'    => ['id_unit' => $idUnit, 'nama_unit' => $namaUnit, 'kapasitas_orang' => (int) $kapasitas, 'status_unit' => $statusUnit],
        ]);
    }

    jsonError('Action master tidak dikenal.', 400, 'INVALID_ACTION');
}

if ($method !== 'GET') {
    jsonError('Method tidak diizinkan.', 405, 'METHOD_NOT_ALLOWED');
}

$checkin = trim((string) ($_GET['tanggal_checkin'] ?? date('Y-m-d')));
$checkout = trim((string) ($_GET['tanggal_checkout'] ?? date('Y-m-d', strtotime('+1 day'))));
$validRange = isValidDateISO($checkin) && isValidDateISO($checkout) && $checkout > $checkin;

$tarifList = $pdo->query(
    "SELECT id_tarif, kode_item, nama_item, kategori_item, satuan_hitung, tarif_idr, status_aktif, tanggal_berlaku
     FROM master_tarif_layanan
     WHERE status_aktif = 1
     ORDER BY id_tarif ASC"
)->fetchAll();

$unitList = $pdo->query(
    "SELECT u.id_unit, u.kode_unit, u.nama_unit, u.tipe_unit, u.id_tarif, u.kapasitas_orang, u.status_unit, u.keterangan,
            t.tarif_idr AS tarif_malam_idr
     FROM master_unit_camping u
     JOIN master_tarif_layanan t ON t.id_tarif = u.id_tarif
     ORDER BY FIELD(u.tipe_unit, 'kecil', 'besar'), u.id_unit ASC"
)->fetchAll();

$conflictsByUnit = [];
if ($validRange) {
    $cStmt = $pdo->prepare(
        "SELECT id_unit, id_sewa_camping, tanggal_checkin, tanggal_checkout, status_sewa
         FROM transaksi_sewa_camping
         WHERE status_sewa IN ('booked', 'checkin', 'selesai')
           AND tanggal_checkin < ?
           AND tanggal_checkout > ?"
    );
    $cStmt->execute([$checkout, $checkin]);
    foreach ($cStmt->fetchAll() as $row) {
        if (!isset($conflictsByUnit[$row['id_unit']])) {
            $conflictsByUnit[$row['id_unit']] = [
                'tanggal_checkin'  => $row['tanggal_checkin'],
                'tanggal_checkout' => $row['tanggal_checkout'],
                'status_sewa'      => $row['status_sewa'],
            ];
        }
    }
}

foreach ($unitList as &$unit) {
    $unit['kapasitas_orang'] = (int) $unit['kapasitas_orang'];
    $unit['tarif_malam_idr'] = (int) $unit['tarif_malam_idr'];
    $conflict = $conflictsByUnit[$unit['id_unit']] ?? null;
    $unit['is_available'] = ($unit['status_unit'] === 'tersedia') && ($conflict === null);
    $unit['active_booking'] = $conflict;
}
unset($unit);

foreach ($tarifList as &$tarif) {
    $tarif['tarif_idr'] = (int) $tarif['tarif_idr'];
    $tarif['status_aktif'] = (bool) $tarif['status_aktif'];
}
unset($tarif);

$fasilitasList = $pdo->query(
    "SELECT id_fasilitas, kode_fasilitas, nama_fasilitas, kategori_fasilitas, jumlah_unit, kapasitas_est, status_operasional, keterangan
     FROM master_fasilitas
     ORDER BY id_fasilitas ASC"
)->fetchAll();
foreach ($fasilitasList as &$fas) {
    $fas['jumlah_unit'] = (int) $fas['jumlah_unit'];
}
unset($fas);

$baseline = $pdo->query(
    "SELECT id_rekap, periode_mulai, periode_selesai, jumlah_kunjungan, rata_rata_bulanan, estimasi_tiket_idr, sumber_data, catatan
     FROM rekap_baseline
     ORDER BY periode_mulai DESC
     LIMIT 1"
)->fetch();
if ($baseline) {
    $baseline['jumlah_kunjungan'] = (int) $baseline['jumlah_kunjungan'];
    $baseline['rata_rata_bulanan'] = (float) $baseline['rata_rata_bulanan'];
    $baseline['estimasi_tiket_idr'] = (int) $baseline['estimasi_tiket_idr'];
}

jsonResponse([
    'status' => 'success',
    'data'   => [
        'range_checked'        => ['tanggal_checkin' => $checkin, 'tanggal_checkout' => $checkout],
        'master_tarif_layanan' => $tarifList,
        'master_unit_camping'  => $unitList,
        'master_fasilitas'     => $fasilitasList,
        'rekap_baseline'       => $baseline,
    ],
]);
