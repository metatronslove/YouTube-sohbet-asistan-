<?php
require_once 'config.php';

// Dil yükleme
$lang = $_POST['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de']) ? $lang : 'tr';
$translations_file = __DIR__ . "/../locales/{$lang}.json";
$t = json_decode(file_get_contents($translations_file), true) ?? [];

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['user_id'])) {
	echo json_encode(['error' => $t['missing_info_error'] ?? 'Eksik bilgi']);
	exit;
}

$user_id = sanitizeInput($input['user_id']);
$last_message_id = isset($input['last_message_id']) ? (int)$input['last_message_id'] : 0;

// Yeni mesajları al
$stmt = $pdo->prepare("SELECT pm.*, u.youtube_username as from_username
						 FROM private_messages pm
						 JOIN users u ON pm.from_user_id = u.user_id
						 WHERE pm.to_user_id = ? AND pm.id > ?
						 ORDER BY pm.timestamp ASC");
$stmt->execute([$user_id, $last_message_id]);
$messages = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Mesajları okundu olarak işaretle
if (!empty($messages)) {
	$message_ids = array_column($messages, 'id');
	$placeholders = implode(',', array_fill(0, count($message_ids), '?'));

	$stmt = $pdo->prepare("UPDATE private_messages SET is_read = 1 WHERE id IN ($placeholders)");
	$stmt->execute($message_ids);
}

echo json_encode(['messages' => $messages]);
?>