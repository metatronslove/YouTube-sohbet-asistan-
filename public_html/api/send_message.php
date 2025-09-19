<?php
require_once 'config.php';

// Dil yükleme
$lang = $_POST['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de']) ? $lang : 'tr';
$translations_file = __DIR__ . "/../locales/{$lang}.json";
$t = json_decode(file_get_contents($translations_file), true) ?? [];

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['from_user_id'], $input['to_user_id'], $input['message'])) {
	echo json_encode(['error' => $t['missing_info_error'] ?? 'Eksik bilgi']);
	exit;
}

$from_user_id = sanitizeInput($input['from_user_id']);
$to_user_id = sanitizeInput($input['to_user_id']);
$message = sanitizeInput($input['message']);
$file_url = isset($input['file_url']) ? sanitizeInput($input['file_url']) : null;
$file_name = isset($input['file_name']) ? sanitizeInput($input['file_name']) : null;
$now = date('Y-m-d H:i:s');

// Alıcının online olup olmadığını kontrol et
$stmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE user_id = ?");
$stmt->execute([$to_user_id]);
$is_recipient_online = $stmt->fetchColumn() > 0;

$stmt = $pdo->prepare("INSERT INTO private_messages (from_user_id, to_user_id, message, file_url, file_name, timestamp)
						 VALUES (?, ?, ?, ?, ?, ?)");
$stmt->execute([$from_user_id, $to_user_id, $message, $file_url, $file_name, $now]);

echo json_encode([
	$t['save_message_success'] ?? 'success' => true,
	$t['is_recipient_online_key'] ?? 'is_recipient_online' => $is_recipient_online,
	$t['message_id_key'] ?? 'message_id' => $pdo->lastInsertId()
]);
?>