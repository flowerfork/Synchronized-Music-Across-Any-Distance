// app.js - Main application logic

// Global state
const AppState = {
    currentUser: null,
    roomId: null,
    isConnected: false,
    isBothOnline: false,
    isListening: false,
    userLocation: null,
    partnerLocation: null,
    distance: 0,
    messages: [],
    songs: [],
    currentSong: null,
    isPlaying: false,
    midnightMode: false,
    socket: null,
    chat: null,
    starField: null,
    hasEnteredRoom: false,
    pendingCreate: false,
    pendingJoin: false,
    ytPlayer: null,
    ytReady: false,
    musicProgressTimer: null,
    currentSongIndex: -1,
    isMuted: false,
    lastVolume: 0.7,
    syncingFromRemote: false
};

// DOM Elements
const elements = {
    // Pages
    landingPage: document.getElementById('landing-page'),
    roomPage: document.getElementById('room-page'),
    
    // Buttons
    createRoomBtn: document.getElementById('create-room-btn'),
    joinRoomBtn: document.getElementById('join-room-btn'),
    createConfirm: document.getElementById('create-confirm'),
    joinConfirm: document.getElementById('join-confirm'),
    
    // Modals
    createModal: document.getElementById('create-room-modal'),
    joinModal: document.getElementById('join-room-modal'),
    playlistModal: document.getElementById('playlist-modal'),
    voiceModal: document.getElementById('voice-modal'),
    songPickerModal: document.getElementById('song-picker-modal'),
    
    // Inputs
    creatorName: document.getElementById('creator-name'),
    joinerName: document.getElementById('joiner-name'),
    roomCodeInput: document.getElementById('room-code-input'),
    messageInput: document.getElementById('message-input'),
    
    // Display elements
    roomCodeValue: document.getElementById('room-code-value'),
    displayRoomCode: document.getElementById('display-room-code'),
    connectionStatus: document.getElementById('connection-status'),
    user1Name: document.getElementById('user1-name'),
    user2Name: document.getElementById('user2-name'),
    
    // Stars
    starUser1: document.getElementById('star-user1'),
    starUser2: document.getElementById('star-user2'),
    orbitPath: document.getElementById('orbit-path'),
    
    // Distance meter
    distanceValue: document.getElementById('distance-value'),
    distanceProgress: document.getElementById('distance-progress'),
    lightSeconds: document.getElementById('light-seconds'),
    moonPhases: document.getElementById('moon-phases'),
    songsDistance: document.getElementById('songs-distance'),
    distancePoetry: document.getElementById('distance-poetry'),
    
    // Moon
    moonAnimation: document.getElementById('moon-animation'),
    moon: document.getElementById('moon'),
    moonText: document.getElementById('moon-text'),
    moonOrbit: document.getElementById('moon-orbit'),
    
    // Music player
    playPauseBtn: document.getElementById('play-pause'),
    playIcon: document.querySelector('.play-icon'),
    pauseIcon: document.querySelector('.pause-icon'),
    currentSongTitle: document.getElementById('current-song-title'),
    currentSongArtist: document.getElementById('current-song-artist'),
    progressBar: document.querySelector('.progress-bar'),
    songProgress: document.getElementById('song-progress'),
    volumeSlider: document.getElementById('volume-slider'),
    volumeBtn: document.querySelector('.volume-btn'),
    
    // Chat
    messagesContainer: document.getElementById('messages-container'),
    typingIndicator: document.getElementById('typing-indicator'),
    sendButton: document.getElementById('send-button'),
    
    // Canvas
    constellationCanvas: document.getElementById('constellation-canvas')
};

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    // Set up event listeners
    setupEventListeners();
    initializeSocket();
    initializeYouTubePlayer();
    
    // Initialize star field
    if (document.getElementById('galaxy-canvas')) {
        AppState.starField = new StarField('galaxy-canvas', {
            starCount: 300,
            shootingStarChance: 0.002
        });
    }
    
    // Check for midnight mode
    checkMidnightMode();
    
    // Initialize sample playlist
    initializePlaylist();
    
    // Request location permission
    requestLocation();
    
    console.log('App initialized. Ready for cosmic connection!');
}

function initializeYouTubePlayer() {
    if (window.YT && typeof window.YT.Player === 'function') {
        createYouTubePlayer();
        return;
    }

    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(script);
}

window.onYouTubeIframeAPIReady = function onYouTubeIframeAPIReady() {
    createYouTubePlayer();
};

