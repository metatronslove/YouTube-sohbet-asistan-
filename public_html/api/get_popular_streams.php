<?php
require_once 'config.php';

header('Content-Type: application/json');

try {
	// Eklentiyi kullananların izlediği canlı yayınları getir
	$stmt = $pdo->prepare("
		SELECT
			s.stream_id,
			s.stream_title,
			s.channel_name,
			s.viewer_count,
			COUNT(DISTINCT u.user_id) as extension_users,
			MAX(s.last_updated) as last_updated
		FROM stream_stats s
		INNER JOIN user_streams us ON s.stream_id = us.stream_id
		INNER JOIN users u ON us.user_id = u.user_id
		WHERE s.is_live = 1
		GROUP BY s.stream_id, s.stream_title, s.channel_name, s.viewer_count
		ORDER BY s.viewer_count DESC, extension_users DESC
		LIMIT 20
	");

	$stmt->execute();
	$streams = $stmt->fetchAll(PDO::FETCH_ASSOC);

	echo json_encode([
		'success' => true,
		'streams' => $streams,
		'count' => count($streams)
	]);

} catch (PDOException $e) {
	echo json_encode([
		'success' => false,
		'error' => ($t['popular_streams_db_error'] ?? 'Veritabanı hatası: ') . $e->getMessage()
	]);
}
?>