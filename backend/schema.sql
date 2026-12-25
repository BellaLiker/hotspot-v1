CREATE DATABASE IF NOT EXISTS hotspot_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hotspot_db;

CREATE TABLE admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'admin'
);

CREATE TABLE residences (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE rooms (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  residence_id INT UNSIGNED NOT NULL,
  room_no VARCHAR(20) NOT NULL,
  UNIQUE (residence_id, room_no),
  FOREIGN KEY (residence_id) REFERENCES residences(id)
);

CREATE TABLE residents (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id INT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  check_in DATE NOT NULL,
  check_out DATE,
  FOREIGN KEY (room_id) REFERENCES rooms(id)
);

CREATE TABLE packages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  download_mbps INT UNSIGNED NOT NULL,
  upload_mbps INT UNSIGNED NOT NULL,
  max_devices INT UNSIGNED NOT NULL DEFAULT 1,
  idle_timeout_min INT UNSIGNED NOT NULL DEFAULT 5,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  duration_days INT UNSIGNED
);

CREATE TABLE hotspot_accounts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resident_id INT UNSIGNED NOT NULL UNIQUE,
  package_id INT UNSIGNED NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  status ENUM('active','disabled') NOT NULL DEFAULT 'active',
  expires_at DATETIME,
  sync_status ENUM('synced','pending') NOT NULL DEFAULT 'pending',
  FOREIGN KEY (resident_id) REFERENCES residents(id),
  FOREIGN KEY (package_id) REFERENCES packages(id)
);

CREATE TABLE payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resident_id INT UNSIGNED NOT NULL,
  package_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  method ENUM('cash','khqr') NOT NULL,
  paid_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (resident_id) REFERENCES residents(id),
  FOREIGN KEY (package_id) REFERENCES packages(id)
);

-- Example packages: change to your own numbers
INSERT INTO packages (name, download_mbps, upload_mbps, max_devices, price, duration_days) VALUES
  ('Free', 5, 2, 1, 0, NULL),
  ('Standard', 10, 5, 2, 3, 30),
  ('Premium', 20, 10, 4, 6, 30);
