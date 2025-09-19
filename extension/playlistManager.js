await I18n.load();

class PlaylistManager {
	constructor() {
		this.currentPlaylist = [];
		this.currentIndex = 0;
		this.isPlaying = false;
	}

	async loadPlaylist(playlistId) {
		try {
			// DÜZELTME: YouTube API endpoint'i değişmiş olabilir
			// Alternatif bir yöntem öneriyorum
			const response = await fetch(`https://youtube.com/playlist?list=${playlistId}`);
			const text = await response.text();

			// Playlist verilerini HTML'den parse et
			const parser = new DOMParser();
			const doc = parser.parseFromString(text, 'text/html');
			const script = doc.querySelector('script[contains("ytInitialData")]');

			if (script) {
			const data = JSON.parse(script.textContent.replace('var ytInitialData = ', ''));
			// Playlist verilerini çıkar
			this.currentPlaylist = this.extractPlaylistVideos(data);
			return this.currentPlaylist;
			}

			return [];
		} catch (error) {
			console.error(I18n.t('playlist_load_error'), error);
			return [];
		}
	}

	extractPlaylistVideos(data) {
		// Playlist videolarını çıkarma mantığı
		// Bu kısım YouTube'un data yapısına bağlıdır
		try {
			const contents = data.contents.twoColumnBrowseResultsRenderer.tabs[0]
			.tabRenderer.content.sectionListRenderer.contents[0]
			.itemSectionRenderer.contents[0]
			.playlistVideoListRenderer.contents;

			return contents.map(item => {
			const video = item.playlistVideoRenderer;
			return {
				encrypted_id: video.videoId,
				title: video.title.runs[0].text,
				duration: video.lengthText ? video.lengthText.simpleText : '0:00'
			};
			});
		} catch (e) {
			console.error(I18n.t('playlist_parse_error'), e);
			return [];
		}
	}

	createMiniPlayer(videoId) {
		const miniPlayer = document.createElement('div');
		miniPlayer.id = 'ytc-mini-player';
		miniPlayer.innerHTML = `
			<iframe
			width="280"
			height="158"
			src="https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1"
			frameborder="0"
			allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
			allowfullscreen>
			</iframe>
			<div class="player-controls">
			<button id="prev-btn">${I18n.t('playlist_prev_btn')}</button>
			<button id="next-btn">${I18n.t('playlist_next_btn')}</button>
			<button id="close-player">${I18n.t('playlist_close_btn')}</button>
			</div>
		`;

		document.body.appendChild(miniPlayer);

		// Olay dinleyicileri
		document.getElementById('next-btn').addEventListener('click', () => this.nextVideo());
		document.getElementById('prev-btn').addEventListener('click', () => this.prevVideo());
		document.getElementById('close-player').addEventListener('click', () => this.closePlayer());

		return miniPlayer;
	}

	nextVideo() {
		if (this.currentIndex < this.currentPlaylist.length - 1) {
			this.currentIndex++;
			this.playVideo(this.currentPlaylist[this.currentIndex].encrypted_id);
		}
	}

	prevVideo() {
		if (this.currentIndex > 0) {
			this.currentIndex--;
			this.playVideo(this.currentPlaylist[this.currentIndex].encrypted_id);
		}
	}

	playVideo(videoId) {
		const iframe = document.querySelector('#ytc-mini-player iframe');
		iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
	}

	closePlayer() {
		const player = document.getElementById('ytc-mini-player');
		if (player) player.remove();
	}
}