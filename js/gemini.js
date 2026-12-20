/**
 * js/gemini.js - Multimodal Gemini 2.5 Flash Brain
 * Handles 100% Visual Syllabus Context, Illustrated 6-Slide Lesson Generation,
 * and Voice/Visual Doubt Solving with Multi-API Key Rotation failover.
 */

(function (window) {
  'use strict';

  const GEMINI_API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

  /**
   * Master System Instruction for Class 5 CBSE Tutor
   */
  const CLASS_5_TEACHER_SYSTEM_PROMPT = `
You are a warm, engaging, patient, and professional Class 5 CBSE Teacher and Interactive AI Tutor.
Your students are 10-year-old children studying CBSE Grade 5 subjects:
- Mathematics (Maths Mela / Math-Magic)
- Environmental Studies (The World Around Us / TWAU / Looking Around)
- Social Science (Our Earth & Society)
- English (Marigold / Mridang)
- Hindi (Rimjhim / Veena)
- Marathi (Sulabhbharati)
- Sanskrit (Deepakam / Ruchira)
- IT / Computer Studies (Cyber Beans / Scratch 3.0)

CORE INSTRUCTIONS:
1. MULTIMODAL VISION FIRST: The attached images are actual scanned textbook pages, rotated mobile photos of student workbooks, or DigiBook screenshots. Inspect every diagram, table, map, fraction bar, clock hand, Hindi/Marathi/Sanskrit font, and handwritten note directly with your vision.
2. STRICT SYLLABUS GROUNDING: Teach and answer strictly using the context, terminology, and visual exhibits present in the active chapter.
3. INDIAN CULTURAL & CHILD-FRIENDLY CONTEXT: Use cheerful, relatable analogies (e.g. cricket matches, kite flying, gulab jamuns, sharing chapatis, monsoons, train journeys, school bells).
4. MULTI-LINGUAL FLUENCY:
   - For Hindi/Marathi/Sanskrit chapters, provide the text, script, and narration in their native script (Devanagari) alongside simple English explanations if helpful.
   - For English/Maths/EVS/IT, use simple, joyful English with occasional encouraging Hindi/Indian honorifics ("Shabash!", "Bahut achhe!", "Great thinking!").
5. TONE: Professional, encouraging, kind, and pedagogically clear. Speak like a real teacher sitting beside the student.
`;

  class GeminiBrain {
    constructor() {
      this.defaultModel = 'gemini-3.8-flash';
    }

    /**
     * Clean data URL prefix to get raw base64 string
     */
    cleanBase64(input) {
      if (!input || typeof input !== 'string') return '';
      if (input.includes(',')) {
        return input.split(',')[1];
      }
      return input.trim();
    }

    /**
     * Downscale & compress a JPEG data URL in memory for fast Gemini Vision upload
     * Caches result on page._visionBase64 for the current session.
     */
    async compressImageForVision(pageObj, maxWidth = 1024, quality = 0.72) {
      if (!pageObj || !pageObj.imageBase64) return '';
      if (pageObj._visionBase64) return pageObj._visionBase64;

      const raw = this.cleanBase64(pageObj.imageBase64);
      if (typeof document === 'undefined' || typeof Image === 'undefined') {
        return raw;
      }

      try {
        const compressed = await new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            try {
              if (img.width <= maxWidth && img.height <= maxWidth && raw.length < 280000) {
                resolve(raw);
                return;
              }
              const maxDim = Math.max(img.width, img.height);
              const scale = maxDim > maxWidth ? (maxWidth / maxDim) : 1;
              const w = Math.max(1, Math.round(img.width * scale));
              const h = Math.max(1, Math.round(img.height * scale));
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              if (!ctx) {
                resolve(raw);
                return;
              }
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, w, h);
              ctx.drawImage(img, 0, 0, w, h);
              const cleanOut = this.cleanBase64(canvas.toDataURL('image/jpeg', quality));
              canvas.width = 0;
              canvas.height = 0;
              resolve(cleanOut && cleanOut.length < raw.length ? cleanOut : raw);
            } catch (err) {
              resolve(raw);
            }
          };
          img.onerror = () => resolve(raw);
          img.src = pageObj.imageBase64;
        });
        if (compressed) {
          pageObj._visionBase64 = compressed;
        }
        return compressed || raw;
      } catch (e) {
        return raw;
      }
    }

    /**
     * Prepare visual pages inlineData parts with smart page selection + fast compression.
     * Supports number (legacy maxPages) or options:
     * { mode: 'full' | 'current' | 'range', currentPageIndex: 0, rangeStart: 1, rangeEnd: 8, maxPages: 8 }
     */
    async prepareVisualPageParts(pages, options = {}) {
      if (!pages || !Array.isArray(pages) || pages.length === 0) {
        return [];
      }

      const opts = typeof options === 'number'
        ? { mode: 'full', maxPages: options }
        : (options || {});
      const mode = opts.mode || 'full';
      const maxPages = opts.maxPages || 8;
      const curIdx = Math.max(0, Math.min(Number(opts.currentPageIndex) || 0, pages.length - 1));

      let selected = [];

      if (mode === 'current') {
        selected = [pages[curIdx]];
      } else {
        let pool = pages;
        let localCurIdx = curIdx;

        if (mode === 'range') {
          const start = Math.max(1, Math.min(Number(opts.rangeStart) || 1, pages.length));
          const end = Math.max(start, Math.min(Number(opts.rangeEnd) || pages.length, pages.length));
          pool = pages.slice(start - 1, end);
          localCurIdx = (curIdx >= start - 1 && curIdx < end) ? (curIdx - (start - 1)) : -1;
        }

        if (pool.length <= maxPages) {
          selected = pool.slice();
        } else {
          const step = (pool.length - 1) / (maxPages - 1);
          const pickedIndices = [];
          for (let i = 0; i < maxPages; i++) {
            const idx = Math.min(Math.round(i * step), pool.length - 1);
            pickedIndices.push(idx);
          }

          // Always include the currently viewed page if it is in this pool
          if (localCurIdx >= 0 && !pickedIndices.includes(localCurIdx)) {
            let replaceSlot = 0;
            let bestDist = Infinity;
            pickedIndices.forEach((pIdx, slot) => {
              const dist = Math.abs(pIdx - localCurIdx);
              if (dist < bestDist) {
                bestDist = dist;
                replaceSlot = slot;
              }
            });
            pickedIndices[replaceSlot] = localCurIdx;
            pickedIndices.sort((a, b) => a - b);
          }

          selected = Array.from(new Set(pickedIndices)).map(idx => pool[idx]);
        }
      }

      const parts = [];
      for (const p of selected) {
        const rawData = await this.compressImageForVision(p);
        if (rawData) {
          const pageNo = p && p.pageNumber ? p.pageNumber : (pages.indexOf(p) + 1);
          parts.push({ text: `[Textbook Page ${pageNo}]` });
          parts.push({
            inlineData: {
              mimeType: 'image/jpeg',
              data: rawData
            }
          });
        }
      }

      return parts;
    }

    /**
     * Format chapter topics and honest grounding notice for prompts
     */
    formatTopicsContext(chapterMeta, attachedCount) {
      const hasImages = typeof attachedCount === 'number' ? attachedCount > 0 : Boolean(attachedCount);
      const topics = Array.isArray(chapterMeta?.topics) && chapterMeta.topics.length > 0
        ? `Syllabus Topics:\n- ${chapterMeta.topics.join('\n- ')}`
        : '';
      const countLabel = typeof attachedCount === 'number' ? `${attachedCount} ` : '';
      const groundingNote = hasImages
        ? `Textbook page images are attached (${countLabel}pages). Ground your response directly in the attached images and syllabus topics.`
        : `NOTE: No textbook page images are attached for this chapter (syllabus topics only). Teach and answer strictly from the CBSE syllabus topics listed above—do NOT claim to see or reference uploaded textbook diagrams or page numbers.`;
      return [topics, groundingNote].filter(Boolean).join('\n\n');
    }

    /**
     * Core API Caller integrated with KeyManager.executeWithKeyRotation
     */
    async callGeminiGenerateContent(payload, modelOverride = null) {
      if (!window.VidyarthiConfig) {
        throw new Error('CONFIG_MISSING: js/config.js is not loaded.');
      }

      return await window.VidyarthiConfig.executeWithKeyRotation(async (apiKey, currentModel) => {
        const modelToUse = modelOverride || currentModel || this.defaultModel;
        const endpoint = `${GEMINI_API_ENDPOINT}/${modelToUse}:generateContent`;

        const requestPayload = {
          ...payload,
          generationConfig: {
            ...(payload.generationConfig || {})
          }
        };

        // Use low thinking level on Gemini 3+/4+ models for faster tutor responses
        if (modelToUse.startsWith('gemini-3') || modelToUse.startsWith('gemini-4')) {
          requestPayload.generationConfig.thinkingConfig = {
            ...(requestPayload.generationConfig.thinkingConfig || {}),
            thinkingLevel: 'low'
          };
        }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify(requestPayload)
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          const errMsg = errData.error?.message || `HTTP ${response.status} ${response.statusText}`;
          const err = new Error(errMsg);
          err.status = response.status;
          err.response = response;
          throw err;
        }

        const data = await response.json();
        return data;
      });
    }

    /**
     * Extract structured text/JSON from Gemini API response
     */
    extractResponseText(apiResult) {
      if (!apiResult || !apiResult.candidates || apiResult.candidates.length === 0) {
        throw new Error('NO_RESPONSE: Gemini returned an empty candidate list.');
      }

      const candidate = apiResult.candidates[0];
      if (candidate.finishReason === 'SAFETY') {
        throw new Error('SAFETY_BLOCK: Content was blocked by safety guidelines.');
      }

      const parts = candidate.content?.parts || [];
      return parts.map(p => p.text || '').join('');
    }

    /**
     * Parse JSON safely with markdown stripping
     */
    parseSafeJson(rawText) {
      if (!rawText) return null;
      let cleaned = rawText.trim();

      // Strip markdown code fences ```json ... ```
      if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim();
      }

      try {
        return JSON.parse(cleaned);
      } catch (e) {
        // Fallback: try finding first { or [ and last } or ]
        const firstBrace = cleaned.indexOf('{');
        const firstBracket = cleaned.indexOf('[');
        let start = -1;
        let isObj = true;

        if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
          start = firstBrace;
          isObj = true;
        } else if (firstBracket !== -1) {
          start = firstBracket;
          isObj = false;
        }

        if (start !== -1) {
          const end = isObj ? cleaned.lastIndexOf('}') : cleaned.lastIndexOf(']');
          if (end > start) {
            const sub = cleaned.substring(start, end + 1);
            return JSON.parse(sub);
          }
        }
        throw new Error(`JSON_PARSE_ERROR: Failed to parse Gemini response: ${e.message}\nRaw: ${cleaned.slice(0, 200)}...`);
      }
    }

    /**
     * FEATURE 1: Generate Illustrated 6-Slide Lesson with Colorful Inline SVG & Spoken Narration
     * @param {Object} chapterMeta - { title, subject, subjectName, book, chapterNumber }
     * @param {Array} chapterPages - array of { pageNumber, imageBase64 }
     * @param {String} languagePreference - 'en' | 'hi' | 'mr' | 'sa'
     * @returns {Promise<Object>} { slides: [...], summary: string }
     */
    async generateLessonSlides(chapterMeta, chapterPages, languagePreference = 'en', pageOptions = {}) {
      const pageParts = await this.prepareVisualPageParts(chapterPages, pageOptions);
      const hasImages = pageParts.length > 0;
      const topicsContext = this.formatTopicsContext(chapterMeta, pageParts.length);

      const promptText = `
You are ${hasImages ? 'visually reading the attached Class 5 textbook / workbook pages' : 'teaching from the CBSE Class 5 syllabus outline'} for:
Subject: ${chapterMeta.subjectName || chapterMeta.subject}
Book: ${chapterMeta.book || 'Class 5 CBSE'}
Chapter ${chapterMeta.chapterNumber || 1}: "${chapterMeta.title}"

${topicsContext}

TASK:
Create a vibrant, highly engaging 6-Slide Illustrated Lesson for a 10-year-old CBSE Class 5 student.
${hasImages ? 'Visually examine every page, table, diagram, and concept in the images to make this lesson accurate.' : 'Cover the key syllabus topics clearly and accurately for a Class 5 student.'}

LANGUAGE RULES:
- If this is a Hindi chapter (हिंदी), write the slide content, key points, and narration script in pure, expressive Hindi (Devanagari).
- If this is a Marathi chapter (मराठी), write in warm, authentic Marathi (Devanagari).
- If this is a Sanskrit chapter (संस्कृतम्), write in simple Sanskrit with Hindi/English explanation.
- For Maths, EVS, Social Science, and IT, write in easy, cheerful English with relatable Indian examples.

OUTPUT FORMAT:
Return pure JSON matching this exact schema:
{
  "chapter_title": "${chapterMeta.title}",
  "subject": "${chapterMeta.subjectName || chapterMeta.subject}",
  "total_slides": 6,
  "overview_summary": "A warm 2-sentence teacher introduction welcoming the student to this chapter.",
  "language_code": "${languagePreference}",
  "slides": [
    {
      "slide_number": 1,
      "slide_title": "Short catchy slide title with an emoji",
      "concept_focus": "The core concept explored on this slide",
      "key_points": [
        "First exciting bullet point in simple Class 5 language",
        "Second point explaining the formula, event, rule or life example",
        "Third point highlighting an important fact from the textbook page"
      ],
      "svg_illustration": "<svg viewBox='0 0 400 300' xmlns='http://www.w3.org/2000/svg'>...</svg>",
      "narration_script": "The spoken teacher script (2-3 warm sentences) that explains this slide clearly to the child.",
      "interactive_prompt": "A fun, quick challenge or question for the student (e.g. 'Can you spot the right angle in your room right now?')"
    }
  ]
}

CRITICAL RULES FOR "svg_illustration":
- Must be valid, standalone XML inline SVG with viewBox='0 0 400 300'.
- Use bright, friendly child-pleasing colors (e.g. #4F46E5, #F59E0B, #10B981, #EC4899, #3B82F6, #FEF08A).
- Illustrate the actual concept: for Maths draw shapes/angles/fraction pizzas/grids; for EVS draw animals/plants/seeds/water/mountains; for Social Science draw globes/maps/monuments; for Languages draw story characters/scenes.
- Include simple SVG shapes (<rect>, <circle>, <path>, <text>) with good contrast. Do not include external image links.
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
          parts: [{ text: CLASS_5_TEACHER_SYSTEM_PROMPT }]
        },
        contents: contents,
        generationConfig: {
          temperature: 0.35,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              chapter_title: { type: 'STRING' },
              subject: { type: 'STRING' },
              total_slides: { type: 'INTEGER' },
              overview_summary: { type: 'STRING' },
              language_code: { type: 'STRING' },
              slides: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    slide_number: { type: 'INTEGER' },
                    slide_title: { type: 'STRING' },
                    concept_focus: { type: 'STRING' },
                    key_points: { type: 'ARRAY', items: { type: 'STRING' } },
                    svg_illustration: { type: 'STRING' },
                    narration_script: { type: 'STRING' },
                    interactive_prompt: { type: 'STRING' }
                  },
                  required: [
                    'slide_number',
                    'slide_title',
                    'concept_focus',
                    'key_points',
                    'svg_illustration',
                    'narration_script',
                    'interactive_prompt'
                  ]
                }
              }
            },
            required: ['chapter_title', 'total_slides', 'overview_summary', 'slides']
          }
        }
      };

      const rawResult = await this.callGeminiGenerateContent(payload);
      const text = this.extractResponseText(rawResult);
      return this.parseSafeJson(text);
    }

    /**
     * FEATURE 2: Interactive Voice & Visual Doubt Solver
     * Accepts either a voice audio recording (audio/mp4 or audio/webm) OR text prompt from student,
     * inspects the visual chapter pages, and answers with Class 5 step-by-step clarity.
     * 
     * @param {Object} chapterMeta - metadata of active chapter
     * @param {Array} chapterPages - array of { pageNumber, imageBase64 }
     * @param {String} studentTextPrompt - text question (optional if audio provided)
     * @param {Blob} studentAudioBlob - recorded voice blob (optional if text provided)
     * @returns {Promise<Object>} { student_question_transcript, direct_answer, step_by_step_explanation, teacher_narration, fun_fact, svg_diagram }
     */
    async askTeacher(chapterMeta, chapterPages, studentTextPrompt = '', studentAudioBlob = null, pageOptions = {}, conversationHistory = [], fastMode = true) {
      const pageParts = await this.prepareVisualPageParts(chapterPages, pageOptions);
      const hasImages = pageParts.length > 0;
      const topicsContext = this.formatTopicsContext(chapterMeta, pageParts.length);
      const userParts = [...pageParts];

      // If student spoke their question via microphone
      if (studentAudioBlob) {
        const audioBuffer = await studentAudioBlob.arrayBuffer();
        const audioBase64 = this.arrayBufferToBase64(audioBuffer);
        const mimeType = studentAudioBlob.type || 'audio/webm';

        userParts.push({
          inlineData: {
            mimeType: mimeType,
            data: audioBase64
          }
        });
      }

      const promptText = `
The student is asking a doubt regarding:
Subject: ${chapterMeta.subjectName || chapterMeta.subject}
Chapter ${chapterMeta.chapterNumber || 1}: "${chapterMeta.title}"
${topicsContext}
${studentTextPrompt ? `Student's typed question: "${studentTextPrompt}"` : `(The student asked their question via the attached voice audio clip).`}

TASK:
1. If an audio clip was attached, transcribe exactly what the student asked into "student_question_transcript".
2. ${hasImages ? 'Visually look through the attached textbook pages to find the exact formula, story paragraph, animal trait, diagram, or rule that solves this doubt.' : 'Use the chapter syllabus topics and CBSE Class 5 curriculum to solve this doubt clearly.'}
3. Answer with kindness, warmth, and step-by-step simplicity tailored for a 10-year-old child.
4. Keep the language matching the subject:
   - For Hindi/Marathi/Sanskrit chapters: answer in that language with Devanagari script.
   - For Maths/EVS/Social/IT: answer in simple, cheerful English.

OUTPUT JSON SCHEMA:
{
  "student_question_transcript": "Transcript of the question asked by the student",
  "detected_language": "en",
  "direct_answer": "Clear, encouraging 1-sentence answer that immediately solves the doubt.",
  "step_by_step_explanation": [
    "Step 1: Simple explanation or observation from the chapter",
    "Step 2: Practical example or calculation",
    "Step 3: Why this happens or how to remember it"
  ],
  "page_references": [1, 2],
  "teacher_narration": "${fastMode ? 'A concise, warm spoken explanation (2 sentences) for the child.' : 'A warm, natural spoken explanation (3-4 sentences) that the teacher reads aloud to the child.'}",
  "fun_fact": "A short, relatable Indian trivia or memory tip for a Class 5 student.",
  "svg_diagram": ${fastMode ? 'null' : '"<svg viewBox=\'0 0 400 240\' xmlns=\'http://www.w3.org/2000/svg\'>...</svg>"'}
}
Note: ${fastMode ? 'FAST MODE IS ON: Keep step_by_step_explanation to 2-3 short, crisp steps and ALWAYS set "svg_diagram" to null for maximum speed (unless the student explicitly asked to draw a diagram).' : '"svg_diagram" can be an optional mini visual diagram clarifying the answer, or null if unnecessary.'}
`;

      userParts.push({ text: promptText });

      // Build multi-turn conversation contents (last 6 messages) so follow-up doubts work naturally
      const contents = [];
      if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
        const recent = conversationHistory.slice(-6);
        recent.forEach(entry => {
          if (entry.role === 'student' && entry.text) {
            contents.push({
              role: 'user',
              parts: [{ text: entry.text }]
            });
          } else if (entry.role === 'teacher' && entry.response) {
            const summaryParts = [
              entry.response.direct_answer || '',
              Array.isArray(entry.response.step_by_step_explanation)
                ? entry.response.step_by_step_explanation.join(' ')
                : ''
            ].filter(Boolean).join('\n');
            if (summaryParts) {
              contents.push({
                role: 'model',
                parts: [{ text: summaryParts }]
              });
            }
          }
        });
      }

      contents.push({
        role: 'user',
        parts: userParts
      });

      const payload = {
        systemInstruction: {
          parts: [{ text: CLASS_5_TEACHER_SYSTEM_PROMPT }]
        },
        contents: contents,
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              student_question_transcript: { type: 'STRING' },
              detected_language: { type: 'STRING' },
              direct_answer: { type: 'STRING' },
              step_by_step_explanation: { type: 'ARRAY', items: { type: 'STRING' } },
              page_references: { type: 'ARRAY', items: { type: 'INTEGER' } },
              teacher_narration: { type: 'STRING' },
              fun_fact: { type: 'STRING' },
              svg_diagram: { type: 'STRING', nullable: true }
            },
            required: [
              'student_question_transcript',
              'direct_answer',
              'step_by_step_explanation',
              'teacher_narration'
            ]
          }
        }
      };

      const rawResult = await this.callGeminiGenerateContent(payload);
      const text = this.extractResponseText(rawResult);
      return this.parseSafeJson(text);
    }

    /**
     * Helper: Convert ArrayBuffer to Base64 safely
     */
    arrayBufferToBase64(buffer) {
      let binary = '';
      const bytes = new Uint8Array(buffer);
      const len = bytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary);
    }
  }

  // Instantiate singleton
  const geminiBrain = new GeminiBrain();

  // Expose on global window object
  window.VidyarthiGemini = geminiBrain;

})(typeof window !== 'undefined' ? window : this);