function createYouTubePlayer() {
    const host = document.getElementById('youtube-player');
    if (!host || !(window.YT && typeof window.YT.Player === 'function')) return;

    AppState.ytPlayer = new YT.Player('youtube-player', {
        height: '0',
        width: '0',
        host: 'https://www.youtube.com',
        playerVars: {
            autoplay: 0,
            controls: 0,
            rel: 0,
            modestbranding: 1,
            enablejsapi: 1,
            origin: window.location.origin
        },
        events: {
            onReady: () => {
                AppState.ytReady = true;
                updateVolume(elements.volumeSlider?.value || 0.7);
            },
            onError: (event) => {
                console.error('YouTube player error:', event?.data);
                alert('Unable to play this YouTube track. Try another URL or video ID.');
            },
            onStateChange: (event) => {
                if (event.data === 0) {
                    nextSong();
                } else if (event.data === 1) {
                    AppState.isPlaying = true;
                    elements.playIcon.classList.add('hidden');
                    elements.pauseIcon.classList.remove('hidden');
                    animateStarsListening();
                    startMusicProgressTracker();
                } else if (event.data === 2) {
                    AppState.isPlaying = false;
                    elements.playIcon.classList.remove('hidden');
                    elements.pauseIcon.classList.add('hidden');
                    stopStarsListening();
                }
            }
        }
    });
}

function initializeSocket() {
    if (typeof io !== 'function') {
        console.warn('Socket.IO client not found. Live features are disabled.');
        return;
    }

    const locationHost = window.location.hostname || 'localhost';
    const locationProtocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    const sameOrigin = window.location.port === '3000';
    const socketHost = sameOrigin ? null : `${locationProtocol}//${locationHost}:3000`;
    AppState.socket = socketHost
        ? io(socketHost, { transports: ['websocket', 'polling'], reconnection: true })
        : io({ transports: ['websocket', 'polling'], reconnection: true });

    AppState.socket.on('connect', () => {
        console.log('Connected to live server:', socketHost || 'same-origin');
        if (AppState.hasEnteredRoom) {
            updateConnectionStatus(true);
        }
    });

    AppState.socket.on('disconnect', () => {
        console.warn('Disconnected from live server');
        updateConnectionStatus(false);
    });

    AppState.socket.on('connect_error', (err) => {
        console.error('Live server connection error:', err?.message || err);
        updateConnectionStatus(false);
    });

    AppState.socket.on('room-created', ({ roomCode }) => {
        elements.roomCodeValue.textContent = roomCode;
        elements.displayRoomCode.textContent = roomCode;
        if (AppState.pendingCreate) {
            AppState.pendingCreate = false;
            closeAllModals();
            switchToRoom();
            updateConnectionStatus(true);
        }
    });

    AppState.socket.on('join-success', ({ roomCode, users }) => {
        AppState.pendingJoin = false;
        AppState.roomId = roomCode;
        closeAllModals();
        switchToRoom();
        updateRoomUsers(users || []);
        updateConnectionStatus(true);
    });

    AppState.socket.on('user-joined', ({ users }) => {
        updateRoomUsers(users || []);
        if (users && users.length >= 2) {
            updateConnectionStatus(true);
            animateStarsTogether();
        }
    });

    AppState.socket.on('both-online', () => {
        updateConnectionStatus(true);
        animateStarsTogether();
    });

    AppState.socket.on('user-left', () => {
        AppState.isBothOnline = false;
        updateConnectionStatus(false);
        elements.user2Name.textContent = 'Waiting...';
    });

    AppState.socket.on('room-error', ({ message }) => {
        AppState.pendingCreate = false;
        AppState.pendingJoin = false;
        alert(message || 'Unable to complete room action.');
    });

    AppState.socket.on('sync-play', ({ currentTime = 0, songId = null }) => {
        AppState.syncingFromRemote = true;
        try {
            if (songId) {
                playSong(songId, { fromRemote: true, startTime: currentTime });
            } else if (AppState.ytPlayer && AppState.ytReady) {
                if (currentTime > 0) AppState.ytPlayer.seekTo(currentTime, true);
                AppState.ytPlayer.playVideo();
            }
        } finally {
            AppState.syncingFromRemote = false;
        }
    });

    AppState.socket.on('sync-pause', ({ currentTime = 0 }) => {
        AppState.syncingFromRemote = true;
        try {
            if (AppState.ytPlayer && AppState.ytReady) {
                if (currentTime > 0) AppState.ytPlayer.seekTo(currentTime, true);
                AppState.ytPlayer.pauseVideo();
            }
        } finally {
            AppState.syncingFromRemote = false;
        }
    });

    AppState.socket.on('sync-seek', ({ currentTime = 0 }) => {
        AppState.syncingFromRemote = true;
        try {
            if (AppState.ytPlayer && AppState.ytReady) {
                AppState.ytPlayer.seekTo(currentTime, true);
            }
        } finally {
            AppState.syncingFromRemote = false;
        }
    });
}

