<?php
require_once 'config.php';

// Dil yükleme (aynı)
$lang = $_POST['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de']) ? $lang : 'tr';
$translations_file = __DIR__ . "/../locales/{$lang}.json";
$t = json_decode(file_get_contents($translations_file), true) ?? [];

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['user_id'], $input['youtube_username'], $input['channel'], $input['action'])) {
	echo json_encode(['error' => $t['missing_info_error'] ?? 'Eksik bilgi']);
	exit;
}

$user_id = sanitizeInput($input['user_id']);
$youtube_username = sanitizeInput($input['youtube_username']);
$channel = sanitizeInput($input['channel']);
$action = sanitizeInput($input['action']);
$now = date('Y-m-d H:i:s');

if ($action === 'online') {
	// Kullanıcıyı online olarak işaretle veya güncelle
	$stmt = $pdo->prepare("INSERT INTO users (user_id, youtube_username, channel, last_seen)
							 VALUES (?, ?, ?, ?)
							 ON DUPLICATE KEY UPDATE youtube_username = ?, channel = ?, last_seen = ?");
	$stmt->execute([$user_id, $youtube_username, $channel, $now,
					$youtube_username, $channel, $now]);

	// 5 dakikadan eski kullanıcıları temizle
	$cleanup_time = date('Y-m-d H:i:s', strtotime('-5 minutes'));
	$pdo->prepare("DELETE FROM users WHERE last_seen < ?")->execute([$cleanup_time]);
} elseif ($action === 'offline') {
	// Kullanıcıyı veritabanından kaldır
	$stmt = $pdo->prepare("DELETE FROM users WHERE user_id = ?");
	$stmt->execute([$user_id]);
}

// Aynı kanaldaki diğer kullanıcıları listele
$stmt = $pdo->prepare("SELECT user_id, youtube_username FROM users WHERE channel = ? AND user_id != ?");
$stmt->execute([$channel, $user_id]);
$users = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode(['users' => $users]);
?>