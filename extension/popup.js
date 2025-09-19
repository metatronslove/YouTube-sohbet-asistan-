await I18n.load(); en üste ekle
const API_BASE = I18n.t('popup_api_base');

document.addEventListener('DOMContentLoaded', async function() {
	await I18n.load(); // Load translations
	applyTranslations(); // Yeni fonksiyon: HTML text'leri güncelle

	// Tab geçişleri
	const tabs = document.querySelectorAll('.tab');
	const tabContents = document.querySelectorAll('.tab-content');

	tabs.forEach(tab => {
		tab.addEventListener('click', () => {
			const tabId = tab.getAttribute('data-tab');

			// Tüm tabları ve içerikleri devre dışı bırak
			tabs.forEach(t => t.classList.remove('active'));
			tabContents.forEach(c => c.classList.remove('active'));

			// Aktif tabı ve içeriği etkinleştir
			tab.classList.add('active');
			document.getElementById(`${tabId}-tab`).classList.add('active');

			// Streams tabına tıklandığında yayınları yükle
			if (tabId === 'streams') {
				loadPopularStreams();
			}
		});
	});

	// Toggle switch'ler için event listener'lar
	document.getElementById('automation-toggle').addEventListener('change', function() {
		chrome.storage.local.set({ automationEnabled: this.checked });
		updateStatus();
	});

	document.getElementById('greeting-toggle').addEventListener('change', function() {
		chrome.storage.local.set({ autoGreeting: this.checked });
	});

	document.getElementById('song-announce-toggle').addEventListener('change', function() {
		chrome.storage.local.set({ songAnnounce: this.checked });
	});

	document.getElementById('mention-toggle').addEventListener('change', function() {
		chrome.storage.local.set({ mentionNotifications: this.checked });
	});

	// Buton event listener'ları
	document.getElementById('fullscreen-chat').addEventListener('click', function() {
		chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
			chrome.tabs.sendMessage(tabs[0].id, { action: "toggleFullscreenChat" });
		});
	});

	document.getElementById('save-chat').addEventListener('click', function() {
		chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
			chrome.tabs.sendMessage(tabs[0].id, { action: "saveChat" });
		});
	});

	document.getElementById('add-session').addEventListener('click', function() {
		chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
			chrome.tabs.sendMessage(tabs[0].id, { action: "addSession" });
		});
	});

	// Preset mesaj gönderme
	document.querySelectorAll('.preset-btn').forEach(btn => {
		btn.addEventListener('click', function() {
			const presetType = this.dataset.preset;
			chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
				chrome.tabs.sendMessage(tabs[0].id, {
					action: "sendPreset",
					preset: presetType
				});
			});
		});
	});

	document.getElementById('send-message-btn').addEventListener('click', function() {
		const message = document.getElementById('message-input').value;
		if (message) {
			chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
				chrome.tabs.sendMessage(tabs[0].id, {
					action: "sendChatMessage",
					message: message
				});
			});
		}
	});

	// Google Drive bağlantısı
	document.getElementById('connect-drive').addEventListener('click', async function() {
		const userId = await getUserId();
		const authUrl = `${API_BASE}google_auth.php?user_id=${userId}`;
		window.open(authUrl, 'googleAuth', 'width=500,height=600');
	});

	// Durum güncelle
	updateStatus();

	// Online kullanıcıları yükle
	loadOnlineUsers();

	// Google Drive durumunu kontrol et
	checkDriveConnection();
});

function applyTranslations() {
	// HTML elementlerini data-i18n-key ile tara ve güncelle
	document.querySelectorAll('[data-i18n-key]').forEach(el => {
		const key = el.getAttribute('data-i18n-key');
		el.textContent = I18n.t(key);
	});

	// Özel yerler için
	document.querySelector('.title').textContent = I18n.t('manifest_name');
	// ... diğer spesifik
}

async function loadPopularStreams() {
	try {
		const userId = await getUserId();
		const response = await fetch(`${API_BASE}get_popular_streams.php`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ user_id: userId })
		});

		const data = await response.json();
		const streamsContainer = document.getElementById('streams-list');
		streamsContainer.innerHTML = data.streams.map(stream => `
			<div class="stream-item">
				<h4>${stream.stream_title}</h4>
				<p>${stream.channel_name} - ${stream.viewer_count} izleyici</p>
			</div>
		`).join('') || I18n.t('popup_loading_streams');
	} catch (error) {
		console.error('Yayın yükleme hatası:', error);
	}
}

async function loadOnlineUsers() {
	try {
		const userId = await getUserId();
		const channel = getCurrentChannel(); // Varsayalım fonksiyon var
		const response = await fetch(`${API_BASE}get_online_users.php`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ user_id: userId, channel: channel, youtube_username: getYouTubeUsername() })
		});

		const data = await response.json();
		const usersContainer = document.getElementById('online-users-list');
		usersContainer.innerHTML = data.users.map(user => `
			<div class="user-item" data-user-id="${user.user_id}">
				${user.youtube_username}
			</div>
		`).join('') || I18n.t('popup_loading_users');

		document.getElementById('user-count').textContent = data.count;
	} catch (error) {
		console.error('Kullanıcı yükleme hatası:', error);
	}
}

async function checkDriveConnection() {
	const userId = await getUserId();
	const driveStatus = document.getElementById('drive-status');

	try {
		const response = await fetch(`${API_BASE}save_drive_token.php`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ user_id: userId })
		});

		const result = await response.json();
		if (result.success) {
			driveStatus.innerHTML = '<span>' + I18n.t('popup_drive_status_success') + '</span>';
			driveStatus.style.background = '#e8f5e9';
		} else {
			driveStatus.innerHTML = '<span>' + I18n.t('popup_drive_status_failed') + '</span>';
			driveStatus.style.background = '#fce8e6';
		}
	} catch (error) {
		console.error('Error:', error);
		driveStatus.innerHTML = '<span>' + I18n.t('popup_drive_status_failed') + '</span>';
		driveStatus.style.background = '#fce8e6';
	}
}

function getUserId() {
	// Kullanıcı ID'sini oluştur veya mevcut olanı al
	return new Promise((resolve) => {
		chrome.storage.local.get(['user_id'], function(result) {
			if (result.user_id) {
				resolve(result.user_id);
			} else {
				const newUserId = 'user_' + Math.random().toString(36).substr(2, 9);
				chrome.storage.local.set({ user_id: newUserId }, function() {
					resolve(newUserId);
				});
			}
		});
	});
}

function updateStatus() {
	const statusElement = document.getElementById('status');
	const automationEnabled = document.getElementById('automation-toggle').checked;

	if (automationEnabled) {
		statusElement.textContent = I18n.t('popup_status_active');
		statusElement.style.background = 'rgba(255, 255, 255, 0.3)';
	} else {
		statusElement.textContent = I18n.t('popup_status_inactive');
		statusElement.style.background = 'rgba(0, 0, 0, 0.3)';
	}
}

// YouTube sayfasıyla iletişim için mesaj dinleyici
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
	if (request.action === "updateOnlineUsers") {
		loadOnlineUsers();
	}
	if (request.action === "newPrivateMessage") {
		showNotification(request.message, request.userName);
	}
});

function showNotification(message, userName) {
	// Bildirim göster
	if (Notification.permission === 'granted') {
		new Notification(`${userName}'dan Yeni Mesaj`, {
			body: message,
			icon: 'icon48.png'
		});
	}
}

// Sayfa yüklendiğinde bildirim izni iste
if (Notification.permission === 'default') {
	Notification.requestPermission();
}