let playersInitialized = false;
const players = {};
window.players = players;
let isScriptSyncing = false;
const userOverrodeFragments = {};
const lastTargetFragments = {};

const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('music-report-sync') : null;

function handleRemoteMessage(event) {
	const data = event.data;
	if (!data || typeof data !== 'object') return;

	switch (data.type) {
		case 'navigate':
			if (typeof Reveal !== 'undefined' && Reveal.isReady()) {
				if (data.action === 'next') {
					Reveal.next();
				} else if (data.action === 'prev') {
					Reveal.prev();
				} else if (data.action === 'slide') {
					Object.keys(userOverrodeFragments).forEach(k => userOverrodeFragments[k] = false);
					Reveal.slide(data.h, data.v, data.f);
				}
			}
			break;

		case 'playVideo':
			if (typeof openEmbed === 'function') {
				openEmbed(data.videoId, data.start, data.showMenu);
			}
			break;

		case 'controlPlayer':
			const p = players[data.playerId];
			if (p) {
				if (data.action === 'play' && typeof p.playVideo === 'function') {
					p.playVideo();
				} else if (data.action === 'pause' && typeof p.pauseVideo === 'function') {
					p.pauseVideo();
				} else if (data.action === 'seek' && typeof p.seekTo === 'function') {
					p.seekTo(data.seconds, true);
				}
			}
			break;

		case 'closeVideo':
			if (typeof closeEmbed === 'function') {
				closeEmbed();
			}
			break;

		case 'sendCue':
			showPresenterCue(data.text, data.duration || 6000);
			break;

		case 'requestStatus':
			broadcastStatus();
			break;
	}
}

if (syncChannel) {
	syncChannel.onmessage = handleRemoteMessage;
}
window.addEventListener('message', handleRemoteMessage);

function broadcastStatus() {
	if (typeof Reveal === 'undefined' || !Reveal.isReady()) return;
	
	const indices = Reveal.getIndices();
	
	let activePlayerId = null;
	let activePlayerState = -1;
	let activePlayerTime = 0;
	let activePlayerDuration = 0;
	let activeMotifText = "";

	const currentSlide = Reveal.getCurrentSlide();
	if (currentSlide) {
		const overlay = document.getElementById('yt-overlay');
		const isOverlayOpen = overlay && overlay.style.display !== 'none';
		
		let id = null;
		if (isOverlayOpen) {
			id = 'yt-frame';
		} else {
			const iframe = currentSlide.querySelector('iframe');
			id = iframe ? iframe.id : null;
		}

		if (id && players[id]) {
			activePlayerId = id;
			const p = players[id];
			if (p && typeof p.getPlayerState === 'function') {
				try {
					activePlayerState = p.getPlayerState();
					activePlayerTime = typeof p.getCurrentTime === 'function' ? p.getCurrentTime() : 0;
					activePlayerDuration = typeof p.getDuration === 'function' ? p.getDuration() : 0;
					
					const subs = subtitlesData[id];
					if (subs) {
						const currentSub = subs.find(s => activePlayerTime >= s.start && activePlayerTime < s.end);
						if (currentSub) {
							activeMotifText = currentSub.text;
						}
					}
				} catch (e) {}
			}
		}
	}

	const status = {
		type: 'status',
		indices: indices,
		activePlayerId: activePlayerId,
		activePlayerState: activePlayerState,
		activePlayerTime: activePlayerTime,
		activePlayerDuration: activePlayerDuration,
		activeMotifText: activeMotifText
	};

	if (syncChannel) {
		try {
			syncChannel.postMessage(status);
		} catch (e) {}
	}
	
	if (window.opener) {
		try {
			window.opener.postMessage(status, '*');
		} catch (e) {}
	}
}

function showPresenterCue(text, duration) {
	const container = document.getElementById('cue-overlay-container');
	if (!container) return;

	const cueEl = document.createElement('div');
	cueEl.className = 'presenter-cue';
	
	cueEl.innerHTML = `
		<div class="presenter-cue-header">Presenter Cue</div>
		<div class="presenter-cue-text">${escapeHtml(text)}</div>
	`;

	container.appendChild(cueEl);

	setTimeout(() => {
		cueEl.classList.add('fadeOut');
		cueEl.addEventListener('animationend', () => {
			cueEl.remove();
		});
	}, duration);
}

