<?php
// Dil yükleme (public_html/locales/ altına koy)
$lang = $_GET['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de', /* diğer diller */]) ? $lang : 'tr'; // Varsayılan tr
$translations_file = __DIR__ . "/locales/{$lang}.json";
$t = json_decode(file_get_contents($translations_file), true) ?? [];

// Veritabanı bağlantısı
$host = 'localhost';
$dbname = 'youtube_extension_stats';
$username = 'username';
$password = 'password';

try {
	$pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
	$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
	die($t['db_connection_error'] ?? 'Veritabanı bağlantı hatası: ' . $e->getMessage());
}

// Kullanıcı kaydı
if ($_POST['action'] == $t['register_user_action'] ?? 'register_user') {
	$youtube_username = $_POST['youtube_username'];
	$install_date = date('Y-m-d H:i:s');

	$stmt = $pdo->prepare("INSERT INTO users (youtube_username, install_date) VALUES (?, ?)");
	$stmt->execute([$youtube_username, $install_date]);

	echo json_encode(['status' => 'success']);
	exit;
}

// İstatistikleri getir
if ($_GET['action'] == $t['get_stats_action'] ?? 'get_stats') {
	$stmt = $pdo->query("SELECT
		COUNT(*) as total_users,
		DATE(install_date) as install_day,
		COUNT(*) as daily_installs
	FROM users
	GROUP BY DATE(install_date)
	ORDER BY install_day");

	$stats = $stmt->fetchAll(PDO::FETCH_ASSOC);
	echo json_encode($stats);
	exit;
}

// Ziyaretçi defteri mesajı ekle
if ($_POST['action'] == $t['add_guestbook_message_action'] ?? 'add_guestbook_message') {
	$name = $_POST['name'];
	$message = $_POST['message'];
	$date = date('Y-m-d H:i:s');

	$stmt = $pdo->prepare("INSERT INTO guestbook (name, message, date) VALUES (?, ?, ?)");
	$stmt->execute([$name, $message, $date]);

	echo json_encode(['status' => 'success']);
	exit;
}

// Ziyaretçi defteri mesajlarını getir
if ($_GET['action'] == $t['get_guestbook_messages_action'] ?? 'get_guestbook_messages') {
	$stmt = $pdo->query("SELECT * FROM guestbook ORDER BY date DESC LIMIT 50");
	$messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
	echo json_encode($messages);
	exit;
}
?>

<!DOCTYPE html>
<html>
<head>
	<title><?php echo $t['stats_title'] ?? 'YouTube Canlı Yayın Asistanı İstatistikleri'; ?></title>
	<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
	<style>
		body { font-family: Arial, sans-serif; margin: 20px; }
		.chart-container { width: 80%; margin: 0 auto; }
		.guestbook { margin-top: 40px; }
		.guestbook form { margin-bottom: 20px; }
		.guestbook-messages { border-top: 1px solid #ccc; padding-top: 20px; }
	</style>
</head>
<body>
	<h1><?php echo $t['stats_title'] ?? 'YouTube Canlı Yayın Asistanı İstatistikleri'; ?></h1>

	<div class="chart-container">
		<canvas id="userStatsChart"></canvas>
	</div>

	<div class="download-link">
		<h2><?php echo $t['download_extension'] ?? 'Eklentiyi İndir'; ?></h2>
		<a href="https://chrome.google.com/webstore/detail/youtube-canlı-yayın-asistanı" target="_blank">
			<?php echo $t['download_from_chrome_store'] ?? "Chrome Web Mağazası'ndan İndir"; ?>
		</a>
	</div>

	<div class="guestbook">
		<h2><?php echo $t['guestbook'] ?? 'Ziyaretçi Defteri'; ?></h2>
		<form id="guestbook-form">
			<input type="text" name="name" placeholder="<?php echo $t['name_placeholder'] ?? 'İsim'; ?>" required>
			<textarea name="message" placeholder="<?php echo $t['message_placeholder'] ?? 'Mesajınız'; ?>" required></textarea>
			<button type="submit"><?php echo $t['send_button'] ?? 'Gönder'; ?></button>
		</form>

		<div class="guestbook-messages" id="guestbook-messages">
			<!-- Mesajlar buraya yüklenecek -->
		</div>
	</div>

	<script>
		// İstatistik grafiği (dil dinamik)
		fetch('?action=<?php echo $t['get_stats_action'] ?? 'get_stats'; ?>&lang=<?php echo $lang; ?>')
			.then(response => response.json())
			.then(data => {
				const ctx = document.getElementById('userStatsChart').getContext('2d');
				new Chart(ctx, {
					type: 'line',
					data: {
						labels: data.map(item => item.install_day),
						datasets: [{
							label: '<?php echo $t['daily_installs_label'] ?? 'Günlük Kurulum Sayısı'; ?>',
							data: data.map(item => item.daily_installs),
							borderColor: 'rgb(75, 192, 192)',
							tension: 0.1
						}]
					},
					options: {
						responsive: true,
						scales: {
							y: {
								beginAtZero: true
							}
						}
					}
				});
			});

		// Ziyaretçi defteri (dil parametresi ekle)
		document.getElementById('guestbook-form').addEventListener('submit', function(e) {
			e.preventDefault();

			const formData = new FormData(this);
			formData.append('action', '<?php echo $t['add_guestbook_message_action'] ?? 'add_guestbook_message'; ?>');

			fetch('?lang=<?php echo $lang; ?>', {
				method: 'POST',
				body: formData
			})
			.then(response => response.json())
			.then(data => {
				if (data.status === 'success') {
					this.reset();
					loadGuestbookMessages();
				}
			});
		});

		function loadGuestbookMessages() {
			fetch('?action=<?php echo $t['get_guestbook_messages_action'] ?? 'get_guestbook_messages'; ?>&lang=<?php echo $lang; ?>')
				.then(response => response.json())
				.then(messages => {
					const container = document.getElementById('guestbook-messages');
					container.innerHTML = messages.map(msg => `
						<div class="message">
							<strong>${msg.name}</strong> (${msg.date}):<br>
							${msg.message}
						</div>
						<hr>
					`).join('');
				});
		}

		loadGuestbookMessages();
	</script>
</body>
</html>