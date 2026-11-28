(function () {
  const tracks = window.MUSIC_TRACKS;
  const categories = window.MUSIC_CATEGORIES;
  const store = window.MusicStorage;

  const state = {
    lang: store.getLanguage(),
    activeView: 'home',
    previousView: 'home',
    activeCategory: 'all',
    searchQuery: '',
    favorites: store.getFavorites(),
    playlists: store.getPlaylists(),
    selectedPlaylistId: null,
    queue: tracks.map(tr => tr.id),
    currentTrackId: tracks[0].id,
    isPlaying: false,
    isShuffle: false,
    isRepeat: false,
    volume: store.getVolume(),
    isMuted: false,
    pendingTrackForPlaylist: null,
    isSeeking: false
  };

  // DOM References
  const audio = document.getElementById('audioElement');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const playPauseLabel = document.getElementById('playPauseLabel');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const shuffleBtn = document.getElementById('shuffleBtn');
  const repeatBtn = document.getElementById('repeatBtn');
  const progressSlider = document.getElementById('progressSlider');
  const currentTimeText = document.getElementById('currentTimeText');
  const durationTimeText = document.getElementById('durationTimeText');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumePct = document.getElementById('volumePct');
  const muteBtn = document.getElementById('muteBtn');
  const volHighIcon = document.getElementById('volHighIcon');
  const volMutedIcon = document.getElementById('volMutedIcon');
  const playerCover = document.getElementById('playerCover');
  const playerTitle = document.getElementById('playerTitle');
  const playerArtist = document.getElementById('playerArtist');
  const playerFavBtn = document.getElementById('playerFavBtn');
  const playerAddPlaylistBtn = document.getElementById('playerAddPlaylistBtn');
  const playerStatusPill = document.getElementById('playerStatusPill');

  let toastTimer = null;

  function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, 2400);
  }

  function getTrackById(id) {
    return tracks.find(tr => tr.id === id) || tracks[0];
  }

  function getCategoryLabel(catId) {
    const map = {
      pop: 'catPop',
      rock: 'catRock',
      electronic: 'catElectronic',
      light: 'catLight'
    };
    return window.t(map[catId] || 'catAll', state.lang);
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isFavorited(trackId) {
    return state.favorites.includes(trackId);
  }

  function applyStaticI18n() {
    document.documentElement.lang = state.lang === 'ko-zh' ? 'ko-ZH' : 'zh-KR';

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      el.textContent = window.t(key, state.lang);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      el.setAttribute('placeholder', window.t(key, state.lang));
    });

    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      el.setAttribute('title', window.t(key, state.lang));
    });

    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === state.lang);
    });
  }

  function switchView(viewName) {
    if (viewName !== 'search') {
      state.previousView = viewName;
    }
    state.activeView = viewName;

    document.querySelectorAll('.view').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });

    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    renderCurrentView();
  }

  function renderSongCard(track) {
    const isPlayingThis = state.currentTrackId === track.id && state.isPlaying;
    const isCurrent = state.currentTrackId === track.id;
    const fav = isFavorited(track.id);
    const playText = isPlayingThis
      ? window.t('pause', state.lang)
      : window.t('play', state.lang);

    return `
      <article class="song-card ${isCurrent ? 'playing' : ''}" data-track-id="${track.id}">
        <div class="cover-wrap">
          <img src="${track.cover}" alt="${escapeHtml(window.tPair(track.title, state.lang))}" loading="lazy" />
          <span class="genre-pill">${escapeHtml(getCategoryLabel(track.category))}</span>
          <div class="cover-play-overlay">
            <button class="cover-play-btn" data-action="play" data-id="${track.id}" type="button">
              ${isPlayingThis ? '❚❚' : '▶'} ${escapeHtml(playText)}
            </button>
          </div>
        </div>
        <div class="card-info">
          <div class="card-title" title="${escapeHtml(window.tPair(track.title, state.lang))}">${escapeHtml(window.tPair(track.title, state.lang))}</div>
          <div class="card-artist" title="${escapeHtml(window.tPair(track.artist, state.lang))}">${escapeHtml(window.tPair(track.artist, state.lang))}</div>
        </div>
        <div class="card-footer">
          <span class="card-duration">${track.duration}</span>
          <div class="card-actions">
            <button class="icon-btn ${fav ? 'is-active' : ''}" data-action="fav" data-id="${track.id}" type="button" title="${escapeHtml(window.t('favoriteAction', state.lang))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </button>
            <button class="icon-btn" data-action="add-pl" data-id="${track.id}" type="button" title="${escapeHtml(window.t('addToPlaylist', state.lang))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderTrackRow(track, index, options = {}) {
    const isPlayingThis = state.currentTrackId === track.id && state.isPlaying;
    const isCurrent = state.currentTrackId === track.id;
    const fav = isFavorited(track.id);
    const playText = isPlayingThis
      ? window.t('pause', state.lang)
      : window.t('play', state.lang);

    const removeBtn = options.playlistId
      ? `<button class="danger-btn" data-action="remove-pl" data-pl-id="${options.playlistId}" data-id="${track.id}" type="button">${escapeHtml(window.t('removeFromPlaylist', state.lang))}</button>`
      : '';

    return `
      <div class="track-row ${isCurrent ? 'playing' : ''}" data-track-id="${track.id}">
        <div class="track-index">${isPlayingThis ? '♫' : index + 1}</div>
        <img class="track-thumb" src="${track.cover}" alt="${escapeHtml(window.tPair(track.title, state.lang))}" />
        <div class="track-main">
          <div class="track-title">${escapeHtml(window.tPair(track.title, state.lang))}</div>
          <div class="track-artist">${escapeHtml(window.tPair(track.artist, state.lang))} · ${escapeHtml(window.tPair(track.album, state.lang))}</div>
        </div>
        <span class="track-genre">${escapeHtml(getCategoryLabel(track.category))}</span>
        <span class="track-duration">${track.duration}</span>
        <div class="track-row-actions">
          <button class="mini-play-btn" data-action="play" data-id="${track.id}" type="button">
            ${isPlayingThis ? '❚❚' : '▶'} ${escapeHtml(playText)}
          </button>
          <button class="icon-btn ${fav ? 'is-active' : ''}" data-action="fav" data-id="${track.id}" type="button" title="${escapeHtml(window.t('favoriteAction', state.lang))}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
          <button class="icon-btn" data-action="add-pl" data-id="${track.id}" type="button" title="${escapeHtml(window.t('addToPlaylist', state.lang))}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
          ${removeBtn}
        </div>
      </div>
    `;
  }

  function renderHero() {
    const heroTrack = getTrackById(state.currentTrackId || 'midnight-echoes');
    const isPlayingHero = state.currentTrackId === heroTrack.id && state.isPlaying;
    const fav = isFavorited(heroTrack.id);

    document.getElementById('heroBanner').innerHTML = `
      <img class="hero-cover" src="${heroTrack.cover}" alt="${escapeHtml(window.tPair(heroTrack.title, state.lang))}" />
      <div>
        <div class="hero-tag">${escapeHtml(window.t('heroBadge', state.lang))} · ${escapeHtml(getCategoryLabel(heroTrack.category))}</div>
        <h2 class="hero-title">${escapeHtml(window.tPair(heroTrack.title, state.lang))}</h2>
        <p class="hero-subtitle">${escapeHtml(window.tPair(heroTrack.artist, state.lang))} · ${escapeHtml(window.tPair(heroTrack.album, state.lang))}</p>
        <div class="hero-actions">
          <button class="primary-btn" data-action="play" data-id="${heroTrack.id}" type="button">
            ${isPlayingHero ? '❚❚ ' + escapeHtml(window.t('pause', state.lang)) : '▶ ' + escapeHtml(window.t('playNow', state.lang))}
          </button>
          <button class="ghost-btn" data-action="fav" data-id="${heroTrack.id}" type="button">
            ${fav ? '💜' : '🤍'} ${escapeHtml(window.t('navFavorites', state.lang))}
          </button>
          <button class="ghost-btn" data-action="add-pl" data-id="${heroTrack.id}" type="button">
            + ${escapeHtml(window.t('addToPlaylist', state.lang))}
          </button>
        </div>
      </div>
    `;
  }

  function renderHome() {
    renderHero();
    const hot = tracks.filter(tr => tr.tags.includes('hot'));
    const rec = tracks.filter(tr => tr.tags.includes('recommended'));
    const newest = tracks.filter(tr => tr.tags.includes('newest'));

    document.getElementById('hotSongsGrid').innerHTML = hot.map(renderSongCard).join('');
    document.getElementById('recommendedSongsGrid').innerHTML = rec.map(renderSongCard).join('');
    document.getElementById('newestSongsList').innerHTML = newest
      .map((tr, idx) => renderTrackRow(tr, idx))
      .join('');
  }

  function renderCategories() {
    const tabsEl = document.getElementById('categoryTabs');
    tabsEl.innerHTML = categories
      .map(
        cat => `
        <button class="category-tab ${state.activeCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}" type="button">
          ${escapeHtml(window.t(cat.i18nKey, state.lang))}
        </button>
      `
      )
      .join('');

    const filtered =
      state.activeCategory === 'all'
        ? tracks
        : tracks.filter(tr => tr.category === state.activeCategory);

    document.getElementById('categorySongsGrid').innerHTML = filtered
      .map(renderSongCard)
      .join('');
  }

  function renderSearch() {
    const q = state.searchQuery.trim().toLowerCase();
    const matched = tracks.filter(tr => {
      const haystack = [
        tr.title.zh,
        tr.title.ko,
        tr.artist.zh,
        tr.artist.ko,
        tr.album.zh,
        tr.album.ko,
        tr.id
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const summary = document.getElementById('searchSummary');
    summary.textContent = `"${state.searchQuery}" — ${window.tSongCount(matched.length, state.lang)}`;

    const grid = document.getElementById('searchResultsGrid');
    const empty = document.getElementById('searchEmptyState');
    if (matched.length === 0) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
    } else {
      empty.classList.add('hidden');
      grid.innerHTML = matched.map(renderSongCard).join('');
    }
  }

  function renderFavorites() {
    const favTracks = state.favorites
      .map(id => tracks.find(tr => tr.id === id))
      .filter(Boolean);

    document.getElementById('favoritesSubtitle').textContent = window.tSongCount(favTracks.length, state.lang);
    const listEl = document.getElementById('favoritesList');
    const emptyEl = document.getElementById('favoritesEmptyState');

    if (favTracks.length === 0) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
    } else {
      emptyEl.classList.add('hidden');
      listEl.innerHTML = favTracks.map((tr, i) => renderTrackRow(tr, i)).join('');
    }
  }

  function getPlaylistCoverHtml(playlist) {
    const plTracks = playlist.trackIds
      .map(id => tracks.find(tr => tr.id === id))
      .filter(Boolean);
    if (plTracks.length === 0) {
      return '<div class="playlist-cover-box"><div class="playlist-cover-placeholder">♫</div></div>';
    }
    if (plTracks.length === 1) {
      return `<div class="playlist-cover-box single"><img src="${plTracks[0].cover}" alt="" /></div>`;
    }
    const imgs = [];
    for (let i = 0; i < 4; i++) {
      const tr = plTracks[i % plTracks.length];
      imgs.push(`<img src="${tr.cover}" alt="" />`);
    }
    return `<div class="playlist-cover-box">${imgs.join('')}</div>`;
  }

  function renderPlaylists() {
    const gridEl = document.getElementById('playlistsGrid');
    const emptyEl = document.getElementById('playlistsEmptyState');
    const detailEl = document.getElementById('playlistDetailPanel');

    if (state.playlists.length === 0) {
      gridEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      detailEl.classList.add('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    gridEl.innerHTML = state.playlists
      .map(pl => {
        const isSelected = state.selectedPlaylistId === pl.id;
        return `
          <div class="playlist-card ${isSelected ? 'active' : ''}" data-select-pl="${pl.id}">
            ${getPlaylistCoverHtml(pl)}
            <div>
              <div class="playlist-card-title">${escapeHtml(pl.name)}</div>
              <div class="playlist-card-meta">${escapeHtml(window.tSongCount(pl.trackIds.length, state.lang))}${pl.description ? ' · ' + escapeHtml(pl.description) : ''}</div>
            </div>
            <div class="playlist-card-actions">
              <button class="ghost-btn" data-action="play-pl" data-pl-id="${pl.id}" type="button">▶ ${escapeHtml(window.t('playAll', state.lang))}</button>
              <button class="danger-btn" data-action="delete-pl" data-pl-id="${pl.id}" type="button">${escapeHtml(window.t('deletePlaylist', state.lang))}</button>
            </div>
          </div>
        `;
      })
      .join('');

    const selected = state.playlists.find(pl => pl.id === state.selectedPlaylistId);
    if (!selected) {
      detailEl.classList.add('hidden');
      return;
    }

    detailEl.classList.remove('hidden');
    const plTracks = selected.trackIds
      .map(id => tracks.find(tr => tr.id === id))
      .filter(Boolean);

    detailEl.innerHTML = `
      <div class="playlist-detail-header">
        <div>
          <h3>${escapeHtml(selected.name)}</h3>
          <p class="section-subtitle">${escapeHtml(window.tSongCount(plTracks.length, state.lang))}${selected.description ? ' · ' + escapeHtml(selected.description) : ''}</p>
        </div>
        <div class="hero-actions">
          <button class="primary-btn" data-action="play-pl" data-pl-id="${selected.id}" type="button">▶ ${escapeHtml(window.t('playAll', state.lang))}</button>
          <button class="ghost-btn" data-action="open-pick-songs" data-pl-id="${selected.id}" type="button">+ ${escapeHtml(window.t('addSongsToPlaylist', state.lang))}</button>
          <button class="ghost-btn" data-action="close-pl-detail" type="button">${escapeHtml(window.t('backToPlaylists', state.lang))}</button>
        </div>
      </div>
      ${
        plTracks.length > 0
          ? `<div class="track-list">${plTracks
              .map((tr, i) => renderTrackRow(tr, i, { playlistId: selected.id }))
              .join('')}</div>`
          : `<div class="empty-state"><p>${escapeHtml(window.t('playlistEmptyDetail', state.lang))}</p></div>`
      }
    `;
  }

  function renderSidebarMeta() {
    document.getElementById('favoritesCountBadge').textContent = state.favorites.length;
    document.getElementById('playlistsCountBadge').textContent = state.playlists.length;

    const listEl = document.getElementById('sidebarPlaylistList');
    listEl.innerHTML = state.playlists
      .map(
        pl => `
        <button class="sidebar-pl-btn" data-open-pl="${pl.id}" type="button">
          <span class="sidebar-pl-name">♪ ${escapeHtml(pl.name)}</span>
          <span class="sidebar-pl-count">${pl.trackIds.length}</span>
        </button>
      `
      )
      .join('');
  }

  function renderPlayerBar() {
    const track = getTrackById(state.currentTrackId);
    playerCover.src = track.cover;
    playerTitle.textContent = window.tPair(track.title, state.lang);
    playerArtist.textContent = window.tPair(track.artist, state.lang);
    playerFavBtn.classList.toggle('is-active', isFavorited(track.id));

    const playIcon = playPauseBtn.querySelector('.icon-play');
    const pauseIcon = playPauseBtn.querySelector('.icon-pause');
    playIcon.classList.toggle('hidden', state.isPlaying);
    pauseIcon.classList.toggle('hidden', !state.isPlaying);

    playPauseLabel.textContent = state.isPlaying
      ? window.t('pause', state.lang)
      : window.t('play', state.lang);
    playPauseBtn.setAttribute(
      'title',
      state.isPlaying ? window.t('pause', state.lang) : window.t('play', state.lang)
    );

    playerStatusPill.textContent = state.isPlaying
      ? window.t('playingState', state.lang)
      : window.t('pausedState', state.lang);

    shuffleBtn.classList.toggle('toggle-on', state.isShuffle);
    repeatBtn.classList.toggle('toggle-on', state.isRepeat);

    const effectiveVol = state.isMuted ? 0 : state.volume;
    volumeSlider.value = String(effectiveVol);
    volumePct.textContent = `${Math.round(effectiveVol * 100)}%`;
    volHighIcon.classList.toggle('hidden', effectiveVol === 0);
    volMutedIcon.classList.toggle('hidden', effectiveVol > 0);
  }

  function renderCurrentView() {
    if (state.activeView === 'home') renderHome();
    else if (state.activeView === 'categories') renderCategories();
    else if (state.activeView === 'search') renderSearch();
    else if (state.activeView === 'favorites') renderFavorites();
    else if (state.activeView === 'playlists') renderPlaylists();
    renderSidebarMeta();
    renderPlayerBar();
  }

  // Audio Engine
  function loadTrack(trackId, autoPlay) {
    const track = getTrackById(trackId);
    const changed = state.currentTrackId !== track.id || !audio.getAttribute('src');
    state.currentTrackId = track.id;

    if (changed) {
      audio.src = track.audio;
      audio.load();
      progressSlider.value = '0';
      currentTimeText.textContent = '0:00';
      durationTimeText.textContent = track.duration;
    }

    if (autoPlay) {
      audio
        .play()
        .then(() => {
          state.isPlaying = true;
          renderCurrentView();
        })
        .catch(() => {
          state.isPlaying = false;
          renderCurrentView();
        });
    } else {
      renderCurrentView();
    }
  }

  function togglePlayTrack(trackId, customQueue) {
    if (Array.isArray(customQueue) && customQueue.length > 0) {
      state.queue = customQueue;
    }

    if (trackId && trackId !== state.currentTrackId) {
      loadTrack(trackId, true);
      return;
    }

    if (!audio.getAttribute('src')) {
      loadTrack(state.currentTrackId, true);
      return;
    }

    if (audio.paused) {
      audio
        .play()
        .then(() => {
          state.isPlaying = true;
          renderCurrentView();
        })
        .catch(() => {
          state.isPlaying = false;
          renderCurrentView();
        });
    } else {
      audio.pause();
      state.isPlaying = false;
      renderCurrentView();
    }
  }

  function playNext(fromEnded = false) {
    if (fromEnded && state.isRepeat) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }
    const q = state.queue.length ? state.queue : tracks.map(tr => tr.id);
    if (state.isShuffle && q.length > 1) {
      const candidates = q.filter(id => id !== state.currentTrackId);
      const nextId = candidates[Math.floor(Math.random() * candidates.length)];
      loadTrack(nextId, true);
      return;
    }
    const idx = q.indexOf(state.currentTrackId);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % q.length;
    loadTrack(q[nextIdx], true);
  }

  function playPrev() {
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    const q = state.queue.length ? state.queue : tracks.map(tr => tr.id);
    const idx = q.indexOf(state.currentTrackId);
    const prevIdx = idx <= 0 ? q.length - 1 : idx - 1;
    loadTrack(q[prevIdx], true);
  }

  // Favorites & Playlists Mutations
  function toggleFavorite(trackId) {
    const idx = state.favorites.indexOf(trackId);
    if (idx >= 0) {
      state.favorites.splice(idx, 1);
      showToast(window.t('removedFavToast', state.lang));
    } else {
      state.favorites.unshift(trackId);
      showToast(window.t('addedFavToast', state.lang));
    }
    store.saveFavorites(state.favorites);
    renderCurrentView();
  }

  function createPlaylist(name, description = '') {
    const cleanName = name.trim();
    if (!cleanName) return null;
    const pl = {
      id: 'pl-' + Date.now(),
      name: cleanName,
      description: description.trim(),
      trackIds: []
    };
    state.playlists.unshift(pl);
    state.selectedPlaylistId = pl.id;
    store.savePlaylists(state.playlists);
    showToast(window.t('createdPlaylistToast', state.lang));
    renderCurrentView();
    return pl;
  }

  function addTrackToPlaylist(playlistId, trackId) {
    const pl = state.playlists.find(p => p.id === playlistId);
    if (!pl) return;
    if (pl.trackIds.includes(trackId)) {
      showToast(window.t('alreadyInPlaylistToast', state.lang));
      return;
    }
    pl.trackIds.push(trackId);
    store.savePlaylists(state.playlists);
    showToast(window.t('addedToPlaylistToast', state.lang));
    renderCurrentView();
  }

  function removeTrackFromPlaylist(playlistId, trackId) {
    const pl = state.playlists.find(p => p.id === playlistId);
    if (!pl) return;
    pl.trackIds = pl.trackIds.filter(id => id !== trackId);
    store.savePlaylists(state.playlists);
    renderCurrentView();
  }

  function deletePlaylist(playlistId) {
    state.playlists = state.playlists.filter(p => p.id !== playlistId);
    if (state.selectedPlaylistId === playlistId) {
      state.selectedPlaylistId = state.playlists[0] ? state.playlists[0].id : null;
    }
    store.savePlaylists(state.playlists);
    renderCurrentView();
  }

  // Modals
  function openCreatePlaylistModal() {
    document.getElementById('playlistNameInput').value = '';
    document.getElementById('playlistDescInput').value = '';
    document.getElementById('createPlaylistModal').classList.remove('hidden');
    document.getElementById('playlistNameInput').focus();
  }

  function closeCreatePlaylistModal() {
    document.getElementById('createPlaylistModal').classList.add('hidden');
  }

  function openAddToPlaylistModal(trackId) {
    state.pendingTrackForPlaylist = trackId;
    const track = getTrackById(trackId);
    document.getElementById('addModalTrackPreview').innerHTML = `
      <img src="${track.cover}" alt="" />
      <div>
        <div class="track-title">${escapeHtml(window.tPair(track.title, state.lang))}</div>
        <div class="track-artist">${escapeHtml(window.tPair(track.artist, state.lang))}</div>
      </div>
    `;

    const optionsEl = document.getElementById('addModalPlaylistOptions');
    optionsEl.innerHTML = state.playlists
      .map(pl => {
        const added = pl.trackIds.includes(trackId);
        return `
          <button class="modal-pl-option" data-pick-pl="${pl.id}" type="button">
            <span>♪ ${escapeHtml(pl.name)} (${escapeHtml(window.tSongCount(pl.trackIds.length, state.lang))})</span>
            <span>${added ? escapeHtml(window.t('inPlaylistTag', state.lang)) : '+ ' + escapeHtml(window.t('addBtn', state.lang))}</span>
          </button>
        `;
      })
      .join('');

    document.getElementById('quickPlaylistNameInput').value = '';
    document.getElementById('addToPlaylistModal').classList.remove('hidden');
  }

  function closeAddToPlaylistModal() {
    document.getElementById('addToPlaylistModal').classList.add('hidden');
  }

  function openPickSongsModal(playlistId) {
    state.selectedPlaylistId = playlistId;
    const pl = state.playlists.find(p => p.id === playlistId);
    if (!pl) return;

    document.getElementById('pickSongsList').innerHTML = tracks
      .map(tr => {
        const added = pl.trackIds.includes(tr.id);
        return `
          <div class="pick-song-row">
            <div class="pick-song-left">
              <img src="${tr.cover}" alt="" />
              <div>
                <div class="track-title">${escapeHtml(window.tPair(tr.title, state.lang))}</div>
                <div class="track-artist">${escapeHtml(window.tPair(tr.artist, state.lang))}</div>
              </div>
            </div>
            <button class="${added ? 'ghost-btn' : 'primary-btn'}" data-add-song-to-pl="${tr.id}" type="button" ${added ? 'disabled' : ''}>
              ${added ? escapeHtml(window.t('inPlaylistTag', state.lang)) : '+ ' + escapeHtml(window.t('addBtn', state.lang))}
            </button>
          </div>
        `;
      })
      .join('');

    document.getElementById('pickSongsModal').classList.remove('hidden');
  }

  function closePickSongsModal() {
    document.getElementById('pickSongsModal').classList.add('hidden');
  }

  // Event Wiring
  function bindEvents() {
    // Sidebar navigation
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        switchView(btn.dataset.view);
      });
    });

    document.getElementById('brandHomeBtn').addEventListener('click', () => {
      switchView('home');
    });

    document.getElementById('sidebarPlaylistList').addEventListener('click', e => {
      const btn = e.target.closest('[data-open-pl]');
      if (!btn) return;
      state.selectedPlaylistId = btn.dataset.openPl;
      switchView('playlists');
    });

    // Language switcher
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang;
        store.setLanguage(state.lang);
        applyStaticI18n();
        renderCurrentView();
      });
    });

    // Search
    searchInput.addEventListener('input', () => {
      state.searchQuery = searchInput.value;
      clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
      if (state.searchQuery.trim()) {
        switchView('search');
      } else if (state.activeView === 'search') {
        switchView(state.previousView || 'home');
      }
    });

    function clearSearch() {
      searchInput.value = '';
      state.searchQuery = '';
      clearSearchBtn.classList.add('hidden');
      if (state.activeView === 'search') {
        switchView(state.previousView || 'home');
      }
    }

    clearSearchBtn.addEventListener('click', clearSearch);
    document.getElementById('searchClearActionBtn').addEventListener('click', clearSearch);

    // Play All buttons
    document.getElementById('playHotAllBtn').addEventListener('click', () => {
      const ids = tracks.filter(tr => tr.tags.includes('hot')).map(tr => tr.id);
      if (ids.length) {
        state.queue = ids;
        loadTrack(ids[0], true);
      }
    });

    document.getElementById('playRecAllBtn').addEventListener('click', () => {
      const ids = tracks.filter(tr => tr.tags.includes('recommended')).map(tr => tr.id);
      if (ids.length) {
        state.queue = ids;
        loadTrack(ids[0], true);
      }
    });

    document.getElementById('playNewAllBtn').addEventListener('click', () => {
      const ids = tracks.filter(tr => tr.tags.includes('newest')).map(tr => tr.id);
      if (ids.length) {
        state.queue = ids;
        loadTrack(ids[0], true);
      }
    });

    document.getElementById('playCategoryAllBtn').addEventListener('click', () => {
      const filtered =
        state.activeCategory === 'all'
          ? tracks
          : tracks.filter(tr => tr.category === state.activeCategory);
      const ids = filtered.map(tr => tr.id);
      if (ids.length) {
        state.queue = ids;
        loadTrack(ids[0], true);
      }
    });

    document.getElementById('playFavoritesAllBtn').addEventListener('click', () => {
      if (state.favorites.length) {
        state.queue = [...state.favorites];
        loadTrack(state.favorites[0], true);
      }
    });

    // Delegated clicks inside main content area
    document.getElementById('contentArea').addEventListener('click', e => {
      const catTab = e.target.closest('.category-tab');
      if (catTab) {
        state.activeCategory = catTab.dataset.cat;
        renderCategories();
        return;
      }

      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        e.stopPropagation();
        const action = actionEl.dataset.action;
        const id = actionEl.dataset.id;
        const plId = actionEl.dataset.plId;

        if (action === 'play') {
          togglePlayTrack(id);
        } else if (action === 'fav') {
          toggleFavorite(id);
        } else if (action === 'add-pl') {
          openAddToPlaylistModal(id);
        } else if (action === 'remove-pl') {
          removeTrackFromPlaylist(plId, id);
        } else if (action === 'play-pl') {
          const pl = state.playlists.find(p => p.id === plId);
          if (pl && pl.trackIds.length) {
            state.queue = [...pl.trackIds];
            loadTrack(pl.trackIds[0], true);
          }
        } else if (action === 'delete-pl') {
          deletePlaylist(plId);
        } else if (action === 'open-pick-songs') {
          openPickSongsModal(plId);
        } else if (action === 'close-pl-detail') {
          state.selectedPlaylistId = null;
          renderPlaylists();
        }
        return;
      }

      const plCard = e.target.closest('[data-select-pl]');
      if (plCard) {
        state.selectedPlaylistId = plCard.dataset.selectPl;
        renderPlaylists();
      }
    });

    // Create Playlist Modal
    document
      .getElementById('sidebarCreatePlaylistBtn')
      .addEventListener('click', openCreatePlaylistModal);
    document
      .getElementById('createPlaylistMainBtn')
      .addEventListener('click', openCreatePlaylistModal);
    document
      .getElementById('closeCreateModalBtn')
      .addEventListener('click', closeCreatePlaylistModal);
    document
      .getElementById('cancelCreateModalBtn')
      .addEventListener('click', closeCreatePlaylistModal);

    document.getElementById('createPlaylistForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('playlistNameInput').value;
      const desc = document.getElementById('playlistDescInput').value;
      if (createPlaylist(name, desc)) {
        closeCreatePlaylistModal();
        switchView('playlists');
      }
    });

    // Add To Playlist Modal
    document
      .getElementById('closeAddModalBtn')
      .addEventListener('click', closeAddToPlaylistModal);

    document.getElementById('addModalPlaylistOptions').addEventListener('click', e => {
      const btn = e.target.closest('[data-pick-pl]');
      if (!btn || !state.pendingTrackForPlaylist) return;
      addTrackToPlaylist(btn.dataset.pickPl, state.pendingTrackForPlaylist);
      closeAddToPlaylistModal();
    });

    document.getElementById('quickCreateAddForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('quickPlaylistNameInput').value;
      const pl = createPlaylist(name);
      if (pl && state.pendingTrackForPlaylist) {
        addTrackToPlaylist(pl.id, state.pendingTrackForPlaylist);
        closeAddToPlaylistModal();
      }
    });

    // Pick Songs Modal
    document
      .getElementById('closePickSongsModalBtn')
      .addEventListener('click', closePickSongsModal);

    document.getElementById('pickSongsList').addEventListener('click', e => {
      const btn = e.target.closest('[data-add-song-to-pl]');
      if (!btn || !state.selectedPlaylistId) return;
      addTrackToPlaylist(state.selectedPlaylistId, btn.dataset.addSongToPl);
      openPickSongsModal(state.selectedPlaylistId);
    });

    // Player Controls
    playPauseBtn.addEventListener('click', () => togglePlayTrack());
    nextBtn.addEventListener('click', () => playNext(false));
    prevBtn.addEventListener('click', playPrev);

    shuffleBtn.addEventListener('click', () => {
      state.isShuffle = !state.isShuffle;
      renderPlayerBar();
    });

    repeatBtn.addEventListener('click', () => {
      state.isRepeat = !state.isRepeat;
      renderPlayerBar();
    });

    playerFavBtn.addEventListener('click', () => {
      toggleFavorite(state.currentTrackId);
    });

    playerAddPlaylistBtn.addEventListener('click', () => {
      openAddToPlaylistModal(state.currentTrackId);
    });

    // Volume & Mute
    volumeSlider.addEventListener('input', () => {
      const val = parseFloat(volumeSlider.value);
      state.volume = val;
      state.isMuted = val === 0;
      audio.volume = val;
      audio.muted = state.isMuted;
      store.saveVolume(val);
      renderPlayerBar();
    });

    muteBtn.addEventListener('click', () => {
      state.isMuted = !state.isMuted;
      if (!state.isMuted && state.volume === 0) {
        state.volume = 0.6;
      }
      audio.muted = state.isMuted;
      audio.volume = state.volume;
      renderPlayerBar();
    });

    // Progress Seeking
    progressSlider.addEventListener('input', () => {
      state.isSeeking = true;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        const targetTime = (parseFloat(progressSlider.value) / 100) * audio.duration;
        currentTimeText.textContent = formatTime(targetTime);
      }
    });

    progressSlider.addEventListener('change', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (parseFloat(progressSlider.value) / 100) * audio.duration;
      }
      state.isSeeking = false;
    });

    // Audio Events
    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration)) {
        durationTimeText.textContent = formatTime(audio.duration);
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (state.isSeeking || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const pct = (audio.currentTime / audio.duration) * 100;
      progressSlider.value = String(pct);
      currentTimeText.textContent = formatTime(audio.currentTime);
    });

    audio.addEventListener('ended', () => {
      playNext(true);
    });

    audio.addEventListener('pause', () => {
      if (!audio.ended) {
        state.isPlaying = false;
        renderCurrentView();
      }
    });

    audio.addEventListener('play', () => {
      state.isPlaying = true;
      renderCurrentView();
    });

    // Close modals on backdrop click
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) {
          backdrop.classList.add('hidden');
        }
      });
    });
  }

  function init() {
    if (state.playlists.length > 0) {
      state.selectedPlaylistId = state.playlists[0].id;
    }
    audio.volume = state.volume;
    applyStaticI18n();
    loadTrack(state.currentTrackId, false);
    bindEvents();
    renderCurrentView();
  }

  init();
})();
