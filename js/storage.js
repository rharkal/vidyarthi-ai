/**
 * js/storage.js - Dynamic GDrive, PDF & Image Storage Engine
 * Handles IndexedDB persistence, PDF.js high-DPI canvas rendering to JPEG Base64,
 * mobile device uploads (photos & scans), Google Drive Link/ID importing, and syllabus management.
 */

(function (window) {
  'use strict';

  const DB_NAME = 'Class5AITutorDB';
  const DB_VERSION = 2;
  const STORES = {
    CHAPTERS: 'chapters',
    PAGES: 'pages',
    SETTINGS: 'settings',
    LESSONS: 'lessons',
    QUIZZES: 'quizzes',
    CHATS: 'chats'
  };

  class StorageEngine {
    constructor() {
      this.db = null;
      this.dbPromise = this.initDB();
      this.syllabusManifest = null;
    }

    /**
     * Initialize IndexedDB database
     */
    async initDB() {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const db = event.target.result;

          // Chapters store
          if (!db.objectStoreNames.contains(STORES.CHAPTERS)) {
            const chapterStore = db.createObjectStore(STORES.CHAPTERS, { keyPath: 'id' });
            chapterStore.createIndex('subject', 'subject', { unique: false });
            chapterStore.createIndex('dateAdded', 'dateAdded', { unique: false });
            chapterStore.createIndex('source', 'source', { unique: false });
          }

          // Pages store (high-res JPEG Base64 for Gemini Vision)
          if (!db.objectStoreNames.contains(STORES.PAGES)) {
            const pagesStore = db.createObjectStore(STORES.PAGES, { keyPath: 'id' });
            pagesStore.createIndex('chapterId', 'chapterId', { unique: false });
            pagesStore.createIndex('chapterPage', ['chapterId', 'pageNumber'], { unique: true });
          }

          // Settings / cache store
          if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
            db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
          }

          // v2: Cached AI-generated lessons, quizzes, and chat histories
          if (!db.objectStoreNames.contains(STORES.LESSONS)) {
            const lessonStore = db.createObjectStore(STORES.LESSONS, { keyPath: 'cacheKey' });
            lessonStore.createIndex('chapterId', 'chapterId', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORES.QUIZZES)) {
            db.createObjectStore(STORES.QUIZZES, { keyPath: 'chapterId' });
          }
          if (!db.objectStoreNames.contains(STORES.CHATS)) {
            db.createObjectStore(STORES.CHATS, { keyPath: 'chapterId' });
          }
        };

        request.onsuccess = (event) => {
          this.db = event.target.result;
          resolve(this.db);
        };

        request.onerror = (event) => {
          console.error('[StorageEngine] IndexedDB open error:', event.target.error);
          reject(event.target.error);
        };
      });
    }

    async getDB() {
      if (this.db) return this.db;
      return await this.dbPromise;
    }

    /**
     * Load the Syllabus manifest (Custom from localStorage if set, otherwise ./syllabus/manifest.json)
     */
    async loadSyllabusManifest(forceRefresh = false) {
      if (this.syllabusManifest && !forceRefresh) return this.syllabusManifest;

      // 1. Check for custom user-uploaded syllabus manifest in localStorage
      try {
        const custom = localStorage.getItem('vidyarthi_custom_syllabus_manifest');
        if (custom) {
          const parsed = JSON.parse(custom);
          if (parsed && Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
            this.syllabusManifest = parsed;
            return this.syllabusManifest;
          }
        }
      } catch (e) {
        console.warn('[StorageEngine] Error parsing custom syllabus from localStorage:', e);
      }

      // 2. Fallback to default ./syllabus/manifest.json
      try {
        const response = await fetch('./syllabus/manifest.json');
        if (!response.ok) {
          throw new Error(`Failed to load syllabus manifest: ${response.statusText}`);
        }
        this.syllabusManifest = await response.json();
        return this.syllabusManifest;
      } catch (err) {
        console.error('[StorageEngine] Error loading syllabus manifest:', err);
        return { grade: 5, board: 'CBSE', subjects: [] };
      }
    }

    /**
     * Save custom syllabus manifest JSON (for any Grade / Standard / Board)
     */
    async saveCustomSyllabusManifest(jsonData) {
      let parsed = jsonData;
      if (typeof jsonData === 'string') {
        parsed = JSON.parse(jsonData);
      }
      if (!parsed || !Array.isArray(parsed.subjects) || parsed.subjects.length === 0) {
        throw new Error('INVALID_SYLLABUS_JSON: Must contain a "subjects" array with at least one subject.');
      }

      this.syllabusManifest = parsed;
      localStorage.setItem('vidyarthi_custom_syllabus_manifest', JSON.stringify(parsed));
      this.dispatchStorageEvent('syllabus:updated', parsed);
      return parsed;
    }

    /**
     * Reset syllabus manifest back to default Class 5 CBSE
     */
    async resetSyllabusManifest() {
      try {
        localStorage.removeItem('vidyarthi_custom_syllabus_manifest');
      } catch (e) {}
      this.syllabusManifest = null;
      return await this.loadSyllabusManifest(true);
    }


    /**
     * Extract Google Drive File ID from standard sharing links or raw ID string
     */
    extractDriveFileId(input) {
      if (!input || typeof input !== 'string') return null;
      const clean = input.trim();

      // Check standard drive.google.com/file/d/<ID>/view
      const matchFileD = clean.match(/\/file\/d\/([a-zA-Z0-9_-]{25,50})/);
      if (matchFileD) return matchFileD[1];

      // Check id= param (e.g. drive.google.com/open?id=<ID> or uc?id=<ID>)
      const matchIdParam = clean.match(/[?&]id=([a-zA-Z0-9_-]{25,50})/);
      if (matchIdParam) return matchIdParam[1];

      // Check docs.google.com/.../d/<ID>/
      const matchDocs = clean.match(/\/d\/([a-zA-Z0-9_-]{25,50})/);
      if (matchDocs) return matchDocs[1];

      // If string itself looks like a Drive ID (alphanumeric, dashes, underscores, length 25-50)
      if (/^[a-zA-Z0-9_-]{25,50}$/.test(clean)) {
        return clean;
      }

      return null;
    }

    /**
     * Fetch Google Drive file binary using multiple strategies (Direct / v3 API / CORS proxy)
     */
    async fetchDriveBinary(fileId, optionalGoogleKey = null, onProgress = null) {
      if (!fileId) throw new Error('Invalid Google Drive File ID');

      if (onProgress) onProgress({ status: 'connecting', message: 'Connecting to Google Drive...' });

      // Strategy 1: Drive API v3 alt=media (works cleanly if API key has Drive scope)
      const testKey = optionalGoogleKey || (window.VidyarthiConfig ? window.VidyarthiConfig.getNextApiKey() : null);
      if (testKey) {
        try {
          if (onProgress) onProgress({ status: 'fetching', message: 'Fetching via Google Drive API v3...' });
          const v3Url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media&key=${encodeURIComponent(testKey)}`;
          const resp = await fetch(v3Url);
          if (resp.ok) {
            const blob = await resp.blob();
            if (blob.size > 500) {
              return await blob.arrayBuffer();
            }
          }
        } catch (e) {
          console.warn('[StorageEngine] Drive API v3 fetch failed, trying download endpoints:', e);
        }
      }

      // Strategy 2: Direct uc?export=download endpoint
      const directUrl = `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`;
      try {
        if (onProgress) onProgress({ status: 'fetching', message: 'Requesting file download stream...' });
        const resp = await fetch(directUrl, { mode: 'cors' });
        if (resp.ok) {
          const contentType = resp.headers.get('content-type') || '';
          if (!contentType.includes('text/html')) {
            const blob = await resp.blob();
            return await blob.arrayBuffer();
          }
        }
      } catch (e) {
        console.warn('[StorageEngine] Direct fetch CORS restricted, trying proxy fallback:', e);
      }

      // Strategy 3: Fast CORS proxy fallback for GitHub Pages client-only usage
      const proxyList = [
        `https://corsproxy.io/?url=${encodeURIComponent(directUrl)}`,
        `https://api.allorigins.win/raw?url=${encodeURIComponent(directUrl)}`
      ];

      for (const proxyUrl of proxyList) {
        try {
          if (onProgress) onProgress({ status: 'fetching', message: 'Fetching via secure proxy bypass...' });
          const resp = await fetch(proxyUrl);
          if (resp.ok) {
            const blob = await resp.blob();
            if (blob.size > 1000) {
              return await blob.arrayBuffer();
            }
          }
        } catch (e) {
          console.warn(`[StorageEngine] Proxy ${proxyUrl} failed:`, e);
        }
      }

      throw new Error(
        `GOOGLE_DRIVE_CORS: Could not fetch Google Drive file directly due to browser CORS policies. ` +
        `Ensure the file has "Anyone with the link can view" permission, or download the PDF and use "Device Upload".`
      );
    }

    /**
     * Render PDF pages to high-DPI clean JPEG Base64 images using PDF.js canvas
     * @param {ArrayBuffer|Uint8Array|Blob} pdfData
     * @param {Function} onProgress (current, total, message)
     * @returns {Promise<Array<{pageNumber: number, imageBase64: string, width: number, height: number, rotation: number}>>}
     */
    async renderPdfToImages(pdfData, onProgress = null) {
      if (!window.pdfjsLib) {
        throw new Error('PDF.js library is not loaded. Please check your internet connection.');
      }

      // Ensure worker is configured
      if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }

      let dataToLoad = pdfData;
      if (pdfData instanceof Blob) {
        dataToLoad = await pdfData.arrayBuffer();
      }

      if (onProgress) onProgress(0, 0, 'Parsing PDF document structure...');

      const loadingTask = window.pdfjsLib.getDocument({
        data: dataToLoad,
        cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/',
        cMapPacked: true
      });

      const pdf = await loadingTask.promise;
      const totalPages = pdf.numPages;
      const pages = [];

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        if (onProgress) {
          onProgress(pageNum, totalPages, `Rendering page ${pageNum} of ${totalPages} at high resolution...`);
        }

        const page = await pdf.getPage(pageNum);

        // Optimal scale 1.8x to 2.0x for crisp vision reading of scanned text, Hindi/Sanskrit characters, and math diagrams
        const baseViewport = page.getViewport({ scale: 1.0 });
        let targetScale = 1.8;
        if (baseViewport.width > 1200 || baseViewport.height > 1600) {
          targetScale = 1.4; // avoid excessive memory for already large scans
        } else if (baseViewport.width < 700) {
          targetScale = 2.2; // boost small scans
        }

        const viewport = page.getViewport({ scale: targetScale });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', { alpha: false, willReadFrequently: false });

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        // Fill white background (crucial for transparent scanned PDFs)
        context.fillStyle = '#FFFFFF';
        context.fillRect(0, 0, canvas.width, canvas.height);

        const renderContext = {
          canvasContext: context,
          viewport: viewport
        };

        await page.render(renderContext).promise;

        // Export to clean, high-quality JPEG Base64 (0.86 balance of visual fidelity and speed)
        const imageBase64 = canvas.toDataURL('image/jpeg', 0.86);

        pages.push({
          pageNumber: pageNum,
          imageBase64: imageBase64,
          width: canvas.width,
          height: canvas.height,
          rotation: 0
        });

        // Release canvas memory
        canvas.width = 0;
        canvas.height = 0;
      }

      if (onProgress) onProgress(totalPages, totalPages, 'All pages rendered successfully!');
      return pages;
    }

    /**
     * Process list of image files (mobile camera photos, workbook photos, screenshots)
     * into clean high-DPI pages
     */
    async processImageFilesToPages(fileList, onProgress = null) {
      const files = Array.from(fileList).filter(f => f.type.startsWith('image/'));
      if (files.length === 0) {
        throw new Error('No valid image files provided.');
      }

      const pages = [];
      const total = files.length;

      for (let i = 0; i < total; i++) {
        const file = files[i];
        if (onProgress) {
          onProgress(i + 1, total, `Processing photo/scan ${i + 1} of ${total}: ${file.name}...`);
        }

        const dataUrl = await this.readFileAsDataURL(file);
        const img = await this.loadImageElement(dataUrl);

        // Standardize into canvas to normalize orientation and compress to optimal JPEG
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Scale down if extremely gigantic (e.g. 48MP phone photo) to max 2048px dimension
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        const maxDim = 2048;

        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }

        canvas.width = w;
        canvas.height = h;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const cleanJpeg = canvas.toDataURL('image/jpeg', 0.88);

        pages.push({
          pageNumber: i + 1,
          fileName: file.name,
          imageBase64: cleanJpeg,
          width: w,
          height: h,
          rotation: 0
        });

        canvas.width = 0;
        canvas.height = 0;
      }

      return pages;
    }

    /**
     * Helper to read file as Data URL
     */
    readFileAsDataURL(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    /**
     * Helper to load Image object
     */
    loadImageElement(src) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });
    }

    /**
     * Rotate a page (0, 90, 180, 270 degrees) and re-render Base64
     */
    async rotatePageImage(chapterId, pageNumber, degreesDelta = 90) {
      const pageKey = `${chapterId}_p${pageNumber}`;
      const page = await this.getPage(pageKey);
      if (!page) throw new Error('Page not found');

      const currentRotation = (page.rotation || 0);
      const newRotation = (currentRotation + degreesDelta + 360) % 360;

      // Rotate image on canvas
      const img = await this.loadImageElement(page.imageBase64);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (degreesDelta === 90 || degreesDelta === 270 || degreesDelta === -90) {
        canvas.width = img.height;
        canvas.height = img.width;
      } else {
        canvas.width = img.width;
        canvas.height = img.height;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((degreesDelta * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);

      const rotatedBase64 = canvas.toDataURL('image/jpeg', 0.88);

      page.imageBase64 = rotatedBase64;
      page.rotation = newRotation;
      page.width = canvas.width;
      page.height = canvas.height;

      await this.savePage(page);

      canvas.width = 0;
      canvas.height = 0;

      return page;
    }

    /**
     * Convenience method: rotate page by pageId or (chapterId, pageNumber)
     */
    async rotatePage(pageId, degreesDelta = 90) {
      if (!pageId) return null;
      let page = await this.getPage(pageId);
      if (!page) {
        // Try parsing chapterId and pageNumber if pageId is like "chap_xxx_p1"
        const parts = pageId.split('_p');
        if (parts.length === 2) {
          return await this.rotatePageImage(parts[0], parseInt(parts[1], 10), degreesDelta);
        }
        return null;
      }
      return await this.rotatePageImage(page.chapterId, page.pageNumber, degreesDelta);
    }

    /**
     * Save a complete Chapter and its rendered pages into IndexedDB
     */
    async saveChapter(chapterMeta, pages) {
      const db = await this.getDB();
      const chapterId = chapterMeta.id || `chap_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const fullChapterMeta = {
        id: chapterId,
        title: chapterMeta.title || 'Untitled Chapter',
        subject: chapterMeta.subject || 'general',
        subjectName: chapterMeta.subjectName || chapterMeta.subject || 'General',
        book: chapterMeta.book || 'Class 5 CBSE Workbook / Textbook',
        chapterNumber: chapterMeta.chapterNumber || 1,
        dateAdded: Date.now(),
        source: chapterMeta.source || 'device', // 'device' | 'gdrive' | 'preloaded'
        driveFileId: chapterMeta.driveFileId || null,
        pageCount: pages.length,
        thumbnail: pages.length > 0 ? pages[0].imageBase64 : null,
        topics: chapterMeta.topics || []
      };

      return new Promise((resolve, reject) => {
        const tx = db.transaction([STORES.CHAPTERS, STORES.PAGES], 'readwrite');
        const chapterStore = tx.objectStore(STORES.CHAPTERS);
        const pagesStore = tx.objectStore(STORES.PAGES);

        chapterStore.put(fullChapterMeta);

        pages.forEach((p, idx) => {
          const pageRecord = {
            id: `${chapterId}_p${p.pageNumber || idx + 1}`,
            chapterId: chapterId,
            pageNumber: p.pageNumber || idx + 1,
            imageBase64: p.imageBase64,
            width: p.width,
            height: p.height,
            rotation: p.rotation || 0,
            fileName: p.fileName || `page_${idx + 1}`
          };
          pagesStore.put(pageRecord);
        });

        tx.oncomplete = () => {
          this.dispatchStorageEvent('chapter:saved', fullChapterMeta);
          resolve(fullChapterMeta);
        };

        tx.onerror = (e) => {
          console.error('[StorageEngine] Error saving chapter:', e.target.error);
          reject(e.target.error);
        };
      });
    }

    /**
     * Upload Controller: Process uploaded PDF file and store in IndexedDB
     */
    async processPdfFile(file, chapterMeta, onProgress = null) {
      if (!file) throw new Error('No PDF file provided.');
      if (onProgress) onProgress(0, 0, 'Reading PDF file into memory...');

      const arrayBuffer = await file.arrayBuffer();
      const pages = await this.renderPdfToImages(arrayBuffer, onProgress);

      if (!pages || pages.length === 0) {
        throw new Error('PDF.js could not extract any pages from this file.');
      }

      const meta = {
        ...chapterMeta,
        source: 'uploaded',
        title: chapterMeta.title || file.name.replace(/\.[^/.]+$/, ''),
        pageCount: pages.length
      };

      return await this.saveChapter(meta, pages);
    }

    /**
     * Upload Controller: Process uploaded image files and store in IndexedDB
     */
    async processImageFiles(files, chapterMeta, onProgress = null) {
      if (!files || files.length === 0) throw new Error('No image files provided.');
      const pages = await this.processImageFilesToPages(files, onProgress);

      if (!pages || pages.length === 0) {
        throw new Error('No valid images could be processed.');
      }

      const meta = {
        ...chapterMeta,
        source: 'uploaded',
        title: chapterMeta.title || 'Uploaded Workbook Photos',
        pageCount: pages.length
      };

      return await this.saveChapter(meta, pages);
    }

    /**
     * Upload Controller: Import PDF directly from Google Drive link or File ID
     */
    async importFromGoogleDrive(linkOrId, chapterMeta, optionalGoogleKey = null, onProgress = null) {
      const fileId = this.extractDriveFileId(linkOrId);
      if (!fileId) throw new Error('Could not find a valid Google Drive File ID in the provided link.');

      const binary = await this.fetchDriveBinary(fileId, optionalGoogleKey, onProgress);
      const pages = await this.renderPdfToImages(binary, onProgress);

      const meta = {
        ...chapterMeta,
        source: 'gdrive',
        driveFileId: fileId,
        title: chapterMeta.title || `Drive Chapter (${fileId.slice(0, 8)})`,
        pageCount: pages.length
      };

      return await this.saveChapter(meta, pages);
    }

    /**
     * Get all saved chapters from IndexedDB merged with syllabus manifest
     */
    async getAllChapters() {
      let customChapters = [];
      try {
        const db = await this.getDB();
        customChapters = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORES.CHAPTERS, 'readonly');
          const store = tx.objectStore(STORES.CHAPTERS);
          const req = store.getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
      } catch (e) {
        console.warn('[StorageEngine] IndexedDB getAllChapters query error:', e);
      }

      // Preloaded manifest chapters
      const manifest = await this.loadSyllabusManifest();
      const preloadedList = [];

      if (manifest && Array.isArray(manifest.subjects)) {
        manifest.subjects.forEach(sub => {
          if (Array.isArray(sub.chapters)) {
            sub.chapters.forEach(ch => {
              if (!customChapters.some(c => c.id === ch.id)) {
                preloadedList.push({
                  id: ch.id,
                  chapterNumber: ch.chapterNumber,
                  title: ch.title,
                  subject: sub.id,
                  subjectName: sub.name,
                  book: sub.book,
                  topics: ch.topics || [],
                  pageCount: 0,
                  samplePageCount: ch.samplePageCount || 0,
                  source: 'preloaded',
                  isPreloaded: true
                });
              }
            });
          }
        });
      }

      return [...customChapters, ...preloadedList];
    }

    /**
     * Get chapter by ID
     */
    async getChapter(chapterId) {
      const all = await this.getAllChapters();
      return all.find(c => c.id === chapterId) || null;
    }

    /**
     * Get single page by composite key (`chapId_p1`)
     */
    async getPage(pageId) {
      const db = await this.getDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORES.PAGES, 'readonly');
        const store = tx.objectStore(STORES.PAGES);
        const req = store.get(pageId);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    /**
     * Save/update single page in IndexedDB
     */
    async savePage(pageRecord) {
      const db = await this.getDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORES.PAGES, 'readwrite');
        const store = tx.objectStore(STORES.PAGES);
        const req = store.put(pageRecord);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    /**
     * Get all pages for a chapter ordered by pageNumber
     */
    async getChapterPages(chapterId) {
      const db = await this.getDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORES.PAGES, 'readonly');
        const store = tx.objectStore(STORES.PAGES);
        const index = store.index('chapterId');
        const req = index.getAll(IDBKeyRange.only(chapterId));

        req.onsuccess = () => {
          const pages = req.result || [];
          pages.sort((a, b) => a.pageNumber - b.pageNumber);
          resolve(pages);
        };
        req.onerror = () => reject(req.error);
      });
    }

    /**
     * High-level method called by app: returns real uploaded pages for chapter, or [] if none uploaded
     */
    async getPagesForChapter(chapterId) {
      const stored = await this.getChapterPages(chapterId);
      if (stored && stored.length > 0) {
        return stored;
      }
      return [];
    }

    /**
     * Cached Lessons (per chapterId + page scope key)
     */
    async getCachedLesson(cacheKey) {
      try {
        const db = await this.getDB();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(STORES.LESSONS, 'readonly');
          const req = tx.objectStore(STORES.LESSONS).get(cacheKey);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
      } catch (e) {
        return null;
      }
    }

    async saveCachedLesson(cacheKey, chapterId, lessonData) {
      try {
        const db = await this.getDB();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(STORES.LESSONS, 'readwrite');
          tx.objectStore(STORES.LESSONS).put({
            cacheKey,
            chapterId,
            lessonData,
            updatedAt: Date.now()
          });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        });
      } catch (e) {
        return false;
      }
    }

    /**
     * Cached Mock Test Quizzes (per chapterId)
     */
    async getCachedQuiz(chapterId) {
      try {
        const db = await this.getDB();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(STORES.QUIZZES, 'readonly');
          const req = tx.objectStore(STORES.QUIZZES).get(chapterId);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
      } catch (e) {
        return null;
      }
    }

    async saveCachedQuiz(chapterId, questions) {
      try {
        const db = await this.getDB();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(STORES.QUIZZES, 'readwrite');
          tx.objectStore(STORES.QUIZZES).put({
            chapterId,
            questions,
            updatedAt: Date.now()
          });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        });
      } catch (e) {
        return false;
      }
    }

    /**
     * Cached Ask Teacher Chat History (per chapterId)
     */
    async getCachedChat(chapterId) {
      try {
        const db = await this.getDB();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(STORES.CHATS, 'readonly');
          const req = tx.objectStore(STORES.CHATS).get(chapterId);
          req.onsuccess = () => resolve(req.result?.messages || []);
          req.onerror = () => reject(req.error);
        });
      } catch (e) {
        return [];
      }
    }

    async saveCachedChat(chapterId, messages) {
      try {
        const db = await this.getDB();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(STORES.CHATS, 'readwrite');
          tx.objectStore(STORES.CHATS).put({
            chapterId,
            messages: Array.isArray(messages) ? messages : [],
            updatedAt: Date.now()
          });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        });
      } catch (e) {
        return false;
      }
    }

    /**
     * Delete chapter and all its pages & cached AI content from IndexedDB
     */
    async deleteChapter(chapterId) {
      const db = await this.getDB();
      const pages = await this.getChapterPages(chapterId);

      // Find cached lesson keys for this chapter
      let lessonKeys = [];
      try {
        lessonKeys = await new Promise((resolve) => {
          const tx = db.transaction(STORES.LESSONS, 'readonly');
          const index = tx.objectStore(STORES.LESSONS).index('chapterId');
          const req = index.getAllKeys(IDBKeyRange.only(chapterId));
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => resolve([]);
        });
      } catch (e) {}

      return new Promise((resolve, reject) => {
        const tx = db.transaction(
          [STORES.CHAPTERS, STORES.PAGES, STORES.LESSONS, STORES.QUIZZES, STORES.CHATS],
          'readwrite'
        );
        const chapStore = tx.objectStore(STORES.CHAPTERS);
        const pageStore = tx.objectStore(STORES.PAGES);
        const lessonStore = tx.objectStore(STORES.LESSONS);
        const quizStore = tx.objectStore(STORES.QUIZZES);
        const chatStore = tx.objectStore(STORES.CHATS);

        chapStore.delete(chapterId);
        pages.forEach(p => {
          pageStore.delete(p.id);
        });
        lessonKeys.forEach(k => lessonStore.delete(k));
        quizStore.delete(chapterId);
        chatStore.delete(chapterId);

        tx.oncomplete = () => {
          this.dispatchStorageEvent('chapter:deleted', { chapterId });
          resolve(true);
        };
        tx.onerror = () => reject(tx.error);
      });
    }

    /**
     * Check browser storage usage & quota (navigator.storage.estimate)
     */
    async getStorageEstimate() {
      if (!navigator.storage || !navigator.storage.estimate) {
        return { supported: false, usageBytes: 0, quotaBytes: 0, usageMB: 0, quotaMB: 0, percent: 0 };
      }
      try {
        const est = await navigator.storage.estimate();
        const usageBytes = est.usage || 0;
        const quotaBytes = est.quota || 0;
        const usageMB = Math.round((usageBytes / (1024 * 1024)) * 10) / 10;
        const quotaMB = Math.round((quotaBytes / (1024 * 1024)) * 10) / 10;
        const percent = quotaBytes > 0 ? Math.min(100, Math.round((usageBytes / quotaBytes) * 100)) : 0;
        return { supported: true, usageBytes, quotaBytes, usageMB, quotaMB, percent };
      } catch (e) {
        return { supported: false, usageBytes: 0, quotaBytes: 0, usageMB: 0, quotaMB: 0, percent: 0 };
      }
    }

    /**
     * Delete all IndexedDB stores and vidyarthi_* localStorage data (parent privacy control)
     */
    async deleteAllData() {
      const db = await this.getDB();
      const storeNames = [
        STORES.CHAPTERS,
        STORES.PAGES,
        STORES.SETTINGS,
        STORES.LESSONS,
        STORES.QUIZZES,
        STORES.CHATS
      ].filter(name => db.objectStoreNames.contains(name));

      await new Promise((resolve, reject) => {
        const tx = db.transaction(storeNames, 'readwrite');
        storeNames.forEach(name => tx.objectStore(name).clear());
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });

      try {
        Object.keys(localStorage).forEach(k => {
          if (k.startsWith('vidyarthi_')) {
            localStorage.removeItem(k);
          }
        });
      } catch (e) {}

      this.syllabusManifest = null;
      this.dispatchStorageEvent('storage:cleared', {});
      return true;
    }

    dispatchStorageEvent(eventName, detail) {
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        window.dispatchEvent(new CustomEvent(eventName, { detail }));
      }
    }
  }

  // Instantiate singleton
  const storageEngine = new StorageEngine();

  // Expose on global window object
  window.VidyarthiStorage = storageEngine;

})(typeof window !== 'undefined' ? window : this);