function updateRoomUsers(users) {
    if (!Array.isArray(users) || users.length === 0) return;

    const goldUser = users.find(u => u.color === 'gold');
    const silverUser = users.find(u => u.color === 'silver');

    if (goldUser) {
        elements.user1Name.textContent = goldUser.name;
    }
    if (silverUser) {
        elements.user2Name.textContent = silverUser.name;
    } else {
        elements.user2Name.textContent = 'Waiting...';
    }
}

function setupEventListeners() {
    // Landing page buttons
    elements.createRoomBtn?.addEventListener('click', () => openModal(elements.createModal));
    elements.joinRoomBtn?.addEventListener('click', () => openModal(elements.joinModal));
    
    // Modal close buttons
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => closeAllModals());
    });
    
    // Create room
    elements.createConfirm?.addEventListener('click', createRoom);
    
    // Join room
    elements.joinConfirm?.addEventListener('click', joinRoom);
    
    // Message input
    elements.messageInput?.addEventListener('input', () => {
        elements.sendButton.disabled = !elements.messageInput.value.trim();
    });
    
    elements.messageInput?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && elements.messageInput.value.trim()) {
            sendMessage();
        }
    });
    
    elements.sendButton?.addEventListener('click', sendMessage);
    
    // Volume slider
    elements.volumeSlider?.addEventListener('input', (e) => {
        updateVolume(e.target.value);
    });

    elements.progressBar?.addEventListener('click', (e) => {
        if (!AppState.ytPlayer || !AppState.ytReady) return;
        const rect = elements.progressBar.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        seekToPercent(percent);
    });
    
    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeAllModals();
        }
    });
    
    // Handle midnight mode check every minute
    setInterval(checkMidnightMode, 60000);
    
    // Update distance every 30 seconds (in real app, would be socket-based)
    setInterval(updateDistance, 30000);
}

// Modal functions
function openModal(modal) {
    if (!modal) return;
    closeAllModals();
    modal.classList.add('active');
}

function closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.remove('active');
    });
}

// Room management
function createRoom() {
    const userName = elements.creatorName.value.trim() || 'Stardust Explorer';
    const roomCode = generateRoomCode();

    if (!AppState.socket || !AppState.socket.connected) {
        alert('Live server is not connected. Start server.js and refresh the page.');
        return;
    }
    
    AppState.currentUser = {
        id: AppState.socket.id || ('user-' + Math.random().toString(36).substr(2, 9)),
        name: userName,
        color: 'gold'
    };
    AppState.roomId = roomCode;
    
    elements.roomCodeValue.textContent = roomCode;
    elements.displayRoomCode.textContent = roomCode;
    elements.user1Name.textContent = userName;
    
    AppState.pendingCreate = true;
    AppState.socket.emit('create-room', { userName, roomCode });
    updateConnectionStatus(false);
}

function joinRoom() {
    const userName = elements.joinerName.value.trim() || 'Moon Wanderer';
    const roomCode = elements.roomCodeInput.value.trim().toUpperCase();
    
    if (!roomCode) {
        alert('Please enter a portal code');
        return;
    }

    if (!AppState.socket || !AppState.socket.connected) {
        alert('Live server is not connected. Start server.js and refresh the page.');
        return;
    }
    
    AppState.currentUser = {
        id: AppState.socket.id || ('user-' + Math.random().toString(36).substr(2, 9)),
        name: userName,
        color: 'silver'
    };
    AppState.roomId = roomCode;
    
    elements.displayRoomCode.textContent = roomCode;
    elements.user2Name.textContent = userName;
    
    AppState.pendingJoin = true;
    AppState.socket.emit('join-room', { roomCode, userName });
}

function generateRoomCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

function switchToRoom() {
    if (AppState.hasEnteredRoom) return;

    AppState.hasEnteredRoom = true;
    elements.landingPage.classList.remove('active');
    elements.roomPage.classList.add('active');
    updateConnectionStatus(!!(AppState.socket && AppState.socket.connected));
    
    // Initialize chat
    AppState.chat = new CosmicChat('messages-container', {
        roomId: AppState.roomId,
        userId: AppState.currentUser.id,
        userName: AppState.currentUser.name,
        userColor: AppState.currentUser.color,
        socket: AppState.socket
    });
    
    // Show moon animation
    setTimeout(() => {
        showMoonAnimation();
    }, 2000);
}

