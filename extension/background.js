// Arka plan servis çalışanı
(async () => {
	await I18n.load(); // Dil dosyasını yükle

	chrome.runtime.onInstalled.addListener(() => {
		console.log(I18n.t('background_install_log'));

		// Varsayılan ayarları kaydet
		chrome.storage.local.set({
			automationEnabled: true,
			autoGreeting: true,
			songAnnounce: false,
			mentionNotifications: true,
			recordingEnabled: true,
			soundEnabled: true
		});
	});

	// Mesajları dinle
	chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
		if (request.action === I18n.t('background_notification_action')) {
			chrome.notifications.create({
				type: 'basic',
				iconUrl: chrome.runtime.getURL('icons/icon48.png'),
				title: request.title,
				message: request.message,
				priority: 2
			});
		}

		if (request.action === I18n.t('background_badge_action')) {
			chrome.action.setBadgeText({ text: request.text });
			chrome.action.setBadgeBackgroundColor({ color: I18n.t('background_badge_color') });
		}
	});

	// YouTube sayfalarında content script'i etkinleştir
	chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
		if (changeInfo.status === 'complete' && tab.url.includes('youtube.com/watch')) {
			chrome.scripting.executeScript({
				target: { tabId: tabId },
				files: ['i18n.js', 'content.js']
			});
		}
	});

	// Dil değişimi dinleyici
	chrome.i18n.getAcceptLanguages(async (languages) => {
		const lang = languages[0]?.split('-')[0] || 'tr';
		await I18n.load(lang); // Kullanıcı diline göre yükle
	});
})();