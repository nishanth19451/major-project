import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useLocation } from "react-router-dom";

/* ------------------------------------------------------------------ */
/* CONFIG                                                              */
/* ------------------------------------------------------------------ */

const SAMPLE_TEXT =
  "Reading becomes easier when you have control over how information is displayed. This reader allows you to listen to text while following each word on the screen. You can adjust the reading speed, font size, spacing, and reading width to create a comfortable reading experience.";

const SETTINGS_KEY = "readease-accessibility"; // shared with the rest of the app
const PREFS_KEY = "readease-reader-prefs";
const TEXT_KEY = "readease-reader-text";
const RESULTS_KEY = "dyslexiaAssessmentResults"; // saved by the Assessment page

const SPEECH =
  typeof window !== "undefined" &&
  "speechSynthesis" in window &&
  typeof window.SpeechSynthesisUtterance !== "undefined";

const FONTS = {
  system: {
    label: "System UI",
    css: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  verdana: { label: "Verdana", css: "Verdana, Geneva, sans-serif" },
  lexend: {
    label: "Lexend",
    css: "'Lexend', Verdana, sans-serif",
    stylesheet:
      "https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600&display=swap",
  },
  atkinson: {
    label: "Atkinson Hyperlegible",
    css: "'Atkinson Hyperlegible', Verdana, sans-serif",
    stylesheet:
      "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap",
  },
  opendyslexic: {
    label: "OpenDyslexic",
    css: "'OpenDyslexic', Verdana, sans-serif",
    stylesheet: "https://cdn.jsdelivr.net/npm/@fontsource/opendyslexic@5/index.css",
  },
  serif: { label: "Serif", css: "Georgia, 'Times New Roman', serif" },
  comic: { label: "Comic Sans", css: "'Comic Sans MS', 'Comic Neue', cursive" },
};

const THEMES = {
  cream: { label: "Cream", bg: "#FAF9F3", text: "#293631" },
  white: { label: "White", bg: "#FFFFFF", text: "#27332F" },
  blue: { label: "Pale blue", bg: "#E6F0FA", text: "#1B2A3A" },
  green: { label: "Pale green", bg: "#E5F3E8", text: "#1D2B22" },
  yellow: { label: "Pale yellow", bg: "#FFF7BF", text: "#2B2A1A" },
  peach: { label: "Peach", bg: "#FDE8DC", text: "#33231B" },
  dark: { label: "Dark", bg: "#1C2128", text: "#E6EDF3" },
};

const DEFAULT_SETTINGS = {
  font: "system",
  fontSize: 20,
  lineHeight: 1.8,
  letterSpacing: 0.02,
  wordSpacing: 0.1,
  readingWidth: "medium",
  theme: "cream",
  sentenceHighlight: true,
  focusMode: false,
  focusWindow: 5,
  autoScroll: true,
};

const ABBREVIATIONS = /^(?:mr|mrs|ms|dr|prof|st|vs|etc|e\.g|i\.e)\.$/i;
const SENTENCE_END = /[.!?]["'”’)\]]*$/;

/* ------------------------------------------------------------------ */
/* TEXT STRUCTURE                                                      */
/* ------------------------------------------------------------------ */

/**
 * Splits text into words, sentences and paragraphs once, using character
 * positions, so highlighting never depends on counting words while speaking.
 */
function buildStructure(text) {
  const tokens = [];
  const re = /\S+/g;
  let m;

  while ((m = re.exec(text))) {
    tokens.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  }

  const sentences = [];
  const sentenceOf = new Array(tokens.length);
  const paragraphs = [];

  let sentenceStart = 0;
  let paragraph = [];

  tokens.forEach((token, i) => {
    const prev = tokens[i - 1];
    const next = tokens[i + 1];

    if (prev && text.slice(prev.end, token.start).includes("\n")) {
      paragraphs.push(paragraph);
      paragraph = [];
    }
    paragraph.push(i);

    const endsLine = !next || text.slice(token.end, next.start).includes("\n");
    const endsSentence =
      endsLine || (SENTENCE_END.test(token.text) && !ABBREVIATIONS.test(token.text));

    if (endsSentence) {
      sentences.push({
        first: sentenceStart,
        last: i,
        start: tokens[sentenceStart].start,
        end: token.end,
      });
      for (let k = sentenceStart; k <= i; k += 1) {
        sentenceOf[k] = sentences.length - 1;
      }
      sentenceStart = i + 1;
    }
  });

  if (paragraph.length) paragraphs.push(paragraph);

  return { tokens, sentences, sentenceOf, paragraphs };
}

// Word that contains (or follows) a character position
function tokenAt(tokens, pos) {
  let lo = 0;
  let hi = tokens.length - 1;
  let answer = Math.max(0, hi);

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (tokens[mid].end > pos) {
      answer = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  return answer;
}

// Short pieces of speech, so the browser voice does not cut out on long text
function makeChunks(structure, fromToken, maxLength = 180) {
  const { tokens, sentences, sentenceOf } = structure;
  if (!tokens.length) return [];

  const chunks = [];
  const firstSentence = sentenceOf[fromToken];

  for (let si = firstSentence; si < sentences.length; si += 1) {
    const sentence = sentences[si];
    let ti = si === firstSentence ? fromToken : sentence.first;

    while (ti <= sentence.last) {
      let end = ti;
      let length = 0;

      while (end <= sentence.last) {
        const wordLength = tokens[end].end - tokens[end].start + 1;
        if (length > 0 && length + wordLength > maxLength) break;
        length += wordLength;
        end += 1;
      }

      chunks.push({
        first: ti,
        last: end - 1,
        start: tokens[ti].start,
        end: tokens[end - 1].end,
      });
      ti = end;
    }
  }

  return chunks;
}

/* ------------------------------------------------------------------ */
/* ASSESSMENT -> STARTING SETTINGS                                     */
/* ------------------------------------------------------------------ */

const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

function loadResults() {
  try {
    const raw = localStorage.getItem(RESULTS_KEY);
    if (!raw) return null;

    const p = JSON.parse(raw);
    const g = p.gaze || {};

    return {
      comprehensionScore: num(p.comprehensionScore),
      trackingQuality: num(p.trackingQuality),
      averageResponseTime: num(p.averageResponseTime),
      gaze: {
        validSamples: num(g.validSamples),
        horizontalDeviation: num(g.horizontalDeviation),
        verticalDeviation: num(g.verticalDeviation),
        regressionRate: num(g.regressionRate),
      },
    };
  } catch {
    return null;
  }
}

// General screening heuristics, not clinical cut-offs
function suggestFromAssessment(r) {
  const g = r.gaze;
  const reliable = r.trackingQuality >= 50 && g.validSamples >= 100;
  const seconds = r.averageResponseTime / 1000;

  const patch = {
    fontSize: 22,
    lineHeight: 1.9,
    letterSpacing: 0.03,
    wordSpacing: 0.1,
    readingWidth: "medium",
    focusMode: false,
    speed: 1,
  };
  const why = [];

  if (reliable && g.regressionRate > 0.25) {
    patch.focusMode = true;
    patch.lineHeight = Math.max(patch.lineHeight, g.regressionRate > 0.4 ? 2.2 : 2.0);
    why.push("You often re-read, so focus mode and wider line spacing are on.");
  }

  if (r.comprehensionScore <= 67) {
    patch.speed = 0.85;
    why.push("A slightly slower voice can help understanding.");
  }

  if (seconds > 75) {
    const slow = seconds > 100;
    patch.fontSize = slow ? 26 : 24;
    patch.letterSpacing = slow ? 0.07 : 0.05;
    why.push("Larger text and more letter spacing.");
  }

  if (reliable && g.horizontalDeviation > 22) {
    patch.readingWidth = "narrow";
    why.push("Shorter lines of text.");
  }

  if (reliable && g.verticalDeviation > 18) {
    patch.lineHeight = Math.max(patch.lineHeight, 2.2);
    why.push("Extra space between lines.");
  }

  if (!why.length) {
    why.push("Your results show few difficulties, so a comfortable setup is used.");
  }

  return { patch, why };
}

function loadSettings(results) {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      if (!FONTS[merged.font]) merged.font = DEFAULT_SETTINGS.font;
      if (!THEMES[merged.theme]) merged.theme = DEFAULT_SETTINGS.theme;
      return merged;
    }
  } catch (error) {
    console.error("Unable to load accessibility settings:", error);
  }

  if (results) {
    const { speed, ...rest } = suggestFromAssessment(results).patch;
    return { ...DEFAULT_SETTINGS, ...rest };
  }

  return { ...DEFAULT_SETTINGS };
}

function loadPrefs(results) {
  try {
    const saved = localStorage.getItem(PREFS_KEY);
    if (saved) return { speed: 1, voiceURI: "", ...JSON.parse(saved) };
  } catch {
    /* fall through */
  }

  return {
    speed: results ? suggestFromAssessment(results).patch.speed : 1,
    voiceURI: "",
  };
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */

export default function RealtimeReader() {
  const location = useLocation();

  const [results] = useState(loadResults);
  const suggestion = useMemo(
    () => (results ? suggestFromAssessment(results) : null),
    [results]
  );

  const [text, setText] = useState(() => {
    const incoming = location.state?.text;
    if (typeof incoming === "string" && incoming.trim()) return incoming;

    try {
      const saved = localStorage.getItem(TEXT_KEY);
      if (saved !== null) return saved;
    } catch {
      /* storage unavailable */
    }
    return SAMPLE_TEXT;
  });

  const [status, setStatus] = useState("idle"); // idle | playing | paused
  const [currentWord, setCurrentWord] = useState(-1);

  const [speed, setSpeed] = useState(() => loadPrefs(results).speed);
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(
    () => loadPrefs(results).voiceURI
  );

  const [settings, setSettings] = useState(() => loadSettings(results));
  const [showSettings, setShowSettings] = useState(true);
  const [applied, setApplied] = useState(false);

  const displayRef = useRef(null);
  const runRef = useRef(0);
  const fallbackRef = useRef(null);
  const utteranceRef = useRef(null);
  const currentWordRef = useRef(-1);
  const statusRef = useRef("idle");
  const speakFromRef = useRef(() => {});
  const actionsRef = useRef({});

  statusRef.current = status;

  const structure = useMemo(() => buildStructure(text), [text]);
  const { tokens, sentences, sentenceOf, paragraphs } = structure;

  const wordCount = tokens.length;
  const characterCount = text.length;
  const isPlaying = status === "playing";
  const isPaused = status === "paused";

  const currentSentence = currentWord >= 0 ? sentenceOf[currentWord] ?? -1 : -1;

  const progress =
    currentWord >= 0 && wordCount > 0
      ? Math.min(100, Math.round(((currentWord + 1) / wordCount) * 100))
      : 0;

  const wordsLeft = wordCount - Math.max(0, currentWord + 1);
  const minutesLeft = Math.max(
    0,
    Math.round(wordsLeft / (160 * speed))
  );

  const voiceOptions = useMemo(
    () =>
      [...voices].sort(
        (a, b) =>
          Number(b.lang.toLowerCase().startsWith("en")) -
            Number(a.lang.toLowerCase().startsWith("en")) ||
          a.name.localeCompare(b.name)
      ),
    [voices]
  );

  /* ---------------------------- persistence ---------------------------- */

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* storage unavailable */
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ speed, voiceURI: selectedVoice })
      );
    } catch {
      /* storage unavailable */
    }
  }, [speed, selectedVoice]);

  useEffect(() => {
    try {
      localStorage.setItem(TEXT_KEY, text);
    } catch {
      /* storage unavailable */
    }
  }, [text]);

  function updateSetting(key, value) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  /* ------------------------------ fonts ------------------------------ */

  useEffect(() => {
    const font = FONTS[settings.font];
    if (!font.stylesheet) return;

    const id = `reader-font-${settings.font}`;
    if (document.getElementById(id)) return;

    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = font.stylesheet;
    document.head.appendChild(link);
  }, [settings.font]);

  /* ------------------------------ voices ------------------------------ */

  useEffect(() => {
    if (!SPEECH) return undefined;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);

      setSelectedVoice((current) => {
        if (available.some((v) => v.voiceURI === current)) return current;

        const english = available.find((v) =>
          v.lang?.toLowerCase().startsWith("en")
        );
        return english?.voiceURI || available[0]?.voiceURI || "";
      });
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    return () =>
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, []);

  /* ---------------------------- speech engine ---------------------------- */

  function clearFallback() {
    clearTimeout(fallbackRef.current);
    fallbackRef.current = null;
  }

  function show(index) {
    currentWordRef.current = index;
    setCurrentWord(index);
  }

  // Cancels speech and makes any callbacks from it harmless
  function haltEngine() {
    runRef.current += 1;
    clearFallback();
    if (SPEECH) window.speechSynthesis.cancel();
  }

  function speakFrom(startIndex) {
    if (!SPEECH || !tokens.length) return;

    const first = Math.max(0, Math.min(startIndex, tokens.length - 1));

    haltEngine();
    const run = runRef.current;

    const chunks = makeChunks(structure, first);
    const voice = voices.find((v) => v.voiceURI === selectedVoice);
    let next = 0;

    setStatus("playing");
    show(first);

    // For voices that never report word boundaries, estimate the timing
    const startFallback = (chunk) => {
      clearFallback();

      fallbackRef.current = setTimeout(() => {
        let i = chunk.first;

        const step = () => {
          if (run !== runRef.current || i > chunk.last) return;

          show(i);
          const token = tokens[i];
          i += 1;

          const ms = Math.max(
            140,
            ((token.end - token.start + 1) / (15 * speed)) * 1000
          );
          fallbackRef.current = setTimeout(step, ms);
        };

        step();
      }, 700);
    };

    const speakNext = () => {
      if (run !== runRef.current) return;

      if (next >= chunks.length) {
        clearFallback();
        setStatus("idle");
        show(-1);
        return;
      }

      const chunk = chunks[next];
      next += 1;

      const utterance = new SpeechSynthesisUtterance(
        text.slice(chunk.start, chunk.end)
      );
      utterance.rate = speed;
      utterance.pitch = 1;
      utterance.volume = 1;

      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }

      utterance.onstart = () => {
        if (run !== runRef.current) return;
        show(chunk.first);
        startFallback(chunk);
      };

      utterance.onboundary = (event) => {
        if (run !== runRef.current) return;
        if (event.name && event.name !== "word") return;

        clearFallback(); // real timing is available, so stop estimating
        show(tokenAt(tokens, chunk.start + event.charIndex));
      };

      utterance.onend = () => {
        if (run !== runRef.current) return;
        clearFallback();
        speakNext();
      };

      utterance.onerror = (event) => {
        if (run !== runRef.current) return;
        if (event.error === "canceled" || event.error === "interrupted") return;

        console.error("Speech synthesis error:", event);
        clearFallback();
        setStatus("idle");
      };

      // Keep a reference so the browser does not garbage-collect it mid-speech
      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    };

    // A short delay after cancel() avoids dropped speech in Chrome
    setTimeout(speakNext, 60);
  }

  speakFromRef.current = speakFrom;

  /* ------------------------------ controls ------------------------------ */

  function handlePlay() {
    if (!SPEECH || !tokens.length) return;
    if (status === "playing") return;

    const from = currentWordRef.current >= 0 ? currentWordRef.current : 0;
    speakFrom(from);
  }

  // Pausing stops the voice and remembers the word, which works on every
  // browser (native pause and resume is unreliable on some).
  function handlePause() {
    if (status !== "playing") return;
    haltEngine();
    setStatus("paused");
  }

  function handleStop() {
    haltEngine();
    setStatus("idle");
    show(-1);
  }

  function goSentence(direction) {
    if (!sentences.length) return;

    const word = currentWordRef.current;
    const current = word >= 0 ? sentenceOf[word] : -1;
    let target;

    if (direction < 0) {
      if (current < 0) {
        target = 0;
      } else {
        // First press restarts the sentence, a second press goes back one
        const startedLongAgo = word - sentences[current].first > 2;
        target = startedLongAgo || current === 0 ? current : current - 1;
      }
    } else {
      target = Math.min(sentences.length - 1, current + 1);
    }

    const first = sentences[target].first;

    if (statusRef.current === "playing") speakFrom(first);
    else show(first);
  }

  function handleSeek(event) {
    if (!tokens.length) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const index = Math.min(tokens.length - 1, Math.floor(fraction * tokens.length));

    if (statusRef.current === "playing") speakFrom(index);
    else show(index);
  }

  const handleWordClick = useCallback((index) => {
    speakFromRef.current(index);
  }, []);

  actionsRef.current = {
    play: handlePlay,
    pause: handlePause,
    stop: handleStop,
    previous: () => goSentence(-1),
    next: () => goSentence(1),
  };

  /* ------------------------------ text ------------------------------ */

  function handleTextChange(event) {
    handleStop();
    setText(event.target.value);
  }

  function handleClear() {
    handleStop();
    setText("");
  }

  function handleLoadSample() {
    handleStop();
    setText(SAMPLE_TEXT);
  }

  function applyAssessment() {
    if (!suggestion) return;
    const { speed: suggestedSpeed, ...rest } = suggestion.patch;

    setSettings((prev) => ({ ...prev, ...rest }));
    setSpeed(suggestedSpeed);
    setApplied(true);
    setTimeout(() => setApplied(false), 2500);
  }

  /* ----------------------------- side effects ----------------------------- */

  // Changing speed or voice while reading restarts from the current word
  useEffect(() => {
    if (statusRef.current !== "playing") return undefined;

    const timer = setTimeout(() => {
      speakFromRef.current(currentWordRef.current);
    }, 300);

    return () => clearTimeout(timer);
  }, [speed, selectedVoice]);

  // Keep the word being read in view
  useEffect(() => {
    if (!settings.autoScroll || status !== "playing" || currentWord < 0) return;

    const el = displayRef.current?.querySelector(`[data-i="${currentWord}"]`);
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < 120 || rect.bottom > window.innerHeight - 120) {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [currentWord, status, settings.autoScroll]);

  // Keyboard shortcuts (registered once, always uses the latest actions)
  useEffect(() => {
    function handleKeyboard(event) {
      const target = event.target;

      if (
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }

      const onButton = target instanceof HTMLButtonElement || target instanceof HTMLAnchorElement;
      const actions = actionsRef.current;

      if (event.code === "Space" && !onButton) {
        event.preventDefault();
        if (statusRef.current === "playing") actions.pause();
        else actions.play();
      } else if (event.key === "ArrowLeft") {
        actions.previous();
      } else if (event.key === "ArrowRight") {
        actions.next();
      } else if (event.key === "Escape") {
        actions.stop();
      }
    }

    window.addEventListener("keydown", handleKeyboard);
    return () => window.removeEventListener("keydown", handleKeyboard);
  }, []);

  // Stop speaking when leaving the page
  useEffect(() => {
    return () => {
      runRef.current += 1;
      clearTimeout(fallbackRef.current);
      if (SPEECH) window.speechSynthesis.cancel();
    };
  }, []);

  /* -------------------------------- UI -------------------------------- */

  const theme = THEMES[settings.theme];

  const widthClass =
    settings.readingWidth === "narrow"
      ? "max-w-xl"
      : settings.readingWidth === "wide"
      ? "max-w-5xl"
      : "max-w-3xl";

  const statusText = isPlaying
    ? "Reading aloud"
    : isPaused
    ? "Paused"
    : currentWord >= 0
    ? `Ready to start from word ${currentWord + 1}`
    : "Ready";

  return (
    <div className="min-h-screen bg-[#F5F7F6] px-4 py-6 text-[#27332F] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1380px]">
        {/* =================== PAGE HEADER =================== */}

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 inline-flex rounded-full bg-[#E7F2EF] px-3 py-1 text-xs font-semibold text-[#31746B]">
              Reading assistance
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-[#26332E] sm:text-3xl">
              Real-Time Reader
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#71807A]">
              Listen to your text while following the words on screen. Tap any
              word to start reading from there, and customize the reading
              experience to suit your needs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-lg border border-[#DCE5E1] bg-white px-3 py-2 text-xs text-[#69756F] shadow-sm">
              {wordCount} words
            </div>

            <div className="rounded-lg border border-[#DCE5E1] bg-white px-3 py-2 text-xs text-[#69756F] shadow-sm">
              {sentences.length} sentences
            </div>
          </div>
        </div>

        {/* =================== BROWSER WARNING =================== */}

        {!SPEECH && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">
            <h2 className="text-sm font-semibold text-red-800">
              Text-to-speech is unavailable
            </h2>

            <p className="mt-1 text-sm leading-5 text-red-700">
              Your browser does not currently support the speech features
              required by this reader. Please try a modern browser such as
              Chrome, Microsoft Edge or Safari.
            </p>
          </div>
        )}

        {/* =================== MAIN CONTENT =================== */}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          {/* =================== READER PANEL =================== */}

          <main className="min-w-0 overflow-hidden rounded-2xl border border-[#DDE6E2] bg-white shadow-sm">
            <div className="border-b border-[#E7ECEA] px-5 py-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-[#36433E]">
                    Reading workspace
                  </h2>

                  <p className="mt-1 text-xs text-[#89948F]">
                    Paste text below and start the reader.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="rounded-lg border border-[#D8E1DD] bg-white px-3 py-2 text-xs font-medium text-[#59665F] transition hover:bg-[#F6F8F7]"
                  >
                    Load sample
                  </button>

                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={!text}
                    className="rounded-lg border border-[#D8E1DD] bg-white px-3 py-2 text-xs font-medium text-[#59665F] transition hover:bg-[#F6F8F7] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>

            {/* TEXT INPUT */}

            <div className="p-5 sm:p-6">
              <label
                htmlFor="reader-input"
                className="mb-2 block text-sm font-semibold text-[#3B4742]"
              >
                Text to read
              </label>

              <textarea
                id="reader-input"
                value={text}
                onChange={handleTextChange}
                rows={6}
                placeholder="Paste an article, paragraph, study material, or any text here..."
                className="w-full resize-y rounded-xl border border-[#D7E0DC] bg-[#FBFCFB] p-4 text-sm leading-6 text-[#34413C] outline-none transition placeholder:text-[#A0AAA5] focus:border-[#397F76] focus:bg-white focus:ring-4 focus:ring-[#397F76]/10"
              />

              <div className="mt-2 flex justify-between text-xs text-[#89948F]">
                <span>{characterCount} characters</span>
                <span>{wordCount} words</span>
              </div>
            </div>

            {/* PLAYER */}

            <div className="border-y border-[#E7ECEA] bg-[#FBFCFB] px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                {!isPlaying ? (
                  <button
                    type="button"
                    onClick={handlePlay}
                    disabled={!SPEECH || !tokens.length}
                    className="rounded-lg bg-[#397F76] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2F6D66] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPaused ? "Resume" : "Play"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePause}
                    className="rounded-lg bg-[#397F76] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2F6D66]"
                  >
                    Pause
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleStop}
                  disabled={!isPlaying && !isPaused}
                  className="rounded-lg border border-[#D7E0DC] bg-white px-4 py-2.5 text-sm font-medium text-[#58655F] transition hover:bg-[#F3F6F4] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Stop
                </button>

                <div className="mx-1 hidden h-7 w-px bg-[#DDE5E1] sm:block" />

                <button
                  type="button"
                  onClick={() => goSentence(-1)}
                  disabled={!sentences.length}
                  className="rounded-lg border border-[#D7E0DC] bg-white px-4 py-2.5 text-sm font-medium text-[#58655F] transition hover:bg-[#F3F6F4] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() => goSentence(1)}
                  disabled={!sentences.length}
                  className="rounded-lg border border-[#D7E0DC] bg-white px-4 py-2.5 text-sm font-medium text-[#58655F] transition hover:bg-[#F3F6F4] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>

                <span
                  className="ml-auto text-xs text-[#89948F]"
                  role="status"
                  aria-live="polite"
                >
                  {statusText}
                </span>
              </div>
            </div>

            {/* PROGRESS */}

            <div className="px-5 pt-5 sm:px-6">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-[#68756F]">
                  Reading progress
                  {wordCount > 0 && ` · about ${minutesLeft} min left`}
                </span>

                <span className="text-xs font-semibold text-[#397F76]">
                  {progress}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label="Reading progress. Click to jump to a position."
                onClick={handleSeek}
                className="h-2.5 cursor-pointer overflow-hidden rounded-full bg-[#E3EAE7]"
              >
                <div
                  className="h-full rounded-full bg-[#397F76] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* READING DISPLAY */}

            <div className="p-5 sm:p-6">
              <div
                ref={displayRef}
                className="min-h-[300px] rounded-xl border border-[#DDE6E2] p-6 sm:p-8"
                style={{ backgroundColor: theme.bg, color: theme.text }}
              >
                <div
                  className={`mx-auto w-full ${widthClass}`}
                  style={{
                    fontFamily: FONTS[settings.font].css,
                    fontSize: `${settings.fontSize}px`,
                    lineHeight: settings.lineHeight,
                    letterSpacing: `${settings.letterSpacing}em`,
                    wordSpacing: `${settings.wordSpacing}em`,
                  }}
                >
                  {tokens.length === 0 ? (
                    <div className="flex min-h-[240px] items-center justify-center text-center">
                      <div>
                        <p className="font-medium opacity-70">
                          Your reading text will appear here.
                        </p>

                        <p className="mt-1 text-sm opacity-50">
                          Enter or paste text above to begin.
                        </p>
                      </div>
                    </div>
                  ) : (
                    paragraphs.map((paragraph, paragraphIndex) => (
                      <p key={paragraphIndex} className="mb-5 last:mb-0">
                        {paragraph.map((index, position) => {
                          const isCurrent = index === currentWord;
                          const inSentence =
                            settings.sentenceHighlight &&
                            currentSentence >= 0 &&
                            sentenceOf[index] === currentSentence;
                          const dimmed =
                            settings.focusMode &&
                            currentWord >= 0 &&
                            Math.abs(index - currentWord) > settings.focusWindow;

                          return (
                            <Fragment key={index}>
                              {position > 0 && " "}
                              <WordSpan
                                index={index}
                                word={tokens[index].text}
                                isCurrent={isCurrent}
                                inSentence={inSentence}
                                dimmed={dimmed}
                                onPick={handleWordClick}
                              />
                            </Fragment>
                          );
                        })}
                      </p>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* KEYBOARD SHORTCUTS */}

            <div className="border-t border-[#E7ECEA] bg-[#FBFCFB] px-5 py-3 sm:px-6">
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#89948F]">
                <span>
                  <kbd className="mr-1 rounded border border-[#D6DFDB] bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    Space
                  </kbd>
                  Play / pause
                </span>

                <span>
                  <kbd className="mr-1 rounded border border-[#D6DFDB] bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    Left
                  </kbd>
                  Previous sentence
                </span>

                <span>
                  <kbd className="mr-1 rounded border border-[#D6DFDB] bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    Right
                  </kbd>
                  Next sentence
                </span>

                <span>
                  <kbd className="mr-1 rounded border border-[#D6DFDB] bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    Esc
                  </kbd>
                  Stop
                </span>
              </div>
            </div>
          </main>

          {/* =================== SETTINGS PANEL =================== */}

          <aside className="h-fit overflow-hidden rounded-2xl border border-[#DDE6E2] bg-white shadow-sm">
            <div className="border-b border-[#E7ECEA] px-5 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-[#36433E]">
                    Reading settings
                  </h2>

                  <p className="mt-1 text-xs text-[#89948F]">
                    Customize your reading experience.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSettings((value) => !value)}
                  aria-expanded={showSettings}
                  className="text-xs font-medium text-[#397F76]"
                >
                  {showSettings ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {showSettings && (
              <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5">
                {/* Assessment */}

                <div className="rounded-xl border border-[#DCE8E4] bg-[#F3F8F6] p-4">
                  {suggestion ? (
                    <>
                      <p className="text-sm font-semibold text-[#31746B]">
                        From your assessment
                      </p>

                      <ul className="mt-2 space-y-1 text-xs leading-5 text-[#5E6C66]">
                        {suggestion.why.map((reason) => (
                          <li key={reason}>• {reason}</li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        onClick={applyAssessment}
                        className="mt-3 w-full rounded-lg bg-[#397F76] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#2F6D66]"
                      >
                        {applied ? "Applied" : "Use these settings"}
                      </button>

                      <p className="mt-2 text-[11px] leading-4 text-[#89948F]">
                        Suggestions only. This is not a diagnosis.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-[#31746B]">
                        Personalise this reader
                      </p>

                      <p className="mt-1 text-xs leading-5 text-[#5E6C66]">
                        Take the short reading assessment to get settings that
                        fit how you read.
                      </p>

                      <Link
                        to="/assessment"
                        className="mt-3 inline-flex rounded-lg bg-[#397F76] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#2F6D66]"
                      >
                        Take the assessment
                      </Link>
                    </>
                  )}
                </div>

                {/* Speed */}

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="speed"
                      className="text-sm font-medium text-[#3C4843]"
                    >
                      Reading speed
                    </label>

                    <span className="rounded-md bg-[#EFF4F2] px-2 py-1 text-xs font-semibold text-[#397F76]">
                      {speed.toFixed(2)}x
                    </span>
                  </div>

                  <input
                    id="speed"
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.05"
                    value={speed}
                    onChange={(event) => setSpeed(Number(event.target.value))}
                    className="mt-3 w-full accent-[#397F76]"
                  />

                  <div className="mt-1 flex justify-between text-[10px] text-[#9AA39F]">
                    <span>0.5x</span>
                    <span>2x</span>
                  </div>
                </div>

                {/* Voice */}

                <div>
                  <label
                    htmlFor="voice"
                    className="mb-2 block text-sm font-medium text-[#3C4843]"
                  >
                    Voice
                  </label>

                  <select
                    id="voice"
                    value={selectedVoice}
                    onChange={(event) => setSelectedVoice(event.target.value)}
                    className="w-full rounded-lg border border-[#D7E0DC] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#397F76] focus:ring-4 focus:ring-[#397F76]/10"
                  >
                    {voiceOptions.length === 0 ? (
                      <option value="">Browser default</option>
                    ) : (
                      voiceOptions.map((voice) => (
                        <option key={voice.voiceURI} value={voice.voiceURI}>
                          {voice.name} ({voice.lang})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* Font */}

                <div>
                  <label
                    htmlFor="font"
                    className="mb-2 block text-sm font-medium text-[#3C4843]"
                  >
                    Reading font
                  </label>

                  <select
                    id="font"
                    value={settings.font}
                    onChange={(event) => updateSetting("font", event.target.value)}
                    className="w-full rounded-lg border border-[#D7E0DC] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#397F76] focus:ring-4 focus:ring-[#397F76]/10"
                  >
                    {Object.entries(FONTS).map(([value, font]) => (
                      <option key={value} value={value}>
                        {font.label}
                      </option>
                    ))}
                  </select>
                </div>

                <RangeSetting
                  id="font-size"
                  label="Font size"
                  value={settings.fontSize}
                  min={14}
                  max={36}
                  step={1}
                  display={`${settings.fontSize}px`}
                  onChange={(value) => updateSetting("fontSize", value)}
                />

                <RangeSetting
                  id="line-height"
                  label="Line spacing"
                  value={settings.lineHeight}
                  min={1.2}
                  max={2.6}
                  step={0.1}
                  display={settings.lineHeight.toFixed(1)}
                  onChange={(value) => updateSetting("lineHeight", value)}
                />

                <RangeSetting
                  id="letter-spacing"
                  label="Letter spacing"
                  value={settings.letterSpacing}
                  min={0}
                  max={0.15}
                  step={0.01}
                  display={`${settings.letterSpacing.toFixed(2)}em`}
                  onChange={(value) => updateSetting("letterSpacing", value)}
                />

                <RangeSetting
                  id="word-spacing"
                  label="Word spacing"
                  value={settings.wordSpacing}
                  min={0}
                  max={0.5}
                  step={0.02}
                  display={`${settings.wordSpacing.toFixed(2)}em`}
                  onChange={(value) => updateSetting("wordSpacing", value)}
                />

                {/* Reading width */}

                <div>
                  <p className="text-sm font-medium text-[#3C4843]">
                    Reading width
                  </p>

                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {["narrow", "medium", "wide"].map((width) => (
                      <button
                        key={width}
                        type="button"
                        onClick={() => updateSetting("readingWidth", width)}
                        aria-pressed={settings.readingWidth === width}
                        className={`rounded-lg border px-2 py-2 text-xs font-medium capitalize transition ${
                          settings.readingWidth === width
                            ? "border-[#397F76] bg-[#EAF4F1] text-[#397F76]"
                            : "border-[#D7E0DC] text-[#68756F] hover:bg-[#F6F8F7]"
                        }`}
                      >
                        {width}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Colour */}

                <div>
                  <p className="text-sm font-medium text-[#3C4843]">
                    Background colour
                  </p>

                  <div className="mt-2 grid grid-cols-7 gap-1.5">
                    {Object.entries(THEMES).map(([id, item]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateSetting("theme", id)}
                        aria-pressed={settings.theme === id}
                        aria-label={item.label}
                        title={item.label}
                        className={`h-9 rounded-lg border text-xs font-bold transition ${
                          settings.theme === id
                            ? "border-[#397F76] ring-2 ring-[#397F76]/30"
                            : "border-[#D7E0DC] hover:border-[#B9C7C1]"
                        }`}
                        style={{ backgroundColor: item.bg, color: item.text }}
                      >
                        Aa
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toggle settings */}

                <div className="space-y-4 border-t border-[#E7ECEA] pt-5">
                  <Toggle
                    label="Sentence highlight"
                    enabled={settings.sentenceHighlight}
                    onChange={() =>
                      updateSetting("sentenceHighlight", !settings.sentenceHighlight)
                    }
                  />

                  <Toggle
                    label="Focus mode"
                    enabled={settings.focusMode}
                    onChange={() => updateSetting("focusMode", !settings.focusMode)}
                  />

                  {settings.focusMode && (
                    <RangeSetting
                      id="focus-window"
                      label="Words kept clear"
                      value={settings.focusWindow}
                      min={2}
                      max={20}
                      step={1}
                      display={`${settings.focusWindow}`}
                      onChange={(value) => updateSetting("focusWindow", value)}
                    />
                  )}

                  <Toggle
                    label="Follow while reading"
                    enabled={settings.autoScroll}
                    onChange={() => updateSetting("autoScroll", !settings.autoScroll)}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setSettings({ ...DEFAULT_SETTINGS })}
                  className="w-full rounded-lg border border-[#D7E0DC] bg-white px-3 py-2.5 text-sm font-medium text-[#58655F] transition hover:bg-[#F6F8F7]"
                >
                  Reset display settings
                </button>
              </div>
            )}

            {/* Session information */}

            <div className="border-t border-[#E7ECEA] bg-[#FBFCFB] p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#89948F]">
                Session
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-[#E0E7E3] bg-white p-3">
                  <p className="text-lg font-semibold text-[#35423D]">
                    {wordCount}
                  </p>

                  <p className="text-[11px] text-[#89948F]">Words</p>
                </div>

                <div className="rounded-lg border border-[#E0E7E3] bg-white p-3">
                  <p className="text-lg font-semibold text-[#35423D]">
                    {sentences.length}
                  </p>

                  <p className="text-[11px] text-[#89948F]">Sentences</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SMALL COMPONENTS                                                    */
/* ------------------------------------------------------------------ */

// Memoised so only the words whose highlight changes are redrawn
const WordSpan = memo(function WordSpan({
  index,
  word,
  isCurrent,
  inSentence,
  dimmed,
  onPick,
}) {
  let classes =
    "cursor-pointer rounded-md px-1 py-0.5 transition-colors duration-100 hover:bg-black/5";

  if (inSentence) classes += " bg-[#397F76]/15";
  if (isCurrent) classes += " !bg-[#397F76] text-white shadow-sm";
  if (dimmed) classes += " opacity-35";

  return (
    <span data-i={index} onClick={() => onPick(index)} className={classes}>
      {word}
    </span>
  );
});

function RangeSetting({ id, label, value, min, max, step, display, onChange }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-[#3C4843]">
          {label}
        </label>

        <span className="text-xs text-[#89948F]">{display}</span>
      </div>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-3 w-full accent-[#397F76]"
      />
    </div>
  );
}

function Toggle({ label, enabled, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-[#58655F]">{label}</span>

      <button
        type="button"
        onClick={onChange}
        aria-pressed={enabled}
        aria-label={label}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          enabled ? "bg-[#397F76]" : "bg-[#CBD5D1]"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
            enabled ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}