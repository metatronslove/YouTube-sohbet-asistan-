// Sayfa yüklendiğinde çalışacak kod
(function() {
	'use strict';

	// Eklentinin ana sınıfını başlat
	let youtubeAssistant = null;

	// Sayfa yüklendiğinde eklentiyi başlat
	async function initExtension() {
		if (document.querySelector('ytd-live-chat-frame')) {
			console.log(I18n.t('content_init_log'));

			// Eklenti stillerini ekle
			injectStyles();

			// Ana eklenti modüllerini yükle
			await loadModules();
		}
	}

	// Eklenti stillerini enjekte et
	function injectStyles() {
		const link = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = chrome.runtime.getURL('styles.css');
		document.head.appendChild(link);

		const imLink = document.createElement('link');
		imLink.rel = 'stylesheet';
		imLink.href = chrome.runtime.getURL('instantMessaging.css');
		document.head.appendChild(imLink);
	}

	// Modülleri dinamik olarak yükle
	async function loadModules() {
		await I18n.load(); // Global load
		const scripts = [
			'i18n.js',
			'chatManager.js',
			'chatRecorder.js',
			'greetingManager.js',
			'mentionNotifier.js',
			'messageManager.js',
			'multiSessionManager.js',
			'playlistManager.js',
			'songAnnouncer.js',
			'instantMessaging.js'
		];

		for (const script of scripts) {
			await new Promise((resolve) => {
				const s = document.createElement('script');
				s.src = chrome.runtime.getURL(script);
				s.onload = () => {
					this.remove();
					resolve();
				};
				document.head.appendChild(s);
			});
		}

		// Modüller yüklendikten sonra ana sınıfı başlat
		initAssistant();
	}

	// Ana asistan sınıfını başlat
	function initAssistant() {
		if (typeof InstantMessaging !== 'undefined') {
			youtubeAssistant = new InstantMessaging();
			console.log(I18n.t('content_assistant_started'));

			// Kullanıcıyı online olarak işaretle
			youtubeAssistant.updatePresence(I18n.t('content_presence_update'));
		}
	}

	// content.js'ye ekleme
	window.multiSessionManager = new MultiSessionManager();
	window.chatManager = new ChatManager();
	window.chatRecorder = new ChatRecorder();
	window.greetingManager = new GreetingManager();
	window.mentionNotifier = new MentionNotifier();
	window.messageManager = new MessageManager();
	window.playlistManager = new PlaylistManager();
	window.songAnnouncer = new SongAnnouncer();
	window.instantMessaging = new InstantMessaging();

	// Manager'ları başlat
	window.greetingManager.startMonitoring();
	window.mentionNotifier.startMonitoring();

	// Sayfa yüklendiğinde veya değiştiğinde kontrol et
	if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', initExtension);
	} else {
	initExtension();
	}

	// Popup'tan gelen mesajları dinle
	chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
	if (request.action === "toggleFullscreenChat" && window.chatManager) {
		window.chatManager.toggleFullscreenChat();
	}

	if (request.action === "saveChat" && window.chatRecorder) {
		window.chatRecorder.startRecording();
	}

	if (request.action === "addSession" && window.multiSessionManager) {
		window.multiSessionManager.addSessionTab();
	}

	if (request.action === "sendPreset" && window.messageManager) {
		window.messageManager.sendPreset(request.preset);
	}

	if (request.action === "startPrivateChat" && window.instantMessaging) {
		window.instantMessaging.openPrivateChat(request.userId, request.userName);
	}
	});

})();