function updateConnectionStatus(connected) {
    AppState.isConnected = connected;
    
    if (connected) {
        elements.connectionStatus.classList.add('connected');
        elements.connectionStatus.innerHTML = '<span class="status-dot"></span> Connected to cosmos';
    } else {
        elements.connectionStatus.classList.remove('connected');
        elements.connectionStatus.innerHTML = '<span class="status-dot"></span> Connecting...';
    }
}

// Star animations
function animateStarsTogether() {
    AppState.isBothOnline = true;
    
    elements.starUser1.classList.add('together');
    elements.starUser2.classList.add('together');
    elements.orbitPath.classList.add('visible');
    
    // Start orbit animation
    setTimeout(() => {
        elements.starUser1.classList.add('orbit');
        elements.starUser2.classList.add('orbit');
    }, 1000);
}

function animateStarsListening() {
    if (!AppState.isBothOnline) return;
    
    AppState.isListening = true;
    elements.starUser1.classList.add('listening');
    elements.starUser2.classList.add('listening');
}

function stopStarsListening() {
    AppState.isListening = false;
    elements.starUser1.classList.remove('listening');
    elements.starUser2.classList.remove('listening');
}

// Distance meter
function requestLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                AppState.userLocation = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude,
                    timezone: new Date().getTimezoneOffset() / -60
                };
                console.log('Location obtained:', AppState.userLocation);
            },
            (error) => {
                console.warn('Location permission denied, using default location');
                // Use default location (e.g., San Francisco)
                AppState.userLocation = {
                    lat: 37.7749,
                    lon: -122.4194,
                    timezone: -8
                };
            }
        );
    }
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function updateDistance() {
    if (!AppState.userLocation || !AppState.partnerLocation) {
        // Simulate partner location for demo
        if (!AppState.partnerLocation) {
            AppState.partnerLocation = {
                lat: 40.7128, // New York
                lon: -74.0060,
                timezone: -5
            };
        }
        return;
    }
    
    const distance = calculateDistance(
        AppState.userLocation.lat, AppState.userLocation.lon,
        AppState.partnerLocation.lat, AppState.partnerLocation.lon
    );
    
    AppState.distance = Math.round(distance);
    
    // Update display
    elements.distanceValue.textContent = AppState.distance.toLocaleString();
    
    // Update progress ring (assuming max distance = 20000 km)
    const maxDistance = 20000;
    const progress = (AppState.distance / maxDistance) * 502;
    elements.distanceProgress.style.strokeDasharray = `${502 - progress} 502`;
    
    // Update context metrics
    elements.lightSeconds.textContent = (AppState.distance / 299792.458).toFixed(4) + 's';
    elements.moonPhases.textContent = Math.abs(
        AppState.userLocation.timezone - AppState.partnerLocation.timezone
    );
    elements.songsDistance.textContent = Math.ceil(AppState.distance / 1000);
    
    // Update poetic message
    updatePoeticMessage(AppState.distance);
}

function updatePoeticMessage(distance) {
    let message = '';
    if (distance < 100) {
        message = "You're practically neighbors in this universe ðŸŒ";
    } else if (distance < 1000) {
        message = "A few songs away from each other ðŸŽ§";
    } else if (distance < 10000) {
        message = "Different cities, same sky âœ¨";
    } else {
        message = "Across oceans, but hearts synchronized ðŸ’«";
    }
    elements.distancePoetry.textContent = message;
}

// Moon animation
function showMoonAnimation() {
    elements.moonAnimation.classList.add('visible');
    
    // Update moon phase based on time
    updateMoonPhase();
    
    // Show text after animation
    setTimeout(() => {
        elements.moonText.classList.add('visible');
    }, 2000);
    
    // Hide text after 5 seconds
    setTimeout(() => {
        elements.moonText.classList.remove('visible');
    }, 7000);
}

function updateMoonPhase() {
    const date = new Date();
    const phase = getMoonPhase(date);
    
    elements.moon.className = `moon ${phase}`;
}

function getMoonPhase(date) {
    // Simplified moon phase calculation
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    
    // This is a simplified calculation - in reality, you'd use a proper algorithm
    const phase = (day % 4);
    switch(phase) {
        case 0: return 'new';
        case 1: return 'waxing';
        case 2: return 'full';
        case 3: return 'waning';
        default: return 'new';
    }
}

// Midnight mode
function checkMidnightMode() {
    const hour = new Date().getHours();
    const isLateNight = hour >= 22 || hour <= 5;
    
    if (isLateNight !== AppState.midnightMode) {
        toggleMidnightMode(isLateNight);
    }
}

