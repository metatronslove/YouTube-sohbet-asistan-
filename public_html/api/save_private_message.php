<?php
require_once 'config.php';

// Dil yükleme
$lang = $_POST['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de']) ? $lang : 'tr';
$translations_file = __DIR__ . "/../locales/{$lang}.json";
$t = json_decode(file_get_contents($translations_file), true) ?? [];

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['from_user_id'], $input['to_user_id'], $input['message'], $input['timestamp'])) {
    echo json_encode(['error' => $t['missing_info_error'] ?? 'Eksik bilgi']);
    exit;
}

$from_user_id = sanitizeInput($input['from_user_id']);
$to_user_id = sanitizeInput($input['to_user_id']);
$message = sanitizeInput($input['message']);
$timestamp = sanitizeInput($input['timestamp']);

// Her iki kullanıcı için de ayrı kayıt oluştur
$stmt = $pdo->prepare("INSERT INTO private_messages (from_user_id, to_user_id, message, timestamp, is_read)
                       VALUES (?, ?, ?, ?, 0)");
$stmt->execute([$from_user_id, $to_user_id, $message, $timestamp]);

// Alıcı için de kayıt oluştur (iki taraflı arşivleme)
$stmt->execute([$to_user_id, $from_user_id, $message, $timestamp]);

echo json_encode([$t['save_message_success'] ?? 'success' => true]);
?>