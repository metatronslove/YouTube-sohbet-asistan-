// i18n.js - Extension ve public_html için ortak loader
class I18n {
  static async load(lang = navigator.language.split('-')[0] || 'tr') {
    try {
      // Extension için: chrome.runtime.getURL
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        const response = await fetch(chrome.runtime.getURL(`locales/${lang}.json`));
        return await response.json();
      } else {
        // Web için
        const response = await fetch(`/locales/${lang}.json`);
        return await response.json();
      }
    } catch (e) {
      console.error('Dil yükleme hatası:', e);
      return {}; // Fallback
    }
  }

  static t(key, params = {}) {
    const value = this.translations?.[key] || key;
    return Object.keys(params).reduce((str, k) => str.replace(`{${k}}`, params[k]), value);
  }
}

// Kullanım: await I18n.load(); I18n.t('key', {param: 'value'});