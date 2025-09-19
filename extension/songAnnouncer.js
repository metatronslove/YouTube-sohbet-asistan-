class SongAnnouncer {
	constructor() {
	this.isEnabled = false;
	this.currentSong = null;
	}

	toggleFeature() {
	this.isEnabled = !this.isEnabled;

	if (this.isEnabled) {
		this.startMonitoring();
	} else {
		this.stopMonitoring();
	}
	}

	startMonitoring() {
	// Playlist değişikliklerini izle
	this.observePlaylistChanges();
	}

	stopMonitoring() {
	// Observer'ı durdur
	if (this.playlistObserver) {
		this.playlistObserver.disconnect();
	}
	}

	observePlaylistChanges() {
	const playlistContainer = document.querySelector('ytd-playlist-panel-renderer');
	if (!playlistContainer) return;

	this.playlistObserver = new MutationObserver((mutations) => {
		mutations.forEach((mutation) => {
		const currentSong = this.getCurrentPlayingSong();
		if (currentSong && currentSong !== this.currentSong) {
			this.currentSong = currentSong;
			this.announceSong(currentSong);
		}
		});
	});

	this.playlistObserver.observe(playlistContainer, {
		childList: true,
		subtree: true
	});
	}

	getCurrentPlayingSong() {
	const songElement = document.querySelector('ytd-playlist-panel-video-renderer[aria-selected="true"]');
	if (!songElement) return null;

	const titleElement = songElement.querySelector('#video-title');
	return titleElement ? titleElement.textContent.trim() : null;
	}

	async announceSong(songTitle) {
	if (!this.isEnabled) return;

	const decoratedMessage = this.decorateSongMessage(songTitle);

	// DÜZELTME: window.multiSessionManager kullan
	if (window.multiSessionManager && window.multiSessionManager.sessions.length > 0) {
		const activeSession = window.multiSessionManager.sessions[window.multiSessionManager.currentSessionIndex];
		await this.sendMessageToChat(activeSession.tabId, decoratedMessage);
	} else {
		// Alternatif mesaj gönderme yöntemi
		const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
		if (tabs.length > 0) {
		await chrome.tabs.sendMessage(tabs[0].id, {
			action: 'sendChatMessage',
			message: decoratedMessage
		});
		}
	}
	}

	decorateSongMessage(songTitle) {
	const decorations = ['🎵', '🎶', '🎼', '🎤', '🎹', '🎸', '🎷', '🎺', '🥁'];
	const randomDecorations = [];

	// 2-4 arası rastgele emoji seç
	const numDecorations = Math.floor(Math.random() * 3) + 2;
	for (let i = 0; i < numDecorations; i++) {
		const randomIndex = Math.floor(Math.random() * decorations.length);
		randomDecorations.push(decorations[randomIndex]);
	}

	return `${randomDecorations.join(' ')} Şimdi çalıyor: ${songTitle} ${randomDecorations.join(' ')}`;
	}

	async sendMessageToChat(tabId, message) {
	return new Promise((resolve) => {
		chrome.tabs.sendMessage(tabId, {
		action: 'sendChatMessage',
		message: message
		}, (response) => {
		resolve(response);
		});
	});
	}
}