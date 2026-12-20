/**
 * js/app.js - Main Application Controller for Vidyarthi AI Class 5
 * Complete, Aesthetic, Professional, and Student-Friendly GUI Controller
 * 100% Client-Side for GitHub Pages + Gemini API (gemini-3.8-flash)
 */

(function (window, document) {
  'use strict';

  // ============================================================
  // APPLICATION STATE
  // ============================================================
  const state = {
    activeTab: 'tab-syllabus',
    currentSubjectFilter: 'all',
    searchQuery: '',
    allChapters: [],
    syllabusData: null,
    
    // Active Chapter Context (Shared across all 4 modes)
    activeChapter: null,
    activeChapterPages: [],
    currentPageIndex: 0,
    pageZoomLevel: 1.0,
    pageRotationDegrees: 0,
    pageScope: {
      mode: 'full', // 'full' | 'current' | 'range'
      rangeStart: 1,
      rangeEnd: 8
    },

    // Tab 2: Learn Mode (6-Slide Lesson)
    lessonData: null,
    currentSlideIndex: 0,
    isLessonLoading: false,
    isAutoNarrating: false,

    // Tab 3: Ask Teacher (Voice & Chat)
    chatHistory: [],
    isTeacherThinking: false,
    isMicRecording: false,
    askFastMode: true,
    askPageScopeMode: 'current',

    // Tab 4: Mock Test
    quizQuestions: [],
    currentQuestionIndex: 0,
    quizScore: 0,
    quizStreak: 0,
    quizAnswered: false,
    isQuizLoading: false,

    // Settings
    voiceSpeed: 0.95
  };

  // ============================================================
  // DOM ELEMENT REFERENCES
  // ============================================================
  const DOM = {};

  function initDOMElements() {
    // Header & Navigation
    DOM.headerActiveChapterPill = document.getElementById('headerActiveChapterPill');
    DOM.headerChapterIcon = document.getElementById('headerChapterIcon');
    DOM.headerChapterTitle = document.getElementById('headerChapterTitle');
    DOM.headerChapterPagesBadge = document.getElementById('headerChapterPagesBadge');
    DOM.btnQuickUpload = document.getElementById('btnQuickUpload');
    DOM.headerKeyBadge = document.getElementById('headerKeyBadge');
    DOM.headerKeyDot = document.getElementById('headerKeyDot');
    DOM.headerKeyText = document.getElementById('headerKeyText');
    DOM.btnOpenSettings = document.getElementById('btnOpenSettings');
    DOM.workspaceTabsBar = document.getElementById('workspaceTabsBar');
    DOM.tabButtons = document.querySelectorAll('.nav-tab');
    DOM.tabPanes = document.querySelectorAll('.tab-pane');

    // Tab 1: Syllabus & Book Viewer
    DOM.tabSyllabus = document.getElementById('tab-syllabus');
    DOM.chapterSearchInput = document.getElementById('chapterSearchInput');
    DOM.tab1ChapterCount = document.getElementById('tab1ChapterCount');
    DOM.subjectPillsList = document.getElementById('subjectPillsList');
    DOM.dropzoneQuickCard = document.getElementById('dropzoneQuickCard');
    DOM.chaptersListContainer = document.getElementById('chaptersListContainer');

    DOM.viewerActiveChapterTitle = document.getElementById('viewerActiveChapterTitle');
    DOM.viewerActiveSubjectBadge = document.getElementById('viewerActiveSubjectBadge');
    DOM.viewerPageStatusText = document.getElementById('viewerPageStatusText');
    DOM.btnZoomOut = document.getElementById('btnZoomOut');
    DOM.btnZoomReset = document.getElementById('btnZoomReset');
    DOM.btnZoomIn = document.getElementById('btnZoomIn');
    DOM.btnRotateViewerPage = document.getElementById('btnRotateViewerPage');
    DOM.viewerThumbnailsStrip = document.getElementById('viewerThumbnailsStrip');
    DOM.viewerMainPageImg = document.getElementById('viewerMainPageImg');
    DOM.viewerEmptyState = document.getElementById('viewerEmptyState');
    DOM.btnViewerPrevPage = document.getElementById('btnViewerPrevPage');
    DOM.viewerBottomPageCounter = document.getElementById('viewerBottomPageCounter');
    DOM.btnViewerNextPage = document.getElementById('btnViewerNextPage');
    DOM.btnJumpToLearn = document.getElementById('btnJumpToLearn');
    DOM.btnJumpToAsk = document.getElementById('btnJumpToAsk');

    // Tab 2: Learn Mode (6 Slides)
    DOM.tabLearn = document.getElementById('tab-learn');
    DOM.learnModeChapterTitle = document.getElementById('learnModeChapterTitle');
    DOM.learnModeBadge = document.getElementById('learnModeBadge');
    DOM.learnPageScopeSelect = document.getElementById('learnPageScopeSelect');
    DOM.learnPageRangeInputs = document.getElementById('learnPageRangeInputs');
    DOM.learnRangeStart = document.getElementById('learnRangeStart');
    DOM.learnRangeEnd = document.getElementById('learnRangeEnd');
    DOM.learnTopicsOnlyBanner = document.getElementById('learnTopicsOnlyBanner');
    DOM.btnReloadLesson = document.getElementById('btnReloadLesson');
    DOM.learnSlideDots = document.getElementById('learnSlideDots');
    DOM.learnSlideStepCounter = document.getElementById('learnSlideStepCounter');
    DOM.learnSvgContainer = document.getElementById('learnSvgContainer');
    DOM.learnSlideCategory = document.getElementById('learnSlideCategory');
    DOM.learnSlideTitle = document.getElementById('learnSlideTitle');
    DOM.learnSlideConceptSummary = document.getElementById('learnSlideConceptSummary');
    DOM.learnKeyPointsList = document.getElementById('learnKeyPointsList');
    DOM.learnChallengeBox = document.getElementById('learnChallengeBox');
    DOM.learnChallengeText = document.getElementById('learnChallengeText');
    DOM.btnLearnPrevSlide = document.getElementById('btnLearnPrevSlide');
    DOM.btnLearnNextSlide = document.getElementById('btnLearnNextSlide');
    DOM.soundwaveBox = document.getElementById('soundwaveBox');
    DOM.learnNarrationStatus = document.getElementById('learnNarrationStatus');
    DOM.btnPlayLessonAudio = document.getElementById('btnPlayLessonAudio');
    DOM.btnPauseLessonAudio = document.getElementById('btnPauseLessonAudio');
    DOM.pauseResumeLabel = document.getElementById('pauseResumeLabel');
    DOM.btnStopLessonAudio = document.getElementById('btnStopLessonAudio');

    // Tab 3: Ask Teacher (Voice & Chat)
    DOM.tabAsk = document.getElementById('tab-ask');
    DOM.askFastModeToggle = document.getElementById('askFastModeToggle');
    DOM.askPageScopeSelect = document.getElementById('askPageScopeSelect');
    DOM.askPageRangeInputs = document.getElementById('askPageRangeInputs');
    DOM.askRangeStart = document.getElementById('askRangeStart');
    DOM.askRangeEnd = document.getElementById('askRangeEnd');
    DOM.askTopicsOnlyBanner = document.getElementById('askTopicsOnlyBanner');
    DOM.askChapterBadge = document.getElementById('askChapterBadge');
    DOM.chatMessagesContainer = document.getElementById('chatMessagesContainer');
    DOM.micLiveWaveBanner = document.getElementById('micLiveWaveBanner');
    DOM.micElapsedTimer = document.getElementById('micElapsedTimer');
    DOM.btnStopMicRecording = document.getElementById('btnStopMicRecording');
    DOM.btnMainMic = document.getElementById('btnMainMic');
    DOM.askTeacherInput = document.getElementById('askTeacherInput');
    DOM.btnSendQuestion = document.getElementById('btnSendQuestion');

    // Tab 4: Mock Test
    DOM.tabTest = document.getElementById('tab-test');
    DOM.quizTitleBar = document.getElementById('quizTitleBar');
    DOM.quizScoreDisplay = document.getElementById('quizScoreDisplay');
    DOM.quizStreakDisplay = document.getElementById('quizStreakDisplay');
    DOM.btnRestartQuiz = document.getElementById('btnRestartQuiz');
    DOM.btnRegenerateQuiz = document.getElementById('btnRegenerateQuiz');
    DOM.quizTopicsOnlyBanner = document.getElementById('quizTopicsOnlyBanner');
    DOM.quizProgressBarLine = document.getElementById('quizProgressBarLine');
    DOM.quizActivePane = document.getElementById('quizActivePane');
    DOM.quizQuestionTag = document.getElementById('quizQuestionTag');
    DOM.quizQuestionTopic = document.getElementById('quizQuestionTopic');
    DOM.quizQuestionHeading = document.getElementById('quizQuestionHeading');
    DOM.quizOptionsContainer = document.getElementById('quizOptionsContainer');
    DOM.quizExplanationBox = document.getElementById('quizExplanationBox');
    DOM.quizVerdictBadge = document.getElementById('quizVerdictBadge');
    DOM.btnReadExplanationAudio = document.getElementById('btnReadExplanationAudio');
    DOM.quizExplanationText = document.getElementById('quizExplanationText');
    DOM.btnNextQuestion = document.getElementById('btnNextQuestion');
    DOM.quizFinishedCard = document.getElementById('quizFinishedCard');
    DOM.quizFinishedStars = document.getElementById('quizFinishedStars');
    DOM.quizFinalScoreNum = document.getElementById('quizFinalScoreNum');
    DOM.quizFinalVerdict = document.getElementById('quizFinalVerdict');
    DOM.quizFinalMsg = document.getElementById('quizFinalMsg');
    DOM.btnRetakeQuizFinished = document.getElementById('btnRetakeQuizFinished');

    DOM.headerGradeBadge = document.getElementById('headerGradeBadge');

    // Settings Modal
    DOM.settingsModal = document.getElementById('settingsModal');
    DOM.btnCloseSettingsModal = document.getElementById('btnCloseSettingsModal');
    DOM.settingsApiKeysTextarea = document.getElementById('settingsApiKeysTextarea');
    DOM.settingsKeyCountBadge = document.getElementById('settingsKeyCountBadge');
    DOM.settingsModelSelect = document.getElementById('settingsModelSelect');
    DOM.settingsVoiceSelect = document.getElementById('settingsVoiceSelect');
    DOM.settingsVoiceSpeedVal = document.getElementById('settingsVoiceSpeedVal');
    DOM.btnTestVoiceSpeaker = document.getElementById('btnTestVoiceSpeaker');
    DOM.settingsVoiceSpeedSlider = document.getElementById('settingsVoiceSpeedSlider');
    DOM.settingsCurrentSyllabusBadge = document.getElementById('settingsCurrentSyllabusBadge');
    DOM.btnTriggerUploadSyllabusJson = document.getElementById('btnTriggerUploadSyllabusJson');
    DOM.nativeSyllabusFileInput = document.getElementById('nativeSyllabusFileInput');
    DOM.btnDownloadSyllabusTemplate = document.getElementById('btnDownloadSyllabusTemplate');
    DOM.btnTogglePasteSyllabus = document.getElementById('btnTogglePasteSyllabus');
    DOM.btnResetSyllabusToDefault = document.getElementById('btnResetSyllabusToDefault');
    DOM.settingsPasteJsonContainer = document.getElementById('settingsPasteJsonContainer');
    DOM.settingsSyllabusJsonTextarea = document.getElementById('settingsSyllabusJsonTextarea');
    DOM.btnApplyPastedSyllabus = document.getElementById('btnApplyPastedSyllabus');
    DOM.btnTestAllKeysModal = document.getElementById('btnTestAllKeysModal');
    DOM.settingsKeyPoolTbody = document.getElementById('settingsKeyPoolTbody');
    DOM.settingsStorageUsageText = document.getElementById('settingsStorageUsageText');
    DOM.btnDeleteAllDataModal = document.getElementById('btnDeleteAllDataModal');
    DOM.btnSaveSettingsModal = document.getElementById('btnSaveSettingsModal');

    // Upload Modal
    DOM.uploadModal = document.getElementById('uploadModal');
    DOM.btnCloseUploadModal = document.getElementById('btnCloseUploadModal');
    DOM.modalUploadSubjectSelect = document.getElementById('modalUploadSubjectSelect');
    DOM.modalUploadChapterNo = document.getElementById('modalUploadChapterNo');
    DOM.modalUploadChapterTitle = document.getElementById('modalUploadChapterTitle');
    DOM.btnTabUploadDevice = document.getElementById('btnTabUploadDevice');
    DOM.btnTabUploadDrive = document.getElementById('btnTabUploadDrive');
    DOM.uploadDeviceSection = document.getElementById('uploadDeviceSection');
    DOM.nativeFileInput = document.getElementById('nativeFileInput');
    DOM.uploadDriveSection = document.getElementById('uploadDriveSection');
    DOM.modalDriveLinkInput = document.getElementById('modalDriveLinkInput');
    DOM.modalDriveParsedFeedback = document.getElementById('modalDriveParsedFeedback');
    DOM.btnFetchDrivePdf = document.getElementById('btnFetchDrivePdf');
    DOM.modalUploadProgressBox = document.getElementById('modalUploadProgressBox');
    DOM.modalUploadProgressMsg = document.getElementById('modalUploadProgressMsg');
    DOM.modalUploadProgressBar = document.getElementById('modalUploadProgressBar');

    // Toast Container
    DOM.toastContainer = document.getElementById('toastContainer');
  }

  // ============================================================
  // TOAST NOTIFICATION UTILITY
  // ============================================================
  function showToast(message, type = 'info', duration = 3500) {
    if (!DOM.toastContainer) return;

    const toast = document.createElement('div');
    const colors = {
      success: 'bg-emerald-600 text-white shadow-emerald-500/20 border-emerald-500',
      error: 'bg-rose-600 text-white shadow-rose-500/20 border-rose-500',
      warning: 'bg-amber-600 text-white shadow-amber-500/20 border-amber-500',
      info: 'bg-slate-900 text-white shadow-slate-900/20 border-slate-700'
    };

    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };

    toast.className = `flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold shadow-lg border transition-all duration-300 transform translate-y-4 opacity-0 pointer-events-auto ${colors[type] || colors.info}`;
    toast.innerHTML = `
      <span class="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">${icons[type] || '•'}</span>
      <span class="flex-1">${escapeHtml(message)}</span>
    `;

    DOM.toastContainer.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-4', 'opacity-0');
    });

    // Animate out
    setTimeout(() => {
      toast.classList.add('translate-y-4', 'opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Render AI-generated SVG inside a sandboxed iframe so scripts/event handlers can never execute.
   */
  function createSafeSvgFrame(svgMarkup, heightPx = 280) {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', '');
    iframe.setAttribute('title', 'Lesson Diagram');
    iframe.className = 'w-full border-0 rounded-xl bg-white';
    iframe.style.height = `${heightPx}px`;
    iframe.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:4px;width:100%;height:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;overflow:hidden;background:transparent;}svg{max-width:100%;max-height:100%;width:auto;height:auto;display:block;}</style></head><body>${svgMarkup}</body></html>`;
    return iframe;
  }

  // ============================================================
  // INITIALIZATION & STARTUP
  // ============================================================
  async function initApp() {
    initDOMElements();
    setupEventListeners();
    updateKeyBadge();

    try {
      // 1. Load syllabus and chapters from Storage Engine
      await loadSyllabusAndChapters();

      // 2. Render Subject Filter Pills
      renderSubjectFilterPills();

      // 3. Render Chapters List
      renderChaptersList();

      // 4. Restore or Pick Initial Active Chapter
      const savedActiveId = localStorage.getItem('vidyarthi_active_chapter_id');
      let targetChapter = null;
      if (savedActiveId) {
        targetChapter = state.allChapters.find(c => c.id === savedActiveId);
      }
      if (!targetChapter && state.allChapters.length > 0) {
        targetChapter = state.allChapters[0];
      }

      if (targetChapter) {
        await setActiveChapter(targetChapter, false);
      }

      // Initialize icons
      refreshIcons();

    } catch (err) {
      console.error('[App] Initialization error:', err);
      showToast('Welcome to Vidyarthi AI! Please check your settings.', 'info');
    }
  }

  // ============================================================
  // CHAPTER DATA LOADING & MANAGEMENT
  // ============================================================
  async function loadSyllabusAndChapters() {
    if (!window.VidyarthiStorage) return;

    // Load manifest (custom from localStorage or default)
    state.syllabusData = await window.VidyarthiStorage.loadSyllabusManifest();

    // Get all chapters (preloaded + custom uploaded in IndexedDB)
    state.allChapters = await window.VidyarthiStorage.getAllChapters();

    updateHeaderGradeBadge();
    updateChapterCountDisplay();
  }

  function updateHeaderGradeBadge() {
    if (!DOM.headerGradeBadge) return;
    const grade = state.syllabusData?.grade || 5;
    const board = state.syllabusData?.board || 'CBSE';
    DOM.headerGradeBadge.textContent = `Class ${grade} ${board}`;
  }

  function updateChapterCountDisplay() {
    if (!DOM.tab1ChapterCount) return;
    const filtered = getFilteredChapters();
    DOM.tab1ChapterCount.textContent = `${filtered.length} Chapter${filtered.length === 1 ? '' : 's'}`;
  }

  function getFilteredChapters() {
    return state.allChapters.filter(c => {
      // Subject filter
      if (state.currentSubjectFilter !== 'all' && c.subject !== state.currentSubjectFilter) {
        return false;
      }
      // Search query filter
      if (state.searchQuery.trim()) {
        const q = state.searchQuery.trim().toLowerCase();
        const titleMatch = (c.title || '').toLowerCase().includes(q);
        const subjectMatch = (c.subjectName || c.subject || '').toLowerCase().includes(q);
        const bookMatch = (c.book || '').toLowerCase().includes(q);
        const descMatch = (c.description || '').toLowerCase().includes(q);
        const topicsMatch = Array.isArray(c.topics) && c.topics.some(t => String(t).toLowerCase().includes(q));
        return titleMatch || subjectMatch || bookMatch || descMatch || topicsMatch;
      }
      return true;
    });
  }

  // ============================================================
  // TAB NAVIGATION CONTROLLER
  // ============================================================
  function switchTab(tabId) {
    state.activeTab = tabId;

    // Update Tab Buttons UI
    DOM.tabButtons.forEach(btn => {
      const isTarget = btn.getAttribute('data-tab') === tabId;
      if (isTarget) {
        btn.className = 'nav-tab active flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap bg-brand-600 text-white shadow-sm';
      } else {
        btn.className = 'nav-tab flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap bg-slate-100 text-slate-600 hover:bg-slate-200';
      }
    });

    // Update Tab Panes Visibility
    DOM.tabPanes.forEach(pane => {
      if (pane.id === tabId) {
        pane.classList.remove('hidden');
        pane.classList.add('block');
      } else {
        pane.classList.add('hidden');
        pane.classList.remove('block');
      }
    });

    // Stop ongoing speech when switching away from narrator
    if (tabId !== 'tab-learn' && window.VidyarthiVoice && window.VidyarthiVoice.isSpeaking) {
      window.VidyarthiVoice.stop();
      updateNarrationUI(false);
    }
    if (tabId !== 'tab-learn') {
      state.isAutoNarrating = false;
      if (DOM.pauseResumeLabel) DOM.pauseResumeLabel.textContent = 'Pause';
    }

    // Trigger tab-specific initialization
    if (tabId === 'tab-learn') {
      onEnterLearnTab();
    } else if (tabId === 'tab-ask') {
      onEnterAskTab();
    } else if (tabId === 'tab-test') {
      onEnterTestTab();
    }

    refreshIcons();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getPageSelectionOptions() {
    return {
      mode: state.pageScope.mode || 'full',
      currentPageIndex: state.currentPageIndex || 0,
      rangeStart: state.pageScope.rangeStart || 1,
      rangeEnd: state.pageScope.rangeEnd || 8,
      maxPages: 8
    };
  }

  function getLessonCacheKey(chapterId) {
    if (!state.activeChapterPages || state.activeChapterPages.length === 0) {
      return `${chapterId}::topics`;
    }
    const mode = state.pageScope.mode || 'full';
    if (mode === 'current') {
      return `${chapterId}::p${(state.currentPageIndex || 0) + 1}`;
    }
    if (mode === 'range') {
      return `${chapterId}::r${state.pageScope.rangeStart || 1}-${state.pageScope.rangeEnd || 8}`;
    }
    return `${chapterId}::full`;
  }

  function getAskPageSelectionOptions() {
    return {
      mode: state.askPageScopeMode || 'current',
      currentPageIndex: state.currentPageIndex || 0,
      rangeStart: state.pageScope.rangeStart || 1,
      rangeEnd: state.pageScope.rangeEnd || 8,
      maxPages: 8
    };
  }

  function updateGroundingBanners() {
    const hasPages = (state.activeChapterPages && state.activeChapterPages.length > 0);
    [DOM.learnTopicsOnlyBanner, DOM.askTopicsOnlyBanner, DOM.quizTopicsOnlyBanner].forEach(el => {
      if (el) el.classList.toggle('hidden', hasPages);
    });
    if (DOM.learnPageScopeSelect) DOM.learnPageScopeSelect.disabled = !hasPages;
    if (DOM.askPageScopeSelect) DOM.askPageScopeSelect.disabled = !hasPages;
    if (DOM.learnPageRangeInputs) {
      const showLearnRange = hasPages && state.pageScope.mode === 'range';
      DOM.learnPageRangeInputs.classList.toggle('hidden', !showLearnRange);
      DOM.learnPageRangeInputs.classList.toggle('flex', showLearnRange);
    }
    if (DOM.askPageRangeInputs) {
      const showAskRange = hasPages && state.askPageScopeMode === 'range';
      DOM.askPageRangeInputs.classList.toggle('hidden', !showAskRange);
      DOM.askPageRangeInputs.classList.toggle('flex', showAskRange);
    }
  }

  function syncPageRangeInputs(start, end) {
    state.pageScope.rangeStart = Math.max(1, parseInt(start, 10) || 1);
    state.pageScope.rangeEnd = Math.max(state.pageScope.rangeStart, parseInt(end, 10) || 8);
    if (DOM.learnRangeStart) DOM.learnRangeStart.value = state.pageScope.rangeStart;
    if (DOM.learnRangeEnd) DOM.learnRangeEnd.value = state.pageScope.rangeEnd;
    if (DOM.askRangeStart) DOM.askRangeStart.value = state.pageScope.rangeStart;
    if (DOM.askRangeEnd) DOM.askRangeEnd.value = state.pageScope.rangeEnd;
  }

  function syncPageScopeControls(mode) {
    state.pageScope.mode = mode || 'full';
    if (DOM.learnPageScopeSelect) DOM.learnPageScopeSelect.value = state.pageScope.mode;
    if (DOM.askPageScopeSelect) DOM.askPageScopeSelect.value = state.pageScope.mode;
    state.lessonData = null;
    updateGroundingBanners();
    if (state.activeTab === 'tab-learn' && state.activeChapter) {
      onEnterLearnTab();
    }
  }

  function renderChatWelcomeMessage() {
    if (!DOM.chatMessagesContainer) return;
    const hasPages = state.activeChapterPages && state.activeChapterPages.length > 0;
    const msg = hasPages
      ? 'I have inspected your active textbook pages. What doubt do you have? You can tap the big microphone below and speak naturally, or type your question!'
      : 'No PDF is uploaded for this chapter yet, so I am ready to help using the CBSE syllabus topics! Upload a PDF in Tab 1 anytime for page-grounded vision.';
    DOM.chatMessagesContainer.innerHTML = `
      <div class="flex gap-3 items-start max-w-2xl">
        <div class="w-9 h-9 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
          AI
        </div>
        <div class="bg-white rounded-2xl rounded-tl-sm p-4 shadow-sm border border-slate-200 space-y-2 text-sm text-slate-700">
          <p class="font-semibold text-slate-800">Hello! I am your Class 5 CBSE AI Tutor.</p>
          <p>${escapeHtml(msg)}</p>
        </div>
      </div>
    `;
  }

  // ============================================================
  // ACTIVE CHAPTER SELECTION & BOOK VIEWER
  // ============================================================
  async function setActiveChapter(chapter, shouldSwitchTab = false) {
    if (!chapter) return;

    state.activeChapter = chapter;
    localStorage.setItem('vidyarthi_active_chapter_id', chapter.id);

    // Reset in-memory view state for newly selected chapter
    state.lessonData = null;
    state.quizQuestions = [];
    state.chatHistory = [];
    state.currentSlideIndex = 0;
    state.currentPageIndex = 0;
    state.pageZoomLevel = 1.0;
    state.pageRotationDegrees = 0;

    // 1. Fetch Real Uploaded Pages from IndexedDB (empty array if syllabus-only)
    if (window.VidyarthiStorage) {
      state.activeChapterPages = await window.VidyarthiStorage.getPagesForChapter(chapter.id);
    } else {
      state.activeChapterPages = [];
    }

    // 2. Update Header Pill
    const subjectInfo = getSubjectMeta(chapter.subject);
    if (DOM.headerActiveChapterPill) {
      DOM.headerActiveChapterPill.classList.remove('hidden');
      DOM.headerChapterIcon.textContent = subjectInfo.icon || '📖';
      DOM.headerChapterTitle.textContent = `${chapter.subjectName || subjectInfo.name}: Ch ${chapter.chapterNumber || ''} - ${chapter.title}`;
      DOM.headerChapterPagesBadge.textContent = state.activeChapterPages.length > 0
        ? `${state.activeChapterPages.length} Pages`
        : 'Topics Only';
    }

    // 3. Update Tab 1 Viewer & Grounding Banners
    renderEmbeddedViewer();
    updateGroundingBanners();

    // 4. Restore per-chapter Ask Teacher chat history from IndexedDB
    renderChatWelcomeMessage();
    if (window.VidyarthiStorage) {
      const savedChat = await window.VidyarthiStorage.getCachedChat(chapter.id);
      if (Array.isArray(savedChat) && savedChat.length > 0) {
        state.chatHistory = savedChat;
        savedChat.forEach(entry => {
          if (entry.role === 'student') {
            appendChatMessage('student', entry.text);
          } else if (entry.role === 'teacher' && entry.response) {
            appendTeacherResponse(entry.response);
          }
        });
      }
    }

    // 5. Update Tab 2 Learn Mode Header
    if (DOM.learnModeChapterTitle) {
      DOM.learnModeChapterTitle.textContent = `${chapter.title}`;
    }

    // 6. Update Tab 3 Ask Teacher Header
    if (DOM.askChapterBadge) {
      DOM.askChapterBadge.textContent = `${chapter.subjectName || chapter.subject} • Ch ${chapter.chapterNumber || 1}: ${chapter.title}`;
    }

    // 7. Update Tab 4 Mock Test Header
    if (DOM.quizTitleBar) {
      DOM.quizTitleBar.textContent = `Mock Test: ${chapter.title}`;
    }

    // Update active highlight in Chapter List
    renderChaptersList();

    if (shouldSwitchTab) {
      showToast(`Selected "${chapter.title}"`, 'success');
    }
  }

  function getSubjectMeta(subjectId) {
    // If syllabus has this subject, use its details
    if (state.syllabusData && Array.isArray(state.syllabusData.subjects)) {
      const match = state.syllabusData.subjects.find(s => s.id === subjectId);
      if (match) {
        return {
          name: match.name,
          book: match.book || `${match.name} Textbook`,
          icon: match.icon || '📖',
          color: match.color || 'from-indigo-600 to-brand-600'
        };
      }
    }

    const map = {
      maths: { name: 'Mathematics', book: 'Maths Mela', icon: '📐', color: 'from-blue-600 to-indigo-600' },
      evs: { name: 'TWAU (EVS)', book: 'The World Around Us', icon: '🌿', color: 'from-emerald-600 to-teal-600' },
      social: { name: 'Social Science', book: 'Our Earth & Society', icon: '🌍', color: 'from-amber-600 to-orange-600' },
      english: { name: 'English', book: 'Marigold', icon: '📖', color: 'from-purple-600 to-violet-600' },
      hindi: { name: 'Hindi', book: 'Rimjhim / Veena', icon: '🇮🇳', color: 'from-rose-600 to-pink-600' },
      marathi: { name: 'Marathi', book: 'Sulabhbharati', icon: '🚩', color: 'from-orange-600 to-amber-600' },
      sanskrit: { name: 'Sanskrit', book: 'Deepakam', icon: '🪔', color: 'from-yellow-600 to-amber-600' },
      it: { name: 'Computer Studies', book: 'Cyber Beans', icon: '💻', color: 'from-cyan-600 to-blue-600' }
    };
    return map[subjectId] || { name: subjectId || 'Class 5', book: 'CBSE', icon: '📚', color: 'from-slate-600 to-slate-800' };
  }

  // ============================================================
  // TAB 1: RENDER CHAPTERS & SUBJECT FILTER PILLS
  // ============================================================
  function renderSubjectFilterPills() {
    if (!DOM.subjectPillsList) return;

    const subjects = [{ id: 'all', name: 'All Subjects', icon: '🌟' }];

    if (state.syllabusData && Array.isArray(state.syllabusData.subjects)) {
      state.syllabusData.subjects.forEach(s => {
        subjects.push({
          id: s.id,
          name: s.name,
          icon: s.icon || '📖'
        });
      });
    }

    DOM.subjectPillsList.innerHTML = subjects.map(s => {
      const isActive = state.currentSubjectFilter === s.id;
      return `
        <button class="subject-filter-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
          isActive 
            ? 'bg-brand-600 text-white shadow-xs' 
            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }" data-subject="${s.id}">
          <span>${s.icon}</span>
          <span>${escapeHtml(s.name)}</span>
        </button>
      `;
    }).join('');

    DOM.subjectPillsList.querySelectorAll('.subject-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.currentSubjectFilter = btn.getAttribute('data-subject');
        renderSubjectFilterPills();
        renderChaptersList();
        updateChapterCountDisplay();
      });
    });
  }

  function renderChaptersList() {
    if (!DOM.chaptersListContainer) return;

    const filtered = getFilteredChapters();

    if (filtered.length === 0) {
      DOM.chaptersListContainer.innerHTML = `
        <div class="text-center p-8 bg-white rounded-2xl border border-slate-200 space-y-2">
          <span class="text-3xl">🔍</span>
          <p class="text-xs font-bold text-slate-700">No chapters found</p>
          <p class="text-[11px] text-slate-400">Try adjusting your search query or subject filter.</p>
        </div>
      `;
      return;
    }

    DOM.chaptersListContainer.innerHTML = filtered.map(ch => {
      const isSelected = state.activeChapter && state.activeChapter.id === ch.id;
      const sub = getSubjectMeta(ch.subject);
      const isCustom = ch.source === 'uploaded' || ch.source === 'gdrive';
      
      return `
        <div class="chapter-card cursor-pointer p-3.5 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 ${
          isSelected
            ? 'bg-brand-50/80 border-brand-500 shadow-sm ring-1 ring-brand-500/30'
            : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300'
        }" data-chapter-id="${ch.id}">
          
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${
              isSelected ? 'bg-brand-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700'
            }">
              ${sub.icon || '📖'}
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${escapeHtml(sub.name)}</span>
                ${isCustom || (ch.pageCount || 0) > 0
                  ? '<span class="text-[9px] font-bold bg-indigo-100 text-indigo-700 px-1.5 py-0.2 rounded-full">PDF Ready</span>'
                  : '<span class="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-full">Upload PDF for Page-Grounded Vision</span>'}
              </div>
              <h5 class="font-display text-xs sm:text-sm font-bold text-slate-800 truncate">${escapeHtml(ch.title)}</h5>
              <p class="text-[11px] text-slate-400 font-medium">Chapter ${ch.chapterNumber || 1} • ${(ch.pageCount || 0) > 0 ? `${ch.pageCount} Scanned Pages` : 'Syllabus Topics Only'}</p>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            ${isCustom ? `
              <button class="btn-delete-chapter p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" title="Delete custom chapter" data-chapter-id="${ch.id}">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            ` : ''}
            ${isSelected 
              ? '<span class="text-[10px] font-extrabold text-brand-700 bg-brand-100 px-2 py-0.5 rounded-full">ACTIVE</span>' 
              : '<span class="text-xs text-slate-300 group-hover:text-slate-500">▶</span>'}
          </div>

        </div>
      `;
    }).join('');

    // Attach click events
    DOM.chaptersListContainer.querySelectorAll('.chapter-card').forEach(card => {
      card.addEventListener('click', async (e) => {
        if (e.target.closest('.btn-delete-chapter')) return;
        const id = card.getAttribute('data-chapter-id');
        const chapter = state.allChapters.find(c => c.id === id);
        if (chapter) {
          await setActiveChapter(chapter, true);
        }
      });
    });

    // Attach delete events for custom uploaded chapters
    DOM.chaptersListContainer.querySelectorAll('.btn-delete-chapter').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-chapter-id');
        const chapter = state.allChapters.find(c => c.id === id);
        if (!chapter) return;

        if (confirm(`Delete custom chapter "${chapter.title}"? You can re-upload it anytime!`)) {
          if (window.VidyarthiStorage) {
            await window.VidyarthiStorage.deleteChapter(id);
            showToast(`Deleted chapter "${chapter.title}"`, 'info');
            await loadSyllabusAndChapters();
            if (state.activeChapter && state.activeChapter.id === id) {
              const fallback = state.allChapters[0] || null;
              if (fallback) {
                await setActiveChapter(fallback, false);
              }
            } else {
              renderChaptersList();
            }
            refreshIcons();
          }
        }
      });
    });
    refreshIcons();
  }

  // ============================================================
  // TAB 1: EMBEDDED BOOK VIEWER CONTROLS
  // ============================================================
  function renderEmbeddedViewer() {
    if (!state.activeChapter) {
      if (DOM.viewerEmptyState) DOM.viewerEmptyState.style.display = 'block';
      if (DOM.viewerMainPageImg) DOM.viewerMainPageImg.style.display = 'none';
      return;
    }

    const pages = state.activeChapterPages || [];
    const totalPages = pages.length;

    // Header info
    if (DOM.viewerActiveChapterTitle) DOM.viewerActiveChapterTitle.textContent = state.activeChapter.title;
    if (DOM.viewerActiveSubjectBadge) DOM.viewerActiveSubjectBadge.textContent = state.activeChapter.subjectName || state.activeChapter.subject;
    if (DOM.viewerPageStatusText) {
      DOM.viewerPageStatusText.textContent = totalPages > 0
        ? `Page ${state.currentPageIndex + 1} of ${totalPages} • Multimodal High-DPI Canvas`
        : 'No PDF uploaded • Syllabus Topics Only';
    }
    if (DOM.viewerBottomPageCounter) {
      DOM.viewerBottomPageCounter.textContent = totalPages > 0
        ? `Page ${state.currentPageIndex + 1} of ${totalPages}`
        : '0 Pages';
    }

    // Prev / Next button states
    if (DOM.btnViewerPrevPage) DOM.btnViewerPrevPage.disabled = state.currentPageIndex <= 0;
    if (DOM.btnViewerNextPage) DOM.btnViewerNextPage.disabled = state.currentPageIndex >= totalPages - 1;

    // Render Thumbnails Strip
    if (DOM.viewerThumbnailsStrip) {
      DOM.viewerThumbnailsStrip.innerHTML = pages.map((p, idx) => {
        const isCurrent = idx === state.currentPageIndex;
        return `
          <div class="viewer-thumbnail cursor-pointer p-1 rounded-xl border transition ${
            isCurrent ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20' : 'border-slate-200 hover:border-slate-300 bg-white'
          }" data-page-index="${idx}">
            <img src="${p.imageBase64}" alt="Page ${idx + 1}" class="w-full h-16 object-cover rounded-lg bg-white" />
            <span class="block text-[10px] text-center font-bold mt-1 text-slate-600">p. ${idx + 1}</span>
          </div>
        `;
      }).join('');

      DOM.viewerThumbnailsStrip.querySelectorAll('.viewer-thumbnail').forEach(th => {
        th.addEventListener('click', () => {
          state.currentPageIndex = parseInt(th.getAttribute('data-page-index'), 10) || 0;
          updateViewerPageDisplay();
        });
      });
    }

    updateViewerPageDisplay();
  }

  function updateViewerPageDisplay() {
    const pages = state.activeChapterPages || [];
    if (pages.length === 0) {
      if (DOM.viewerEmptyState) DOM.viewerEmptyState.style.display = 'block';
      if (DOM.viewerMainPageImg) DOM.viewerMainPageImg.style.display = 'none';
      return;
    }

    const curPage = pages[state.currentPageIndex] || pages[0];
    if (DOM.viewerEmptyState) DOM.viewerEmptyState.style.display = 'none';
    if (DOM.viewerMainPageImg) {
      DOM.viewerMainPageImg.style.display = 'block';
      DOM.viewerMainPageImg.src = curPage.imageBase64;
      applyPageTransform();
    }

    // Update bottom label and buttons
    if (DOM.viewerBottomPageCounter) {
      DOM.viewerBottomPageCounter.textContent = `Page ${state.currentPageIndex + 1} of ${pages.length}`;
    }
    if (DOM.viewerPageStatusText) {
      DOM.viewerPageStatusText.textContent = `Page ${state.currentPageIndex + 1} of ${pages.length} • Multimodal High-DPI Canvas`;
    }
    if (DOM.btnViewerPrevPage) DOM.btnViewerPrevPage.disabled = state.currentPageIndex <= 0;
    if (DOM.btnViewerNextPage) DOM.btnViewerNextPage.disabled = state.currentPageIndex >= pages.length - 1;

    // Highlight thumbnail
    if (DOM.viewerThumbnailsStrip) {
      DOM.viewerThumbnailsStrip.querySelectorAll('.viewer-thumbnail').forEach((th, idx) => {
        if (idx === state.currentPageIndex) {
          th.className = 'viewer-thumbnail cursor-pointer p-1 rounded-xl border border-brand-500 bg-brand-50 ring-2 ring-brand-500/20';
        } else {
          th.className = 'viewer-thumbnail cursor-pointer p-1 rounded-xl border border-slate-200 hover:border-slate-300 bg-white';
        }
      });
    }
  }

  function applyPageTransform() {
    if (!DOM.viewerMainPageImg) return;
    DOM.viewerMainPageImg.style.transform = `scale(${state.pageZoomLevel}) rotate(${state.pageRotationDegrees}deg)`;
    if (DOM.btnZoomReset) {
      DOM.btnZoomReset.textContent = `${Math.round(state.pageZoomLevel * 100)}%`;
    }
  }

  // ============================================================
  // TAB 2: LEARN MODE (6-SLIDE ILLUSTRATED LESSON & NARRATION)
  // ============================================================
  async function onEnterLearnTab() {
    if (!state.activeChapter) {
      showToast('Please select a chapter first from Tab 1!', 'warning');
      switchTab('tab-syllabus');
      return;
    }

    updateGroundingBanners();

    // If already loaded in memory, render current slide
    if (state.lessonData) {
      renderCurrentSlide();
      return;
    }

    // Check IndexedDB cache first to save API quota
    if (window.VidyarthiStorage) {
      const cacheKey = getLessonCacheKey(state.activeChapter.id);
      const cached = await window.VidyarthiStorage.getCachedLesson(cacheKey);
      if (cached && cached.lessonData && Array.isArray(cached.lessonData.slides) && cached.lessonData.slides.length > 0) {
        state.lessonData = cached.lessonData;
        state.currentSlideIndex = 0;
        renderCurrentSlide();
        showToast('Loaded saved lesson from cache!', 'info', 2000);
        return;
      }
    }

    // Generate 6 visual slides via Gemini Multimodal Brain
    await generateLesson(false);
  }

  async function generateLesson(forceRefresh = false) {
    if (!state.activeChapter) return;
    if (state.isLessonLoading) return;

    const cacheKey = getLessonCacheKey(state.activeChapter.id);
    if (!forceRefresh && window.VidyarthiStorage) {
      const cached = await window.VidyarthiStorage.getCachedLesson(cacheKey);
      if (cached && cached.lessonData && Array.isArray(cached.lessonData.slides) && cached.lessonData.slides.length > 0) {
        state.lessonData = cached.lessonData;
        state.currentSlideIndex = 0;
        renderCurrentSlide();
        return;
      }
    }

    state.isLessonLoading = true;
    showLessonLoadingState(true);

    try {
      if (!window.VidyarthiGemini) {
        throw new Error('Gemini Brain is not loaded.');
      }

      const lang = detectLanguageForSubject(state.activeChapter.subject);
      const pageOpts = getPageSelectionOptions();
      const lessonResult = await window.VidyarthiGemini.generateLessonSlides(
        state.activeChapter,
        state.activeChapterPages,
        lang,
        pageOpts
      );

      if (!lessonResult || !lessonResult.slides || lessonResult.slides.length === 0) {
        throw new Error('No slides received from Gemini.');
      }

      state.lessonData = lessonResult;
      state.currentSlideIndex = 0;

      if (window.VidyarthiStorage) {
        await window.VidyarthiStorage.saveCachedLesson(cacheKey, state.activeChapter.id, lessonResult);
      }

      renderCurrentSlide();
      showToast(
        state.activeChapterPages.length > 0
          ? 'Visual lesson ready! Tap Auto-Narrate to listen.'
          : 'Topic-grounded lesson ready! Upload a PDF in Tab 1 for page-grounded vision.',
        'success'
      );

    } catch (err) {
      console.error('[Lesson] Generation error:', err);
      showToast(`Lesson Error: ${err.message}`, 'error', 5000);
      renderLessonFallback();
    } finally {
      state.isLessonLoading = false;
      showLessonLoadingState(false);
    }
  }

  function detectLanguageForSubject(subject) {
    if (subject === 'hindi') return 'hi';
    if (subject === 'marathi') return 'mr';
    if (subject === 'sanskrit') return 'sa';
    return 'en';
  }

  function showLessonLoadingState(isLoading) {
    if (isLoading) {
      if (DOM.learnSlideTitle) DOM.learnSlideTitle.textContent = 'Inspecting Visual Pages...';
      if (DOM.learnSlideConceptSummary) DOM.learnSlideConceptSummary.textContent = 'Gemini 3.8 Flash is reading diagrams, tables, and workbook photos to create your 6 slides...';
      if (DOM.learnSvgContainer) {
        DOM.learnSvgContainer.innerHTML = `
          <div class="text-center p-8 space-y-3">
            <div class="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mx-auto"></div>
            <p class="text-xs font-bold text-slate-600">Generating Colorful Illustrations...</p>
          </div>
        `;
      }
    }
  }

  function renderCurrentSlide() {
    if (!state.lessonData || !state.lessonData.slides) return;
    const slides = state.lessonData.slides;
    const slide = slides[state.currentSlideIndex] || slides[0];

    // Stepper dots
    if (DOM.learnSlideDots) {
      DOM.learnSlideDots.innerHTML = slides.map((s, idx) => {
        const isCurrent = idx === state.currentSlideIndex;
        return `
          <button class="slide-dot-btn w-7 h-7 rounded-lg text-xs font-bold transition flex items-center justify-center ${
            isCurrent ? 'bg-brand-600 text-white shadow-xs ring-2 ring-brand-500/20' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
          }" data-slide-index="${idx}">
            ${idx + 1}
          </button>
        `;
      }).join('');

      DOM.learnSlideDots.querySelectorAll('.slide-dot-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          state.currentSlideIndex = parseInt(btn.getAttribute('data-slide-index'), 10) || 0;
          renderCurrentSlide();
        });
      });
    }

    if (DOM.learnSlideStepCounter) {
      DOM.learnSlideStepCounter.textContent = `Slide ${state.currentSlideIndex + 1} of ${slides.length}`;
    }

    // Render Inline SVG inside a sandboxed iframe to prevent XSS
    if (DOM.learnSvgContainer) {
      DOM.learnSvgContainer.innerHTML = '';
      if (slide.svg_illustration && slide.svg_illustration.includes('<svg')) {
        DOM.learnSvgContainer.appendChild(createSafeSvgFrame(slide.svg_illustration, 300));
      } else {
        DOM.learnSvgContainer.innerHTML = `
          <div class="w-64 h-48 rounded-2xl bg-gradient-to-tr from-brand-500 to-indigo-600 text-white flex flex-col items-center justify-center p-4 text-center">
            <span class="text-4xl mb-2">🌟</span>
            <p class="font-display font-bold text-sm">${escapeHtml(slide.slide_title || 'Visual Concept')}</p>
          </div>
        `;
      }
    }

    // Content
    if (DOM.learnSlideCategory) DOM.learnSlideCategory.textContent = slide.concept_focus || '🎯 Core Concept';
    if (DOM.learnSlideTitle) DOM.learnSlideTitle.textContent = slide.slide_title || `Slide ${state.currentSlideIndex + 1}`;
    if (DOM.learnSlideConceptSummary) DOM.learnSlideConceptSummary.textContent = slide.concept_focus || '';

    // Key points
    if (DOM.learnKeyPointsList) {
      const points = slide.key_points || [];
      DOM.learnKeyPointsList.innerHTML = points.map(pt => `
        <div class="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 font-medium">
          <span class="w-2 h-2 rounded-full bg-brand-500 mt-1.5 shrink-0"></span>
          <span>${escapeHtml(pt)}</span>
        </div>
      `).join('');
    }

    // Challenge Box
    if (DOM.learnChallengeBox && DOM.learnChallengeText) {
      if (slide.interactive_prompt) {
        DOM.learnChallengeBox.classList.remove('hidden');
        DOM.learnChallengeText.textContent = slide.interactive_prompt;
      } else {
        DOM.learnChallengeBox.classList.add('hidden');
      }
    }

    // Navigation buttons
    if (DOM.btnLearnPrevSlide) DOM.btnLearnPrevSlide.disabled = state.currentSlideIndex <= 0;
    if (DOM.btnLearnNextSlide) {
      DOM.btnLearnNextSlide.textContent = state.currentSlideIndex >= slides.length - 1 ? 'Finish Lesson 🎉' : 'Next Slide ▶';
    }

    // Reset speech narration text
    if (DOM.learnNarrationStatus) {
      DOM.learnNarrationStatus.textContent = 'Click "Auto-Narrate Lesson" to hear this slide.';
    }
    updateNarrationUI(false);
  }

  function renderLessonFallback() {
    if (!state.activeChapter) return;
    state.lessonData = {
      slides: [
        {
          slide_title: `Welcome to ${state.activeChapter.title}`,
          concept_focus: 'Overview & Essential Ideas',
          key_points: [
            `Chapter ${state.activeChapter.chapterNumber || 1} of ${state.activeChapter.subjectName || state.activeChapter.subject}.`,
            'Inspect the diagrams, examples, and exercises in the book viewer.',
            'Ask any doubt in Tab 3 or test your knowledge with 10 MCQs in Tab 4!'
          ],
          svg_illustration: `<svg viewBox='0 0 400 300' xmlns='http://www.w3.org/2000/svg'><rect width='400' height='300' rx='20' fill='#4F46E5'/><text x='200' y='140' text-anchor='middle' fill='#FFFFFF' font-size='22' font-family='sans-serif' font-weight='bold'>${escapeHtml(state.activeChapter.title)}</text><text x='200' y='180' text-anchor='middle' fill='#C7D2FE' font-size='14' font-family='sans-serif'>CBSE Class 5 Interactive Lesson</text></svg>`,
          narration_script: `Welcome to our lesson on ${state.activeChapter.title}. Let's explore the key concepts together. You can tap next to continue or ask me any question!`,
          interactive_prompt: 'What did you find most interesting in this chapter?'
        }
      ]
    };
    renderCurrentSlide();
  }

  // ============================================================
  // TAB 2: SPEECH NARRATION CONTROLLER
  // ============================================================
  function playCurrentSlideNarration(autoAdvance = false) {
    if (!window.VidyarthiVoice) return;
    if (!state.lessonData || !state.lessonData.slides) return;

    const slides = state.lessonData.slides;
    const currentSlide = slides[state.currentSlideIndex];
    if (!currentSlide || !currentSlide.narration_script) return;

    const lang = detectLanguageForSubject(state.activeChapter.subject);
    if (DOM.pauseResumeLabel) DOM.pauseResumeLabel.textContent = 'Pause';

    window.VidyarthiVoice.speak(currentSlide.narration_script, lang, {
      onStart: () => {
        updateNarrationUI(true);
        if (DOM.learnNarrationStatus) {
          DOM.learnNarrationStatus.textContent = `Speaking: Slide ${state.currentSlideIndex + 1} of ${slides.length}...`;
        }
      },
      onEnd: () => {
        if (autoAdvance && state.isAutoNarrating && state.currentSlideIndex < slides.length - 1) {
          state.currentSlideIndex++;
          renderCurrentSlide();
          playCurrentSlideNarration(true);
          return;
        }
        state.isAutoNarrating = false;
        updateNarrationUI(false);
        if (DOM.pauseResumeLabel) DOM.pauseResumeLabel.textContent = 'Pause';
        if (DOM.learnNarrationStatus) {
          DOM.learnNarrationStatus.textContent = state.currentSlideIndex >= slides.length - 1
            ? 'All slides narrated! Ready for Ask Teacher or Mock Test.'
            : 'Narration complete. Tap Next Slide!';
        }
      },
      onError: (err) => {
        console.warn('[Narration] Error:', err);
        state.isAutoNarrating = false;
        updateNarrationUI(false);
        if (DOM.pauseResumeLabel) DOM.pauseResumeLabel.textContent = 'Pause';
      }
    });
  }

  function togglePauseResumeNarration() {
    if (!window.VidyarthiVoice) return;
    if (window.VidyarthiVoice.isPaused) {
      window.VidyarthiVoice.resume(() => {
        updateNarrationUI(true);
        if (DOM.pauseResumeLabel) DOM.pauseResumeLabel.textContent = 'Pause';
        if (DOM.learnNarrationStatus) {
          DOM.learnNarrationStatus.textContent = `Resumed: Slide ${state.currentSlideIndex + 1}...`;
        }
      });
    } else if (window.VidyarthiVoice.isSpeaking) {
      window.VidyarthiVoice.pause(() => {
        updateNarrationUI(false);
        if (DOM.pauseResumeLabel) DOM.pauseResumeLabel.textContent = 'Resume';
        if (DOM.learnNarrationStatus) {
          DOM.learnNarrationStatus.textContent = 'Narration paused. Tap Resume to continue.';
        }
      });
    }
  }

  function updateNarrationUI(isSpeaking) {
    if (!DOM.soundwaveBox) return;
    if (isSpeaking) {
      DOM.soundwaveBox.classList.remove('opacity-0');
      DOM.soundwaveBox.classList.add('opacity-100');
    } else {
      DOM.soundwaveBox.classList.add('opacity-0');
      DOM.soundwaveBox.classList.remove('opacity-100');
    }
  }

  // ============================================================
  // TAB 3: ASK TEACHER (VOICE & CHAT INTERACTION)
  // ============================================================
  function onEnterAskTab() {
    if (!state.activeChapter) {
      showToast('Please select a chapter first from Tab 1!', 'warning');
      switchTab('tab-syllabus');
      return;
    }
  }

  async function toggleMicRecording() {
    if (!window.VidyarthiVoice) return;

    if (state.isMicRecording) {
      // Stop recording
      await stopMicAndSubmit();
    } else {
      // Start recording
      await startMicRecording();
    }
  }

  function resetMicUI() {
    state.isMicRecording = false;
    if (DOM.btnMainMic) {
      DOM.btnMainMic.classList.remove('wave-pulse', 'from-rose-600', 'to-orange-500');
    }
    if (DOM.micLiveWaveBanner) {
      DOM.micLiveWaveBanner.classList.add('hidden');
    }
  }

  async function startMicRecording() {
    state.isMicRecording = true;

    if (DOM.btnMainMic) {
      DOM.btnMainMic.classList.add('wave-pulse', 'from-rose-600', 'to-orange-500');
    }
    if (DOM.micLiveWaveBanner) {
      DOM.micLiveWaveBanner.classList.remove('hidden');
    }

    try {
      const chapterLang = state.activeChapter ? detectLanguageForSubject(state.activeChapter.subject) : 'en';
      await window.VidyarthiVoice.startRecording({
        lang: chapterLang,
        onTranscript: (liveText) => {
          if (DOM.askTeacherInput) {
            DOM.askTeacherInput.value = liveText;
          }
        },
        onProgress: (elapsedSec) => {
          if (DOM.micElapsedTimer) {
            const m = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
            const s = String(elapsedSec % 60).padStart(2, '0');
            DOM.micElapsedTimer.textContent = `${m}:${s}`;
          }
        },
        onError: (err) => {
          console.error('[App] Microphone error:', err);
        }
      });
    } catch (err) {
      resetMicUI();
      const isDenied = err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      showToast(
        isDenied
          ? 'Microphone access was denied. Please allow mic permission in your browser or type your question!'
          : `Could not start microphone: ${err?.message || 'Unknown error'}`,
        'error',
        5000
      );
    }
  }

  async function stopMicAndSubmit() {
    state.isMicRecording = false;

    if (DOM.btnMainMic) {
      DOM.btnMainMic.classList.remove('wave-pulse', 'from-rose-600', 'to-orange-500');
    }
    if (DOM.micLiveWaveBanner) {
      DOM.micLiveWaveBanner.classList.add('hidden');
    }

    const recorded = await window.VidyarthiVoice.stopRecording();
    const promptText = DOM.askTeacherInput.value.trim() || recorded?.transcript || '';

    if (promptText || recorded?.blob) {
      await submitStudentQuestion(promptText, recorded?.blob);
    }
  }

  async function submitStudentQuestion(textPrompt, audioBlob = null) {
    if (!textPrompt && !audioBlob) return;
    if (state.isTeacherThinking) return;

    state.isTeacherThinking = true;
    const displayText = textPrompt || '🎤 Spoken Question (Audio)';

    // Append student bubble
    const studentBubble = appendChatMessage('student', displayText);
    if (DOM.askTeacherInput) DOM.askTeacherInput.value = '';

    // Append loading bubble
    const loadingId = 'ai-loading-' + Date.now();
    appendLoadingMessage(loadingId);

    try {
      if (!window.VidyarthiGemini) {
        throw new Error('Gemini Brain is not loaded.');
      }

      const answer = await window.VidyarthiGemini.askTeacher(
        state.activeChapter,
        state.activeChapterPages,
        textPrompt,
        audioBlob,
        getAskPageSelectionOptions(),
        state.chatHistory,
        state.askFastMode
      );

      // Update student bubble with transcribed speech if an audio clip was sent
      const transcript = (answer.student_question_transcript || '').trim();
      const finalStudentText = transcript || displayText;
      if (studentBubble && transcript && audioBlob) {
        const msgTextEl = studentBubble.querySelector('.student-msg-text');
        if (msgTextEl) {
          msgTextEl.textContent = `🎤 "${transcript}"`;
        }
      }

      // Remove loading bubble
      removeLoadingMessage(loadingId);

      // Render structured teacher answer
      appendTeacherResponse(answer);

      // Persist per-chapter chat history in IndexedDB
      if (state.activeChapter) {
        state.chatHistory.push(
          { role: 'student', text: audioBlob ? `🎤 "${finalStudentText}"` : displayText, timestamp: Date.now() },
          { role: 'teacher', response: answer, timestamp: Date.now() }
        );
        if (window.VidyarthiStorage) {
          await window.VidyarthiStorage.saveCachedChat(state.activeChapter.id, state.chatHistory);
        }
      }

      // Auto-narrate teacher explanation
      if (answer.teacher_narration && window.VidyarthiVoice) {
        const lang = detectLanguageForSubject(state.activeChapter.subject);
        window.VidyarthiVoice.speak(answer.teacher_narration, lang);
      }

    } catch (err) {
      console.error('[AskTeacher] Error:', err);
      removeLoadingMessage(loadingId);
      appendChatMessage('teacher', `I encountered an issue answering: ${err.message}. Please verify your API Key in Settings.`);
    } finally {
      state.isTeacherThinking = false;
    }
  }

  function appendChatMessage(sender, text) {
    if (!DOM.chatMessagesContainer) return null;

    const div = document.createElement('div');
    if (sender === 'student') {
      div.className = 'flex gap-3 items-start justify-end';
      div.innerHTML = `
        <div class="student-msg-text bg-brand-600 text-white rounded-2xl rounded-tr-sm p-3.5 shadow-xs max-w-lg text-xs sm:text-sm font-medium">
          ${escapeHtml(text)}
        </div>
        <div class="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
          You
        </div>
      `;
    } else {
      div.className = 'flex gap-3 items-start max-w-2xl';
      div.innerHTML = `
        <div class="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
          AI
        </div>
        <div class="bg-white rounded-2xl rounded-tl-sm p-4 shadow-sm border border-slate-200 text-xs sm:text-sm text-slate-700 space-y-2">
          ${escapeHtml(text)}
        </div>
      `;
    }

    DOM.chatMessagesContainer.appendChild(div);
    DOM.chatMessagesContainer.scrollTop = DOM.chatMessagesContainer.scrollHeight;
    return div;
  }

  function appendLoadingMessage(id) {
    if (!DOM.chatMessagesContainer) return;
    const div = document.createElement('div');
    div.id = id;
    div.className = 'flex gap-3 items-start max-w-md';
    div.innerHTML = `
      <div class="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
        AI
      </div>
      <div class="bg-white rounded-2xl rounded-tl-sm p-4 shadow-sm border border-slate-200 flex items-center gap-2 text-xs font-semibold text-slate-500">
        <span class="w-2 h-2 rounded-full bg-brand-600 animate-bounce"></span>
        <span class="w-2 h-2 rounded-full bg-brand-600 animate-bounce" style="animation-delay: 0.15s"></span>
        <span class="w-2 h-2 rounded-full bg-brand-600 animate-bounce" style="animation-delay: 0.3s"></span>
        <span>Looking through textbook pages...</span>
      </div>
    `;
    DOM.chatMessagesContainer.appendChild(div);
    DOM.chatMessagesContainer.scrollTop = DOM.chatMessagesContainer.scrollHeight;
  }

  function removeLoadingMessage(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function appendTeacherResponse(res) {
    if (!DOM.chatMessagesContainer) return;

    const div = document.createElement('div');
    div.className = 'flex gap-3 items-start max-w-2xl';

    const stepsHtml = (res.step_by_step_explanation || []).map(step => `
      <div class="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
        <span class="font-bold text-brand-600 shrink-0">✦</span>
        <span>${escapeHtml(step)}</span>
      </div>
    `).join('');

    const hasSvg = Boolean(res.svg_diagram && res.svg_diagram.includes('<svg'));
    const svgHtml = hasSvg
      ? `<div class="teacher-svg-slot p-2 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden flex justify-center"></div>`
      : '';

    const totalPages = state.activeChapterPages ? state.activeChapterPages.length : 0;
    const validRefs = (totalPages > 0 && Array.isArray(res.page_references))
      ? Array.from(new Set(res.page_references.map(n => parseInt(n, 10)).filter(n => n >= 1 && n <= totalPages)))
      : [];
    const pageRefsHtml = validRefs.length > 0 ? `
      <div class="flex flex-wrap items-center gap-1.5 pt-1">
        <span class="text-[11px] font-bold text-slate-500">📖 Textbook Refs:</span>
        ${validRefs.map(pNum => `
          <button type="button" class="btn-jump-page-ref px-2 py-0.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold transition" data-page-num="${pNum}">
            Page ${pNum}
          </button>
        `).join('')}
      </div>
    ` : '';

    const funFactHtml = res.fun_fact ? `
      <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2">
        <span class="text-base">💡</span>
        <span>${escapeHtml(res.fun_fact)}</span>
      </div>
    ` : '';

    div.innerHTML = `
      <div class="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs shrink-0 mt-1">
        AI
      </div>
      <div class="bg-white rounded-2xl rounded-tl-sm p-4 sm:p-5 shadow-sm border border-slate-200 space-y-3 flex-1">
        
        <div class="flex items-center justify-between pb-2 border-b border-slate-100">
          <span class="text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full">
            Teacher's Explanation
          </span>
          <button class="btn-read-teacher-voice inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700 transition">
            <i data-lucide="volume-2" class="w-3.5 h-3.5"></i>
            <span>Listen</span>
          </button>
        </div>

        <p class="font-bold text-slate-800 text-sm sm:text-base leading-snug">
          ${escapeHtml(res.direct_answer || '')}
        </p>

        ${svgHtml}

        <div class="space-y-1.5 pt-1">
          ${stepsHtml}
        </div>

        ${pageRefsHtml}

        ${funFactHtml}

      </div>
    `;

    if (hasSvg) {
      const svgSlot = div.querySelector('.teacher-svg-slot');
      if (svgSlot) {
        svgSlot.appendChild(createSafeSvgFrame(res.svg_diagram, 240));
      }
    }

    // Hook clickable page reference chips
    div.querySelectorAll('.btn-jump-page-ref').forEach(btn => {
      btn.addEventListener('click', () => {
        const pNum = parseInt(btn.getAttribute('data-page-num'), 10);
        if (pNum >= 1 && state.activeChapterPages && pNum <= state.activeChapterPages.length) {
          state.currentPageIndex = pNum - 1;
          switchTab('tab-syllabus');
          updateViewerPageDisplay();
          showToast(`Jumped to Page ${pNum}`, 'info', 2000);
        }
      });
    });

    // Hook listen button
    const btnListen = div.querySelector('.btn-read-teacher-voice');
    if (btnListen && res.teacher_narration) {
      btnListen.addEventListener('click', () => {
        const lang = detectLanguageForSubject(state.activeChapter.subject);
        window.VidyarthiVoice.speak(res.teacher_narration, lang);
      });
    }

    DOM.chatMessagesContainer.appendChild(div);
    DOM.chatMessagesContainer.scrollTop = DOM.chatMessagesContainer.scrollHeight;
    refreshIcons();
  }

  // ============================================================
  // TAB 4: MOCK TEST (10 VISUAL MCQS & GAMIFIED QUIZ)
  // ============================================================
  async function onEnterTestTab() {
    if (!state.activeChapter) {
      showToast('Please select a chapter first from Tab 1!', 'warning');
      switchTab('tab-syllabus');
      return;
    }

    updateGroundingBanners();

    // If quiz not loaded in memory, check IndexedDB cache first
    if (state.quizQuestions.length === 0) {
      if (window.VidyarthiStorage) {
        const cached = await window.VidyarthiStorage.getCachedQuiz(state.activeChapter.id);
        if (cached && Array.isArray(cached.questions) && cached.questions.length > 0) {
          state.quizQuestions = cached.questions;
          state.currentQuestionIndex = 0;
          state.quizScore = 0;
          state.quizStreak = 0;
          state.quizAnswered = false;
          if (DOM.quizActivePane) DOM.quizActivePane.classList.remove('hidden');
          if (DOM.quizFinishedCard) DOM.quizFinishedCard.classList.add('hidden');
          renderCurrentQuestion();
          showToast('Loaded saved Mock Test from cache!', 'info', 2000);
          return;
        }
      }
      await generateQuiz(false);
    }
  }

  function restartCachedQuiz() {
    if (!state.quizQuestions || state.quizQuestions.length === 0) {
      generateQuiz(false);
      return;
    }
    state.currentQuestionIndex = 0;
    state.quizScore = 0;
    state.quizStreak = 0;
    state.quizAnswered = false;
    if (DOM.quizActivePane) DOM.quizActivePane.classList.remove('hidden');
    if (DOM.quizFinishedCard) DOM.quizFinishedCard.classList.add('hidden');
    renderCurrentQuestion();
  }

  async function generateQuiz(forceRefresh = false) {
    if (!state.activeChapter) return;
    if (state.isQuizLoading) return;

    if (!forceRefresh && window.VidyarthiStorage) {
      const cached = await window.VidyarthiStorage.getCachedQuiz(state.activeChapter.id);
      if (cached && Array.isArray(cached.questions) && cached.questions.length > 0) {
        state.quizQuestions = cached.questions;
        restartCachedQuiz();
        return;
      }
    }

    state.isQuizLoading = true;
    showQuizLoadingState(true);

    try {
      if (!window.VidyarthiMockTest) {
        throw new Error('Mock Test engine is not loaded.');
      }

      const lang = detectLanguageForSubject(state.activeChapter.subject);
      const testResult = await window.VidyarthiMockTest.generateMockTest(
        state.activeChapter,
        state.activeChapterPages,
        lang,
        { mode: 'full', currentPageIndex: state.currentPageIndex || 0, maxPages: 8 }
      );

      const qs = testResult.questions || testResult;
      if (!Array.isArray(qs) || qs.length === 0) {
        throw new Error('No quiz questions received from Gemini.');
      }

      state.quizQuestions = qs;
      state.currentQuestionIndex = 0;
      state.quizScore = 0;

      if (window.VidyarthiStorage) {
        await window.VidyarthiStorage.saveCachedQuiz(state.activeChapter.id, qs);
      }
      state.quizStreak = 0;
      state.quizAnswered = false;

      renderCurrentQuestion();
      showToast('10 Mock Test Questions Ready! Good Luck!', 'success');

    } catch (err) {
      console.error('[MockTest] Generation error:', err);
      showToast(`Quiz Error: ${err.message}`, 'error', 5000);
      renderQuizFallback();
    } finally {
      state.isQuizLoading = false;
      showQuizLoadingState(false);
    }
  }

  function showQuizLoadingState(isLoading) {
    if (isLoading) {
      if (DOM.quizActivePane) DOM.quizActivePane.classList.remove('hidden');
      if (DOM.quizFinishedCard) DOM.quizFinishedCard.classList.add('hidden');
      if (DOM.quizQuestionHeading) DOM.quizQuestionHeading.textContent = 'Generating 10 Visual MCQs...';
      if (DOM.quizOptionsContainer) {
        DOM.quizOptionsContainer.innerHTML = `
          <div class="col-span-2 text-center p-8 space-y-3">
            <div class="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto"></div>
            <p class="text-xs font-bold text-slate-600">Inspecting textbook exercises and figures...</p>
          </div>
        `;
      }
    }
  }

  function renderCurrentQuestion() {
    if (!state.quizQuestions || state.quizQuestions.length === 0) return;

    if (DOM.quizActivePane) DOM.quizActivePane.classList.remove('hidden');
    if (DOM.quizFinishedCard) DOM.quizFinishedCard.classList.add('hidden');
    if (DOM.quizExplanationBox) DOM.quizExplanationBox.classList.add('hidden');

    state.quizAnswered = false;
    const q = state.quizQuestions[state.currentQuestionIndex];
    const total = state.quizQuestions.length;

    // Stat bar
    if (DOM.quizScoreDisplay) DOM.quizScoreDisplay.textContent = `Score: ${state.quizScore}/${total}`;
    if (DOM.quizStreakDisplay) DOM.quizStreakDisplay.textContent = `🔥 Streak: ${state.quizStreak}`;
    if (DOM.quizProgressBarLine) {
      const pct = Math.round(((state.currentQuestionIndex + 1) / total) * 100);
      DOM.quizProgressBarLine.style.width = `${pct}%`;
    }

    // Question labels
    if (DOM.quizQuestionTag) DOM.quizQuestionTag.textContent = `Question ${state.currentQuestionIndex + 1} of ${total}`;
    if (DOM.quizQuestionTopic) DOM.quizQuestionTopic.textContent = q.concept_tag || 'Concept Check';
    if (DOM.quizQuestionHeading) DOM.quizQuestionHeading.textContent = q.question || '';

    // Options Grid
    if (DOM.quizOptionsContainer) {
      const options = q.options || [];
      DOM.quizOptionsContainer.innerHTML = options.map((opt, idx) => `
        <button class="quiz-option-btn text-left p-4 rounded-xl border border-slate-200 hover:border-brand-500 bg-white hover:bg-brand-50/50 transition font-semibold text-xs sm:text-sm text-slate-800 flex items-center gap-3" data-option-index="${idx}">
          <span class="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600 shrink-0">
            ${['A', 'B', 'C', 'D'][idx] || idx + 1}
          </span>
          <span class="flex-1">${escapeHtml(opt)}</span>
        </button>
      `).join('');

      DOM.quizOptionsContainer.querySelectorAll('.quiz-option-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const selectedIdx = parseInt(btn.getAttribute('data-option-index'), 10);
          handleAnswerSelection(selectedIdx, q);
        });
      });
    }
  }

  function handleAnswerSelection(selectedIdx, question) {
    if (state.quizAnswered) return;
    state.quizAnswered = true;

    const isCorrect = selectedIdx === question.correct_index;
    const allButtons = DOM.quizOptionsContainer.querySelectorAll('.quiz-option-btn');

    allButtons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === question.correct_index) {
        btn.className = 'quiz-option-btn text-left p-4 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-emerald-900 font-bold text-xs sm:text-sm flex items-center gap-3';
      } else if (idx === selectedIdx && !isCorrect) {
        btn.className = 'quiz-option-btn text-left p-4 rounded-xl border-2 border-rose-500 bg-rose-50 text-rose-900 font-bold text-xs sm:text-sm flex items-center gap-3';
      } else {
        btn.className = 'quiz-option-btn text-left p-4 rounded-xl border border-slate-200 opacity-50 bg-white text-xs sm:text-sm flex items-center gap-3';
      }
    });

    if (isCorrect) {
      state.quizScore++;
      state.quizStreak++;
      if (window.VidyarthiMockTest) window.VidyarthiMockTest.playCorrectSound();
      if (DOM.quizVerdictBadge) DOM.quizVerdictBadge.textContent = '✅ Correct Answer! Great Job!';
      if (DOM.quizVerdictBadge) DOM.quizVerdictBadge.className = 'text-xs font-bold text-emerald-700';
    } else {
      state.quizStreak = 0;
      if (window.VidyarthiMockTest) window.VidyarthiMockTest.playWrongSound();
      if (DOM.quizVerdictBadge) DOM.quizVerdictBadge.textContent = '❌ Incorrect. Review below:';
      if (DOM.quizVerdictBadge) DOM.quizVerdictBadge.className = 'text-xs font-bold text-rose-700';
    }

    // Update stats in UI
    if (DOM.quizScoreDisplay) DOM.quizScoreDisplay.textContent = `Score: ${state.quizScore}/${state.quizQuestions.length}`;
    if (DOM.quizStreakDisplay) DOM.quizStreakDisplay.textContent = `🔥 Streak: ${state.quizStreak}`;

    // Show Explanation
    if (DOM.quizExplanationBox && DOM.quizExplanationText) {
      DOM.quizExplanationText.textContent = question.explanation || 'Review the chapter diagram to verify this concept.';
      DOM.quizExplanationBox.classList.remove('hidden');

      if (DOM.btnNextQuestion) {
        DOM.btnNextQuestion.textContent = state.currentQuestionIndex >= state.quizQuestions.length - 1 ? 'See Final Score 🏆' : 'Next Question ▶';
      }
    }
  }

  function advanceQuizQuestion() {
    if (state.currentQuestionIndex < state.quizQuestions.length - 1) {
      state.currentQuestionIndex++;
      renderCurrentQuestion();
    } else {
      showQuizFinished();
    }
  }

  function showQuizFinished() {
    if (DOM.quizActivePane) DOM.quizActivePane.classList.add('hidden');
    if (DOM.quizFinishedCard) DOM.quizFinishedCard.classList.remove('hidden');

    const total = state.quizQuestions.length;
    const score = state.quizScore;
    const pct = Math.round((score / total) * 100);

    if (DOM.quizFinalScoreNum) DOM.quizFinalScoreNum.textContent = String(score);

    // Fanfare sound & persist attempt
    if (window.VidyarthiMockTest) {
      window.VidyarthiMockTest.playCompleteSound();
      window.VidyarthiMockTest.saveAttempt(state.activeChapter.id, {
        chapterTitle: state.activeChapter.title,
        subject: state.activeChapter.subject,
        score,
        total,
        percentage: pct,
        timestamp: Date.now()
      });
    }

    // Confetti celebration
    if (typeof confetti === 'function') {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) {}
    }

    if (pct >= 80) {
      if (DOM.quizFinishedStars) DOM.quizFinishedStars.textContent = '🌟🌟🌟';
      if (DOM.quizFinalVerdict) DOM.quizFinalVerdict.textContent = 'Mastery Achieved! 🏆';
      if (DOM.quizFinalMsg) DOM.quizFinalMsg.textContent = 'Outstanding work! You have thoroughly mastered this chapter.';
    } else if (pct >= 50) {
      if (DOM.quizFinishedStars) DOM.quizFinishedStars.textContent = '🌟🌟';
      if (DOM.quizFinalVerdict) DOM.quizFinalVerdict.textContent = 'Good Effort! 👍';
      if (DOM.quizFinalMsg) DOM.quizFinalMsg.textContent = 'Well done! A quick review of the 6 slides will make your score 10/10.';
    } else {
      if (DOM.quizFinishedStars) DOM.quizFinishedStars.textContent = '🌟';
      if (DOM.quizFinalVerdict) DOM.quizFinalVerdict.textContent = 'Keep Practicing! 📚';
      if (DOM.quizFinalMsg) DOM.quizFinalMsg.textContent = 'Open the Book Viewer or Learn Slides to revisit the diagrams and try again!';
    }
  }

  function renderQuizFallback() {
    state.quizQuestions = [
      {
        id: 1,
        question: `What is the primary topic explored in "${state.activeChapter.title}"?`,
        options: [
          state.activeChapter.title,
          'Unrelated Topic A',
          'Unrelated Topic B',
          'Unrelated Topic C'
        ],
        correct_index: 0,
        concept_tag: 'Chapter Overview',
        explanation: `This unit introduces essential CBSE Grade 5 principles of ${state.activeChapter.title}.`
      }
    ];
    renderCurrentQuestion();
  }

  // ============================================================
  // SETTINGS & MULTI-KEY ROTATION MODAL
  // ============================================================
  function openSettingsModal() {
    if (!DOM.settingsModal) return;

    try {
      if (window.VidyarthiConfig) {
        const keys = window.VidyarthiConfig.loadApiKeys ? window.VidyarthiConfig.loadApiKeys() : (window.VidyarthiConfig.getApiKeys ? window.VidyarthiConfig.getApiKeys() : []);
        if (DOM.settingsApiKeysTextarea) DOM.settingsApiKeysTextarea.value = keys.join('\n');
        if (DOM.settingsKeyCountBadge) DOM.settingsKeyCountBadge.textContent = `${keys.length} Key${keys.length === 1 ? '' : 's'}`;

        const model = window.VidyarthiConfig.loadModel ? window.VidyarthiConfig.loadModel() : 'gemini-3.8-flash';
        if (DOM.settingsModelSelect) DOM.settingsModelSelect.value = model;

        renderKeyPoolStatus();
      }

      // Populate Storage Usage Estimate
      if (DOM.settingsStorageUsageText && window.VidyarthiStorage && window.VidyarthiStorage.getStorageEstimate) {
        DOM.settingsStorageUsageText.textContent = 'Checking...';
        window.VidyarthiStorage.getStorageEstimate().then(est => {
          if (DOM.settingsStorageUsageText) {
            DOM.settingsStorageUsageText.textContent = est.supported
              ? `${est.usageMB} MB used of ${est.quotaMB} MB (${est.percent}%)`
              : 'Storage estimate unavailable in this browser';
          }
        });
      }

      // Populate Voices Dropdown (highlighting Indian Female voices)
      if (DOM.settingsVoiceSelect && window.VidyarthiVoice) {
        const voices = window.VidyarthiVoice.getAvailableVoices ? window.VidyarthiVoice.getAvailableVoices() : [];
        const currentPreferred = window.VidyarthiVoice.getPreferredVoice ? window.VidyarthiVoice.getPreferredVoice() : '';

        DOM.settingsVoiceSelect.innerHTML = `
          <option value="">Auto-Detect Best Indian Female Voice (Recommended)</option>
          ${voices.map(v => `
            <option value="${escapeHtml(v.uri)}" ${v.uri === currentPreferred ? 'selected' : ''}>
              ${escapeHtml(v.displayName)}
            </option>
          `).join('')}
        `;
      }

      if (DOM.settingsVoiceSpeedSlider && DOM.settingsVoiceSpeedVal) {
        DOM.settingsVoiceSpeedSlider.value = state.voiceSpeed;
        DOM.settingsVoiceSpeedVal.textContent = `${state.voiceSpeed}x`;
      }

      // Update current syllabus badge
      if (DOM.settingsCurrentSyllabusBadge) {
        const grade = state.syllabusData?.grade || 5;
        const board = state.syllabusData?.board || 'CBSE';
        const count = state.allChapters.length;
        DOM.settingsCurrentSyllabusBadge.textContent = `Class ${grade} ${board} (${count} Chapters)`;
      }

    } catch (e) {
      console.warn('[Settings] Error preparing modal data:', e);
    }

    DOM.settingsModal.classList.remove('hidden');
    refreshIcons();
  }

  function closeSettingsModal() {
    if (DOM.settingsModal) DOM.settingsModal.classList.add('hidden');
  }

  function saveSettings() {
    if (!window.VidyarthiConfig) return;

    const rawKeys = (DOM.settingsApiKeysTextarea?.value || '')
      .split(/[\n,]+/)
      .map(k => k.trim())
      .filter(k => k.length > 0);

    window.VidyarthiConfig.saveApiKeys(rawKeys);

    const model = DOM.settingsModelSelect?.value || 'gemini-3.8-flash';
    if (window.VidyarthiConfig.saveModel) {
      window.VidyarthiConfig.saveModel(model);
    } else if (window.VidyarthiConfig.setModel) {
      window.VidyarthiConfig.setModel(model);
    }

    if (DOM.settingsVoiceSelect && window.VidyarthiVoice) {
      window.VidyarthiVoice.setPreferredVoice(DOM.settingsVoiceSelect.value);
    }

    if (DOM.settingsVoiceSpeedSlider) {
      state.voiceSpeed = parseFloat(DOM.settingsVoiceSpeedSlider.value) || 0.95;
      if (window.VidyarthiVoice) window.VidyarthiVoice.setSpeed(state.voiceSpeed);
    }

    updateKeyBadge();
    closeSettingsModal();
    showToast(`Saved settings! Model: ${model}`, 'success');
  }

  function updateKeyBadge() {
    if (!window.VidyarthiConfig) return;
    const stats = window.VidyarthiConfig.getKeyPoolStats ? window.VidyarthiConfig.getKeyPoolStats() : { totalKeys: 0, availableKeys: 0 };

    if (DOM.headerKeyText && DOM.headerKeyDot) {
      if (stats.totalKeys === 0) {
        DOM.headerKeyDot.className = 'w-2 h-2 rounded-full bg-rose-500';
        DOM.headerKeyText.textContent = 'Set API Keys';
      } else {
        DOM.headerKeyDot.className = 'w-2 h-2 rounded-full bg-emerald-500';
        DOM.headerKeyText.textContent = `${stats.availableKeys}/${stats.totalKeys} Keys Active`;
      }
    }
  }

  function renderKeyPoolStatus() {
    if (!DOM.settingsKeyPoolTbody || !window.VidyarthiConfig) return;
    const pool = window.VidyarthiConfig.getAllKeysDetails ? window.VidyarthiConfig.getAllKeysDetails() : [];

    if (!pool || pool.length === 0) {
      DOM.settingsKeyPoolTbody.innerHTML = `
        <tr>
          <td colspan="4" class="p-3 text-center text-slate-400">No API keys entered yet.</td>
        </tr>
      `;
      return;
    }

    DOM.settingsKeyPoolTbody.innerHTML = pool.map((item, idx) => {
      const masked = item.keyMasked || (item.rawKey ? item.rawKey.slice(0, 8) + '...' : `Key #${idx + 1}`);
      const isCooling = item.inCooldown;
      const statusHtml = item.status === 'invalid'
        ? '<span class="text-rose-600 font-bold">Invalid</span>'
        : (isCooling 
          ? `<span class="text-amber-600 font-bold">Cooldown (${item.cooldownRemaining}s)</span>` 
          : '<span class="text-emerald-600 font-bold">Ready</span>');

      return `
        <tr>
          <td class="p-2 font-bold text-slate-600">${idx + 1}</td>
          <td class="p-2 font-mono text-[10px] text-slate-700">${masked}</td>
          <td class="p-2">${statusHtml}</td>
          <td class="p-2 text-slate-500">${item.calls || 0} calls / ${item.errors || 0} errs</td>
        </tr>
      `;
    }).join('');
  }

  async function testAllApiKeys() {
    if (!window.VidyarthiConfig) return;

    // Save any newly pasted keys from the textarea before testing
    if (DOM.settingsApiKeysTextarea) {
      const rawKeys = DOM.settingsApiKeysTextarea.value
        .split(/[\n,;\s]+/)
        .map(k => k.trim())
        .filter(k => k.length > 0);
      window.VidyarthiConfig.saveApiKeys(rawKeys);
      if (DOM.settingsKeyCountBadge) {
        DOM.settingsKeyCountBadge.textContent = `${rawKeys.length} Key${rawKeys.length === 1 ? '' : 's'}`;
      }
    }

    const keys = window.VidyarthiConfig.getApiKeys ? window.VidyarthiConfig.getApiKeys() : [];
    if (keys.length === 0) {
      showToast('Please paste at least one Gemini API key first.', 'warning');
      return;
    }

    const activeModel = window.VidyarthiConfig.getModel ? window.VidyarthiConfig.getModel() : 'gemini-3.8-flash';
    showToast(`Testing ${keys.length} key(s) against ${activeModel}...`, 'info');

    const results = await window.VidyarthiConfig.testAllKeys();
    renderKeyPoolStatus();
    updateKeyBadge();

    const okCount = results.filter(r => r.ok).length;
    if (okCount > 0) {
      showToast(`Tested: ${okCount} of ${results.length} keys are working!`, 'success');
    } else {
      const firstErr = results.find(r => !r.ok)?.error || 'Unknown error';
      showToast(`Key test failed: ${firstErr}`, 'error', 6000);
    }
  }

  // ============================================================
  // UPLOAD & GOOGLE DRIVE MODAL
  // ============================================================
  function openUploadModal() {
    if (!DOM.uploadModal) return;

    // Populate Subject dropdown from active syllabus
    if (DOM.modalUploadSubjectSelect) {
      let subjects = [];
      if (state.syllabusData && Array.isArray(state.syllabusData.subjects)) {
        subjects = state.syllabusData.subjects.map(s => ({ id: s.id, name: s.name }));
      } else {
        subjects = [
          { id: 'maths', name: 'Mathematics (Maths Mela)' },
          { id: 'evs', name: 'TWAU / EVS (Looking Around)' },
          { id: 'social', name: 'Social Science' },
          { id: 'hindi', name: 'Hindi (Rimjhim / Veena)' },
          { id: 'marathi', name: 'Marathi (Sulabhbharati)' },
          { id: 'sanskrit', name: 'Sanskrit (Deepakam)' },
          { id: 'it', name: 'IT / Computer' }
        ];
      }
      DOM.modalUploadSubjectSelect.innerHTML = subjects.map(s => `
        <option value="${s.id}">${escapeHtml(s.name)}</option>
      `).join('');

      if (state.activeChapter) {
        DOM.modalUploadSubjectSelect.value = state.activeChapter.subject || subjects[0]?.id || 'maths';
      }
    }

    if (DOM.modalUploadProgressBox) DOM.modalUploadProgressBox.classList.add('hidden');
    DOM.uploadModal.classList.remove('hidden');
    refreshIcons();
  }

  function closeUploadModal() {
    if (DOM.uploadModal) DOM.uploadModal.classList.add('hidden');
  }

  async function handleNativeFilesSelected(files) {
    if (!files || files.length === 0) return;
    if (!window.VidyarthiStorage) return;

    const subject = DOM.modalUploadSubjectSelect?.value || 'maths';
    const subMeta = getSubjectMeta(subject);
    const chapterNo = parseInt(DOM.modalUploadChapterNo?.value, 10) || 1;
    const chapterTitle = DOM.modalUploadChapterTitle?.value.trim() || `Chapter ${chapterNo}`;

    const chapterMeta = {
      subject,
      subjectName: subMeta.name,
      book: subMeta.book,
      chapterNumber: chapterNo,
      title: chapterTitle
    };

    if (DOM.modalUploadProgressBox) DOM.modalUploadProgressBox.classList.remove('hidden');

    try {
      let savedChapter = null;
      const fileList = Array.from(files);
      const isPdf = fileList[0].type === 'application/pdf' || fileList[0].name.toLowerCase().endsWith('.pdf');

      if (isPdf) {
        savedChapter = await window.VidyarthiStorage.processPdfFile(fileList[0], chapterMeta, (cur, total, msg) => {
          updateUploadProgress(cur, total, msg);
        });
      } else {
        savedChapter = await window.VidyarthiStorage.processImageFiles(fileList, chapterMeta, (cur, total, msg) => {
          updateUploadProgress(cur, total, msg);
        });
      }

      closeUploadModal();
      await loadSyllabusAndChapters();
      renderChaptersList();

      if (savedChapter) {
        await setActiveChapter(savedChapter, true);
        showToast(`Uploaded "${savedChapter.title}" (${savedChapter.pageCount} pages)!`, 'success');
      }

    } catch (err) {
      console.error('[Upload] Error:', err);
      showToast(`Upload Failed: ${err.message}`, 'error', 5000);
    } finally {
      if (DOM.modalUploadProgressBox) DOM.modalUploadProgressBox.classList.add('hidden');
      if (DOM.nativeFileInput) DOM.nativeFileInput.value = '';
    }
  }

  function updateUploadProgress(current, total, message) {
    if (DOM.modalUploadProgressMsg) DOM.modalUploadProgressMsg.textContent = message || `Processing page ${current} of ${total}...`;
    if (DOM.modalUploadProgressBar) {
      const pct = Math.round((current / (total || 1)) * 100);
      DOM.modalUploadProgressBar.style.width = `${pct}%`;
    }
  }

  async function handleDriveLinkImport() {
    const rawLink = DOM.modalDriveLinkInput?.value.trim();
    if (!rawLink) {
      showToast('Please paste a Google Drive link or File ID.', 'warning');
      return;
    }

    const subject = DOM.modalUploadSubjectSelect?.value || 'maths';
    const subMeta = getSubjectMeta(subject);
    const chapterNo = parseInt(DOM.modalUploadChapterNo?.value, 10) || 1;
    const chapterTitle = DOM.modalUploadChapterTitle?.value.trim() || `Drive Chapter ${chapterNo}`;

    const chapterMeta = {
      subject,
      subjectName: subMeta.name,
      book: subMeta.book,
      chapterNumber: chapterNo,
      title: chapterTitle
    };

    if (DOM.modalUploadProgressBox) DOM.modalUploadProgressBox.classList.remove('hidden');

    try {
      const saved = await window.VidyarthiStorage.importFromGoogleDrive(rawLink, chapterMeta, null, (cur, total, msg) => {
        updateUploadProgress(cur, total, msg);
      });

      closeUploadModal();
      await loadSyllabusAndChapters();
      renderChaptersList();

      if (saved) {
        await setActiveChapter(saved, true);
        showToast(`Imported "${saved.title}" from Google Drive!`, 'success');
      }

    } catch (err) {
      console.error('[DriveImport] Error:', err);
      showToast(`Drive Import Failed: ${err.message}`, 'error', 6000);
    } finally {
      if (DOM.modalUploadProgressBox) DOM.modalUploadProgressBox.classList.add('hidden');
    }
  }

  // ============================================================
  // EVENT LISTENERS BINDING
  // ============================================================
  function setupEventListeners() {
    // 1. Navigation Workspace Tabs
    DOM.tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.getAttribute('data-tab');
        switchTab(tabId);
      });
    });

    // 2. Search & Chapter Filter
    if (DOM.chapterSearchInput) {
      DOM.chapterSearchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderChaptersList();
        updateChapterCountDisplay();
      });
    }

    // 3. Quick Upload Triggers
    if (DOM.btnQuickUpload) DOM.btnQuickUpload.addEventListener('click', openUploadModal);
    if (DOM.dropzoneQuickCard) DOM.dropzoneQuickCard.addEventListener('click', openUploadModal);

    // 4. Header Key Badge & Settings Gear
    if (DOM.headerKeyBadge) DOM.headerKeyBadge.addEventListener('click', openSettingsModal);
    if (DOM.btnOpenSettings) DOM.btnOpenSettings.addEventListener('click', openSettingsModal);

    // 5. Embedded Book Viewer Controls
    if (DOM.btnViewerPrevPage) {
      DOM.btnViewerPrevPage.addEventListener('click', () => {
        if (state.currentPageIndex > 0) {
          state.currentPageIndex--;
          updateViewerPageDisplay();
        }
      });
    }

    if (DOM.btnViewerNextPage) {
      DOM.btnViewerNextPage.addEventListener('click', () => {
        if (state.currentPageIndex < state.activeChapterPages.length - 1) {
          state.currentPageIndex++;
          updateViewerPageDisplay();
        }
      });
    }

    if (DOM.btnZoomIn) {
      DOM.btnZoomIn.addEventListener('click', () => {
        if (state.pageZoomLevel < 2.5) {
          state.pageZoomLevel = Math.min(2.5, state.pageZoomLevel + 0.15);
          applyPageTransform();
        }
      });
    }

    if (DOM.btnZoomOut) {
      DOM.btnZoomOut.addEventListener('click', () => {
        if (state.pageZoomLevel > 0.6) {
          state.pageZoomLevel = Math.max(0.6, state.pageZoomLevel - 0.15);
          applyPageTransform();
        }
      });
    }

    if (DOM.btnZoomReset) {
      DOM.btnZoomReset.addEventListener('click', () => {
        state.pageZoomLevel = 1.0;
        applyPageTransform();
      });
    }

    if (DOM.btnRotateViewerPage) {
      DOM.btnRotateViewerPage.addEventListener('click', async () => {
        state.pageRotationDegrees = (state.pageRotationDegrees + 90) % 360;
        applyPageTransform();

        // Also persist rotation in storage for this page if available
        const curPage = state.activeChapterPages[state.currentPageIndex];
        if (curPage && curPage.id && window.VidyarthiStorage) {
          try {
            await window.VidyarthiStorage.rotatePage(curPage.id, 90);
          } catch (e) {}
        }
        showToast('Rotated page 90° for clear visual reading!', 'info', 2000);
      });
    }

    // Jump Buttons from Tab 1
    if (DOM.btnJumpToLearn) {
      DOM.btnJumpToLearn.addEventListener('click', () => switchTab('tab-learn'));
    }
    if (DOM.btnJumpToAsk) {
      DOM.btnJumpToAsk.addEventListener('click', () => switchTab('tab-ask'));
    }

    // 6. Tab 2 Learn Mode Controls
    if (DOM.learnPageScopeSelect) {
      DOM.learnPageScopeSelect.addEventListener('change', (e) => {
        state.pageScope.mode = e.target.value || 'full';
        state.lessonData = null;
        updateGroundingBanners();
        if (state.activeTab === 'tab-learn' && state.activeChapter) {
          onEnterLearnTab();
        }
      });
    }
    if (DOM.askFastModeToggle) {
      DOM.askFastModeToggle.addEventListener('change', (e) => {
        state.askFastMode = Boolean(e.target.checked);
      });
    }
    if (DOM.askPageScopeSelect) {
      DOM.askPageScopeSelect.addEventListener('change', (e) => {
        state.askPageScopeMode = e.target.value || 'current';
        updateGroundingBanners();
      });
    }
    if (DOM.learnRangeStart) {
      DOM.learnRangeStart.addEventListener('change', (e) => {
        syncPageRangeInputs(e.target.value, state.pageScope.rangeEnd);
      });
    }
    if (DOM.learnRangeEnd) {
      DOM.learnRangeEnd.addEventListener('change', (e) => {
        syncPageRangeInputs(state.pageScope.rangeStart, e.target.value);
      });
    }
    if (DOM.askRangeStart) {
      DOM.askRangeStart.addEventListener('change', (e) => {
        syncPageRangeInputs(e.target.value, state.pageScope.rangeEnd);
      });
    }
    if (DOM.askRangeEnd) {
      DOM.askRangeEnd.addEventListener('change', (e) => {
        syncPageRangeInputs(state.pageScope.rangeStart, e.target.value);
      });
    }
    if (DOM.btnReloadLesson) {
      DOM.btnReloadLesson.addEventListener('click', () => generateLesson(true));
    }

    if (DOM.btnLearnPrevSlide) {
      DOM.btnLearnPrevSlide.addEventListener('click', () => {
        if (state.currentSlideIndex > 0) {
          state.currentSlideIndex--;
          renderCurrentSlide();
        }
      });
    }

    if (DOM.btnLearnNextSlide) {
      DOM.btnLearnNextSlide.addEventListener('click', () => {
        if (state.lessonData && state.currentSlideIndex < state.lessonData.slides.length - 1) {
          state.currentSlideIndex++;
          renderCurrentSlide();
        } else {
          showToast('Lesson completed! Jump to Tab 4 for Mock Test!', 'success');
          switchTab('tab-test');
        }
      });
    }

    if (DOM.btnPlayLessonAudio) {
      DOM.btnPlayLessonAudio.addEventListener('click', () => {
        state.isAutoNarrating = true;
        playCurrentSlideNarration(true);
      });
    }

    if (DOM.btnPauseLessonAudio) {
      DOM.btnPauseLessonAudio.addEventListener('click', togglePauseResumeNarration);
    }

    if (DOM.btnStopLessonAudio) {
      DOM.btnStopLessonAudio.addEventListener('click', () => {
        state.isAutoNarrating = false;
        if (window.VidyarthiVoice) window.VidyarthiVoice.stop();
        if (DOM.pauseResumeLabel) DOM.pauseResumeLabel.textContent = 'Pause';
        updateNarrationUI(false);
      });
    }

    // 7. Tab 3 Ask Teacher Controls
    if (DOM.btnMainMic) {
      DOM.btnMainMic.addEventListener('click', toggleMicRecording);
    }

    if (DOM.btnStopMicRecording) {
      DOM.btnStopMicRecording.addEventListener('click', stopMicAndSubmit);
    }

    if (DOM.btnSendQuestion) {
      DOM.btnSendQuestion.addEventListener('click', () => {
        const text = DOM.askTeacherInput?.value.trim();
        if (text) submitStudentQuestion(text);
      });
    }

    if (DOM.askTeacherInput) {
      DOM.askTeacherInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const text = DOM.askTeacherInput?.value.trim();
          if (text) submitStudentQuestion(text);
        }
      });
    }

    // 8. Tab 4 Mock Test Controls
    if (DOM.btnNextQuestion) {
      DOM.btnNextQuestion.addEventListener('click', advanceQuizQuestion);
    }

    if (DOM.btnRestartQuiz) {
      DOM.btnRestartQuiz.addEventListener('click', restartCachedQuiz);
    }

    if (DOM.btnRegenerateQuiz) {
      DOM.btnRegenerateQuiz.addEventListener('click', () => generateQuiz(true));
    }

    if (DOM.btnRetakeQuizFinished) {
      DOM.btnRetakeQuizFinished.addEventListener('click', restartCachedQuiz);
    }

    if (DOM.btnReadExplanationAudio) {
      DOM.btnReadExplanationAudio.addEventListener('click', () => {
        const text = DOM.quizExplanationText?.textContent || '';
        if (text && window.VidyarthiVoice) {
          const lang = detectLanguageForSubject(state.activeChapter.subject);
          window.VidyarthiVoice.speak(text, lang);
        }
      });
    }

    // 9. Settings Modal Controls
    if (DOM.btnCloseSettingsModal) DOM.btnCloseSettingsModal.addEventListener('click', closeSettingsModal);
    if (DOM.btnSaveSettingsModal) DOM.btnSaveSettingsModal.addEventListener('click', saveSettings);
    if (DOM.btnTestAllKeysModal) DOM.btnTestAllKeysModal.addEventListener('click', testAllApiKeys);
    if (DOM.btnDeleteAllDataModal) {
      DOM.btnDeleteAllDataModal.addEventListener('click', async () => {
        if (!confirm('Delete ALL uploaded PDFs, cached lessons, quizzes, chat history, and saved API keys from this browser?')) {
          return;
        }
        try {
          if (window.VidyarthiStorage && window.VidyarthiStorage.deleteAllData) {
            await window.VidyarthiStorage.deleteAllData();
          }
          showToast('All local data deleted. Reloading...', 'info', 2000);
          setTimeout(() => window.location.reload(), 600);
        } catch (err) {
          showToast(`Failed to delete data: ${err.message}`, 'error');
        }
      });
    }

    if (DOM.settingsVoiceSpeedSlider && DOM.settingsVoiceSpeedVal) {
      DOM.settingsVoiceSpeedSlider.addEventListener('input', (e) => {
        DOM.settingsVoiceSpeedVal.textContent = `${e.target.value}x`;
      });
    }

    if (DOM.btnTestVoiceSpeaker) {
      DOM.btnTestVoiceSpeaker.addEventListener('click', () => {
        if (window.VidyarthiVoice) {
          const speed = parseFloat(DOM.settingsVoiceSpeedSlider?.value) || 0.95;
          const selectedVoice = DOM.settingsVoiceSelect?.value || '';
          if (selectedVoice) {
            window.VidyarthiVoice.setPreferredVoice(selectedVoice);
          }
          window.VidyarthiVoice.setSpeed(speed);
          window.VidyarthiVoice.speak('Namaste! I am your interactive AI teacher. Let us explore and learn our lessons together!', 'en-IN');
        }
      });
    }

    // Dynamic Syllabus JSON Handlers
    if (DOM.btnTriggerUploadSyllabusJson && DOM.nativeSyllabusFileInput) {
      DOM.btnTriggerUploadSyllabusJson.addEventListener('click', () => {
        DOM.nativeSyllabusFileInput.click();
      });

      DOM.nativeSyllabusFileInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          if (window.VidyarthiStorage) {
            await window.VidyarthiStorage.saveCustomSyllabusManifest(parsed);
            await loadSyllabusAndChapters();
            renderSubjectFilterPills();
            renderChaptersList();
            if (state.allChapters.length > 0) {
              await setActiveChapter(state.allChapters[0], false);
            }
            if (DOM.settingsCurrentSyllabusBadge) {
              DOM.settingsCurrentSyllabusBadge.textContent = `Class ${parsed.grade || 5} ${parsed.board || 'CBSE'} (${state.allChapters.length} Chapters)`;
            }
            showToast(`Loaded Class ${parsed.grade || 5} ${parsed.board || 'CBSE'} Syllabus (${state.allChapters.length} chapters)!`, 'success');
          }
        } catch (err) {
          console.error('[SyllabusUpload] Error:', err);
          showToast(`Syllabus JSON Error: ${err.message}`, 'error', 5000);
        } finally {
          DOM.nativeSyllabusFileInput.value = '';
        }
      });
    }

    if (DOM.btnDownloadSyllabusTemplate) {
      DOM.btnDownloadSyllabusTemplate.addEventListener('click', () => {
        const data = state.syllabusData || {};
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `syllabus_manifest_class_${data.grade || 5}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Downloaded current syllabus JSON template!', 'info');
      });
    }

    if (DOM.btnTogglePasteSyllabus && DOM.settingsPasteJsonContainer) {
      DOM.btnTogglePasteSyllabus.addEventListener('click', () => {
        DOM.settingsPasteJsonContainer.classList.toggle('hidden');
        if (!DOM.settingsPasteJsonContainer.classList.contains('hidden') && DOM.settingsSyllabusJsonTextarea && !DOM.settingsSyllabusJsonTextarea.value.trim()) {
          DOM.settingsSyllabusJsonTextarea.value = JSON.stringify(state.syllabusData || {}, null, 2);
        }
      });
    }

    if (DOM.btnApplyPastedSyllabus && DOM.settingsSyllabusJsonTextarea) {
      DOM.btnApplyPastedSyllabus.addEventListener('click', async () => {
        const raw = DOM.settingsSyllabusJsonTextarea.value.trim();
        if (!raw) {
          showToast('Please paste a valid Syllabus JSON first.', 'warning');
          return;
        }

        try {
          const parsed = JSON.parse(raw);
          if (window.VidyarthiStorage) {
            await window.VidyarthiStorage.saveCustomSyllabusManifest(parsed);
            await loadSyllabusAndChapters();
            renderSubjectFilterPills();
            renderChaptersList();
            if (state.allChapters.length > 0) {
              await setActiveChapter(state.allChapters[0], false);
            }
            if (DOM.settingsCurrentSyllabusBadge) {
              DOM.settingsCurrentSyllabusBadge.textContent = `Class ${parsed.grade || 5} ${parsed.board || 'CBSE'} (${state.allChapters.length} Chapters)`;
            }
            DOM.settingsPasteJsonContainer?.classList.add('hidden');
            showToast(`Applied Class ${parsed.grade || 5} ${parsed.board || 'CBSE'} Syllabus!`, 'success');
          }
        } catch (err) {
          console.error('[ApplyPastedSyllabus] Error:', err);
          showToast(`Invalid JSON: ${err.message}`, 'error', 5000);
        }
      });
    }

    if (DOM.btnResetSyllabusToDefault) {
      DOM.btnResetSyllabusToDefault.addEventListener('click', async () => {
        if (confirm('Reset syllabus to default CBSE Class 5? Custom syllabus JSON will be cleared.')) {
          if (window.VidyarthiStorage) {
            await window.VidyarthiStorage.resetSyllabusManifest();
            await loadSyllabusAndChapters();
            renderSubjectFilterPills();
            renderChaptersList();
            if (state.allChapters.length > 0) {
              await setActiveChapter(state.allChapters[0], false);
            }
            if (DOM.settingsCurrentSyllabusBadge) {
              DOM.settingsCurrentSyllabusBadge.textContent = `Class 5 CBSE (${state.allChapters.length} Chapters)`;
            }
            showToast('Reset back to default Class 5 CBSE Syllabus!', 'info');
          }
        }
      });
    }

    // 10. Upload Modal Controls
    if (DOM.btnCloseUploadModal) DOM.btnCloseUploadModal.addEventListener('click', closeUploadModal);

    if (DOM.btnTabUploadDevice && DOM.btnTabUploadDrive) {
      DOM.btnTabUploadDevice.addEventListener('click', () => {
        DOM.btnTabUploadDevice.className = 'flex-1 py-1.5 rounded-lg text-xs font-bold text-brand-700 bg-white shadow-xs transition';
        DOM.btnTabUploadDrive.className = 'flex-1 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-800 transition';
        DOM.uploadDeviceSection?.classList.remove('hidden');
        DOM.uploadDriveSection?.classList.add('hidden');
      });

      DOM.btnTabUploadDrive.addEventListener('click', () => {
        DOM.btnTabUploadDrive.className = 'flex-1 py-1.5 rounded-lg text-xs font-bold text-brand-700 bg-white shadow-xs transition';
        DOM.btnTabUploadDevice.className = 'flex-1 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-800 transition';
        DOM.uploadDriveSection?.classList.remove('hidden');
        DOM.uploadDeviceSection?.classList.add('hidden');
      });
    }

    if (DOM.nativeFileInput) {
      DOM.nativeFileInput.addEventListener('change', (e) => {
        handleNativeFilesSelected(e.target.files);
      });
    }

    if (DOM.btnFetchDrivePdf) {
      DOM.btnFetchDrivePdf.addEventListener('click', handleDriveLinkImport);
    }
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try {
        window.lucide.createIcons();
      } catch (e) {}
    }
  }

  // ============================================================
  // DOM READY ENTRYPOINT
  // ============================================================
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }

})(typeof window !== 'undefined' ? window : this, document);
