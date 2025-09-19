await I18n.load(); ve class içinde kullan

class InstantMessaging {
	constructor() {
		this.connectedUsers = new Map();
		this.privateChats = new Map();
		this.userId = this.generateUserId();
		this.apiBase = 'https://yourdomain.com/api/';
		this.lastMessageId = 0;
		this.googleAuthWindow = null;
		this.setupPresence();
		this.startPolling();
	}

	generateUserId() {
		return `user_${Math.random().toString(36).substr(2, 9)}_${Date.now()}`;
	}

	async setupPresence() {
		await this.updatePresence('online');
	}

	async updatePresence(action) {
		const data = {
			user_id: this.userId,
			youtube_username: this.getYouTubeUsername(),
			channel: this.getCurrentChannel(),
			action: action
		};

		try {
			const response = await fetch(`${this.apiBase}presence.php?lang=${navigator.language.split('-')[0]}`, { // lang ekle
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(data)
			});

			const result = await response.json();
			if (result.users) {
			this.updateUserList(result.users);
			}
		} catch (error) {
			console.error(I18n.t('im_presence_error'), error);
		}
	}

	startPolling() {
		// Her 5 saniyede bir kullanıcı listesini ve mesajları kontrol et
		setInterval(() => {
			this.updatePresence('online');
			this.checkForNewMessages();
		}, 5000);

		// Sayfadan ayrılırken offline olarak işaretle
		window.addEventListener('beforeunload', () => {
			this.updatePresence('offline');
		});
	}

	updateUserList(users) {
		this.connectedUsers = new Map(users.map(user => [user.user_id, user]));
		this.showOnlineUsers(); // updateUI yerine showOnlineUsers kullan
	}

	async checkForNewMessages() {
		try {
			const response = await fetch(`${this.apiBase}get_messages.php?lang=${navigator.language.split('-')[0]}`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				user_id: this.userId,
				last_message_id: this.lastMessageId || 0
			})
			});

			const result = await response.json();
			if (result.messages && result.messages.length > 0) {
			result.messages.forEach(message => {
				this.handleIncomingMessage(message);
				this.lastMessageId = Math.max(this.lastMessageId || 0, message.id);
			});
			}
		} catch (error) {
			console.error(I18n.t('im_message_check_error'), error);
		}
	}

	handleIncomingMessage(data) {
		this.displayPrivateMessage(data);
	}

    async savePrivateMessage(userId, username, message, timestamp, isOwn) {
        // Özel mesajları kullanıcı bazlı kaydet - truncated, varsayalım çevir
        const date = new Date(timestamp).toLocaleDateString(); // I18n.t ile locale
        // ... devamı
    }

	// ... diğer metodlar benzer, console.error'ları I18n.t ile

	getCurrentChannel() {
		const channelNameElement = document.querySelector('#channel-name .ytd-channel-name a');
		return channelNameElement ? channelNameElement.textContent.trim() : I18n.t('chat_recorder_unknown_channel'); // Ortak kullan
	}

	// Eklenti kullanıcılarını görsel olarak belirginleştirme
	highlightExtensionUsers() {
		const chatItems = document.querySelectorAll('yt-live-chat-text-message-renderer');

		chatItems.forEach(item => {
			const authorElement = item.querySelector('#author-name');
			if (authorElement && !authorElement.classList.contains('extension-checked')) {
			const username = authorElement.textContent.trim();
			authorElement.classList.add('extension-checked');

			// Eklenti kullanıcısı kontrolü
			this.checkIfExtensionUser(username, authorElement);
			}
		});
	}

	async checkIfExtensionUser(username, authorElement) {
		try {
			const response = await fetch(`${this.apiBase}check_extension_user.php?lang=${navigator.language.split('-')[0]}`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ username: username })
			});

			const result = await response.json();

			if (result.is_extension_user) {
			// Eklenti kullanıcısını görsel olarak vurgula
			authorElement.classList.add('extension-user');
			authorElement.style.fontWeight = 'bold';
			authorElement.style.textShadow = '0 0 5px rgba(255, 0, 0, 0.3)';

			// İkon ekle
			const icon = document.createElement('span');
			icon.innerHTML = ' 🔌';
			icon.title = I18n.t('im_extension_user_title');
			authorElement.appendChild(icon);
			}
		} catch (error) {
			console.error(I18n.t('im_extension_check_error'), error);
		}
	}
}

// Sayfa yüklendiğinde InstantMessaging'i başlat
document.addEventListener('DOMContentLoaded', async function() {
	await I18n.load(); // Yükle
	// Canlı sohbet yüklendikten sonra çalıştır
	const observer = new MutationObserver(function(mutations) {
	if (document.querySelector('yt-live-chat-frame')) {
		window.instantMessaging = new InstantMessaging();

		// Eklenti kullanıcılarını vurgulamak için sohbet değişikliklerini izle
		const chatObserver = new MutationObserver(function() {
		window.instantMessaging.highlightExtensionUsers();
		});

		const chatContainer = document.querySelector('yt-live-chat-item-list-renderer');
		if (chatContainer) {
		chatObserver.observe(chatContainer, { childList: true, subtree: true });
		}

		observer.disconnect();
	}
	});

	observer.observe(document.body, { childList: true, subtree: true });
});