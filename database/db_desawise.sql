-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Waktu pembuatan: 11 Des 2026 pada 11.35
-- Versi server: 10.4.32-MariaDB
-- Versi PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `db_desawise`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `master_fasilitas`
--

CREATE TABLE `master_fasilitas` (
  `id_fasilitas` varchar(20) NOT NULL,
  `kode_fasilitas` varchar(50) NOT NULL,
  `nama_fasilitas` varchar(100) NOT NULL,
  `kategori_fasilitas` varchar(50) NOT NULL,
  `jumlah_unit` int(11) NOT NULL DEFAULT 1,
  `kapasitas_est` int(11) DEFAULT NULL,
  `status_operasional` enum('aktif','perbaikan','nonaktif') NOT NULL DEFAULT 'aktif',
  `keterangan` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `master_fasilitas`
--

INSERT INTO `master_fasilitas` (`id_fasilitas`, `kode_fasilitas`, `nama_fasilitas`, `kategori_fasilitas`, `jumlah_unit`, `kapasitas_est`, `status_operasional`, `keterangan`) VALUES
('FAS-01', 'MUSHOLLA', 'Musholla', 'ibadah', 1, NULL, 'aktif', 'Fasilitas ibadah umum'),
('FAS-02', 'TOILET', 'Toilet', 'sanitasi', 1, NULL, 'aktif', 'Fasilitas sanitasi umum'),
('FAS-03', 'KAMAR_MANDI', 'Kamar Mandi', 'sanitasi', 1, NULL, 'aktif', 'Fasilitas mandi pengunjung & camper'),
('FAS-04', 'CAMPING_GROUND', 'Camping Ground', 'area_camping', 1, NULL, 'aktif', 'Area terbuka tenda/camping');

-- --------------------------------------------------------

--
-- Struktur dari tabel `master_tarif_layanan`
--

CREATE TABLE `master_tarif_layanan` (
  `id_tarif` varchar(20) NOT NULL,
  `kode_item` varchar(50) NOT NULL,
  `nama_item` varchar(100) NOT NULL,
  `kategori_item` enum('tiket','parkir','sewa_camping') NOT NULL,
  `satuan_hitung` varchar(30) NOT NULL,
  `tarif_idr` int(11) NOT NULL,
  `status_aktif` tinyint(1) NOT NULL DEFAULT 1,
  `tanggal_berlaku` date NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `master_tarif_layanan`
--

INSERT INTO `master_tarif_layanan` (`id_tarif`, `kode_item`, `nama_item`, `kategori_item`, `satuan_hitung`, `tarif_idr`, `status_aktif`, `tanggal_berlaku`) VALUES
('TRF-01', 'TIKET_MASUK', 'Tiket Masuk Perorangan', 'tiket', 'orang', 10000, 1, '2026-01-01'),
('TRF-02', 'PARKIR_KENDARAAN', 'Parkir Kendaraan (Motor/Mobil)', 'parkir', 'kendaraan', 5000, 1, '2026-01-01'),
('TRF-03', 'CAMPING_KECIL', 'Rumah Camping Kecil', 'sewa_camping', 'unit_malam', 30000, 1, '2026-01-01'),
('TRF-04', 'CAMPING_BESAR', 'Rumah Camping Besar', 'sewa_camping', 'unit_malam', 100000, 1, '2026-01-01');

-- --------------------------------------------------------

--
-- Struktur dari tabel `master_unit_camping`
--

CREATE TABLE `master_unit_camping` (
  `id_unit` varchar(20) NOT NULL,
  `kode_unit` varchar(30) NOT NULL,
  `nama_unit` varchar(100) NOT NULL,
  `tipe_unit` enum('kecil','besar') NOT NULL,
  `id_tarif` varchar(20) NOT NULL,
  `kapasitas_orang` int(11) NOT NULL,
  `status_unit` enum('tersedia','perbaikan','nonaktif') NOT NULL DEFAULT 'tersedia',
  `keterangan` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `master_unit_camping`
--

INSERT INTO `master_unit_camping` (`id_unit`, `kode_unit`, `nama_unit`, `tipe_unit`, `id_tarif`, `kapasitas_orang`, `status_unit`, `keterangan`) VALUES
('UNT-B01', 'RC-BESAR-01', 'Rumah Camping Besar 1', 'besar', 'TRF-04', 8, 'tersedia', 'Unit besar #1 dari 1 unit'),
('UNT-K01', 'RC-KECIL-01', 'Rumah Camping Kecil 1', 'kecil', 'TRF-03', 4, 'tersedia', 'Unit kecil #1 dari 6 unit'),
('UNT-K02', 'RC-KECIL-02', 'Rumah Camping Kecil 2', 'kecil', 'TRF-03', 4, 'tersedia', 'Unit kecil #2 dari 6 unit'),
('UNT-K03', 'RC-KECIL-03', 'Rumah Camping Kecil 3', 'kecil', 'TRF-03', 4, 'tersedia', 'Unit kecil #3 dari 6 unit'),
('UNT-K04', 'RC-KECIL-04', 'Rumah Camping Kecil 4', 'kecil', 'TRF-03', 4, 'tersedia', 'Unit kecil #4 dari 6 unit'),
('UNT-K05', 'RC-KECIL-05', 'Rumah Camping Kecil 5', 'kecil', 'TRF-03', 4, 'tersedia', 'Unit kecil #5 dari 6 unit'),
('UNT-K06', 'RC-KECIL-06', 'Rumah Camping Kecil 6', 'kecil', 'TRF-03', 4, 'tersedia', 'Unit kecil #6 dari 6 unit');

-- --------------------------------------------------------

--
-- Struktur dari tabel `rekap_baseline`
--

CREATE TABLE `rekap_baseline` (
  `id_rekap` varchar(30) NOT NULL,
  `periode_mulai` date NOT NULL,
  `periode_selesai` date NOT NULL,
  `jumlah_kunjungan` int(11) NOT NULL,
  `rata_rata_bulanan` decimal(10,2) NOT NULL,
  `estimasi_tiket_idr` bigint(20) NOT NULL,
  `sumber_data` varchar(50) NOT NULL,
  `catatan` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `rekap_baseline`
--

INSERT INTO `rekap_baseline` (`id_rekap`, `periode_mulai`, `periode_selesai`, `jumlah_kunjungan`, `rata_rata_bulanan`, `estimasi_tiket_idr`, `sumber_data`, `catatan`) VALUES
('RKP-2026-01-11', '2026-01-01', '2026-11-30', 21369, 1942.64, 213690000, 'pengelola_wisata', 'Akumulasi Jan-Nov; belum terpecah harian atau jenis kendaraan');

-- --------------------------------------------------------

--
-- Struktur dari tabel `transaksi_kunjungan`
--

CREATE TABLE `transaksi_kunjungan` (
  `id_kunjungan` varchar(30) NOT NULL,
  `tanggal_kunjungan` date NOT NULL,
  `waktu_masuk` time NOT NULL,
  `id_tarif` varchar(20) NOT NULL,
  `jumlah_orang` int(11) NOT NULL,
  `tarif_satuan_idr` int(11) NOT NULL,
  `total_tiket_idr` int(11) NOT NULL,
  `tipe_hari` enum('weekday','weekend_libur') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `transaksi_kunjungan`
--

INSERT INTO `transaksi_kunjungan` (`id_kunjungan`, `tanggal_kunjungan`, `waktu_masuk`, `id_tarif`, `jumlah_orang`, `tarif_satuan_idr`, `total_tiket_idr`, `tipe_hari`, `created_at`) VALUES
('KJN-20261205-001', '2026-12-05', '08:45:00', 'TRF-01', 18, 10000, 180000, 'weekend_libur', '2026-12-11 00:47:34'),
('KJN-20261205-002', '2026-12-05', '13:20:00', 'TRF-01', 27, 10000, 270000, 'weekend_libur', '2026-12-11 00:47:34'),
('KJN-20261206-001', '2026-12-06', '09:10:00', 'TRF-01', 35, 10000, 350000, 'weekend_libur', '2026-12-11 00:47:34'),
('KJN-20261207-001', '2026-12-07', '10:05:00', 'TRF-01', 12, 10000, 120000, 'weekday', '2026-12-11 00:47:34'),
('KJN-20261208-001', '2026-12-08', '14:30:00', 'TRF-01', 9, 10000, 90000, 'weekday', '2026-12-11 00:47:34'),
('KJN-20261209-001', '2026-12-09', '11:00:00', 'TRF-01', 15, 10000, 150000, 'weekday', '2026-12-11 00:47:34'),
('KJN-20261210-001', '2026-12-10', '09:15:00', 'TRF-01', 14, 10000, 140000, 'weekday', '2026-12-11 00:47:34');

-- --------------------------------------------------------

--
-- Struktur dari tabel `transaksi_parkir`
--

CREATE TABLE `transaksi_parkir` (
  `id_parkir` varchar(30) NOT NULL,
  `id_kunjungan` varchar(30) DEFAULT NULL,
  `tanggal_parkir` date NOT NULL,
  `id_tarif` varchar(20) NOT NULL,
  `jenis_kendaraan` enum('motor','mobil') NOT NULL,
  `jumlah_unit_kendaraan` int(11) NOT NULL,
  `tarif_satuan_idr` int(11) NOT NULL,
  `total_parkir_idr` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `transaksi_parkir`
--

INSERT INTO `transaksi_parkir` (`id_parkir`, `id_kunjungan`, `tanggal_parkir`, `id_tarif`, `jenis_kendaraan`, `jumlah_unit_kendaraan`, `tarif_satuan_idr`, `total_parkir_idr`, `created_at`) VALUES
('PRK-20261205-001', 'KJN-20261205-001', '2026-12-05', 'TRF-02', 'motor', 7, 5000, 35000, '2026-12-11 00:47:34'),
('PRK-20261205-002', 'KJN-20261205-002', '2026-12-05', 'TRF-02', 'mobil', 4, 5000, 20000, '2026-12-11 00:47:34'),
('PRK-20261206-001', 'KJN-20261206-001', '2026-12-06', 'TRF-02', 'motor', 12, 5000, 60000, '2026-12-11 00:47:34'),
('PRK-20261206-002', 'KJN-20261206-001', '2026-12-06', 'TRF-02', 'mobil', 3, 5000, 15000, '2026-12-11 00:47:34'),
('PRK-20261207-001', 'KJN-20261207-001', '2026-12-07', 'TRF-02', 'motor', 5, 5000, 25000, '2026-12-11 00:47:34'),
('PRK-20261208-001', 'KJN-20261208-001', '2026-12-08', 'TRF-02', 'motor', 4, 5000, 20000, '2026-12-11 00:47:34'),
('PRK-20261209-001', 'KJN-20261209-001', '2026-12-09', 'TRF-02', 'mobil', 3, 5000, 15000, '2026-12-11 00:47:34'),
('PRK-20261210-001', 'KJN-20261210-001', '2026-12-10', 'TRF-02', 'motor', 6, 5000, 30000, '2026-12-11 00:47:34');

-- --------------------------------------------------------

--
-- Struktur dari tabel `transaksi_sewa_camping`
--

CREATE TABLE `transaksi_sewa_camping` (
  `id_sewa_camping` varchar(30) NOT NULL,
  `id_unit` varchar(20) NOT NULL,
  `id_tarif` varchar(20) NOT NULL,
  `tanggal_checkin` date NOT NULL,
  `tanggal_checkout` date NOT NULL,
  `jumlah_malam` int(11) NOT NULL,
  `tarif_malam_idr` int(11) NOT NULL,
  `total_sewa_idr` int(11) NOT NULL,
  `status_sewa` enum('booked','checkin','selesai','batal') NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `nama_pemesan` varchar(120) DEFAULT NULL,
  `no_whatsapp` varchar(30) DEFAULT NULL,
  `jumlah_orang` int(11) DEFAULT 2,
  `foto_ktp` varchar(255) DEFAULT NULL,
  `setuju_tata_tertib` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `transaksi_sewa_camping`
--

INSERT INTO `transaksi_sewa_camping` (`id_sewa_camping`, `id_unit`, `id_tarif`, `tanggal_checkin`, `tanggal_checkout`, `jumlah_malam`, `tarif_malam_idr`, `total_sewa_idr`, `status_sewa`, `user_id`, `created_at`, `nama_pemesan`, `no_whatsapp`, `jumlah_orang`, `foto_ktp`, `setuju_tata_tertib`) VALUES
('CMP-20261205-001', 'UNT-K01', 'TRF-03', '2026-12-05', '2026-12-06', 1, 30000, 30000, 'selesai', NULL, '2026-12-11 00:47:34', NULL, NULL, 2, NULL, 1),
('CMP-20261205-002', 'UNT-K02', 'TRF-03', '2026-12-05', '2026-12-06', 1, 30000, 30000, 'selesai', NULL, '2026-12-11 00:47:34', NULL, NULL, 2, NULL, 1),
('CMP-20261205-003', 'UNT-B01', 'TRF-04', '2026-12-05', '2026-12-07', 2, 100000, 200000, 'selesai', NULL, '2026-12-11 00:47:34', NULL, NULL, 2, NULL, 1),
('CMP-20261206-001', 'UNT-K03', 'TRF-03', '2026-12-06', '2026-12-07', 1, 30000, 30000, 'selesai', NULL, '2026-12-11 00:47:34', NULL, NULL, 2, NULL, 1),
('CMP-20261207-001', 'UNT-K01', 'TRF-03', '2026-12-07', '2026-12-08', 1, 30000, 30000, 'batal', NULL, '2026-12-11 00:47:34', NULL, NULL, 2, NULL, 1),
('CMP-20261209-001', 'UNT-K04', 'TRF-03', '2026-12-09', '2026-12-10', 1, 30000, 30000, 'selesai', NULL, '2026-12-11 00:47:34', NULL, NULL, 2, NULL, 1),
('CMP-20261210-001', 'UNT-K01', 'TRF-03', '2026-12-10', '2026-12-11', 1, 30000, 30000, 'checkin', NULL, '2026-12-11 00:47:34', NULL, NULL, 2, NULL, 1);

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `nama` varchar(100) NOT NULL,
  `no_wa` varchar(20) DEFAULT NULL,
  `username` varchar(50) NOT NULL,
  `no_whatsapp` varchar(30) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','pengelola','pengunjung') NOT NULL DEFAULT 'pengunjung',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `users`
--

INSERT INTO `users` (`id`, `nama`, `no_wa`, `username`, `no_whatsapp`, `password`, `role`, `created_at`) VALUES
(1, 'Mas Fiki (Pengelola)', NULL, 'admin', NULL, '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '2026-12-11 00:47:33');

--
-- Indexes for dumped tables
--

--
-- Indeks untuk tabel `master_fasilitas`
--
ALTER TABLE `master_fasilitas`
  ADD PRIMARY KEY (`id_fasilitas`),
  ADD UNIQUE KEY `kode_fasilitas` (`kode_fasilitas`);

--
-- Indeks untuk tabel `master_tarif_layanan`
--
ALTER TABLE `master_tarif_layanan`
  ADD PRIMARY KEY (`id_tarif`),
  ADD UNIQUE KEY `kode_item` (`kode_item`);

--
-- Indeks untuk tabel `master_unit_camping`
--
ALTER TABLE `master_unit_camping`
  ADD PRIMARY KEY (`id_unit`),
  ADD UNIQUE KEY `kode_unit` (`kode_unit`),
  ADD KEY `id_tarif` (`id_tarif`);

--
-- Indeks untuk tabel `rekap_baseline`
--
ALTER TABLE `rekap_baseline`
  ADD PRIMARY KEY (`id_rekap`);

--
-- Indeks untuk tabel `transaksi_kunjungan`
--
ALTER TABLE `transaksi_kunjungan`
  ADD PRIMARY KEY (`id_kunjungan`),
  ADD KEY `id_tarif` (`id_tarif`);

--
-- Indeks untuk tabel `transaksi_parkir`
--
ALTER TABLE `transaksi_parkir`
  ADD PRIMARY KEY (`id_parkir`),
  ADD KEY `id_kunjungan` (`id_kunjungan`),
  ADD KEY `id_tarif` (`id_tarif`);

--
-- Indeks untuk tabel `transaksi_sewa_camping`
--
ALTER TABLE `transaksi_sewa_camping`
  ADD PRIMARY KEY (`id_sewa_camping`),
  ADD KEY `id_unit` (`id_unit`),
  ADD KEY `id_tarif` (`id_tarif`);

--
-- Indeks untuk tabel `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT untuk tabel yang dibuang
--

--
-- AUTO_INCREMENT untuk tabel `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `master_unit_camping`
--
ALTER TABLE `master_unit_camping`
  ADD CONSTRAINT `master_unit_camping_ibfk_1` FOREIGN KEY (`id_tarif`) REFERENCES `master_tarif_layanan` (`id_tarif`);

--
-- Ketidakleluasaan untuk tabel `transaksi_kunjungan`
--
ALTER TABLE `transaksi_kunjungan`
  ADD CONSTRAINT `transaksi_kunjungan_ibfk_1` FOREIGN KEY (`id_tarif`) REFERENCES `master_tarif_layanan` (`id_tarif`);

--
-- Ketidakleluasaan untuk tabel `transaksi_parkir`
--
ALTER TABLE `transaksi_parkir`
  ADD CONSTRAINT `transaksi_parkir_ibfk_1` FOREIGN KEY (`id_kunjungan`) REFERENCES `transaksi_kunjungan` (`id_kunjungan`) ON DELETE SET NULL,
  ADD CONSTRAINT `transaksi_parkir_ibfk_2` FOREIGN KEY (`id_tarif`) REFERENCES `master_tarif_layanan` (`id_tarif`);

--
-- Ketidakleluasaan untuk tabel `transaksi_sewa_camping`
--
ALTER TABLE `transaksi_sewa_camping`
  ADD CONSTRAINT `transaksi_sewa_camping_ibfk_1` FOREIGN KEY (`id_unit`) REFERENCES `master_unit_camping` (`id_unit`),
  ADD CONSTRAINT `transaksi_sewa_camping_ibfk_2` FOREIGN KEY (`id_tarif`) REFERENCES `master_tarif_layanan` (`id_tarif`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
