<?php
require_once 'config.php'; // t artık mevcut

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['user_id'], $input['file_name'], $input['file_data'])) {
	echo json_encode(['error' => $t['drive_upload_missing_info'] ?? 'Eksik bilgi']);
	exit;
}

$user_id = sanitizeInput($input['user_id']);
$file_name = sanitizeInput($input['file_name']);
$file_data = $input['file_data']; // Base64 encoded file data

// Kullanıcının access token'ını al
$stmt = $pdo->prepare("SELECT access_token FROM user_tokens WHERE user_id = ?");
$stmt->execute([$user_id]);
$token_row = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$token_row) {
	echo json_encode(['error' => $t['drive_upload_token_not_found'] ?? 'Kullanıcı token bulunamadı', 'auth_url' => getGoogleAuthUrl()]);
	exit;
}

$access_token = $token_row['access_token'];

// Dosyayı Google Drive'a yükle
$boundary = uniqid();
$delimiter = '-------------' . $boundary;

// Multipart istek oluştur
$file_data_decoded = base64_decode($file_data);
$file_size = strlen($file_data_decoded);

$metadata = json_encode([
	'name' => $file_name,
	'mimeType' => mime_content_type($file_name),
	'parents' => ['root']
]);

$body = "--" . $delimiter . "\r\n";
$body .= "Content-Type: application/json; charset=UTF-8\r\n\r\n";
$body .= $metadata . "\r\n";

$body .= "--" . $delimiter . "\r\n";
$body .= "Content-Type: " . mime_content_type($file_name) . "\r\n";
$body .= "Content-Transfer-Encoding: base64\r\n\r\n";
$body .= chunk_split(base64_encode($file_data_decoded)) . "\r\n";
$body .= "--" . $delimiter . "--";

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart');
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
	'Authorization: Bearer ' . $access_token,
	'Content-Type: multipart/related; boundary=' . $delimiter,
	'Content-Length: ' . strlen($body)
]);
curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($http_code == 200) {
	$file_info = json_decode($response, true);
	$file_id = $file_info['id'];

	// Dosyayı herkesin görüntüleyebilmesi için paylaş
	$share_url = shareGoogleDriveFile($access_token, $file_id);

	// Dosya bilgilerini veritabanına kaydet
	$stmt = $pdo->prepare("INSERT INTO drive_uploads (user_id, file_id, file_name, mime_type, file_size, share_url, upload_time)
							VALUES (?, ?, ?, ?, ?, ?, NOW())");
	$stmt->execute([
		$user_id,
		$file_id,
		$file_name,
		mime_content_type($file_name),
		$file_size,
		$share_url
	]);

	echo json_encode([
		'success' => true,
		'file_url' => $share_url,
		'file_name' => $file_name
	]);
} else {
	echo json_encode(['error' => ($t['drive_upload_error'] ?? 'Google Drive yükleme hatası: ') . $response]);
}

function shareGoogleDriveFile($access_token, $file_id) {
	$share_data = [
		'role' => 'reader',
		'type' => 'anyone'
	];

	$ch = curl_init();
	curl_setopt($ch, CURLOPT_URL, "https://www.googleapis.com/drive/v3/files/$file_id/permissions");
	curl_setopt($ch, CURLOPT_POST, true);
	curl_setopt($ch, CURLOPT_HTTPHEADER, [
		'Authorization: Bearer ' . $access_token,
		'Content-Type: application/json'
	]);
	curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($share_data));
	curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
	$response = curl_exec($ch);
	$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
	curl_close($ch);

	if ($http_code == 200) {
		return "https://drive.google.com/uc?id=$file_id&export=download";
	} else {
		return "https://drive.google.com/file/d/$file_id/view";
	}
}
?>