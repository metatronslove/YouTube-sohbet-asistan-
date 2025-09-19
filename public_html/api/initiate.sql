CREATE DATABASE youtube_extension_stats;

USE youtube_extension_stats;

CREATE TABLE users (
	id INT AUTO_INCREMENT PRIMARY KEY,
	youtube_username VARCHAR(255) NOT NULL,
	install_date DATETIME NOT NULL,
	UNIQUE KEY unique_username (youtube_username)
);

CREATE TABLE guestbook (
	id INT AUTO_INCREMENT PRIMARY KEY,
	name VARCHAR(255) NOT NULL,
	message TEXT NOT NULL,
	date DATETIME NOT NULL
);

-- YouTube Canlı Yayın Asistanı Veritabanı Yapısı

CREATE DATABASE IF NOT EXISTS youtube_private_chat;
USE youtube_private_chat;

-- Kullanıcılar tablosu
CREATE TABLE users (
	id INT AUTO_INCREMENT PRIMARY KEY,
	user_id VARCHAR(255) NOT NULL UNIQUE,
	youtube_username VARCHAR(255) NOT NULL,
	channel VARCHAR(255) NOT NULL,
	last_seen DATETIME NOT NULL,
	is_online TINYINT(1) DEFAULT 0,
	INDEX (channel),
	INDEX (user_id),
	INDEX (last_seen)
);

-- Özel mesajlar tablosu
CREATE TABLE private_messages (
	id INT AUTO_INCREMENT PRIMARY KEY,
	from_user_id VARCHAR(255) NOT NULL,
	to_user_id VARCHAR(255) NOT NULL,
	message TEXT,
	file_url VARCHAR(500),
	file_name VARCHAR(255),
	timestamp DATETIME NOT NULL,
	is_read TINYINT(1) DEFAULT 0,
	INDEX (from_user_id),
	INDEX (to_user_id),
	INDEX (timestamp)
);

-- Kullanıcı token'ları tablosu
CREATE TABLE user_tokens (
	id INT AUTO_INCREMENT PRIMARY KEY,
	user_id VARCHAR(255) NOT NULL UNIQUE,
	access_token TEXT NOT NULL,
	refresh_token TEXT NOT NULL,
	expires_in INT NOT NULL,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Canlı yayın istatistikleri tablosu (YENİ EKLENDİ)
CREATE TABLE stream_stats (
	id INT AUTO_INCREMENT PRIMARY KEY,
	stream_id VARCHAR(255) NOT NULL,
	stream_title VARCHAR(500) NOT NULL,
	channel_name VARCHAR(255) NOT NULL,
	viewer_count INT DEFAULT 0,
	is_live TINYINT(1) DEFAULT 1,
	last_updated DATETIME NOT NULL,
	UNIQUE KEY unique_stream (stream_id),
	INDEX (viewer_count),
	INDEX (is_live)
);

-- Kullanıcı-yayın ilişki tablosu (YENİ EKLENDİ)
CREATE TABLE user_streams (
	id INT AUTO_INCREMENT PRIMARY KEY,
	user_id VARCHAR(255) NOT NULL,
	stream_id VARCHAR(255) NOT NULL,
	joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	UNIQUE KEY unique_user_stream (user_id, stream_id),
	INDEX (user_id),
	INDEX (stream_id)
);

-- Eklenti istatistikleri tablosu
CREATE TABLE extension_stats (
	id INT AUTO_INCREMENT PRIMARY KEY,
	user_id VARCHAR(255) NOT NULL,
	action VARCHAR(100) NOT NULL,
	details TEXT,
	timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
	INDEX (user_id),
	INDEX (action)
);

-- Özel mesajlar tablosuna indeks ekleme
ALTER TABLE private_messages ADD INDEX idx_timestamp (timestamp);
ALTER TABLE private_messages ADD INDEX idx_from_user (from_user_id);
ALTER TABLE private_messages ADD INDEX idx_to_user (to_user_id);

-- Yönetici girişi için basit bir tablo (isteğe bağlı)
CREATE TABLE admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);