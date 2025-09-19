<?php
require_once 'config.php';

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['username'])) {
	echo json_encode(['error' => $t['check_user_username_required'] ?? 'Kullanıcı adı gerekli']);
	exit;
}

$username = sanitizeInput($input['username']);

// Kullanıcının eklentiyi kullanıp kullanmadığını kontrol et
$stmt = $pdo->prepare("SELECT COUNT(*) as count FROM users WHERE youtube_username = ? AND last_seen > DATE_SUB(NOW(), INTERVAL 1 DAY)");
$stmt->execute([$username]);
$result = $stmt->fetch(PDO::FETCH_ASSOC);

echo json_encode([
	'is_extension_user' => $result['count'] > 0,
	'username' => $username
]);
?>