function toggleMidnightMode(force) {
    const enable = force !== undefined ? force : !AppState.midnightMode;
    
    AppState.midnightMode = enable;
    
    if (enable) {
        document.body.classList.add('midnight-mode');
        
        // Show midnight mode indicator
        const badge = document.createElement('div');
        badge.className = 'midnight-badge';
        badge.innerHTML = 'ðŸŒ™ Midnight Mode <span class="mood-tag">deep</span>';
        document.body.appendChild(badge);
        
        // Update star field if available
        if (AppState.starField) {
            AppState.starField.setMidnightMode(true);
        }
    } else {
        document.body.classList.remove('midnight-mode');
        
        // Remove badge
        const badge = document.querySelector('.midnight-badge');
        if (badge) badge.remove();
        
        // Update star field
        if (AppState.starField) {
            AppState.starField.setMidnightMode(false);
        }
    }
}

// Message functions
function sendMessage() {
    const content = elements.messageInput.value.trim();
    if (!content || !AppState.chat) return;
    
    AppState.chat.sendMessage(content);
}

function addReaction(messageId, emoji) {
    // In a real app, this would send the reaction to the server
    console.log(`Added reaction ${emoji} to message ${messageId}`);
    
    // Update the reaction count visually
    const reaction = document.querySelector(`#${messageId} .reaction-star:has-text("${emoji}")`);
    if (reaction) {
        const count = parseInt(reaction.textContent.split(' ')[1]) + 1;
        reaction.textContent = `${emoji} ${count}`;
    }
}

// Music player
function initializePlaylist() {
    // Add your songs here. For each song set youtubeId or youtubeUrl.
    AppState.songs = [
        { id: 1, title: 'Holocene', artist: 'Bon Iver', category: 'indie', albumArt: '🎵', youtubeUrl: 'https://youtu.be/TWcyIpul8OE?si=PFwqrG6FyaiuOah1' },
        { id: 2, title: 'Space Song', artist: 'Beach House', category: 'dream', albumArt: '🌌', youtubeUrl: 'https://youtu.be/RBtlPT23PTM?si=Uah_5yVeqIy98Zix' },
        { id: 3, title: 'Pink + White', artist: 'Frank Ocean', category: 'rnb', albumArt: '🌸', youtubeUrl: 'https://youtu.be/uzS3WG6__G4?si=-BpL3VvD6wZuasIo' },
        { id: 4, title: 'Apocalypse', artist: 'Cigarettes After Sex', category: 'dream', albumArt: '🌆', youtubeUrl: 'https://youtu.be/sElE_BfQ67s?si=-N7KSKhyx7lzzJKU' },
        { id: 5, title: 'Motion Sickness', artist: 'Phoebe Bridgers', category: 'indie', albumArt: '🖤', youtubeUrl: 'https://youtu.be/9sfYpolGCu8?si=lc8oZxIm54vlzTRI' },
        { id: 6, title: 'My Kind of Woman', artist: 'Mac DeMarco', category: 'indie', albumArt: '🎸', youtubeUrl: 'https://youtu.be/wIuBcb2T55Q?si=zm2M0hbkTwXn3-p2' },
        { id: 7, title: 'The Night We Met', artist: 'Lord Huron', category: 'indie', albumArt: '🌙', youtubeUrl: 'https://youtu.be/KtlgYxa6BMU?si=6Rx0bSN_T0L9u4DR' },
        { id: 8, title: 'Godspeed', artist: 'Frank Ocean', category: 'rnb', albumArt: '✨', youtubeUrl: 'https://youtu.be/P18g4rKns6Q?si=TDVxlhR85ZHyC6Mv' },
        { id: 9, title: 'Mystery of Love', artist: 'Sufjan Stevens', category: 'indie', albumArt: '💕', youtubeUrl: 'https://youtu.be/4WTt69YO2VI?si=ecd1rtw4R_78Gn9u' },
        { id: 10, title: 'Good Looking', artist: 'SZA', category: 'rnb', albumArt: '🌺', youtubeUrl: 'https://youtu.be/hHXfCOjb3fk?si=NtiecSDp91Tjr66e' }
    ];

    renderPlaylist();
}

function renderPlaylist(category = 'all') {
    const playlistContainer = document.getElementById('playlist-songs');
    if (!playlistContainer) return;
    
    const filteredSongs = category === 'all' 
        ? AppState.songs 
        : AppState.songs.filter(song => song.category === category);
    
    playlistContainer.innerHTML = filteredSongs.map(song => `
        <div class="song-item" onclick="playSong(${song.id})">
            <span class="song-album-art">${song.albumArt}</span>
            <div class="song-details">
                <div class="song-name">${song.title}</div>
                <div class="song-artist">${song.artist}</div>
            </div>
            <span class="song-category">${song.category}</span>
        </div>
    `).join('');
}

