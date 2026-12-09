/**
 * Ambient Wedding Audio Player & Subtle UI Sound Effects for PHONO PRINT TEGAL.
 * Uses pure Web Audio API synthesis (zero external MP3 dependency) + optional custom MP3/audio.
 */
window.PHONO_SOUND = (function () {
  "use strict";

  const USER_PREFS_KEY = "phono_sound_user_v1";
  const SOUND_PREVIEW_KEY = "phono_sound_preview_v1";
  const SYNC_CHANNEL = "phono_sound_sync";

  const MODE_LABELS = {
    classic: "Romantis Klasik",
    jawa: "Jawa Syahdu",
    calm: "Akustik Tenang",
    custom: "Lagu Custom Studio",
  };

  // Frequencies (Hz) for built-in gentle wedding arrangements
  const NOTE = {
    C3: 130.81, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
    C6: 1046.5, E6: 1318.51,
  };

  const MELODIES = {
    classic: {
      stepMs: 420,
      notes: [
        [NOTE.C4, NOTE.E5], [NOTE.G4], [NOTE.C5], [NOTE.G4],
        [NOTE.G3, NOTE.D5], [NOTE.D4], [NOTE.B4], [NOTE.D4],
        [NOTE.A3, NOTE.C5], [NOTE.E4], [NOTE.A4], [NOTE.E4],
        [NOTE.E3, NOTE.B4], [NOTE.B3], [NOTE.G4], [NOTE.B3],
        [NOTE.F3, NOTE.A4], [NOTE.C4], [NOTE.F4], [NOTE.C4],
        [NOTE.C3, NOTE.G4], [NOTE.G3], [NOTE.E4], [NOTE.G3],
        [NOTE.F3, NOTE.A4], [NOTE.C4], [NOTE.F4], [NOTE.A4],
        [NOTE.G3, NOTE.B4], [NOTE.D4], [NOTE.G4], [NOTE.D4],
      ],
    },
    jawa: {
      stepMs: 520,
      notes: [
        [NOTE.C4, NOTE.G4], [NOTE.D4], [NOTE.E4], [NOTE.G4],
        [NOTE.A4, NOTE.C5], [NOTE.G4], [NOTE.E4], [NOTE.D4],
        [NOTE.C4, NOTE.E5], [NOTE.D5], [NOTE.C5], [NOTE.A4],
        [NOTE.G4, NOTE.D4], [NOTE.E4], [NOTE.D4], [NOTE.C4],
      ],
    },
    calm: {
      stepMs: 560,
      notes: [
        [NOTE.A3, NOTE.E4, NOTE.C5], [NOTE.G4], [NOTE.E4], [NOTE.A4],
        [NOTE.F3, NOTE.C4, NOTE.A4], [NOTE.E4], [NOTE.F4], [NOTE.C5],
        [NOTE.C4, NOTE.G4, NOTE.E5], [NOTE.D5], [NOTE.C5], [NOTE.G4],
        [NOTE.G3, NOTE.D4, NOTE.B4], [NOTE.A4], [NOTE.G4], [NOTE.D4],
      ],
    },
  };

  const state = {
    playing: false,
    mode: "classic",
    customAudioUrl: "",
    customAudioTitle: "",
    volume: 0.45,
    sfxEnabled: true,
    stepIndex: 0,
    timerId: null,
    audioCtx: null,
    masterGain: null,
    htmlAudio: null,
  };

  const el = {
    widget: document.getElementById("soundWidget"),
    toggleBtn: document.getElementById("soundToggleBtn"),
    statusLabel: document.getElementById("soundStatusLabel"),
    settingsBtn: document.getElementById("soundSettingsBtn"),
    popover: document.getElementById("soundPopover"),
    trackSelect: document.getElementById("soundTrackSelect"),
    volumeRange: document.getElementById("soundVolumeRange"),
    sfxToggle: document.getElementById("soundSfxToggle"),
  };

  function loadUserPrefs() {
    try {
      const raw = window.localStorage.getItem(USER_PREFS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  function saveUserPrefs() {
    try {
      window.localStorage.setItem(
        USER_PREFS_KEY,
        JSON.stringify({
          mode: state.mode,
          volume: state.volume,
          sfxEnabled: state.sfxEnabled,
        })
      );
    } catch (_err) {
      // Ignore storage errors
    }
  }

  function ensureAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!state.audioCtx) {
      state.audioCtx = new AudioCtx();
      state.masterGain = state.audioCtx.createGain();
      state.masterGain.gain.value = state.volume * 0.35;
      state.masterGain.connect(state.audioCtx.destination);
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(function () {});
    }
    return state.audioCtx;
  }

  function playSynthTone(freq, durationSec, gainScale, type) {
    const ctx = ensureAudioContext();
    if (!ctx || !state.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1350, now);

    const peak = Math.max(0.001, (gainScale || 0.25) * 0.5);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(env);
    env.connect(state.masterGain);

    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  function playStepNotes() {
    const arrangement = MELODIES[state.mode] || MELODIES.classic;
    const chord = arrangement.notes[state.stepIndex % arrangement.notes.length];
    state.stepIndex = (state.stepIndex + 1) % arrangement.notes.length;

    chord.forEach(function (freq, idx) {
      const isBass = idx === 0 && chord.length > 1;
      playSynthTone(
        freq,
        isBass ? 1.55 : 1.15,
        isBass ? 0.24 : 0.19,
        isBass ? "sine" : "triangle"
      );
    });
  }

  function stopPlayback() {
    state.playing = false;
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
    if (state.htmlAudio) {
      try {
        state.htmlAudio.pause();
      } catch (_err) {
        // Ignore
      }
    }
    syncUi();
  }

  function startPlayback() {
    if (state.mode === "custom" && state.customAudioUrl && typeof Audio === "function") {
      if (!state.htmlAudio || state.htmlAudio.getAttribute("data-src") !== state.customAudioUrl) {
        state.htmlAudio = new Audio(state.customAudioUrl);
        state.htmlAudio.setAttribute("data-src", state.customAudioUrl);
        state.htmlAudio.loop = true;
      }
      state.htmlAudio.volume = state.volume;
      state.playing = true;
      syncUi();
      state.htmlAudio.play().catch(function () {
        // Fall back to built-in synth if custom file cannot play
        state.mode = "classic";
        startSynthLoop();
      });
      return;
    }

    startSynthLoop();
  }

  function startSynthLoop() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
    const ctx = ensureAudioContext();
    if (!ctx) {
      state.playing = false;
      syncUi();
      return;
    }

    state.playing = true;
    const arrangement = MELODIES[state.mode] || MELODIES.classic;
    playStepNotes();
    state.timerId = window.setInterval(playStepNotes, arrangement.stepMs);
    syncUi();
  }

  function togglePlay() {
    if (state.playing) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  function setVolume(nextVol) {
    const v = Math.min(1, Math.max(0.05, Number(nextVol) || 0.45));
    state.volume = v;
    if (state.masterGain && state.audioCtx) {
      state.masterGain.gain.setValueAtTime(v * 0.35, state.audioCtx.currentTime);
    }
    if (state.htmlAudio) {
      state.htmlAudio.volume = v;
    }
    saveUserPrefs();
  }

  function setMode(nextMode) {
    const allowed = ["classic", "jawa", "calm", "custom"];
    state.mode = allowed.indexOf(nextMode) !== -1 ? nextMode : "classic";
    if (state.mode === "custom" && !state.customAudioUrl) {
      state.mode = "classic";
    }
    state.stepIndex = 0;
    saveUserPrefs();
    syncUi();
    if (state.playing) {
      stopPlayback();
      startPlayback();
    }
  }

  function playUiSfx(kind) {
    if (!state.sfxEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = ensureAudioContext();
    if (!ctx) return;

    if (kind === "fav") {
      playSynthTone(NOTE.C6, 0.16, 0.15, "sine");
      window.setTimeout(function () {
        playSynthTone(NOTE.E6, 0.22, 0.14, "sine");
      }, 65);
    } else if (kind === "unfav") {
      playSynthTone(NOTE.E5, 0.12, 0.1, "sine");
    } else if (kind === "open") {
      playSynthTone(NOTE.A5, 0.12, 0.1, "triangle");
    } else {
      playSynthTone(NOTE.G5, 0.08, 0.07, "sine");
    }
  }

  function populateTrackOptions() {
    if (!el.trackSelect) return;
    el.trackSelect.innerHTML = "";
    ["classic", "jawa", "calm"].forEach(function (id) {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = MODE_LABELS[id];
      el.trackSelect.appendChild(opt);
    });
    if (state.customAudioUrl) {
      const opt = document.createElement("option");
      opt.value = "custom";
      opt.textContent = state.customAudioTitle || MODE_LABELS.custom;
      el.trackSelect.appendChild(opt);
    }
    el.trackSelect.value = state.mode;
  }

  function syncUi() {
    if (!el.widget) return;
    el.widget.classList.toggle("is-playing", state.playing);
    if (el.toggleBtn) {
      el.toggleBtn.setAttribute("aria-pressed", state.playing ? "true" : "false");
    }
    if (el.statusLabel) {
      if (state.playing) {
        el.statusLabel.textContent =
          state.mode === "custom" && state.customAudioTitle
            ? state.customAudioTitle
            : MODE_LABELS[state.mode] || "Sedang Diputar";
      } else {
        el.statusLabel.textContent = "Putar Musik";
      }
    }
    if (el.trackSelect) {
      populateTrackOptions();
    }
    if (el.volumeRange) {
      el.volumeRange.value = String(Math.round(state.volume * 100));
    }
    if (el.sfxToggle) {
      el.sfxToggle.checked = state.sfxEnabled;
    }
  }

  function applyRemoteSettings(settings, overrideUser) {
    if (!settings) return;
    state.customAudioUrl = String(settings.customAudioUrl || "");
    state.customAudioTitle = String(settings.customAudioTitle || "");
    const userPrefs = loadUserPrefs();

    if (overrideUser || !userPrefs) {
      state.mode = settings.mode || "classic";
      state.volume = Number(settings.volume) || 0.45;
      state.sfxEnabled = settings.sfxEnabled !== false;
    }
    if (state.mode === "custom" && !state.customAudioUrl) {
      state.mode = "classic";
    }
    syncUi();
  }

  async function hydrateSoundSettings() {
    const userPrefs = loadUserPrefs();
    if (userPrefs) {
      state.mode = userPrefs.mode || "classic";
      state.volume = Number(userPrefs.volume) || 0.45;
      state.sfxEnabled = userPrefs.sfxEnabled !== false;
    }
    syncUi();

    try {
      const previewRaw = window.localStorage.getItem(SOUND_PREVIEW_KEY);
      if (previewRaw) {
        const preview = JSON.parse(previewRaw);
        if (
          preview &&
          preview.settings &&
          Number(preview.ts) &&
          Date.now() - Number(preview.ts) < 120000
        ) {
          const previewSettings = Object.assign({}, preview.settings);
          if (
            preview.githubRawBase &&
            previewSettings.customAudioUrl &&
            !/^https?:|^data:/i.test(previewSettings.customAudioUrl)
          ) {
            previewSettings.customAudioUrl =
              String(preview.githubRawBase) +
              previewSettings.customAudioUrl.replace(/^\/+/, "");
          }
          applyRemoteSettings(previewSettings, true);
          return;
        }
      }
    } catch (_err) {
      // Ignore sound preview cache errors
    }

    if (
      typeof fetch === "function" &&
      window.location &&
      window.location.protocol &&
      window.location.protocol.startsWith("http")
    ) {
      try {
        const res = await fetch("api/sound-settings", { cache: "no-store" });
        if (res.ok) {
          const payload = await res.json();
          if (payload && payload.settings) {
            applyRemoteSettings(payload.settings, false);
            return;
          }
        }
      } catch (_err) {
        // Fallback to static JSON below
      }

      try {
        const staticRes = await fetch("data/sound-settings.json", { cache: "no-store" });
        if (staticRes.ok) {
          const staticSettings = await staticRes.json();
          if (staticSettings) {
            applyRemoteSettings(staticSettings, false);
          }
        }
      } catch (_err) {
        // Keep built-in defaults
      }
    }
  }

  function bindEvents() {
    if (!el.widget) return;

    if (el.toggleBtn) {
      el.toggleBtn.addEventListener("click", togglePlay);
    }

    if (el.settingsBtn && el.popover) {
      el.settingsBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        const willOpen = el.popover.hidden;
        el.popover.hidden = !willOpen;
        el.settingsBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });

      document.addEventListener("click", function (e) {
        if (!el.widget.contains(e.target)) {
          el.popover.hidden = true;
          el.settingsBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    if (el.trackSelect) {
      el.trackSelect.addEventListener("change", function (e) {
        setMode(e.target.value);
      });
    }

    if (el.volumeRange) {
      el.volumeRange.addEventListener("input", function (e) {
        setVolume(Number(e.target.value) / 100);
      });
    }

    if (el.sfxToggle) {
      el.sfxToggle.addEventListener("change", function (e) {
        state.sfxEnabled = Boolean(e.target.checked);
        saveUserPrefs();
        if (state.sfxEnabled) playUiSfx("click");
      });
    }

    if (typeof window.BroadcastChannel === "function") {
      try {
        const ch = new window.BroadcastChannel(SYNC_CHANNEL);
        ch.addEventListener("message", function (ev) {
          if (ev.data && ev.data.settings) {
            const wasPlaying = state.playing;
            applyRemoteSettings(ev.data.settings, true);
            if (wasPlaying) {
              stopPlayback();
              startPlayback();
            }
          }
        });
      } catch (_err) {
        // Ignore
      }
    }
  }

  bindEvents();
  hydrateSoundSettings();

  return {
    togglePlay: togglePlay,
    playUiSfx: playUiSfx,
    setMode: setMode,
    setVolume: setVolume,
  };
})();
