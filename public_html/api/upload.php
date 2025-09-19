<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !isset($_FILES['file'])) {
	echo json_encode(['error' => $t['invalid_request_error'] ?? 'Geçersiz istek']); // t yükle önce
	exit;
}

// Dil yükleme (API için basit, POST'tan lang al veya default)
$lang = $_POST['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de', /* */]) ? $lang : 'tr';
$translations_file = __DIR__ . "/../locales/{$lang}.json";
$t = json_decode(file_get_contents($translations_file), true) ?? [];

$user_id = sanitizeInput($_POST['user_id']);
$target_dir = "uploads/" . $user_id . "/";

// Kullanıcı klasörü yoksa oluştur
if (!file_exists($target_dir)) {
	mkdir($target_dir, 0777, true);
}

$file_name = basename($_FILES["file"]["name"]);
$target_file = $target_dir . uniqid() . "_" . $file_name;
$upload_ok = 1;
$file_type = strtolower(pathinfo($target_file, PATHINFO_EXTENSION));

// Dosya boyutunu kontrol et (max 10MB)
if ($_FILES["file"]["size"] > 10 * 1024 * 1024) {
	echo json_encode(['error' => $t['file_size_error'] ?? 'Dosya boyutu 10MB\'dan büyük olamaz']);
	exit;
}

// Dosyayı yükle
if (move_uploaded_file($_FILES["file"]["tmp_name"], $target_file)) {
	$file_url = "https://yourdomain.com/" . $target_file;
	echo json_encode([
		$t['upload_success'] ?? 'success' => true,
		$t['file_url_key'] ?? 'file_url' => $file_url,
		$t['file_name_key'] ?? 'file_name' => $file_name
	]);
} else {
	echo json_encode(['error' => $t['upload_error'] ?? 'Dosya yüklenirken hata oluştu']);
}
?>