function playSong(songId, options = {}) {
    const { fromRemote = false, startTime = 0 } = options;
    const song = AppState.songs.find(s => s.id === songId);
    if (!song) return;

    const youtubeId = song.youtubeId || extractYouTubeId(song.youtubeUrl);
    if (!youtubeId) {
        alert(`No YouTube link/ID set for "${song.title}". Add youtubeId in app.js playlist.`);
        return;
    }
    if (!AppState.ytReady || !AppState.ytPlayer) {
        alert('YouTube player is still loading. Try again in a second.');
        return;
    }

    AppState.currentSong = song;
    AppState.currentSongIndex = AppState.songs.findIndex(s => s.id === song.id);
    elements.currentSongTitle.textContent = song.title;
    elements.currentSongArtist.textContent = song.artist;
    AppState.ytPlayer.loadVideoById({
        videoId: youtubeId,
        startSeconds: startTime || 0
    });

    addSongToConstellation(song);
    closeAllModals();

    if (!fromRemote && AppState.socket && AppState.roomId && !AppState.syncingFromRemote) {
        AppState.socket.emit('play', {
            roomId: AppState.roomId,
            songId: song.id,
            currentTime: startTime || 0
        });
    }
}

function togglePlayback(forcePlay, options = {}) {
    const { fromRemote = false } = options;
    if (!AppState.ytReady || !AppState.ytPlayer) return;

    if (!AppState.currentSong && AppState.songs.length > 0) {
        const firstPlayable = AppState.songs.find(s => s.youtubeId || extractYouTubeId(s.youtubeUrl));
        if (firstPlayable) {
            playSong(firstPlayable.id, { fromRemote });
        }
        return;
    }

    const shouldPlay = forcePlay !== undefined ? forcePlay : !AppState.isPlaying;
    if (shouldPlay) {
        AppState.ytPlayer.playVideo();
        if (!fromRemote && AppState.socket && AppState.roomId && !AppState.syncingFromRemote) {
            AppState.socket.emit('play', {
                roomId: AppState.roomId,
                songId: AppState.currentSong?.id || null,
                currentTime: AppState.ytPlayer.getCurrentTime?.() || 0
            });
        }
    } else {
        AppState.ytPlayer.pauseVideo();
        if (!fromRemote && AppState.socket && AppState.roomId && !AppState.syncingFromRemote) {
            AppState.socket.emit('pause', {
                roomId: AppState.roomId,
                currentTime: AppState.ytPlayer.getCurrentTime?.() || 0
            });
        }
    }
}

function startMusicProgressTracker() {
    if (AppState.musicProgressTimer) {
        clearInterval(AppState.musicProgressTimer);
    }

    AppState.musicProgressTimer = setInterval(() => {
        if (!AppState.ytPlayer || !AppState.isPlaying) return;
        const duration = AppState.ytPlayer.getDuration?.() || 0;
        const current = AppState.ytPlayer.getCurrentTime?.() || 0;
        const percent = duration > 0 ? (current / duration) * 100 : 0;
        elements.songProgress.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    }, 500);
}

function nextSong(options = {}) {
    const { fromRemote = false } = options;
    if (!AppState.songs.length) return;
    const currentIndex = AppState.currentSongIndex >= 0 ? AppState.currentSongIndex : 0;

    for (let i = 1; i <= AppState.songs.length; i++) {
        const nextIndex = (currentIndex + i) % AppState.songs.length;
        const nextSongCandidate = AppState.songs[nextIndex];
        if (nextSongCandidate.youtubeId || extractYouTubeId(nextSongCandidate.youtubeUrl)) {
            playSong(nextSongCandidate.id, { fromRemote });
            return;
        }
    }
}

function previousSong(options = {}) {
    const { fromRemote = false } = options;
    if (!AppState.songs.length) return;
    const currentIndex = AppState.currentSongIndex >= 0 ? AppState.currentSongIndex : 0;

    for (let i = 1; i <= AppState.songs.length; i++) {
        const prevIndex = (currentIndex - i + AppState.songs.length) % AppState.songs.length;
        const prevSongCandidate = AppState.songs[prevIndex];
        if (prevSongCandidate.youtubeId || extractYouTubeId(prevSongCandidate.youtubeUrl)) {
            playSong(prevSongCandidate.id, { fromRemote });
            return;
        }
    }
}

