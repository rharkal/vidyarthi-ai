/**
 * js/voice.js - Multi-Language Narration & Cross-Platform Mic/Speech Engine
 * Robust SpeechSynthesis with unlock, Indian voice matching, and live SpeechRecognition + MediaRecorder.
 */

(function (window) {
  'use strict';

  class VoiceEngine {
    constructor() {
      // Speech Synthesis state
      this.synth = window.speechSynthesis || null;
      this.voices = [];
      this.isSpeaking = false;
      this.isPaused = false;
      this.speechChunks = [];
      this.currentChunkIndex = 0;
      this.speechKeepAliveTimer = null;
      this.voiceSpeed = 0.95; // default child-friendly pace
      this.voicePitch = 1.05;

      // MediaRecorder state
      this.mediaRecorder = null;
      this.audioStream = null;
      this.recordedChunks = [];
      this.isRecordingState = false;
      this.recordingStartTime = 0;
      this.recordingTimer = null;
      this.supportedMimeType = this.detectSupportedAudioMimeType();

      // Native SpeechRecognition for instant live transcription
      const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition || null;
      this.recognition = SpeechRecognitionClass ? new SpeechRecognitionClass() : null;
      this.liveTranscript = '';

      // Preferred voice from settings
      this.preferredVoiceURI = (typeof localStorage !== 'undefined' ? localStorage.getItem('vidyarthi_preferred_voice_uri') : '') || '';

      this.initVoiceList();
      this.initUnlockListener();
    }

    setPreferredVoice(voiceURI) {
      this.preferredVoiceURI = voiceURI || '';
      try {
        localStorage.setItem('vidyarthi_preferred_voice_uri', this.preferredVoiceURI);
      } catch (e) {}
    }

    getPreferredVoice() {
      return this.preferredVoiceURI;
    }

    /**
     * Returns structured list of voices, highlighting Indian Female and natural voices
     */
    getAvailableVoices() {
      if (!this.synth) return [];
      if (!this.voices || this.voices.length === 0) {
        this.voices = this.synth.getVoices();
      }

      const indianFemaleKeywords = ['neerja', 'heera', 'sunita', 'kalpana', 'swara', 'veena', 'ananya', 'pooja', 'kavya', 'zira', 'radha', 'shreya'];

      return this.voices.map(v => {
        const nameLower = v.name.toLowerCase();
        const langLower = v.lang.toLowerCase();
        const isIndian = langLower.includes('in') || nameLower.includes('india') || langLower.startsWith('hi') || langLower.startsWith('mr') || langLower.startsWith('sa');
        const isNatural = nameLower.includes('natural') || nameLower.includes('online');
        const isFemale = nameLower.includes('female') || indianFemaleKeywords.some(k => nameLower.includes(k));
        const isIndianFemale = isIndian && (isFemale || indianFemaleKeywords.some(k => nameLower.includes(k)));

        let badge = '';
        if (isIndianFemale && isNatural) {
          badge = '🌟 Natural Indian Female';
        } else if (isIndianFemale) {
          badge = '👩 Indian Female';
        } else if (isIndian) {
          badge = '🇮🇳 Indian Voice';
        } else if (isNatural) {
          badge = '✨ Natural Neural';
        }

        return {
          uri: v.voiceURI || v.name,
          name: v.name,
          lang: v.lang,
          isIndianFemale,
          isNatural,
          isIndian,
          badge,
          displayName: badge ? `[${badge}] ${v.name} (${v.lang})` : `${v.name} (${v.lang})`
        };
      }).sort((a, b) => {
        if (a.isIndianFemale && a.isNatural && (!b.isIndianFemale || !b.isNatural)) return -1;
        if (b.isIndianFemale && b.isNatural) return 1;
        if (a.isIndianFemale && !b.isIndianFemale) return -1;
        if (b.isIndianFemale) return 1;
        if (a.isIndian && !b.isIndian) return -1;
        if (b.isIndian) return 1;
        return a.name.localeCompare(b.name);
      });
    }

    /**
     * Unlock speech synthesis on first user interaction (browser requirement)
     */
    initUnlockListener() {
      const unlock = () => {
        if (this.synth) {
          try {
            this.synth.resume();
          } catch (e) {}
        }
        window.removeEventListener('click', unlock);
        window.removeEventListener('touchstart', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('click', unlock, { once: true });
      window.addEventListener('touchstart', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
    }

    detectSupportedAudioMimeType() {
      if (typeof MediaRecorder === 'undefined') return '';
      const candidateTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/aac',
        'audio/ogg'
      ];
      for (const t of candidateTypes) {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) {
          return t;
        }
      }
      return '';
    }

    initVoiceList() {
      if (!this.synth) return;
      const update = () => {
        try {
          this.voices = this.synth.getVoices();
        } catch (e) {
          this.voices = [];
        }
      };
      update();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = update;
      }
    }

    getBestVoiceForLanguage(langCode) {
      if (!this.synth) return null;
      if (!this.voices || this.voices.length === 0) {
        this.voices = this.synth.getVoices();
      }

      const code = (langCode || 'en').toLowerCase().trim();
      let targetPrefix = 'en';
      let targetLocale = 'en-IN';

      if (code.startsWith('hi') || code === 'hindi') {
        targetPrefix = 'hi';
        targetLocale = 'hi-IN';
      } else if (code.startsWith('mr') || code === 'marathi') {
        targetPrefix = 'mr';
        targetLocale = 'mr-IN';
      } else if (code.startsWith('sa') || code === 'sanskrit') {
        targetPrefix = 'sa';
        targetLocale = 'hi-IN';
      }

      // 1. If user explicitly selected a preferred voice in Settings, honor it!
      if (this.preferredVoiceURI) {
        const userChoice = this.voices.find(v => v.voiceURI === this.preferredVoiceURI || v.name === this.preferredVoiceURI);
        if (userChoice) {
          // Honor user's chosen voice only when it matches the target language
          if (userChoice.lang.toLowerCase().startsWith(targetPrefix)) {
            return userChoice;
          }
        }
      }

      const femaleKeywords = ['neerja', 'heera', 'sunita', 'kalpana', 'swara', 'veena', 'ananya', 'pooja', 'kavya', 'zira', 'radha', 'shreya', 'female'];

      // 2. Natural / Online Voice matching exact target language (e.g. en-IN, hi-IN, mr-IN)
      let match = this.voices.find(v => {
        const n = v.name.toLowerCase();
        const l = v.lang.toLowerCase();
        const isTargetLang = targetPrefix === 'sa'
          ? (l.startsWith('sa') || l.startsWith('hi'))
          : l.startsWith(targetPrefix);
        const isIndian = l.includes('-in') || l.endsWith('in') || n.includes('india');
        const isFemale = femaleKeywords.some(k => n.includes(k));
        const isNatural = n.includes('natural') || n.includes('online');
        return isTargetLang && isIndian && isFemale && isNatural;
      });
      if (match) return match;

      // 3. Any Indian Female Voice in exact target language
      match = this.voices.find(v => {
        const n = v.name.toLowerCase();
        const l = v.lang.toLowerCase();
        const isTargetLang = targetPrefix === 'sa'
          ? (l.startsWith('sa') || l.startsWith('hi'))
          : l.startsWith(targetPrefix);
        const isIndian = l.includes('-in') || l.endsWith('in') || n.includes('india');
        const isFemale = femaleKeywords.some(k => n.includes(k));
        return isTargetLang && isIndian && isFemale;
      });
      if (match) return match;

      // 4. Exact target locale (e.g. en-IN, hi-IN, mr-IN)
      match = this.voices.find(v => v.lang.toLowerCase() === targetLocale.toLowerCase());
      if (match) return match;

      // 5. Any Indian Voice strictly matching target language prefix
      match = this.voices.find(v => {
        const n = v.name.toLowerCase();
        const l = v.lang.toLowerCase();
        const isTargetLang = targetPrefix === 'sa'
          ? (l.startsWith('sa') || l.startsWith('hi'))
          : l.startsWith(targetPrefix);
        return isTargetLang && (l.includes('-in') || n.includes('india'));
      });
      if (match) return match;

      // 6. Natural / general voice matching target language prefix (e.g. en-US, en-GB for English)
      match = this.voices.find(v => {
        const n = v.name.toLowerCase();
        const l = v.lang.toLowerCase();
        return l.startsWith(targetPrefix) && (n.includes('natural') || n.includes('online') || n.includes('samantha') || n.includes('karen'));
      });
      if (match) return match;

      match = this.voices.find(v => v.lang.toLowerCase().startsWith(targetPrefix));
      if (match) return match;

      // 7. Devanagari fallback
      if (targetPrefix === 'mr' || targetPrefix === 'sa') {
        match = this.voices.find(v => v.lang.toLowerCase().startsWith('hi'));
        if (match) return match;
      }

      // 8. General English fallback
      match = this.voices.find(v => v.lang.toLowerCase().startsWith('en'));
      if (match) return match;

      return this.voices[0] || null;
    }

    splitTextIntoSentences(text) {
      if (!text) return [];
      const clean = text.replace(/\s+/g, ' ').trim();
      const regex = /([^.?!।]+[.?!।]+|\s*[^.?!।]+$)/g;
      const chunks = clean.match(regex) || [clean];
      return chunks.map(c => c.trim()).filter(c => c.length > 0);
    }

    /**
     * Speak text using SpeechSynthesis with robust resume & sentence chunking
     */
    speak(text, langCode = 'en', callbacks = {}) {
      if (!this.synth) {
        console.warn('[VoiceEngine] SpeechSynthesis not supported.');
        if (callbacks.onError) callbacks.onError(new Error('SpeechSynthesis not supported'));
        return;
      }

      this.stop();

      try {
        this.synth.resume();
      } catch (e) {}

      if (!text || text.trim().length === 0) return;

      this.speechChunks = this.splitTextIntoSentences(text);
      this.currentChunkIndex = 0;
      this.isSpeaking = true;
      this.isPaused = false;

      const voice = this.getBestVoiceForLanguage(langCode);
      this.startSynthKeepAlive();

      if (callbacks.onStart) callbacks.onStart({ text, totalChunks: this.speechChunks.length });

      this.playNextChunk(voice, langCode, callbacks);
    }

    playNextChunk(voice, langCode, callbacks) {
      if (!this.isSpeaking || this.currentChunkIndex >= this.speechChunks.length) {
        this.stop();
        if (callbacks.onEnd) callbacks.onEnd();
        return;
      }

      const chunkText = this.speechChunks[this.currentChunkIndex];
      const utterance = new SpeechSynthesisUtterance(chunkText);

      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = langCode.startsWith('hi') ? 'hi-IN' : (langCode.startsWith('mr') ? 'mr-IN' : 'en-IN');
      }

      utterance.rate = this.voiceSpeed;
      utterance.pitch = this.voicePitch;

      utterance.onend = () => {
        this.currentChunkIndex++;
        if (callbacks.onChunkChange) {
          callbacks.onChunkChange(this.currentChunkIndex, this.speechChunks.length);
        }
        this.playNextChunk(voice, langCode, callbacks);
      };

      utterance.onerror = (e) => {
        if (e.error === 'canceled' || e.error === 'interrupted') return;
        console.warn('[VoiceEngine] Utterance error:', e);
        this.currentChunkIndex++;
        this.playNextChunk(voice, langCode, callbacks);
      };

      try {
        this.synth.speak(utterance);
      } catch (err) {
        console.warn('[VoiceEngine] Speak error:', err);
      }
    }

    pause(callback = null) {
      if (this.synth && this.synth.speaking && !this.synth.paused) {
        this.synth.pause();
        this.isPaused = true;
        if (callback) callback();
      }
    }

    resume(callback = null) {
      if (this.synth && this.synth.paused) {
        this.synth.resume();
        this.isPaused = false;
        if (callback) callback();
      }
    }

    stop(callback = null) {
      this.stopSynthKeepAlive();
      if (this.synth) {
        try {
          this.synth.cancel();
          this.synth.resume();
        } catch (e) {}
      }
      this.isSpeaking = false;
      this.isPaused = false;
      this.speechChunks = [];
      this.currentChunkIndex = 0;
      if (callback) callback();
    }

    startSynthKeepAlive() {
      this.stopSynthKeepAlive();
      this.speechKeepAliveTimer = setInterval(() => {
        if (this.synth && this.synth.speaking && !this.synth.paused) {
          this.synth.pause();
          this.synth.resume();
        }
      }, 9000);
    }

    stopSynthKeepAlive() {
      if (this.speechKeepAliveTimer) {
        clearInterval(this.speechKeepAliveTimer);
        this.speechKeepAliveTimer = null;
      }
    }

    setSpeed(speed = 0.95) {
      this.voiceSpeed = Math.max(0.5, Math.min(2.0, speed));
    }

    /* -------------------------------------------------------------
       MIC LISTENER ENGINE (Dual MediaRecorder + SpeechRecognition)
       ------------------------------------------------------------- */

    async startRecording(callbacks = {}) {
      if (this.isRecordingState) return;

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const err = new Error('Your browser does not support audio recording. Please use modern Chrome, Edge or Safari.');
        if (callbacks.onError) callbacks.onError(err);
        throw err;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true
        });

        this.audioStream = stream;
        this.recordedChunks = [];
        this.liveTranscript = '';

        // MediaRecorder setup with graceful fallback
        try {
          const options = this.supportedMimeType ? { mimeType: this.supportedMimeType } : {};
          this.mediaRecorder = new MediaRecorder(stream, options);
        } catch (e) {
          this.mediaRecorder = new MediaRecorder(stream);
        }

        this.mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            this.recordedChunks.push(e.data);
          }
        };

        this.mediaRecorder.start(250);
        this.isRecordingState = true;
        this.recordingStartTime = Date.now();

        // Optional Live SpeechRecognition for instant text feedback
        if (this.recognition) {
          try {
            const langMap = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', sa: 'hi-IN' };
            const reqLang = (callbacks.lang || 'en').toLowerCase();
            const recLang = langMap[reqLang] || (reqLang.includes('-') ? callbacks.lang : 'en-IN');
            this.recognition.continuous = true;
            this.recognition.interimResults = true;
            this.recognition.lang = recLang;

            this.recognition.onresult = (ev) => {
              let interim = '';
              for (let i = ev.resultIndex; i < ev.results.length; ++i) {
                if (ev.results[i].isFinal) {
                  this.liveTranscript += ev.results[i][0].transcript + ' ';
                } else {
                  interim += ev.results[i][0].transcript;
                }
              }
              const full = (this.liveTranscript + ' ' + interim).trim();
              if (callbacks.onTranscript) callbacks.onTranscript(full);
            };

            this.recognition.start();
          } catch (recErr) {
            // SpeechRecognition is optional enhancement
          }
        }

        if (callbacks.onStart) {
          callbacks.onStart({ mimeType: this.mediaRecorder.mimeType || this.supportedMimeType });
        }

        if (this.recordingTimer) clearInterval(this.recordingTimer);
        this.recordingTimer = setInterval(() => {
          if (callbacks.onProgress) {
            const elapsed = Math.round((Date.now() - this.recordingStartTime) / 1000);
            callbacks.onProgress(elapsed);
          }
        }, 500);

      } catch (err) {
        console.error('[VoiceEngine] Mic error:', err);
        this.cleanupRecording();
        if (callbacks.onError) callbacks.onError(err);
        throw err;
      }
    }

    async stopRecording() {
      if (!this.isRecordingState) return null;

      // Stop recognition if active
      if (this.recognition) {
        try {
          this.recognition.stop();
        } catch (e) {}
      }

      return new Promise((resolve) => {
        const durationSeconds = Math.round((Date.now() - this.recordingStartTime) / 1000);
        const transcript = this.liveTranscript.trim();

        if (!this.mediaRecorder) {
          this.cleanupRecording();
          resolve({ blob: null, mimeType: '', durationSeconds, transcript });
          return;
        }

        this.mediaRecorder.onstop = () => {
          const mime = this.mediaRecorder.mimeType || this.supportedMimeType || 'audio/webm';
          const blob = new Blob(this.recordedChunks, { type: mime });
          this.cleanupRecording();
          resolve({
            blob,
            mimeType: mime,
            durationSeconds,
            transcript
          });
        };

        try {
          this.mediaRecorder.stop();
        } catch (e) {
          this.cleanupRecording();
          resolve(null);
        }
      });
    }

    cleanupRecording() {
      if (this.recordingTimer) {
        clearInterval(this.recordingTimer);
        this.recordingTimer = null;
      }
      if (this.audioStream) {
        this.audioStream.getTracks().forEach(t => t.stop());
        this.audioStream = null;
      }
      this.isRecordingState = false;
      this.mediaRecorder = null;
    }

    isRecording() {
      return this.isRecordingState;
    }
  }

  const voiceEngine = new VoiceEngine();
  window.VidyarthiVoice = voiceEngine;

})(typeof window !== 'undefined' ? window : this);
