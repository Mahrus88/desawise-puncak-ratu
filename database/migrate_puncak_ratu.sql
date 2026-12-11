-- DesaWise / Puncak Ratu — Safe Backwards-Compatible Schema Extension
-- Database: db_desawise
-- Menambahkan dukungan role 'pengunjung' pada tabel users serta metadata pemesanan & foto KTP/KTM
-- pada tabel transaksi_sewa_camping tanpa mengubah/merusak kolom inti DE/BI.

USE db_desawise;

-- 1. Perluas enum role pada users agar mendukung akun pengunjung + simpan no_whatsapp
ALTER TABLE users
  MODIFY COLUMN role ENUM('admin','pengelola','pengunjung') NOT NULL DEFAULT 'pengunjung';

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS no_whatsapp VARCHAR(30) NULL AFTER username;

-- 2. Tambahkan kolom opsional identitas pemesan & upload KTP/KTM pada transaksi_sewa_camping
ALTER TABLE transaksi_sewa_camping
  ADD COLUMN IF NOT EXISTS user_id INT(11) NULL AFTER status_sewa,
  ADD COLUMN IF NOT EXISTS nama_pemesan VARCHAR(120) NULL AFTER user_id,
  ADD COLUMN IF NOT EXISTS no_whatsapp VARCHAR(30) NULL AFTER nama_pemesan,
  ADD COLUMN IF NOT EXISTS jumlah_orang INT(11) NULL DEFAULT 2 AFTER no_whatsapp,
  ADD COLUMN IF NOT EXISTS foto_ktp VARCHAR(255) NULL AFTER jumlah_orang,
  ADD COLUMN IF NOT EXISTS setuju_tata_tertib TINYINT(1) NOT NULL DEFAULT 1 AFTER foto_ktp;
