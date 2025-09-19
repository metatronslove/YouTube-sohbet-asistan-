// En üste ekle
await I18n.load(); // Veya background'den global set et

class ChatRecorder {
	constructor() {
		this.isRecording = false;
		this.recordedMessages = new Set();
		this.currentStreamData = null;
	}

    async startRecording() {
        this.isRecording = true;
        this.currentStreamData = await this.getStreamData();
        this.recordingStartTime = new Date();
        await this.createDirectoryStructure();
        this.observeChatMessages();
    }

    async createDirectoryStructure() {
        if (!this.currentStreamData) return;

        const { channelName } = this.currentStreamData;
        const date = new Date();
        const dateStr = date.toISOString().split('T')[0];
        const timeStr = date.toTimeString().split(' ')[0].replace(/:/g, '-');

        this.recordingDirectory = await this.createDirectory(
            I18n.t('chat_recorder_main_dir') + `/${channelName}/${dateStr}_${timeStr}`
        );
    }

    async saveMessage(author, message, timestamp) {
        if (!this.recordingDirectory) return;

        // Günlük dosya adı oluştur (tarih bazlı)
        const date = new Date(timestamp);
        const dateStr = date.toISOString().split('T')[0];
        const fileName = `${I18n.t('chat_recorder_log_file')}_${dateStr}.txt`;

        const logEntry = I18n.t('chat_recorder_log_format', { timestamp, author, message });

        // Mevcut dosyaya ekleme yap
        chrome.downloads.download({
            url: I18n.t('chat_recorder_data_uri') + encodeURIComponent(logEntry),
            filename: `${this.recordingDirectory}/${fileName}`,
            saveAs: false,
            conflictAction: 'overwrite'
        });
    }

	stopRecording() {
		this.isRecording = false;
	}

	async getStreamData() {
	// Kanal bilgilerini al
	const channelNameElement = document.querySelector('#channel-name .ytd-channel-name a');
	const channelName = channelNameElement ? channelNameElement.textContent.trim() : I18n.t('chat_recorder_unknown_channel');

	return {
		channelName: channelName,
		streamId: this.getVideoId(),
		startTime: new Date().toISOString()
	};
	}

	async createDirectoryStructure() {
		if (!this.currentStreamData) return;

		const { channelName } = this.currentStreamData;

		// Ana dizin oluştur
		const mainDirectory = await this.createDirectory(I18n.t('chat_recorder_main_dir') + `/${channelName}`);

		// Alt dizin oluştur (tarih ve saat)
		const date = new Date();
		const dateStr = date.toISOString().split('T')[0];
		const timeStr = date.toTimeString().split(' ')[0].replace(/:/g, '-');
		const subDirectory = await this.createDirectory(`${mainDirectory}/${dateStr}_${timeStr}`);

		return subDirectory;
	}

	async createDirectory(path) {
		return new Promise((resolve) => {
			chrome.downloads.getDownloadDirectory((directory) => {
			const fullPath = `${directory}/${path}`;
			// Chrome API'sinde doğrudan dizin oluşturma yok, bu yüzden
			// ilk dosyayı kaydederek dizini oluşturuyoruz
			chrome.downloads.download({
				url: I18n.t('chat_recorder_data_uri').replace('charset=utf-8,', ''),
				filename: `${fullPath}/${I18n.t('chat_recorder_keep_file')}`,
				saveAs: false,
				conflictAction: 'overwrite'
			}, () => {
				resolve(fullPath);
			});
			});
		});
	}

	observeChatMessages() {
		const chatContainer = document.querySelector('yt-live-chat-item-list-renderer');
		if (!chatContainer) return;

		const observer = new MutationObserver((mutations) => {
			mutations.forEach((mutation) => {
			mutation.addedNodes.forEach((node) => {
				if (node.nodeType === 1) { // Element node
				this.processChatMessage(node);
				}
			});
			});
		});

		observer.observe(chatContainer, {
			childList: true,
			subtree: true
		});
	}

	async processChatMessage(messageElement) {
		if (!this.isRecording) return;

		try {
			// Mesaj içeriğini al
			const authorElement = messageElement.querySelector('#author-name');
			const messageContentElement = messageElement.querySelector('#message');

			if (!authorElement || !messageContentElement) return;

			const author = authorElement.textContent.trim();
			const message = messageContentElement.textContent.trim();
			const timestamp = new Date().toISOString();

			// Benzersiz mesaj ID'si oluştur
			const messageId = `${author}_${timestamp}_${message}`.replace(/[^a-zA-Z0-9]/g, '_');

			// Mükerrer kayıt kontrolü
			if (this.recordedMessages.has(messageId)) return;
			this.recordedMessages.add(messageId);

			// Mesajı kaydet
			await this.saveMessage(author, message, timestamp);
		} catch (error) {
			console.error(I18n.t('chat_recorder_process_error'), error);
		}
	}

	getVideoId() {
		// DÜZELTME: URL'den video ID'sini al
		const urlParams = new URLSearchParams(window.location.search);
		return urlParams.get('v');
	}
}