window.MusicStorage = (function () {
  const KEYS = {
    LANG: 'music_world_lang',
    FAVORITES: 'music_world_favorites',
    PLAYLISTS: 'music_world_playlists',
    VOLUME: 'music_world_volume'
  };

  function safeParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function getLanguage() {
    const saved = localStorage.getItem(KEYS.LANG);
    return saved === 'zh-ko' || saved === 'ko-zh' ? saved : 'zh-ko';
  }

  function setLanguage(lang) {
    localStorage.setItem(KEYS.LANG, lang);
  }

  function getFavorites() {
    const raw = localStorage.getItem(KEYS.FAVORITES);
    if (raw === null) {
      const defaults = ['midnight-echoes', 'moonlit-dew'];
      localStorage.setItem(KEYS.FAVORITES, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = safeParse(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function saveFavorites(list) {
    localStorage.setItem(KEYS.FAVORITES, JSON.stringify(list));
  }

  function getPlaylists() {
    const raw = localStorage.getItem(KEYS.PLAYLISTS);
    if (raw === null) {
      const defaults = [
        {
          id: 'pl-midnight-mix',
          name: '紫夜循环 / 심야 반복',
          description: '适合夜晚放松的流行与轻音乐 / 밤에 듣기 좋은 팝 & 라이트 뮤직',
          trackIds: ['midnight-echoes', 'velvet-horizon', 'moonlit-dew']
        }
      ];
      localStorage.setItem(KEYS.PLAYLISTS, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = safeParse(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function savePlaylists(playlists) {
    localStorage.setItem(KEYS.PLAYLISTS, JSON.stringify(playlists));
  }

  function getVolume() {
    const val = parseFloat(localStorage.getItem(KEYS.VOLUME));
    return Number.isFinite(val) && val >= 0 && val <= 1 ? val : 0.75;
  }

  function saveVolume(val) {
    localStorage.setItem(KEYS.VOLUME, String(val));
  }

  return {
    getLanguage,
    setLanguage,
    getFavorites,
    saveFavorites,
    getPlaylists,
    savePlaylists,
    getVolume,
    saveVolume
  };
})();
