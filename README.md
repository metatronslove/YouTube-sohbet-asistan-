# YouTube Canlı Yayın Asistanı Chrome Eklentisi

Bu Chrome eklentisi, YouTube canlı yayınları için gelişmiş sohbet yönetimi, otomasyon özellikleri ve özel mesajlaşma sistemi sunar.

## 📦 Özellikler

### 🎯 Temel Özellikler
- **Playlist Yönetimi**: İzlenen kanalın playlistlerini mini oynatıcıda görüntüleme
- **Tam Ekran Sohbet Modu**: Sohbeti tam ekran yaparken canlı yayını küçük pencerede izleme
- **Çoklu Oturum Desteği**: Farklı hesaplardan aynı sohbete bağlanma
- **Sohbet Kaydı**: Tüm sohbet mesajlarını kullanıcı bazlı kaydetme

### 🤖 Otomasyon Özellikleri
- **Otomatik Şarkı Duyurusu**: Çalınan şarkıları sohbette otomatik paylaşma
- **Ön Tanımlı Mesajlar**: Hızlı mesaj göndermek için mesaj şablonları
- **Mention Bildirimleri**: Sohbette adınız geçtiğinde bildirim alma
- **Otomatik Selamlama**: İlk kez yazan kullanıcıları otomatik selamlama