function seekToPercent(percent, options = {}) {
    const { fromRemote = false } = options;
    if (!AppState.ytPlayer || !AppState.ytReady) return;
    const clamped = Math.max(0, Math.min(1, percent));
    const duration = AppState.ytPlayer.getDuration?.() || 0;
    if (!duration) return;
    const targetTime = duration * clamped;
    AppState.ytPlayer.seekTo(targetTime, true);
    elements.songProgress.style.width = `${clamped * 100}%`;

    if (!fromRemote && AppState.socket && AppState.roomId && !AppState.syncingFromRemote) {
        AppState.socket.emit('seek', {
            roomId: AppState.roomId,
            currentTime: targetTime
        });
    }
}

function updateVolume(value) {
    const numericValue = Number(value);
    AppState.lastVolume = numericValue;
    AppState.isMuted = numericValue === 0;
    if (AppState.ytPlayer && AppState.ytReady) {
        AppState.ytPlayer.setVolume(Math.round(numericValue * 100));
    }

    if (numericValue === 0) {
        elements.volumeBtn.textContent = '🔇';
    } else if (numericValue < 0.3) {
        elements.volumeBtn.textContent = '🔈';
    } else if (numericValue < 0.7) {
        elements.volumeBtn.textContent = '🔉';
    } else {
        elements.volumeBtn.textContent = '🔊';
    }
}

function toggleMute() {
    AppState.isMuted = !AppState.isMuted;
    if (AppState.ytPlayer && AppState.ytReady) {
        if (AppState.isMuted) {
            AppState.ytPlayer.mute();
            elements.volumeSlider.value = 0;
            updateVolume(0);
        } else {
            AppState.ytPlayer.unMute();
            const restored = AppState.lastVolume || 0.7;
            elements.volumeSlider.value = restored;
            updateVolume(restored);
        }
    }
}

function extractYouTubeId(urlOrId) {
    if (!urlOrId) return '';
    const value = String(urlOrId).trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(value)) return value;

    try {
        const u = new URL(value);
        if (u.hostname.includes('youtu.be')) {
            return u.pathname.replace('/', '').trim();
        }
        if (u.hostname.includes('youtube.com')) {
            if (u.searchParams.get('v')) return u.searchParams.get('v');
            const parts = u.pathname.split('/');
            const embedIndex = parts.findIndex(p => p === 'embed' || p === 'shorts');
            if (embedIndex >= 0 && parts[embedIndex + 1]) return parts[embedIndex + 1];
        }
    } catch (err) {
        return '';
    }

    return '';
}

function importSongsFromUrls() {
    const textarea = document.getElementById('bulk-song-urls');
    if (!textarea) return;

    const lines = textarea.value
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);

    if (lines.length === 0) {
        alert('Paste at least one YouTube URL.');
        return;
    }

    const existingIds = new Set(
        AppState.songs
            .map(song => song.youtubeId || extractYouTubeId(song.youtubeUrl))
            .filter(Boolean)
    );

    let nextId = AppState.songs.reduce((max, song) => Math.max(max, song.id || 0), 0) + 1;
    let imported = 0;
    let skipped = 0;

    for (const line of lines) {
        const youtubeId = extractYouTubeId(line);
        if (!youtubeId || existingIds.has(youtubeId)) {
            skipped += 1;
            continue;
        }

        AppState.songs.push({
            id: nextId++,
            title: `YouTube Track ${nextId - 1}`,
            artist: 'YouTube',
            category: 'ambient',
            albumArt: '🎵',
            youtubeId
        });
        existingIds.add(youtubeId);
        imported += 1;
    }

    renderPlaylist();
    textarea.value = '';
    alert(`Imported ${imported} song(s). Skipped ${skipped}.`);
}

