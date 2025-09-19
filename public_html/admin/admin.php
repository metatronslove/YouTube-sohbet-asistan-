<?php
require_once '../api/config.php';

// Dil yükleme (aynı mantık)
$lang = $_GET['lang'] ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$lang = in_array($lang, ['tr', 'en', 'de', /* diğer */]) ? $lang : 'tr';
$translations_file = __DIR__ . "/../locales/{$lang}.json"; // Kök locales
$t = json_decode(file_get_contents($translations_file), true) ?? [];

// Basit şifre koruması
session_start();
if ($_POST['password'] === 'admin_sifresi') { // Güçlü bir şifre belirleyin
    $_SESSION['admin_logged_in'] = true;
}

if (!isset($_SESSION['admin_logged_in'])) {
    echo $t['admin_password_prompt'] ?? '<form method="post">Şifre: <input type="password" name="password"><button type="submit">Giriş</button></form>';
    exit;
}

// Kullanıcı listesi
$stmt = $pdo->query("SELECT DISTINCT youtube_username FROM users ORDER BY youtube_username");
$users = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Filtreleme parametreleri
$user_filter = $_GET['user'] ?? '';
$date_filter = $_GET['date'] ?? '';

// Sohbet kayıtlarını getir
$where = [];
$params = [];

if ($user_filter) {
    $where[] = "u.youtube_username = ?";
    $params[] = $user_filter;
}

if ($date_filter) {
    $where[] = "DATE(pm.timestamp) = ?";
    $params[] = $date_filter;
}

$where_sql = $where ? "WHERE " . implode(" AND ", $where) : "";

$stmt = $pdo->prepare("
    SELECT pm.*, u.youtube_username as from_username, u2.youtube_username as to_username
    FROM private_messages pm
    JOIN users u ON pm.from_user_id = u.user_id
    JOIN users u2 ON pm.to_user_id = u2.user_id
    $where_sql
    ORDER BY pm.timestamp DESC
");
$stmt->execute($params);
$messages = $stmt->fetchAll(PDO::FETCH_ASSOC);

// CSV indirme
if (isset($_GET['download'])) {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename=sohbet_kayitlari.csv');

    $output = fopen('php://output', 'w');
    fputcsv($output, [$t['date_header'] ?? 'Tarih', $t['sender_header'] ?? 'Gönderen', $t['recipient_header'] ?? 'Alıcı', $t['message_header'] ?? 'Mesaj']);

    foreach ($messages as $msg) {
        fputcsv($output, [
            $msg['timestamp'],
            $msg['from_username'],
            $msg['to_username'],
            $msg['message']
        ]);
    }

    fclose($output);
    exit;
}
?>

<!DOCTYPE html>
<html>
<head>
    <title><?php echo $t['admin_panel_title'] ?? 'Yönetici Paneli'; ?></title>
    <style>
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
    </style>
</head>
<body>
    <h1><?php echo $t['chat_logs_admin_panel'] ?? 'Sohbet Kayıtları Yönetici Paneli'; ?></h1>

    <form method="get">
        <label><?php echo $t['user_filter_label'] ?? 'Kullanıcı:'; ?>
            <select name="user">
                <option value=""><?php echo $t['all'] ?? 'Tümü'; ?></option>
                <?php foreach ($users as $user): ?>
                <option value="<?= $user['youtube_username'] ?>" <?= $user_filter == $user['youtube_username'] ? 'selected' : '' ?>>
                    <?= $user['youtube_username'] ?>
                </option>
                <?php endforeach; ?>
            </select>
        </label>

        <label><?php echo $t['date_filter_label'] ?? 'Tarih:'; ?>
            <input type="date" name="date" value="<?= $date_filter ?>">
        </label>

        <button type="submit"><?php echo $t['filter_button'] ?? 'Filtrele'; ?></button>
        <button type="submit" name="download" value="1"><?php echo $t['download_csv_button'] ?? 'CSV İndir'; ?></button>
    </form>

    <table>
        <tr>
            <th><?php echo $t['date_header'] ?? 'Tarih'; ?></th>
            <th><?php echo $t['sender_header'] ?? 'Gönderen'; ?></th>
            <th><?php echo $t['recipient_header'] ?? 'Alıcı'; ?></th>
            <th><?php echo $t['message_header'] ?? 'Mesaj'; ?></th>
        </tr>
        <?php foreach ($messages as $msg): ?>
        <tr>
            <td><?= $msg['timestamp'] ?></td>
            <td><?= $msg['from_username'] ?></td>
            <td><?= $msg['to_username'] ?></td>
            <td><?= htmlspecialchars($msg['message']) ?></td>
        </tr>
        <?php endforeach; ?>
    </table>
</body>
</html>