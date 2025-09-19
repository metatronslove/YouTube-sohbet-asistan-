<?php
require_once 'config.php';

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['user_id'], $input['channel'])) {
	echo json_encode(['error' => $t['online_users_missing_info'] ?? 'Eksik bilgi']);
	exit;
}

$user_id = sanitizeInput($input['user_id']);
$channel = sanitizeInput($input['channel']);
$now = date('Y-m-d H:i:s');

// Mevcut kullanıcıyı güncelle
$stmt = $pdo->prepare("INSERT INTO users (user_id, youtube_username, channel, last_seen, is_online)
						 VALUES (?, ?, ?, ?, 1)
						 ON DUPLICATE KEY UPDATE last_seen = ?, is_online = 1");
$stmt->execute([$user_id, $input['youtube_username'], $channel, $now, $now]);

// 5 dakikadan eski kullanıcıları offline yap
$inactive_time = date('Y-m-d H:i:s', strtotime('-5 minutes'));
$pdo->prepare("UPDATE users SET is_online = 0 WHERE last_seen < ?")->execute([$inactive_time]);

// Aynı kanaldaki çevrimiçi kullanıcıları getir
$stmt = $pdo->prepare("SELECT user_id, youtube_username, is_online FROM users
						 WHERE channel = ? AND user_id != ? AND is_online = 1
						 ORDER BY youtube_username");
$stmt->execute([$channel, $user_id]);
$users = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode([
	'users' => $users,
	'count' => count($users)
]);
?>