function escapeHtml(unsafe) {
	return unsafe
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#039;");
}

const subtitlesData = {
	'player-heldenleben': [
		{ start: 8, end: 113, text: "The Hero's bold, expansive main theme (Der Held) opens the work." },
		{ start: 113, end: 227, text: "This is followed by a moment of inner reflection, showing the Hero's sensitive and tender side." },
		{ start: 227, end: 285, text: "Finally, the opening section reaches its grand, heroic conclusion." },
		{ start: 285, end: 327, text: "Suddenly, the sniveling and mocking critics enter in the woodwinds as the adversaries." },
		{ start: 327, end: 440, text: "Under their onslaught, the Hero's theme becomes simplified and quiet, representing temporary defeat." },
		{ start: 440, end: 480, text: "A tense musical argument ensues between the Hero and the critical woodwinds." },
		{ start: 480, end: 501, text: "The Hero becomes madly frustrated and outraged under the pressure, wanting to fight back." },
		{ start: 501, end: 556, text: "The Companion enters as a solo violin, soothing our Hero." },
		{ start: 556, end: 791, text: "They engage in a dialogue, with the violin presenting a requesting motif." },
		{ start: 791, end: 799, text: "The Hero firmly makes a request in response." },
		{ start: 799, end: 845, text: "The Companion goes into a frenzy." },
		{ start: 845, end: 854, text: "The Hero plays a soothing motif to calm her." },
		{ start: 854, end: 1095, text: "The Companion responds gently, easing the tension." },
		{ start: 1095, end: 1185, text: "They share a moment of tender love." },
		{ start: 1185, end: 1284, text: "The gentle music slowly fades to silence, but the enemy call from far away is still heard..." },
		{ start: 1284, end: 1299, text: "Trumpets sound from backstage, playing battle horn to signal the approaching conflict." },
		{ start: 1299, end: 1310, text: "The Hero realizes the challenge ahead and prepares for the confrontation." },
		{ start: 1310, end: 1331, text: "The Companion tenderly comforts and reassures the Hero, giving him courage." },
		{ start: 1331, end: 1356, text: "The enemy calls once again, and the Hero firmly decides to enter the battle." },
		{ start: 1356, end: 1388, text: "The Hero is about to strike, filled with the Companion's spirit, as the hero, enemy, and companion motifs all resound together." },
		{ start: 1388, end: 1421, text: "The enemy challenges the Hero as the battle intensifies." },
		{ start: 1421, end: 1500, text: "The Companion encourages the Hero, restoring his strength and determination." },
		{ start: 1500, end: 1580, text: "The combat reaches its climax with fierce and chaotic fighting." },
		{ start: 1580, end: 1620, text: "The Companion inspires courage once more, and the Hero delivers the final decisive hit to defeat the enemy." },
		{ start: 1620, end: 1700, text: "The Hero's theme returns gloriously in victory; he has won." },
		{ start: 1700, end: 1720, text: "The music reaches a triumphant climax, and melodies from Section I return." },
		{ start: 1720, end: 1730, text: "The battlefield section concludes with a resolute ending." },
		{ start: 1730, end: 1806, text: "After the war, the Hero looks around him as the music transitions into his Works of Peace." },
		{ start: 1806, end: 1820, text: "The Hero quotes the hero motif from Don Juan and the human motif from Also sprach Zarathustra." },
		{ start: 1820, end: 1855, text: "A gentle theme plays as an ode to the Hero's achievements and the peaceful environment he has created." },
		{ start: 1855, end: 1906, text: "The dark motif returns, shifting the mood from sadness to a dreamy reverie." },
		{ start: 1906, end: 1931, text: "As the music calms, the Hero begins to reflect upon his past life and works." },
		{ start: 1931, end: 2068, text: "Strauss quotes various themes from his past masterpieces." },
		{ start: 2068, end: 2095, text: "The music builds to a grand climax of fulfillment, celebrating a lifetime of creative achievement." },
		{ start: 2095, end: 2115, text: "A somber shadow falls over the orchestra, expressing the Hero's lingering inner unrest." },
		{ start: 2115, end: 2153, text: "A tragic opening as an internal illness begins consuming the Hero." },
		{ start: 2153, end: 2252, text: "A dark motif transitions into a tragic passage of intense physical pain." },
		{ start: 2252, end: 2374, text: "Fading heartbeats are heard alongside the patrol motif from Don Quixote." },
		{ start: 2374, end: 2448, text: "A brief, peaceful period of calm provides a short respite." },
		{ start: 2448, end: 2475, text: "The torment of physical pain returns to afflict the Hero once again." },
		{ start: 2475, end: 2510, text: "The enemy motif makes one last, brief appearance in the background." },
		{ start: 2510, end: 2604, text: "The Companion enters, offering gentle solace to soothe the Hero." },
		{ start: 2604, end: 2700, text: "An intimate, quiet dialogue takes place between the two." },
		{ start: 2700, end: 2758, text: "The music steps into the peaceful ending of the entire tone poem." },
		{ start: 2758, end: 9999, text: "The glorious legend reaches its final resolution on a serene E-flat major chord." }
	]
};

