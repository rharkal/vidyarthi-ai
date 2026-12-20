/**
 * js/mocktest.js - Visual Mock Test & Interactive Quiz Engine
 * Generates 10 visual MCQs from scanned chapter pages via Gemini 2.5 Flash
 * and runs a gamified quiz with instant sound effects, streak tracking, and score history.
 */

(function (window) {
  'use strict';

  const STORAGE_KEY_HISTORY = 'vidyarthi_mocktest_history';

  class MockTestEngine {
    constructor() {
      this.audioCtx = null;
      this.currentQuiz = null;
      this.history = this.loadHistory();
    }

    /**
     * Web Audio API Synthesizer (Zero external audio files needed)
     */
    getAudioContext() {
      if (!this.audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          this.audioCtx = new AudioContextClass();
        }
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      return this.audioCtx;
    }

    /**
     * Play cheerful chime for correct answer (C5 -> E5 -> G5)
     */
    playCorrectSound() {
      try {
        const ctx = this.getAudioContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);

          gain.gain.setValueAtTime(0.18, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.28);
        });
      } catch (e) {
        // audio might be blocked before first user interaction
      }
    }

    /**
     * Play gentle low buzz for incorrect answer
     */
    playWrongSound() {
      try {
        const ctx = this.getAudioContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(196.00, now); // G3
        osc.frequency.exponentialRampToValueAtTime(146.83, now + 0.2); // D3

        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.32);
      } catch (e) {}
    }

    /**
     * Play victory fanfare melody upon quiz completion
     */
    playCompleteSound() {
      try {
        const ctx = this.getAudioContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const melody = [
          { f: 523.25, t: 0.0, d: 0.12 }, // C5
          { f: 659.25, t: 0.12, d: 0.12 }, // E5
          { f: 783.99, t: 0.24, d: 0.12 }, // G5
          { f: 1046.50, t: 0.36, d: 0.35 } // C6
        ];

        melody.forEach(n => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(n.f, now + n.t);

          gain.gain.setValueAtTime(0.2, now + n.t);
          gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now + n.t);
          osc.stop(now + n.t + n.d + 0.05);
        });
      } catch (e) {}
    }

    /**
     * FEATURE 1: Generate 10 Visual MCQs from Active Chapter Scans via Gemini 2.5 Flash
     * @param {Object} chapterMeta
     * @param {Array} chapterPages
     * @param {String} languagePreference
     * @returns {Promise<Array<Object>>}
     */
    async generateMockTest(chapterMeta, chapterPages, languagePreference = 'en', pageOptions = {}) {
      if (!window.VidyarthiGemini || !window.VidyarthiConfig) {
        throw new Error('BRAIN_MISSING: Gemini brain or Config is not loaded.');
      }

      const pageParts = await window.VidyarthiGemini.prepareVisualPageParts(chapterPages, pageOptions);
      const hasImages = pageParts.length > 0;
      const topicsContext = window.VidyarthiGemini.formatTopicsContext(chapterMeta, hasImages);

      const promptText = `
You are ${hasImages ? 'visually reading the attached CBSE Class 5 textbook pages, scanned workbook exercises, and diagrams' : 'creating a quiz from the CBSE Class 5 syllabus outline'} for:
Subject: ${chapterMeta.subjectName || chapterMeta.subject}
Book: ${chapterMeta.book || 'Class 5 CBSE'}
Chapter ${chapterMeta.chapterNumber || 1}: "${chapterMeta.title}"

${topicsContext}

TASK:
Generate a high-quality, interactive 10-Question ${hasImages ? 'Visual ' : ''}Mock Test for a 10-year-old student.
Visually look at the actual questions, "Let's Check / Exercises" sections, diagrams, maps, tables, story events, and formulas present on these pages.

RULES:
1. Exact 10 Questions: Cover different parts of the chapter (early pages, middle concepts, exercises).
2. Four Options Each: Exactly 4 distinct, plausible multiple-choice options.
3. Language of the Subject:
   - If Hindi chapter (हिंदी): questions, options, and explanations must be in Hindi (Devanagari).
   - If Marathi chapter (मराठी): questions, options, and explanations in Marathi (Devanagari).
   - If Sanskrit chapter (संस्कृतम्): questions & options in Sanskrit, with explanations in Sanskrit/Hindi/English.
   - For Maths/EVS/Social/IT: cheerful, clear English suitable for 5th graders.
4. Age-Appropriate: Avoid confusing double-negatives or overly complex college-level vocabulary.
5. In-Depth Explanations: Each question MUST include a warm, encouraging 2-sentence explanation of why the correct option is right, referring back to the textbook page context.

OUTPUT JSON SCHEMA:
{
  "chapter_title": "${chapterMeta.title}",
  "subject": "${chapterMeta.subjectName || chapterMeta.subject}",
  "total_questions": 10,
  "questions": [
    {
      "id": 1,
      "question": "Clear question text based on the visual chapter content?",
      "options": [
        "First option",
        "Second option",
        "Third option",
        "Fourth option"
      ],
      "correct_index": 0,
      "concept_tag": "Short topic tag (e.g. Right Angles, Ronald Ross, Kalbeliya, Fractions)",
      "explanation": "Clear step-by-step teacher explanation detailing why this answer is correct."
    }
  ]
}
`;

      const contents = [
        {
          role: 'user',
          parts: [
            ...pageParts,
            { text: promptText }
          ]
        }
      ];

      const payload = {
        systemInstruction: {
          parts: [{ text: 'You are an expert Class 5 CBSE test creator and interactive AI tutor. Design fair, accurate, concept-grounded MCQs from textbook images.' }]
        },
        contents: contents,
        generationConfig: {
          temperature: 0.25,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              chapter_title: { type: 'STRING' },
              questions: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    id: { type: 'INTEGER' },
                    question: { type: 'STRING' },
                    options: { type: 'ARRAY', items: { type: 'STRING' } },
                    correct_index: { type: 'INTEGER' },
                    concept_tag: { type: 'STRING' },
                    explanation: { type: 'STRING' }
                  },
                  required: ['id', 'question', 'options', 'correct_index', 'concept_tag', 'explanation']
                }
              }
            },
            required: ['questions']
          }
        }
      };

      const rawResult = await window.VidyarthiGemini.callGeminiGenerateContent(payload);
      const text = window.VidyarthiGemini.extractResponseText(rawResult);
      const parsed = window.VidyarthiGemini.parseSafeJson(text);

      if (!parsed || !parsed.questions || !Array.isArray(parsed.questions)) {
        throw new Error('MOCK_TEST_EMPTY: Gemini did not return a valid list of questions.');
      }

      return parsed.questions;
    }

    /**
     * Load score history from localStorage
     */
    loadHistory() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
        return raw ? JSON.parse(raw) : {};
      } catch (e) {
        return {};
      }
    }

    /**
     * Save test attempt in localStorage
     */
    saveAttempt(chapterId, result) {
      if (!this.history[chapterId]) {
        this.history[chapterId] = [];
      }
      this.history[chapterId].push(result);
      try {
        localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(this.history));
      } catch (e) {}
    }

    /**
     * Get best and latest score for a chapter
     */
    getChapterStats(chapterId) {
      const attempts = this.history[chapterId] || [];
      if (attempts.length === 0) return null;

      let bestScore = 0;
      let totalQuestions = 10;
      attempts.forEach(a => {
        if (a.score > bestScore) {
          bestScore = a.score;
          totalQuestions = a.total || 10;
        }
      });

      const latest = attempts[attempts.length - 1];
      return {
        attemptsCount: attempts.length,
        bestScore,
        bestPercentage: Math.round((bestScore / totalQuestions) * 100),
        latestScore: latest.score,
        latestPercentage: Math.round((latest.score / (latest.total || 10)) * 100),
        latestDate: latest.timestamp
      };
    }
  }

  // Instantiate singleton
  const mockTestEngine = new MockTestEngine();

  // Expose on global window object
  window.VidyarthiMockTest = mockTestEngine;

})(typeof window !== 'undefined' ? window : this);
