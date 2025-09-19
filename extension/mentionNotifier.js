await I18n.load();

class MentionNotifier {
	constructor() {
		this.username = null;
		this.mentionCount = 0;
		this.getUsername();
	}

	async getUsername() {
		// Kullanıcı adını al (basitleştirilmiş)
		const userElement = document.querySelector('ytd-user-name-renderer');
		this.username = userElement ? userElement.textContent.trim() : null;
	}

	startMonitoring() {
		this.observeChatForMentions();
	}

	observeChatForMentions() {
		const chatContainer = document.querySelector('yt-live-chat-item-list-renderer');
		if (!chatContainer) return;

		const observer = new MutationObserver((mutations) => {
			mutations.forEach((mutation) => {
			mutation.addedNodes.forEach((node) => {
				if (node.nodeType === 1) {
				this.checkForMention(node);
				}
			});
			});
		});

		observer.observe(chatContainer, {
			childList: true,
			subtree: true
		});
	}

	checkForMention(messageElement) {
		if (!this.username) return;

		const messageContentElement = messageElement.querySelector('#message');
		if (!messageContentElement) return;

		const messageText = messageContentElement.textContent;
		if (messageText.includes(this.username)) {
			this.handleMention(messageElement);
		}
	}

	handleMention(messageElement) {
		// Bildirim sayacını artır
		this.mentionCount++;

		// Bildirim göster
		this.showNotification();

		// Mesajı kaydet
		this.saveMentionedMessage(messageElement);
	}

	showNotification() {
		// DÜZELTME: iconUrl yolunu düzelt
		chrome.notifications.create('mention-notification', {
			type: 'basic',
			iconUrl: chrome.runtime.getURL('icons/icon48.png'), // Düzeltilmiş yol
			title: I18n.t('mention_notification_title'),
			message: I18n.t('mention_notification_message', { count: this.mentionCount }),
			priority: 2
		});
	}

	saveMentionedMessage(messageElement) {
		const authorElement = messageElement.querySelector('#author-name');
		const messageContentElement = messageElement.querySelector('#message');

		if (!authorElement || !messageContentElement) return;

		const author = authorElement.textContent.trim();
		const message = messageContentElement.textContent.trim();
		const timestamp = new Date().toISOString();

		// Bahsedilme kaydını sakla
		chrome.storage.local.get(['mentions'], (result) => {
			const mentions = result.mentions || [];
			mentions.push({
			author,
			message,
			timestamp,
			username: this.username
			});

			chrome.storage.local.set({ mentions });
		});
	}
}