const motifRanges = {
	'player-heldenleben': [
		{ id: 'helden-motif-1', start: 8, end: 113 },
		{ id: 'helden-motif-2', start: 113, end: 227 },
		{ id: 'helden-motif-3', start: 227, end: 285 },
		{ id: 'helden-motif-4', start: 285, end: 327 },
		{ id: 'helden-motif-6', start: 327, end: 440 },
		{ id: 'helden-motif-7', start: 440, end: 480 },
		{ id: 'helden-motif-8', start: 480, end: 501 },
		{ id: 'helden-motif-9', start: 501, end: 556 },
		{ id: 'helden-motif-10', start: 556, end: 791 },
		{ id: 'helden-motif-11', start: 791, end: 799 },
		{ id: 'helden-motif-12', start: 799, end: 845 },
		{ id: 'helden-motif-13', start: 845, end: 854 },
		{ id: 'helden-motif-14', start: 854, end: 1095 },
		{ id: 'helden-motif-15', start: 1095, end: 1185 },
		{ id: 'helden-motif-16', start: 1185, end: 1284 },
		{ id: 'helden-motif-17', start: 1284, end: 1299 },
		{ id: 'helden-motif-18', start: 1299, end: 1310 },
		{ id: 'helden-motif-19', start: 1310, end: 1331 },
		{ id: 'helden-motif-20', start: 1331, end: 1356 },
		{ id: 'helden-motif-21', start: 1356, end: 1388 },
		{ id: 'helden-motif-22', start: 1388, end: 1421 },
		{ id: 'helden-motif-23', start: 1421, end: 1500 },
		{ id: 'helden-motif-24', start: 1500, end: 1580 },
		{ id: 'helden-motif-25', start: 1580, end: 1620 },
		{ id: 'helden-motif-26', start: 1620, end: 1700 },
		{ id: 'helden-motif-30', start: 1700, end: 1730 },
		{ id: 'helden-motif-31', start: 1730, end: 1806 },
		{ id: 'helden-motif-28', start: 1806, end: 1855 },
		{ id: 'helden-motif-32', start: 1855, end: 1906 },
		{ id: 'helden-motif-33', start: 1906, end: 1931 },
		{ id: 'helden-motif-34', start: 1931, end: 2068 },
		{ id: 'helden-motif-35', start: 2068, end: 2095 },
		{ id: 'helden-motif-36', start: 2095, end: 2115 },
		{ id: 'helden-motif-37', start: 2115, end: 2153 },
		{ id: 'helden-motif-38', start: 2153, end: 2252 },
		{ id: 'helden-motif-39', start: 2252, end: 2374 },
		{ id: 'helden-motif-40', start: 2374, end: 2448 },
		{ id: 'helden-motif-41', start: 2448, end: 2475 },
		{ id: 'helden-motif-42', start: 2475, end: 2510 },
		{ id: 'helden-motif-43', start: 2510, end: 2604 },
		{ id: 'helden-motif-44', start: 2604, end: 2700 },
		{ id: 'helden-motif-45', start: 2700, end: 2758 },
		{ id: 'helden-motif-46', start: 2758, end: 9999 }
	]
};

