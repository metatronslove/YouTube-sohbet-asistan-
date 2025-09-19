<?php
require_once 'config.php';

header('Content-Type: application/json');

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['token'], $input['user_id'])) {
	echo json_encode(['error' => $t['save_token_required'] ?? 'Token ve kullanıcı ID gerekli']);
	exit;
}

$token = $input['token'];
$userId = $input['user_id'];

// Token'ı veritabanına kaydet
$stmt = $pdo->prepare("
	INSERT INTO user_tokens (user_id, access_token, created_at)
	VALUES (?, ?, NOW())
	ON DUPLICATE KEY UPDATE access_token = ?, created_at = NOW()
");
$success = $stmt->execute([$userId, $token, $token]);

echo json_encode(['success' => $success]);
?>