### 💬 Özel Mesajlaşma Sistemi
- **Anlık Mesajlaşma**: Aynı kanaldaki diğer eklenti kullanıcılarıyla özel mesajlaşma
- **Google Drive Entegrasyonu**: Dosya ve resim paylaşımı (kullanıcının kendi Drive'ı üzerinden)
- **Gerçek Zamanlı Bildirimler**: Yeni mesajlar için anlık bildirimler

## 🚀 Kurulum Adımları

### 1. Ön Gereksinimler
- **Web Sunucusu**: PHP 7.4+ ve MySQL 5.7+ desteği olan bir sunucu
- **Google Cloud Console**: Drive API erişimi için hesap
- **Chrome Tarayıcı**: Chrome 88+ versiyonu

### 2. Veritabanı Kurulumu

```sql
CREATE DATABASE youtube_extension_stats;

USE youtube_extension_stats;

CREATE TABLE users (
	id INT AUTO_INCREMENT PRIMARY KEY,
	youtube_username VARCHAR(255) NOT NULL,
	install_date DATETIME NOT NULL,
	UNIQUE KEY unique_username (youtube_username)
);

CREATE TABLE guestbook (
	id INT AUTO_INCREMENT PRIMARY KEY,
	name VARCHAR(255) NOT NULL,
	message TEXT NOT NULL,
	date DATETIME NOT NULL
);

CREATE DATABASE youtube_private_chat;

USE youtube_private_chat;

-- Kullanıcılar tablosu
CREATE TABLE users (
	id INT AUTO_INCREMENT PRIMARY KEY,
	user_id VARCHAR(255) NOT NULL UNIQUE,
	youtube_username VARCHAR(255) NOT NULL,
	channel VARCHAR(255) NOT NULL,
	last_seen DATETIME NOT NULL,
	INDEX (channel),
	INDEX (user_id)
);

-- Özel mesajlar tablosu
CREATE TABLE private_messages (
	id INT AUTO_INCREMENT PRIMARY KEY,
	from_user_id VARCHAR(255) NOT NULL,
	to_user_id VARCHAR(255) NOT NULL,
	message TEXT,
	file_url VARCHAR(500),
	file_name VARCHAR(255),
	timestamp DATETIME NOT NULL,
	is_read TINYINT(1) DEFAULT 0,
	INDEX (from_user_id),
	INDEX (to_user_id)
);

-- Drive yüklemeleri tablosu
CREATE TABLE drive_uploads (
	id INT AUTO_INCREMENT PRIMARY KEY,
	user_id VARCHAR(255) NOT NULL,
	file_id VARCHAR(255) NOT NULL,
	file_name VARCHAR(255) NOT NULL,
	mime_type VARCHAR(100),
	file_size BIGINT,
	share_url VARCHAR(500),
	upload_time DATETIME NOT NULL,
	INDEX (user_id)
);

-- Kullanıcı token'ları tablosu
CREATE TABLE user_tokens (
	id INT AUTO_INCREMENT PRIMARY KEY,
	user_id VARCHAR(255) NOT NULL UNIQUE,
	access_token TEXT NOT NULL,
	refresh_token TEXT NOT NULL,
	expires_in INT NOT NULL,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 3. API Sunucusu Kurulumu

1. **Dosyaları Sunucuya Yükleme**:
	 ```bash
	 /api/
	 ├── config.php
	 ├── presence.php
	 ├── send_message.php
	 ├── get_messages.php
	 ├── drive_upload.php
	 ├── oauth2callback.php
	 ├── google_auth.php
	 └── uploads/ (klasör - 755 izinleri)
	 ```

2. **config.php Dosyasını Düzenleme**:
	 ```php
	 <?php
	 // Google API yapılandırması
	 define('CLIENT_ID', 'GOOGLE_CLIENT_ID_BURAYA');
	 define('CLIENT_SECRET', 'GOOGLE_CLIENT_SECRET_BURAYA');
	 define('REDIRECT_URI', 'https://alanadiniz.com/api/oauth2callback.php');

	 // Veritabanı yapılandırması
	 $host = 'localhost';
	 $dbname = 'youtube_private_chat';
	 $username = 'veritabani_kullanici';
	 $password = 'veritabani_sifre';
	 ?>
	 ```

3. **Google Cloud Console Ayarları**:
	 - Google Cloud Console'da proje oluşturun
	 - Drive API'yi etkinleştirin
	 - OAuth 2.0 kimlik bilgileri oluşturun (Web uygulaması)
	 - Yetkili yönlendirme URI'leri:
	 - `https://alanadiniz.com/api/oauth2callback.php`
	 - JavaScript kaynakları:
	 - `https://alanadiniz.com`

### 4. Chrome Eklentisi Kurulumu

1. **Dosya Yapısı**:
	 ```
	 youtube-live-assistant/
	 ├── manifest.json
	 ├── background.js
	 ├── content.js
	 ├── instantMessaging.js
	 ├── instantMessaging.css
	 ├── popup.html
	 ├── popup.js
	 ├── styles.css
	 └── icons/
		 ├── icon16.png
		 ├── icon48.png
		 └── icon128.png
	 ```

2. **manifest.json Düzenleme**:
	 ```json
	 {
	 "manifest_version": 3,
	 "name": "YouTube Canlı Yayın Asistanı",
	 "version": "1.0",
	 "permissions": [
		 "activeTab",
		 "storage",
		 "downloads",
		 "notifications",
		 "identity",
		 "https://www.youtube.com/*",
		 "https://yourdomain.com/api/*",
		 "https://www.googleapis.com/*"
	 ],
	 "oauth2": {
		 "client_id": "GOOGLE_CLIENT_ID_BURAYA",
		 "scopes": ["https://www.googleapis.com/auth/drive.file"]
	 }
	 }
	 ```

3. **Eklentiyi Yükleme**:
	 - Chrome'da `chrome://extensions/` adresine gidin
	 - "Geliştirici modu"nu açın
	 - "Paketlenmemiş öğe yükle" butonuna tıklayın
	 - Eklenti klasörünü seçin

### 5. Google OAuth Ayarları

1. **Google Cloud Console'da**:
	 - OAuth izin ekranını yapılandırın
	 - Test kullanıcıları ekleyin
	 - API kotalarını kontrol edin

2. **manifest.json'da**:
	 - Google Cloud Console'daki client ID'yi ekleyin

## 🔧 Yapılandırma

### API URL Ayarları

**instantMessaging.js** dosyasında:
```javascript
class InstantMessaging {
	constructor() {
	this.apiBase = 'https://alanadiniz.com/api/';
	// ...
	}
}
```

### Google Drive Entegrasyonu

Kullanıcılar ilk dosya paylaşımında:
1. Google OAuth izin ekranı gösterilir
2. Kullanıcı Drive erişim izni verir
3. Token veritabanında saklanır (yenileme token'ı ile)

## 🎮 Kullanım

### Temel Kullanım
1. YouTube'da bir canlı yayın açın
2. Eklenti simgesine tıklayın
3. İstediğiniz özellikleri etkinleştirin

### Özel Mesajlaşma
1. Sağ üstte "Çevrimiçi Kullanıcılar" paneli belirir
2. Kullanıcı adına tıklayarak özel sohbet başlatın
3. Dosya paylaşmak için ataç simgesine tıklayın

### Dosya Paylaşımı
1. Özel sohbette "Dosya Ekle" butonuna tıklayın
2. Dosyayı seçin (max 10MB)
3. Dosya otomatik olarak Google Drive'a yüklenir
4. Paylaşılabilir bağlantı sohbete gönderilir

## 🐛 Sorun Giderme

### Sık Karşılaşılan Sorunlar

1. **API Bağlantı Hatası**:
	 - Sunucu CORS ayarlarını kontrol edin
	 - API URL'lerini doğrulayın

2. **Google OAuth Hatası**:
	 - Client ID ve redirect URI'yi kontrol edin
	 - Google Cloud Console ayarlarını doğrulayın

3. **Dosya Yükleme Hatası**:
	 - Google Drive kotasını kontrol edin
	 - Token süresinin dolmadığından emin olun

### Log Kayıtları

Hata ayıklama için:
```javascript
// Konsolda detaylı logları açma
localStorage.setItem('debug', 'true');
```

## 🔒 Güvenlik

### Alınan Önlemler
- Tüm API iletişimi HTTPS üzerinden
- SQL injection koruması (PDO prepared statements)
- XSS koruması (input sanitization)
- Google OAuth 2.0 ile kimlik doğrulama
- Dosya tipi ve boyut kontrolleri

### Gizlilik
- Kullanıcı mesajları şifrelenmeden saklanır
- Dosyalar kullanıcının kendi Google Drive'ında saklanır
- Sadece paylaşım linki olanlar dosyalara erişebilir

## 📊 İstatistikler

Eklenti kullanım istatistikleri için:
```sql
-- Toplam kullanıcı sayısı
SELECT COUNT(DISTINCT user_id) FROM users;

-- Günlük mesaj istatistikleri
SELECT DATE(timestamp) as date, COUNT(*) as message_count
FROM private_messages
GROUP BY DATE(timestamp);

-- Dosya paylaşım istatistikleri
SELECT mime_type, COUNT(*) as count
FROM drive_uploads
GROUP BY mime_type;
```

## 🤝 Katkıda Bulunma

1. Repoyu fork edin
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Değişiklikleri commit edin (`git commit -m 'Add amazing feature'`)
4. Branch'i push edin (`git push origin feature/amazing-feature`)
5. Pull Request oluşturun

## 📝 Lisans

Bu proje MIT lisansı altında lisanslanmıştır. Detaylar için [LICENSE](LICENSE) dosyasına bakın.

## 🆘 Destek

Sorularınız ve destek için:
- GitHub Issues: [Hata Bildirimi](https://github.com/kullanici/youtube-live-assistant/issues)
- Email: destek@alanadiniz.com

## 🔄 Güncellemeler

### v1.0.1 (Belki ?)
- [ ] Grup sohbetleri
- [ ] Mesaj şifreleme
- [ ] Gelişmiş dosya yönetimi
- [ ] Mobil uyumluluk

---

**Not**: Bu eklenti YouTube API'sini doğrudan kullanmaz, sadece web arayüzü ile etkileşime girer. YouTube'un kullanım şartlarına uygun olarak kullanın.

## ☕ Destek Olun / Support

Projemi beğendiyseniz, bana bir kahve ısmarlayarak destek olabilirsiniz!

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/metatronslove)

Teşekkürler! 🙏
