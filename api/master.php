<?php
/**
 * DesaWise / Puncak Ratu — API Master Data & Baseline Historis
 * GET api/master.php
 * Opsional query: ?tanggal_checkin=YYYY-MM-DD&tanggal_checkout=YYYY-MM-DD
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonError('Hanya method GET yang diizinkan.', 405, 'METHOD_NOT_ALLOWED');
}

$pdo = getDB();

$checkin = trim((string) ($_GET['tanggal_checkin'] ?? date('Y-m-d')));
$checkout = trim((string) ($_GET['tanggal_checkout'] ?? date('Y-m-d', strtotime('+1 day'))));

$validRange = isValidDateISO($checkin) && isValidDateISO($checkout) && $checkout > $checkin;

// 1. Master Tarif Layanan
$tarifList = $pdo->query(
    "SELECT id_tarif, kode_item, nama_item, kategori_item, satuan_hitung, tarif_idr, status_aktif, tanggal_berlaku
     FROM master_tarif_layanan
     WHERE status_aktif = 1
     ORDER BY id_tarif ASC"
)->fetchAll();

// 2. Master Unit Camping + join tarif + status ketersediaan rentang tanggal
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

// 3. Master Fasilitas
$fasilitasList = $pdo->query(
    "SELECT id_fasilitas, kode_fasilitas, nama_fasilitas, kategori_fasilitas, jumlah_unit, kapasitas_est, status_operasional, keterangan
     FROM master_fasilitas
     ORDER BY id_fasilitas ASC"
)->fetchAll();

foreach ($fasilitasList as &$fas) {
    $fas['jumlah_unit'] = (int) $fas['jumlah_unit'];
}
unset($fas);

// 4. Rekap Baseline Historis (TERPISAH dari transaksi baru)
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
