<?php
// Dil yükleme - config.php'de ortak
$lang = $_GET['lang'] ?? $_POST['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de', 'fr', 'es', 'it', 'pt-BR', 'ru', 'ja', 'ko', 'zh']) ? $lang : 'tr';
$translations_file = __DIR__ . "/../locales/{$lang}.json"; // Kökten locales
$t = json_decode(file_get_contents($translations_file), true) ?? [];

// Diğer config...
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Google API yapılandırması
define('CLIENT_ID', 'YOUR_GOOGLE_CLIENT_ID');
define('CLIENT_SECRET', 'YOUR_GOOGLE_CLIENT_SECRET');
define('REDIRECT_URI', 'https://yourdomain.com/api/oauth2callback.php');

$host = 'localhost';
$dbname = 'youtube_private_chat';
$username = 'db_username';
$password = 'db_password';

try {
	$pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
	$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
	echo json_encode(['error' => ($t['config_db_error'] ?? 'Veritabanı bağlantı hatası: ') . $e->getMessage()]);
	exit;
}

function sanitizeInput($data) {
	return htmlspecialchars(strip_tags(trim($data)));
}

function getGoogleAuthUrl() {
	global $t;
	$authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
		'client_id' => CLIENT_ID,
		'redirect_uri' => REDIRECT_URI,
		'response_type' => 'code',
		'scope' => 'https://www.googleapis.com/auth/drive.file',
		'access_type' => 'offline',
		'prompt' => 'consent'
	]);
	return $authUrl;
}
?>