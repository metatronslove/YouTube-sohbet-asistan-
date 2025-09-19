await I18n.load();

class GreetingManager {
	constructor() {
		this.greetedUsers = new Set();
		this.today = new Date().toDateString();
		this.loadGreetedUsers();
	}

	async loadGreetedUsers() {
		const result = await chrome.storage.local.get(['greetedUsers', 'lastGreetingDate']);

		// Eğer son selamlama bugün değilse, listeyi temizle
		if (result.lastGreetingDate !== this.today) {
			this.greetedUsers.clear();
			await this.saveGreetedUsers();
		} else {
			this.greetedUsers = new Set(result.greetedUsers || []);
		}
	}

	async saveGreetedUsers() {
		await chrome.storage.local.set({
			greetedUsers: Array.from(this.greetedUsers),
			lastGreetingDate: this.today
		});
	}

	startMonitoring() {
		this.observeNewChatters();
	}

	observeNewChatters() {
		const chatContainer = document.querySelector('yt-live-chat-item-list-renderer');
		if (!chatContainer) return;

		const observer = new MutationObserver((mutations) => {
			mutations.forEach((mutation) => {
			mutation.addedNodes.forEach((node) => {
				if (node.nodeType === 1) {
				this.checkNewUser(node);
				}
			});
			});
		});

		observer.observe(chatContainer, {
			childList: true,
			subtree: true
		});
	}

	checkNewUser(messageElement) {
		const authorElement = messageElement.querySelector('#author-name');
		if (!authorElement) return;

		const author = authorElement.textContent.trim();

		// Eğer bu kullanıcı daha önce selamlanmadıysa ve bugün ilk mesajıysa
		if (!this.greetedUsers.has(author)) {
			this.greetUser(author);
			this.greetedUsers.add(author);
			this.saveGreetedUsers();
		}
	}

	async greetUser(username) {
		const greetingMessage = I18n.t('greeting_message', { username });

		// DÜZELTME: window.multiSessionManager kullan
		if (window.multiSessionManager && window.multiSessionManager.sessions.length > 0) {
			const activeSession = window.multiSessionManager.sessions[window.multiSessionManager.currentSessionIndex];
			await this.sendMessageToChat(activeSession.tabId, greetingMessage);
		} else {
			// Alternatif mesaj gönderme yöntemi
			this.sendMessageToActiveTab(greetingMessage);
		}
	}

	// Yeni metod: aktif sekmeye mesaj gönder
	async sendMessageToActiveTab(message) {
		const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
		if (tabs.length > 0) {
			await chrome.tabs.sendMessage(tabs[0].id, {
			action: I18n.t('greeting_send_action'),
			message: message
			});
		}
	}

	async sendMessageToChat(tabId, message) {
		return new Promise((resolve) => {
			chrome.tabs.sendMessage(tabId, {
			action: I18n.t('greeting_send_action'),
			message: message
			}, (response) => {
			resolve(response);
			});
		});
	}
}