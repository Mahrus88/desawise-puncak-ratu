<?php
/**
 * DesaWise / Puncak Ratu — API Agregasi Data Dashboard Admin (Live MySQL db_desawise)
 * GET api/dashboard-data.php
 * Mengambil seluruh data statistik & daftar transaksi langsung dari db_desawise
 * (tanpa membatasi hanya tanggal hari ini) untuk dashboard.html.
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonError('Hanya method GET yang diizinkan.', 405, 'METHOD_NOT_ALLOWED');
}

requireAuth(['admin', 'pengelola']);
$pdo = getDB();

$today = date('Y-m-d');
$tomorrow = date('Y-m-d', strtotime('+1 day'));

// 1. Transaksi Kunjungan (semua transaksi baru)
$kunjunganList = $pdo->query(
    "SELECT id_kunjungan, tanggal_kunjungan, waktu_masuk, id_tarif, jumlah_orang,
            tarif_satuan_idr, total_tiket_idr, tipe_hari, created_at
     FROM transaksi_kunjungan
     ORDER BY created_at DESC, id_kunjungan DESC"
)->fetchAll();

$totalPengunjungTiket = 0;
$pendapatanKunjungan = 0;
foreach ($kunjunganList as &$k) {
    $k['jumlah_orang'] = (int) $k['jumlah_orang'];
    $k['tarif_satuan_idr'] = (int) $k['tarif_satuan_idr'];
    $k['total_tiket_idr'] = (int) $k['total_tiket_idr'];
    $totalPengunjungTiket += $k['jumlah_orang'];
    $pendapatanKunjungan += $k['total_tiket_idr'];
}
unset($k);

// 2. Total Akun Pengunjung Terdaftar (tabel users, role = 'pengunjung')
$totalAkunPengunjung = (int) $pdo->query(
    "SELECT COUNT(*) FROM users WHERE role = 'pengunjung'"
)->fetchColumn();

// 3. Transaksi Parkir (semua transaksi baru)
$parkirList = $pdo->query(
    "SELECT id_parkir, id_kunjungan, tanggal_parkir, id_tarif, jenis_kendaraan,
            jumlah_unit_kendaraan, tarif_satuan_idr, total_parkir_idr, created_at
     FROM transaksi_parkir
     ORDER BY created_at DESC, id_parkir DESC"
)->fetchAll();

$totalKendaraan = 0;
$totalMotor = 0;
$totalMobil = 0;
$pendapatanParkir = 0;
foreach ($parkirList as &$p) {
    $p['jumlah_unit_kendaraan'] = (int) $p['jumlah_unit_kendaraan'];
    $p['tarif_satuan_idr'] = (int) $p['tarif_satuan_idr'];
    $p['total_parkir_idr'] = (int) $p['total_parkir_idr'];
    $totalKendaraan += $p['jumlah_unit_kendaraan'];
    if ($p['jenis_kendaraan'] === 'motor') {
        $totalMotor += $p['jumlah_unit_kendaraan'];
    } elseif ($p['jenis_kendaraan'] === 'mobil') {
        $totalMobil += $p['jumlah_unit_kendaraan'];
    }
    $pendapatanParkir += $p['total_parkir_idr'];
}
unset($p);

// 4. Transaksi Sewa Rumah Camping (semua pesanan termasuk foto_ktp)
$campingList = $pdo->query(
    "SELECT s.id_sewa_camping, s.id_unit, u.kode_unit, u.nama_unit, u.tipe_unit, u.kapasitas_orang,
            s.id_tarif, s.tanggal_checkin, s.tanggal_checkout, s.jumlah_malam,
            s.tarif_malam_idr, s.total_sewa_idr, s.status_sewa,
            s.user_id, s.nama_pemesan, s.no_whatsapp, s.jumlah_orang, s.foto_ktp, s.setuju_tata_tertib, s.created_at
     FROM transaksi_sewa_camping s
     LEFT JOIN master_unit_camping u ON u.id_unit = s.id_unit
     ORDER BY s.created_at DESC, s.id_sewa_camping DESC"
)->fetchAll();

$totalCampingAktif = 0;
$pendapatanCamping = 0;
foreach ($campingList as &$c) {
    $c['jumlah_malam'] = (int) $c['jumlah_malam'];
    $c['tarif_malam_idr'] = (int) $c['tarif_malam_idr'];
    $c['total_sewa_idr'] = (int) $c['total_sewa_idr'];
    $c['jumlah_orang'] = $c['jumlah_orang'] !== null ? (int) $c['jumlah_orang'] : null;
    $c['kapasitas_orang'] = $c['kapasitas_orang'] !== null ? (int) $c['kapasitas_orang'] : null;
    if (($c['status_sewa'] ?? '') !== 'batal') {
        $totalCampingAktif++;
        $pendapatanCamping += $c['total_sewa_idr'];
    }
}
unset($c);

// 5. Master Tarif Layanan
$tarifList = $pdo->query(
    "SELECT id_tarif, kode_item, nama_item, kategori_item, satuan_hitung, tarif_idr, status_aktif, tanggal_berlaku
     FROM master_tarif_layanan
     WHERE status_aktif = 1
     ORDER BY id_tarif ASC"
)->fetchAll();
foreach ($tarifList as &$t) {
    $t['tarif_idr'] = (int) $t['tarif_idr'];
    $t['status_aktif'] = (bool) $t['status_aktif'];
}
unset($t);

// 6. Master Unit Camping + status ketersediaan hari ini
$unitList = $pdo->query(
    "SELECT u.id_unit, u.kode_unit, u.nama_unit, u.tipe_unit, u.id_tarif, u.kapasitas_orang, u.status_unit, u.keterangan,
            t.tarif_idr AS tarif_malam_idr
     FROM master_unit_camping u
     JOIN master_tarif_layanan t ON t.id_tarif = u.id_tarif
     ORDER BY FIELD(u.tipe_unit, 'kecil', 'besar'), u.id_unit ASC"
)->fetchAll();

$cStmt = $pdo->prepare(
    "SELECT id_unit, id_sewa_camping, tanggal_checkin, tanggal_checkout, status_sewa
     FROM transaksi_sewa_camping
     WHERE status_sewa IN ('booked', 'checkin', 'selesai')
       AND tanggal_checkin < ?
       AND tanggal_checkout > ?"
);
$cStmt->execute([$tomorrow, $today]);
$conflictsByUnit = [];
foreach ($cStmt->fetchAll() as $row) {
    if (!isset($conflictsByUnit[$row['id_unit']])) {
        $conflictsByUnit[$row['id_unit']] = [
            'tanggal_checkin'  => $row['tanggal_checkin'],
            'tanggal_checkout' => $row['tanggal_checkout'],
            'status_sewa'      => $row['status_sewa'],
        ];
    }
}
foreach ($unitList as &$u) {
    $u['kapasitas_orang'] = (int) $u['kapasitas_orang'];
    $u['tarif_malam_idr'] = (int) $u['tarif_malam_idr'];
    $conflict = $conflictsByUnit[$u['id_unit']] ?? null;
    $u['is_available'] = ($u['status_unit'] === 'tersedia') && ($conflict === null);
    $u['active_booking'] = $conflict;
}
unset($u);

// 7. Rekap Baseline Historis (TERPISAH)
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
        'server_date' => $today,
        'summary'     => [
            'total_pengunjung_tiket'        => $totalPengunjungTiket,
            'total_transaksi_kunjungan'     => count($kunjunganList),
            'total_akun_pengunjung'         => $totalAkunPengunjung,
            'total_kendaraan'               => $totalKendaraan,
            'total_motor'                   => $totalMotor,
            'total_mobil'                   => $totalMobil,
            'total_reservasi_camping_aktif' => $totalCampingAktif,
            'total_reservasi_camping_semua' => count($campingList),
            'pendapatan_kunjungan_idr'      => $pendapatanKunjungan,
            'pendapatan_parkir_idr'         => $pendapatanParkir,
            'pendapatan_camping_idr'        => $pendapatanCamping,
            'total_pendapatan_idr'          => $pendapatanKunjungan + $pendapatanParkir + $pendapatanCamping,
        ],
        'kunjungan'            => $kunjunganList,
        'parkir'               => $parkirList,
        'sewa_camping'         => $campingList,
        'master_tarif_layanan' => $tarifList,
        'master_unit_camping'  => $unitList,
        'rekap_baseline'       => $baseline,
    ],
]);
