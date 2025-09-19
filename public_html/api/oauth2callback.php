<?php
require_once 'config.php';

// Dil yükleme (GET'ten)
$lang = $_GET['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de']) ? $lang : 'tr';
$translations_file = __DIR__ . "/../locales/{$lang}.json";
$t = json_decode(file_get_contents($translations_file), true) ?? [];

if (isset($_GET['code'])) {
	$code = $_GET['code'];

	// Access token al
	$tokenUrl = 'https://oauth2.googleapis.com/token';
	$postData = [
		'code' => $code,
		'client_id' => CLIENT_ID,
		'client_secret' => CLIENT_SECRET,
		'redirect_uri' => REDIRECT_URI,
		'grant_type' => 'authorization_code'
	];

	$ch = curl_init();
	curl_setopt($ch, CURLOPT_URL, $tokenUrl);
	curl_setopt($ch, CURLOPT_POST, true);
	curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($postData));
	curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
	$response = curl_exec($ch);
	curl_close($ch);

	$tokenData = json_decode($response, true);

	if (isset($tokenData['access_token'])) {
		// Token'ı veritabanına kaydet (kullanıcı ID'si session'dan veya state parametresinden gelmeli)
		// Bu örnekte basitçe session kullanıyoruz
		session_start();
		if (isset($_SESSION['user_id'])) {
			$user_id = $_SESSION['user_id'];
			$stmt = $pdo->prepare("INSERT INTO user_tokens (user_id, access_token, refresh_token, expires_in)
									VALUES (?, ?, ?, ?)
									ON DUPLICATE KEY UPDATE access_token = ?, refresh_token = ?, expires_in = ?");
			$stmt->execute([
				$user_id,
				$tokenData['access_token'],
				$tokenData['refresh_token'],
				time() + $tokenData['expires_in'],
				$tokenData['access_token'],
				$tokenData['refresh_token'],
				time() + $tokenData['expires_in']
			]);
		}

		// Başarılı olduğunda kullanıcıyı ana sayfaya yönlendir
		header('Location: https://yourdomain.com/success.html?lang=' . $lang);
		exit;
	} else {
		echo ($t['google_oauth_error_msg'] ?? 'Google OAuth hatası: ') . $response;
	}
} else {
	echo $t['invalid_request_msg'] ?? 'Geçersiz istek';
}
?>