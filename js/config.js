/**
 * js/config.js - Multi-API Key Manager with Automatic Rotation
 * Production-grade client-side key pool for Gemini API (gemini-2.5-flash)
 * Supports round-robin distribution, failover on 429 / 403 / 503, and active status tracking.
 */

(function (window) {
  'use strict';

  const STORAGE_KEYS = {
    API_KEYS: 'vidyarthi_gemini_api_keys',
    SELECTED_MODEL: 'vidyarthi_gemini_model',
    KEY_STATS: 'vidyarthi_gemini_key_stats'
  };

  const DEFAULT_MODEL = 'gemini-3.8-flash';
  const AVAILABLE_MODELS = [
    { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash (Latest & Recommended)' },
    { id: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash-Lite (Legacy - Existing Keys Only)' }
  ];

  class KeyManager {
    constructor() {
      this.keys = [];
      this.currentIndex = 0;
      this.keyStats = {}; // { [keyMasked]: { calls: 0, errors: 0, rateLimitedUntil: 0, lastUsed: null, status: 'ok'|'cooldown'|'invalid' } }
      this.model = DEFAULT_MODEL;
      this.init();
    }

    init() {
      this.loadKeys();
      this.loadModel();
      this.loadStats();
    }

    /**
     * Masks an API key for safe display (e.g. AIzaSyD...9xyz)
     */
    maskKey(key) {
      if (!key || key.length < 10) return '••••••••';
      return `${key.slice(0, 7)}...${key.slice(-4)}`;
    }

    /**
     * Load keys from localStorage
     */
    loadKeys() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.API_KEYS);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            this.keys = parsed.filter(k => typeof k === 'string' && k.trim().length > 0);
          }
        }
      } catch (err) {
        console.warn('Failed to parse saved API keys from localStorage:', err);
        this.keys = [];
      }
    }

    /**
     * Load model choice with automatic migration away from deprecated models
     */
    loadModel() {
      const saved = localStorage.getItem(STORAGE_KEYS.SELECTED_MODEL);
      // Automatically migrate legacy or deprecated models to gemini-3.8-flash
      if (!saved || saved === 'gemini-2.5-flash' || saved === 'gemini-2.0-flash' || saved === 'gemini-1.5-flash' || !AVAILABLE_MODELS.some(m => m.id === saved)) {
        this.model = DEFAULT_MODEL;
        localStorage.setItem(STORAGE_KEYS.SELECTED_MODEL, DEFAULT_MODEL);
      } else {
        this.model = saved;
      }
    }

    /**
     * Set model choice
     */
    setModel(modelId) {
      this.model = modelId || DEFAULT_MODEL;
      localStorage.setItem(STORAGE_KEYS.SELECTED_MODEL, this.model);
      this.dispatchUpdate('model:changed', { model: this.model });
    }

    /**
     * Load persisted stats or initialize
     */
    loadStats() {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.KEY_STATS);
        if (raw) {
          this.keyStats = JSON.parse(raw) || {};
        }
      } catch (e) {
        this.keyStats = {};
      }
    }

    saveStats() {
      try {
        localStorage.setItem(STORAGE_KEYS.KEY_STATS, JSON.stringify(this.keyStats));
      } catch (e) {
        // ignore quota errors
      }
    }

    /**
     * Save multiple API keys from string (comma, newline, or space separated) or array
     */
    saveKeys(input) {
      let keyList = [];
      if (Array.isArray(input)) {
        keyList = input;
      } else if (typeof input === 'string') {
        // Split by comma, newline, semicolon or whitespace
        keyList = input
          .split(/[\n,;\s]+/)
          .map(k => k.trim())
          .filter(k => k.length > 0);
      }

      // Deduplicate preserving order
      const uniqueKeys = Array.from(new Set(keyList));
      this.keys = uniqueKeys;

      // Clear stale invalid/cooldown flags for saved keys so freshly pasted keys start clean
      this.keys.forEach(k => {
        const stats = this.getOrCreateStats(k);
        stats.status = 'ok';
        stats.rateLimitedUntil = 0;
        delete stats.reason;
      });
      this.saveStats();

      try {
        localStorage.setItem(STORAGE_KEYS.API_KEYS, JSON.stringify(this.keys));
      } catch (err) {
        console.error('Error saving API keys to localStorage:', err);
      }

      // Reset pointer if out of bounds
      if (this.currentIndex >= this.keys.length) {
        this.currentIndex = 0;
      }

      this.dispatchUpdate('apikey:updated', {
        count: this.keys.length,
        activeKey: this.getActiveKeySummary()
      });

      return this.keys.length;
    }

    /**
     * Returns an array of keys
     */
    getKeys() {
      return [...this.keys];
    }

    /**
     * Returns key count
     */
    getKeyCount() {
      return this.keys.length;
    }

    /**
     * Get or initialize stats object for a key
     */
    getOrCreateStats(key) {
      const id = this.maskKey(key);
      if (!this.keyStats[id]) {
        this.keyStats[id] = {
          calls: 0,
          errors: 0,
          rateLimitedUntil: 0,
          lastUsed: null,
          status: 'ok'
        };
      }
      return this.keyStats[id];
    }

    /**
     * Check if a key is currently in rate-limit cooldown
     */
    isKeyInCooldown(key) {
      const stats = this.getOrCreateStats(key);
      const now = Date.now();
      if (stats.rateLimitedUntil && stats.rateLimitedUntil > now) {
        return true;
      }
      if (stats.status === 'cooldown' && stats.rateLimitedUntil <= now) {
        stats.status = 'ok';
        this.saveStats();
      }
      return false;
    }

    /**
     * Mark key rate limited (429) with cooldown
     */
    markKeyRateLimited(key, cooldownSeconds = 60) {
      const stats = this.getOrCreateStats(key);
      stats.errors++;
      stats.status = 'cooldown';
      stats.rateLimitedUntil = Date.now() + cooldownSeconds * 1000;
      this.saveStats();
      console.warn(`[KeyManager] Key ${this.maskKey(key)} marked 429 rate-limited for ${cooldownSeconds}s`);
      this.dispatchUpdate('apikey:ratelimited', {
        keyMasked: this.maskKey(key),
        cooldownSeconds
      });
    }

    /**
     * Mark key invalid / forbidden (400, 403)
     */
    markKeyInvalid(key, reason = 'Invalid or unauthorized') {
      const stats = this.getOrCreateStats(key);
      stats.errors++;
      stats.status = 'invalid';
      stats.reason = reason;
      this.saveStats();
      console.error(`[KeyManager] Key ${this.maskKey(key)} marked invalid: ${reason}`);
      this.dispatchUpdate('apikey:invalid', {
        keyMasked: this.maskKey(key),
        reason
      });
    }

    /**
     * Mark key successful use
     */
    markKeySuccess(key) {
      const stats = this.getOrCreateStats(key);
      stats.calls++;
      stats.status = 'ok';
      stats.lastUsed = Date.now();
      stats.rateLimitedUntil = 0;
      this.saveStats();
    }

    /**
     * Get the next available non-cooldown API key (Round-Robin)
     */
    getNextApiKey() {
      if (this.keys.length === 0) {
        return null;
      }

      const total = this.keys.length;
      let checked = 0;
      let candidateIndex = this.currentIndex;

      while (checked < total) {
        const key = this.keys[candidateIndex];
        const stats = this.getOrCreateStats(key);

        if (stats.status !== 'invalid' && !this.isKeyInCooldown(key)) {
          this.currentIndex = (candidateIndex + 1) % total;
          this.dispatchUpdate('apikey:rotated', {
            index: candidateIndex,
            keyMasked: this.maskKey(key),
            total
          });
          return key;
        }

        candidateIndex = (candidateIndex + 1) % total;
        checked++;
      }

      // If all keys are in cooldown or invalid, find the one with nearest cooldown expiry
      let earliestKey = null;
      let earliestExpiry = Infinity;

      for (let i = 0; i < total; i++) {
        const key = this.keys[i];
        const stats = this.getOrCreateStats(key);
        if (stats.status !== 'invalid' && stats.rateLimitedUntil < earliestExpiry) {
          earliestExpiry = stats.rateLimitedUntil;
          earliestKey = key;
        }
      }

      if (earliestKey) {
        console.warn(`[KeyManager] All keys in cooldown. Using key with earliest expiry (${this.maskKey(earliestKey)})`);
        return earliestKey;
      }

      // Fallback: return current key even if invalid
      return this.keys[this.currentIndex];
    }

    /**
     * Get summary of active key and pool status for the UI badge
     */
    getActiveKeySummary() {
      if (this.keys.length === 0) {
        return {
          hasKeys: false,
          label: 'No API Key Configured',
          badgeClass: 'badge-danger',
          currentIndex: 0,
          total: 0,
          model: this.model
        };
      }

      const safeIndex = this.currentIndex % this.keys.length;
      const currentKey = this.keys[safeIndex];
      const stats = this.getOrCreateStats(currentKey);
      const isCooldown = this.isKeyInCooldown(currentKey);

      let badgeClass = 'badge-success';
      let statusText = 'Ready';

      if (stats.status === 'invalid') {
        badgeClass = 'badge-danger';
        statusText = 'Invalid';
      } else if (isCooldown) {
        badgeClass = 'badge-warning';
        const remaining = Math.ceil((stats.rateLimitedUntil - Date.now()) / 1000);
        statusText = `Cooldown (${remaining}s)`;
      }

      return {
        hasKeys: true,
        label: `Key #${safeIndex + 1}/${this.keys.length} (${this.maskKey(currentKey)})`,
        keyMasked: this.maskKey(currentKey),
        statusText,
        badgeClass,
        currentIndex: safeIndex + 1,
        total: this.keys.length,
        model: this.model,
        stats
      };
    }

    /**
     * Get detailed status of all keys in pool for settings modal
     */
    getAllKeysDetails() {
      return this.keys.map((key, idx) => {
        const stats = this.getOrCreateStats(key);
        const inCooldown = this.isKeyInCooldown(key);
        return {
          index: idx + 1,
          keyMasked: this.maskKey(key),
          rawKey: key,
          calls: stats.calls,
          errors: stats.errors,
          status: stats.status,
          inCooldown,
          cooldownRemaining: inCooldown ? Math.ceil((stats.rateLimitedUntil - Date.now()) / 1000) : 0,
          isCurrent: idx === (this.currentIndex % this.keys.length)
        };
      });
    }

    /**
     * Execute an API call with automatic multi-key rotation and retry.
     * @param {Function} apiCallFn - async function(apiKey, model) that performs the call
     * @returns {Promise<any>}
     */
    async executeWithKeyRotation(apiCallFn) {
      if (this.keys.length === 0) {
        throw new Error('NO_API_KEYS: Please configure at least one Google Gemini API key in Settings.');
      }

      const maxAttempts = Math.max(this.keys.length * 2, 3);
      let lastError = null;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const key = this.getNextApiKey();
        if (!key) {
          throw new Error('NO_VALID_KEYS: All configured Gemini API keys are currently invalid or exhausted.');
        }

        try {
          const result = await apiCallFn(key, this.model);
          this.markKeySuccess(key);
          this.dispatchUpdate('apikey:status', this.getActiveKeySummary());
          return result;
        } catch (err) {
          lastError = err;
          const status = err.status || (err.response && err.response.status) || 0;
          const message = (err.message || '').toLowerCase();

          console.warn(`[KeyManager] API attempt ${attempt}/${maxAttempts} failed with status ${status}:`, err);

          // Check if error is Rate Limit (429 or quota exceeded)
          if (status === 429 || message.includes('quota') || message.includes('resource_exhausted')) {
            this.markKeyRateLimited(key, 60);
          }
          // Check if error is Auth / Invalid Key (401/403 or explicit invalid-key message; never on generic 400)
          else if (
            status === 401 ||
            status === 403 ||
            message.includes('api_key_invalid') ||
            message.includes('api key not valid') ||
            message.includes('permission_denied')
          ) {
            this.markKeyInvalid(key, err.message || 'Key unauthorized or invalid');
          }
          // Generic 400 Bad Request -> payload/model issue, do not invalidate key or burn key pool
          else if (status === 400) {
            throw err;
          }
          // Transient Server Error (500, 503, 504) -> short backoff and rotate
          else if (status >= 500 && status < 600) {
            this.markKeyRateLimited(key, 10);
          } else {
            // Other errors (e.g. network failure) -> try next key up to pool size
            if (attempt >= this.keys.length) {
              throw err;
            }
          }

          // Small delay before next key attempt
          await new Promise(r => setTimeout(r, 600));
        }
      }

      throw lastError || new Error('API_RETRY_FAILED: All available API keys failed after multiple rotation attempts.');
    }

    /**
     * Test an API key quickly using a tiny countTokens / generateContent prompt
     */
    /**
     * List generateContent-capable models available to a given API key
     */
    async fetchSupportedModels(key) {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models';
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'x-goog-api-key': key }
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errMsg = errorData.error?.message || `HTTP ${response.status} ${response.statusText}`;
        const err = new Error(errMsg);
        err.status = response.status;
        throw err;
      }
      const data = await response.json();
      const models = Array.isArray(data.models) ? data.models : [];
      return models
        .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => (m.name || '').replace(/^models\//, ''))
        .filter(Boolean);
    }

    /**
     * Test an API key quickly; if selected model fails with 404/400, probe models.list for a working Flash model
     */
    async testApiKey(key) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
      const payload = {
        contents: [{ role: 'user', parts: [{ text: 'Respond with the word "OK".' }] }],
        generationConfig: { maxOutputTokens: 128 }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errMsg = errorData.error?.message || `HTTP ${response.status} ${response.statusText}`;
        const err = new Error(errMsg);
        err.status = response.status;

        // If selected model is unavailable on this key (404/400), check models.list to see what models the key has
        if (response.status === 404 || response.status === 400) {
          try {
            const supported = await this.fetchSupportedModels(key);
            const flashAlt = supported.find(m => m.includes('flash') && !m.includes('image') && !m.includes('tts'));
            if (flashAlt) {
              err.suggestedModel = flashAlt;
              err.message = `${errMsg} (Try switching model to "${flashAlt}")`;
            }
          } catch (listErr) {}
        }
        throw err;
      }

      return true;
    }

    /**
     * Dispatch custom DOM events for UI components
     */
    dispatchUpdate(eventName, detail) {
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        const ev = new CustomEvent(eventName, { detail });
        window.dispatchEvent(ev);
        // Also dispatch generic status update
        const statusEv = new CustomEvent('apikey:status', { detail: this.getActiveKeySummary() });
        window.dispatchEvent(statusEv);
      }
    }
  }

  // Instantiate singleton
  const keyManager = new KeyManager();

  // Expose on global window object
  window.VidyarthiConfig = {
    KeyManager: keyManager,
    DEFAULT_MODEL,
    AVAILABLE_MODELS,
    getNextApiKey: () => keyManager.getNextApiKey(),
    executeWithKeyRotation: fn => keyManager.executeWithKeyRotation(fn),
    saveApiKeys: input => keyManager.saveKeys(input),
    saveKeys: input => keyManager.saveKeys(input),
    getApiKeys: () => keyManager.getKeys(),
    loadApiKeys: () => keyManager.getKeys(),
    getKeys: () => keyManager.getKeys(),
    getActiveKeySummary: () => keyManager.getActiveKeySummary(),
    getKeyPoolStats: () => {
      const summary = keyManager.getActiveKeySummary();
      const allDetails = keyManager.getAllKeysDetails();
      const activeCount = allDetails.filter(k => k.status !== 'invalid' && !k.inCooldown).length;
      return {
        totalKeys: keyManager.keys.length,
        availableKeys: activeCount,
        model: keyManager.model,
        summary
      };
    },
    getAllKeysDetails: () => keyManager.getAllKeysDetails(),
    loadModel: () => {
      keyManager.loadModel();
      return keyManager.model;
    },
    getModel: () => keyManager.model,
    setModel: m => keyManager.setModel(m),
    saveModel: m => keyManager.setModel(m),
    testApiKey: k => keyManager.testApiKey(k),
    testAllKeys: async () => {
      const keys = keyManager.getKeys();
      const results = [];
      for (const k of keys) {
        try {
          await keyManager.testApiKey(k);
          keyManager.markKeySuccess(k);
          results.push({ key: k, ok: true });
        } catch (err) {
          const status = err.status || 0;
          const msg = (err.message || '').toLowerCase();
          if (status === 429 || msg.includes('quota') || msg.includes('resource_exhausted')) {
            keyManager.markKeyRateLimited(k, 60);
          } else if (
            status === 401 ||
            status === 403 ||
            msg.includes('api_key_invalid') ||
            msg.includes('api key not valid') ||
            msg.includes('permission_denied')
          ) {
            keyManager.markKeyInvalid(k, err.message);
          }
          results.push({ key: k, ok: false, error: err.message });
        }
      }
      return results;
    }
  };

})(typeof window !== 'undefined' ? window : this);