function updateSubtitleForPlayer(playerId, time) {
	const subs = subtitlesData[playerId];
	if (!subs) return;
	const currentSub = subs.find(s => time >= s.start && time < s.end);
	const subtitleEl = document.getElementById(playerId.replace('player-', 'subtitle-'));
	if (subtitleEl) {
		const targetText = currentSub ? currentSub.text : "";
		if (subtitleEl.innerText !== targetText) {
			subtitleEl.innerText = targetText;
		}
	}
}

function highlightMotifCardForTime(playerId, time) {
	const ranges = motifRanges[playerId];
	if (!ranges) return;
	const activeRange = ranges.find(r => time >= r.start && time < r.end);
	const playerEl = document.getElementById(playerId);
	const slideEl = playerEl ? playerEl.closest('section') : null;
	if (slideEl) {
		slideEl.querySelectorAll('.motif-card').forEach(card => {
			if (activeRange && card.id === activeRange.id) {
				card.classList.add('active');
			} else {
				card.classList.remove('active');
			}
		});
	}
}

function syncFragmentsForPlayer(playerId, time) {
	const playerEl = document.getElementById(playerId);
	const slideEl = playerEl ? playerEl.closest('section') : null;
	if (!slideEl) return;

	let targetFragment = -1;
	if (playerId === 'player-heldenleben') {
		if (time >= 2475) {
			targetFragment = 7;
		} else if (time >= 2115) {
			targetFragment = 6;
		} else if (time >= 1730) {
			targetFragment = 5;
		} else if (time >= 1620) {
			targetFragment = 4;
		} else if (time >= 1388) {
			targetFragment = 3;
		} else if (time >= 1284) {
			targetFragment = 2;
		} else if (time >= 501) {
			targetFragment = 1;
		} else if (time >= 285) {
			targetFragment = 0;
		} else {
			targetFragment = -1;
		}
	}

	if (lastTargetFragments[playerId] !== undefined && lastTargetFragments[playerId] !== targetFragment) {
		userOverrodeFragments[playerId] = false;
	}
	lastTargetFragments[playerId] = targetFragment;

	if (userOverrodeFragments[playerId]) return;

	if (typeof Reveal !== 'undefined' && Reveal.isReady()) {
		const currentSlide = Reveal.getCurrentSlide();
		if (currentSlide === slideEl) {
			const indices = Reveal.getIndices();
			if (indices.f !== targetFragment) {
				isScriptSyncing = true;
				Reveal.slide(indices.h, indices.v, targetFragment);
				isScriptSyncing = false;
			}
		}
	}
}

let trackingInterval = null;
function startTrackingSubtitles() {
	if (trackingInterval) return;
	trackingInterval = setInterval(() => {
		broadcastStatus();

		Object.keys(players).forEach(playerId => {
			const player = players[playerId];
			if (player && typeof player.getPlayerState === 'function' && typeof player.getCurrentTime === 'function') {
				const state = player.getPlayerState();
				if (state === 1) {
					const time = player.getCurrentTime();
					
					if (playerId === 'player-heldenleben' && time >= 2820) {
						if (typeof Reveal !== 'undefined' && Reveal.isReady()) {
							const playerEl = document.getElementById(playerId);
							const slideEl = playerEl ? playerEl.closest('section') : null;
							if (slideEl && Reveal.getCurrentSlide() === slideEl) {
								try {
									player.pauseVideo();
								} catch (e) {}
								Reveal.next();
								return;
							}
						}
					}
					
					updateSubtitleForPlayer(playerId, time);
					highlightMotifCardForTime(playerId, time);
					syncFragmentsForPlayer(playerId, time);
				}
			}
		});
	}, 200);
}

window.playSegment = function(playerId, startSeconds, activeCardId) {
	const player = players[playerId];
	if (player && typeof player.seekTo === 'function') {
		const activeCard = document.getElementById(activeCardId);
		if (activeCard && activeCard.classList.contains('active')) {
			const state = typeof player.getPlayerState === 'function' ? player.getPlayerState() : -1;
			if (state === 1) {
				player.pauseVideo();
				return;
			}
		}
		userOverrodeFragments[playerId] = false;
		player.seekTo(startSeconds, true);
		player.playVideo();
		syncFragmentsForPlayer(playerId, startSeconds);
	}

	if (activeCardId) {
		const activeCard = document.getElementById(activeCardId);
		const slideEl = activeCard ? activeCard.closest('section') : null;
		if (slideEl) {
			slideEl.querySelectorAll('.motif-card').forEach(card => {
				if (card.id === activeCardId) {
					card.classList.add('active');
				} else {
					card.classList.remove('active');
				}
			});
		}
	}
};

