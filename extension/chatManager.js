await I18n.load();

class ChatManager {
	constructor() {
		this.isFullscreenChat = false;
		this.originalChatElement = null;
	}

	toggleFullscreenChat() {
		if (this.isFullscreenChat) {
			this.exitFullscreenChat();
		} else {
			this.enterFullscreenChat();
		}
	}

	enterFullscreenChat() {
		// Sohbet kutusunu bul
		const chatContainer = document.querySelector('yt-live-chat-app');
		if (!chatContainer) {
			console.error(I18n.t('chat_fullscreen_error'));
			return;
		}

		// Orijinal sohbeti sakla
		this.originalChatElement = chatContainer.parentNode;

		// Canlı yayın için mini oynatıcı oluştur
		this.createMiniPlayerForStream();

		// Sohbeti tam ekran yap
		document.body.style.overflow = 'hidden';
		chatContainer.style.position = 'fixed';
		chatContainer.style.top = '0';
		chatContainer.style.left = '0';
		chatContainer.style.width = '100%';
		chatContainer.style.height = '100%';
		chatContainer.style.zIndex = '10000';
		chatContainer.style.background = '#fff';

		this.isFullscreenChat = true;
	}

	exitFullscreenChat() {
		if (!this.originalChatElement || !this.isFullscreenChat) return;

		// Orijinal konumuna geri döndür
		const chatContainer = document.querySelector('yt-live-chat-app');
		this.originalChatElement.appendChild(chatContainer);

		// Stili sıfırla
		chatContainer.style = '';
		document.body.style.overflow = '';

		// Mini oynatıcıyı kaldır
		this.removeMiniPlayer();

		this.isFullscreenChat = false;
	}

	createMiniPlayerForStream() {
		const videoId = this.getVideoId();
		const miniPlayer = document.createElement('div');
		miniPlayer.id = 'ytc-stream-miniplayer';
		miniPlayer.innerHTML = `
			<iframe
			width="320"
			height="180"
			src="https://www.youtube.com/embed/${videoId}?autoplay=1"
			frameborder="0"
			allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
			allowfullscreen>
			</iframe>
		`;

		miniPlayer.style.position = 'fixed';
		miniPlayer.style.bottom = '20px';
		miniPlayer.style.right = '20px';
		miniPlayer.style.zIndex = '10001';
		miniPlayer.style.border = '2px solid #ccc';
		miniPlayer.style.borderRadius = '8px';
		miniPlayer.style.overflow = 'hidden';

		document.body.appendChild(miniPlayer);
	}

	removeMiniPlayer() {
		const player = document.getElementById('ytc-stream-miniplayer');
		if (player) player.remove();
	}

	getVideoId() {
		// DÜZELTME: URL'den video ID'sini al
		const urlParams = new URLSearchParams(window.location.search);
		return urlParams.get('v');
	}
}