// Constellation functions
function addSongToConstellation(song) {
    const canvas = elements.constellationCanvas;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Generate random position
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    
    // Draw star
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    
    // Color based on category
    switch(song.category) {
        case 'indie':
            ctx.fillStyle = '#ffd700';
            break;
        case 'rnb':
            ctx.fillStyle = '#ff69b4';
            break;
        case 'dream':
            ctx.fillStyle = '#8a2be2';
            break;
        default:
            ctx.fillStyle = '#ffffff';
    }
    
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.fill();
    
    // Add to constellation history
    if (!AppState.constellation) {
        AppState.constellation = [];
    }
    AppState.constellation.push({ ...song, x, y });
    
    // Draw connections
    if (AppState.constellation.length > 1) {
        const lastSong = AppState.constellation[AppState.constellation.length - 2];
        ctx.beginPath();
        ctx.moveTo(lastSong.x, lastSong.y);
        ctx.lineTo(x, y);
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.setLineDash([5, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
    }
}

// Modal functions
function openPlaylist() {
    openModal(elements.playlistModal);
}

function openSongPicker() {
    openModal(elements.songPickerModal);
    
    // Populate search results with songs
    const searchResults = document.getElementById('search-results');
    if (searchResults) {
        searchResults.innerHTML = AppState.songs.map(song => `
            <div class="song-item" onclick="shareSong(${song.id})">
                <span class="song-album-art">${song.albumArt}</span>
                <div class="song-details">
                    <div class="song-name">${song.title}</div>
                    <div class="song-artist">${song.artist}</div>
                </div>
                <button class="share-btn">Share</button>
            </div>
        `).join('');
    }
}

function shareSong(songId) {
    const song = AppState.songs.find(s => s.id === songId);
    if (!song) return;
    
    // Create a song share message
    const message = `ðŸŽµ Listening to "${song.title}" by ${song.artist}`;
    
    // Send as chat message
    if (AppState.chat) {
        AppState.chat.sendMessage(message);
    }
    
    closeAllModals();
}

function startVoiceRecording() {
    openModal(elements.voiceModal);
    
    // Simulate recording waveform
    const waveform = document.getElementById('voice-waveform');
    const startBtn = document.getElementById('start-recording');
    const stopBtn = document.getElementById('stop-recording');
    const sendBtn = document.getElementById('send-recording');
    const timeDisplay = document.getElementById('recording-time');
    
    let recording = false;
    let seconds = 0;
    let interval;
    
    startBtn.onclick = () => {
        recording = true;
        startBtn.disabled = true;
        stopBtn.disabled = false;
        seconds = 0;
        
        // Simulate waveform animation
        interval = setInterval(() => {
            if (!recording) return;
            
            seconds++;
            const minutes = Math.floor(seconds / 60);
            const remainingSeconds = seconds % 60;
            timeDisplay.textContent = `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
            
            // Update waveform
            waveform.innerHTML = '';
            for (let i = 0; i < 30; i++) {
                const height = Math.random() * 50 + 10;
                waveform.innerHTML += `<div class="wave-bar" style="height: ${height}px"></div>`;
            }
        }, 100);
    };
    
    stopBtn.onclick = () => {
        recording = false;
        startBtn.disabled = false;
        stopBtn.disabled = true;
        sendBtn.disabled = false;
        clearInterval(interval);
    };
    
    sendBtn.onclick = () => {
        // Send voice message
        if (AppState.chat) {
            AppState.chat.sendMessage("ðŸŽ¤ Sent a voice message");
        }
        closeAllModals();
    };
}

function shareLocation() {
    if (!AppState.userLocation) {
        alert("Location not available. Please enable location services.");
        return;
    }
    
    const message = `ðŸ“ I'm at (${AppState.userLocation.lat.toFixed(4)}Â°, ${AppState.userLocation.lon.toFixed(4)}Â°)`;
    
    if (AppState.chat) {
        AppState.chat.sendMessage(message);
    }
}

// Category filter for playlist
document.querySelectorAll('.category-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderPlaylist(btn.dataset.category);
    });
});

// Song search
document.getElementById('song-search')?.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const searchResults = document.getElementById('search-results');
    
    if (!searchResults) return;
    
    const filtered = AppState.songs.filter(song => 
        song.title.toLowerCase().includes(searchTerm) || 
        song.artist.toLowerCase().includes(searchTerm)
    );
    
    searchResults.innerHTML = filtered.map(song => `
        <div class="song-item" onclick="shareSong(${song.id})">
            <span class="song-album-art">${song.albumArt}</span>
            <div class="song-details">
                <div class="song-name">${song.title}</div>
                <div class="song-artist">${song.artist}</div>
            </div>
            <button class="share-btn">Share</button>
        </div>
    `).join('');
});

// Copy room code
function copyRoomCode() {
    const code = document.getElementById('room-code-value').textContent;
    navigator.clipboard.writeText(code).then(() => {
        alert('Portal code copied! âœ¨');
    });
}

// Export functions to global scope for onclick handlers
window.playSong = playSong;
window.togglePlayback = togglePlayback;
window.nextSong = nextSong;
window.previousSong = previousSong;
window.toggleMute = toggleMute;
window.openPlaylist = openPlaylist;
window.openSongPicker = openSongPicker;
window.startVoiceRecording = startVoiceRecording;
window.shareLocation = shareLocation;
window.addReaction = addReaction;
window.toggleMidnightMode = toggleMidnightMode;
window.copyRoomCode = copyRoomCode;
window.shareSong = shareSong;
window.importSongsFromUrls = importSongsFromUrls;