function setupYouTubePlayers() {
	if (!window.YT || !window.YT.Player || typeof Reveal === 'undefined' || !Reveal.isReady()) {
		return;
	}

	const playerIds = ['player-zarathustra', 'player-mahler8', 'player-heldenleben'];

	playerIds.forEach(id => {
		if (players[id]) return;

		const el = document.getElementById(id);
		if (el) {
			players[id] = new YT.Player(id);
		}
	});

	startTrackingSubtitles();
}

window.onYouTubeIframeAPIReady = function() {
	setupYouTubePlayers();
};

(function() {
	if (!window.YT) {
		const tag = document.createElement('script');
		tag.src = "https://www.youtube.com/iframe_api";
		const firstScriptTag = document.getElementsByTagName('script')[0];
		firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
	}
})();

Reveal.initialize({
	hash: true,
	transition: 'slide',
	center: true,
	controls: true,
	progress: true,
	slideNumber: 'c/t',
	navigationMode: 'linear',
	lazyLoadIFrames: false
});

Reveal.on('ready', () => {
	setupYouTubePlayers();
	broadcastStatus();
});

Reveal.on('slidechanged', (event) => {
	setupYouTubePlayers();
	Object.keys(players).forEach(id => {
		const p = players[id];
		if (p && typeof p.pauseVideo === 'function') {
			try {
				p.pauseVideo();
			} catch (e) {
				console.error("Error pausing video " + id, e);
			}
		}
	});
	const playerEl = event.currentSlide ? event.currentSlide.querySelector('iframe') : null;
	if (playerEl && playerEl.id) {
		userOverrodeFragments[playerEl.id] = false;
		delete lastTargetFragments[playerEl.id];
	}
	broadcastStatus();
});

Reveal.on('fragmentshown', (event) => {
	if (!isScriptSyncing) {
		const slideEl = event.fragment.closest('section');
		const playerEl = slideEl ? slideEl.querySelector('iframe') : null;
		if (playerEl && playerEl.id) {
			userOverrodeFragments[playerEl.id] = true;
		}
	}
	broadcastStatus();
});

Reveal.on('fragmenthidden', (event) => {
	if (!isScriptSyncing) {
		const slideEl = event.fragment.closest('section');
		const playerEl = slideEl ? slideEl.querySelector('iframe') : null;
		if (playerEl && playerEl.id) {
			userOverrodeFragments[playerEl.id] = true;
		}
	}
	broadcastStatus();
});

(function() {
	let isNavigating = false;
	let navTimeout = null;
	const NAV_COOLDOWN = 600;

	window.addEventListener('wheel', function(e) {
		if (isNavigating) return;
		const delta = e.deltaY;
		if (Math.abs(delta) < 40) return;
		isNavigating = true;
		if (delta > 0) Reveal.next(); else Reveal.prev();
		clearTimeout(navTimeout);
		navTimeout = setTimeout(function() { isNavigating = false; }, NAV_COOLDOWN);
	}, { passive: true });

	let touchStartY = null;
	window.addEventListener('touchstart', function(e) {
		if (e.touches && e.touches.length === 1) touchStartY = e.touches[0].clientY;
	}, { passive: true });

	window.addEventListener('touchend', function(e) {
		if (touchStartY === null) return;
		const touchEndY = (e.changedTouches && e.changedTouches[0] && e.changedTouches[0].clientY) || 0;
		const diff = touchStartY - touchEndY;
		if (Math.abs(diff) < 40) { touchStartY = null; return; }
		if (isNavigating) { touchStartY = null; return; }
		isNavigating = true;
		if (diff > 0) Reveal.next(); else Reveal.prev();
		clearTimeout(navTimeout);
		navTimeout = setTimeout(function() { isNavigating = false; }, NAV_COOLDOWN);
		touchStartY = null;
	}, { passive: true });
})();