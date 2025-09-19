<?php
require_once 'config.php';

// Dil yükleme
$lang = $_POST['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de']) ? $lang : 'tr';
$translations_file = __DIR__ . "/../locales/{$lang}.json";
$t = json_decode(file_get_contents($translations_file), true) ?? [];

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['channel'])) {
	echo json_encode(['error' => $t['missing_info_error'] ?? 'Eksik bilgi']);
	exit;
}

$channel = $input['channel'];

$stmt = $pdo->prepare("SELECT user_id, youtube_username FROM users_online WHERE channel = ?");
$stmt->execute([$channel]);
$users = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode(['users' => $users]);
?>