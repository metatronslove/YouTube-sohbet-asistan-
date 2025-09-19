await I18n.load();

class MessageManager {
	constructor() {
		this.presets = [];
		this.loadPresets();
	}

	async loadPresets() {
		const result = await chrome.storage.local.get('messagePresets');
		this.presets = result.messagePresets || [];
	}

	async savePresets() {
		await chrome.storage.local.set({ messagePresets: this.presets });
	}

	addPreset(preset) {
		// Maksimum 12 mesaj kontrolü
		if (preset.messages.length > 12) {
			throw new Error(I18n.t('message_max_presets_error'));
		}

		this.presets.push(preset);
		this.savePresets();
	}

	removePreset(index) {
		this.presets.splice(index, 1);
		this.savePresets();
	}

	async sendPreset(presetIndex, mode = 'single') {
		const preset = this.presets[presetIndex];
		if (!preset) return;

		if (mode === 'single') {
			// Son mesajı gönder
			const message = preset.messages[preset.messages.length - 1];
			await this.sendMessage(message);
		} else if (mode === 'loop') {
			// Tüm mesajları döngüsel olarak gönder
			for (const message of preset.messages) {
			await this.sendMessage(message);
			await this.delay(I18n.t('message_delay_ms')); // 1000
			}
		}
	}

	async sendMessage(message) {
		// DÜZELTME: window.multiSessionManager kullan
		if (window.multiSessionManager && window.multiSessionManager.sessions.length > 0) {
			const activeSession = window.multiSessionManager.sessions[window.multiSessionManager.currentSessionIndex];
			await this.sendMessageToChat(activeSession.tabId, message);
		} else {
			// Alternatif mesaj gönderme yöntemi
			const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
			if (tabs.length > 0) {
			await chrome.tabs.sendMessage(tabs[0].id, {
				action: I18n.t('message_send_action'),
				message: message
			});
			}
		}
	}

	async sendMessageToChat(tabId, message) {
		return new Promise((resolve) => {
			chrome.tabs.sendMessage(tabId, {
			action: I18n.t('message_send_action'),
			message: message
			}, (response) => {
			resolve(response);
			});
		});
	}

	delay(ms) {
		return new Promise(resolve => setTimeout(resolve, ms));
	}
}