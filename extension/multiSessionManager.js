await I18n.load();

class MultiSessionManager {
	constructor() {
		this.sessions = [];
		this.currentSessionIndex = 0;
	}

	async addSessionTab() {
		const videoId = this.getVideoId();
		const sessionId = `session-${Date.now()}`;

		// Yeni sekme oluştur
		const tab = await chrome.tabs.create({
			url: `https://www.youtube.com/live_chat?v=${videoId}&is_popout=1`,
			active: false
		});

		this.sessions.push({
			id: sessionId,
			tabId: tab.id,
			name: I18n.t('multi_session_name', { index: this.sessions.length + 1 })
		});

		return sessionId;
	}

	createSessionView() {
		const sessionView = document.createElement('div');
		sessionView.id = 'ytc-session-view';
		sessionView.innerHTML = `
			<div class="session-tabs">
			${this.sessions.map((session, index) => `
				<button class="session-tab ${index === this.currentSessionIndex ? 'active' : ''}"
						data-session-id="${session.id}">
				${session.name}
				</button>
			`).join('')}
			<button id="add-session-btn">${I18n.t('multi_session_add')}</button>
			</div>
			<div class="session-content">
			<iframe id="session-frame"></iframe>
			</div>
		`;

		sessionView.style.position = 'fixed';
		sessionView.style.top = '50%';
		sessionView.style.left = '50%';
		sessionView.style.transform = 'translate(-50%, -50%)';
		sessionView.style.width = '80%';
		sessionView.style.height = '80%';
		sessionView.style.zIndex = '10002';
		sessionView.style.background = '#fff';
		sessionView.style.border = '1px solid #ccc';

		document.body.appendChild(sessionView);

		// Olay dinleyicileri
		sessionView.querySelectorAll('.session-tab').forEach(tab => {
			tab.addEventListener('click', (e) => {
			const sessionId = e.target.dataset.sessionId;
			this.switchToSession(sessionId);
			});
		});

		sessionView.querySelector('#add-session-btn').addEventListener('click', () => {
			this.addSessionTab();
		});

		return sessionView;
	}

	switchToSession(sessionId) {
		const sessionIndex = this.sessions.findIndex(s => s.id === sessionId);
		if (sessionIndex === -1) return;

		this.currentSessionIndex = sessionIndex;
		const session = this.sessions[sessionIndex];

		// Iframe içeriğini güncelle
		const iframe = document.querySelector('#session-frame');
		chrome.tabs.get(session.tabId, (tab) => {
			iframe.src = tab.url;
		});

		// Aktif sekme görünümünü güncelle
		document.querySelectorAll('.session-tab').forEach((tab, index) => {
			tab.classList.toggle('active', index === sessionIndex);
		});
	}

	getVideoId() {
		// DÜZELTME: URL'den video ID'sini al
		const urlParams = new URLSearchParams(window.location.search);
		return urlParams.get('v');
	}
}