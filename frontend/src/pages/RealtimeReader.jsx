import { useEffect, useMemo, useRef, useState } from "react";

const SAMPLE_TEXT =
  "Reading becomes easier when you have control over how information is displayed. This reader allows you to listen to text while following each word on the screen. You can adjust the reading speed, font size, spacing, and reading width to create a comfortable reading experience.";

const DEFAULT_SETTINGS = {
  font: "system",
  fontSize: 18,
  lineHeight: 1.8,
  letterSpacing: 0.02,
  readingWidth: "medium",
  sentenceHighlight: true,
  focusMode: false,
};

export default function RealtimeReader() {
  const [text, setText] = useState(SAMPLE_TEXT);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [speed, setSpeed] = useState(1);

  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState("");

  const [currentWord, setCurrentWord] = useState(-1);
  const [currentSentence, setCurrentSentence] = useState(-1);

  const [settings, setSettings] =
    useState(DEFAULT_SETTINGS);

  const [showSettings, setShowSettings] = useState(true);

  const [speechSupported, setSpeechSupported] =
    useState(true);

  const utteranceRef = useRef(null);

  /*
   * -------------------------------------------------------
   * Load saved accessibility settings
   * -------------------------------------------------------
   */

  useEffect(() => {
    try {
      const saved = localStorage.getItem(
        "readease-accessibility"
      );

      if (saved) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...JSON.parse(saved),
        });
      }
    } catch (error) {
      console.error(
        "Unable to load accessibility settings:",
        error
      );
    }
  }, []);

  /*
   * -------------------------------------------------------
   * Browser speech support
   * -------------------------------------------------------
   */

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !window.speechSynthesis ||
      typeof window.SpeechSynthesisUtterance ===
        "undefined"
    ) {
      setSpeechSupported(false);
      return;
    }

    setSpeechSupported(true);

    const loadVoices = () => {
      const availableVoices =
        window.speechSynthesis.getVoices();

      setVoices(availableVoices);

      if (
        availableVoices.length > 0 &&
        !selectedVoice
      ) {
        const englishVoice = availableVoices.find(
          (voice) =>
            voice.lang
              ?.toLowerCase()
              .startsWith("en")
        );

        setSelectedVoice(
          englishVoice?.voiceURI ||
            availableVoices[0].voiceURI
        );
      }
    };

    loadVoices();

    window.speechSynthesis.onvoiceschanged =
      loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [selectedVoice]);

  /*
   * -------------------------------------------------------
   * Stop speech when leaving page
   * -------------------------------------------------------
   */

  useEffect(() => {
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  /*
   * -------------------------------------------------------
   * Split text into words
   * -------------------------------------------------------
   */

  const words = useMemo(() => {
    return text.match(/\S+/g) || [];
  }, [text]);

  /*
   * -------------------------------------------------------
   * Split text into sentences
   * -------------------------------------------------------
   */

  const sentences = useMemo(() => {
    if (!text.trim()) {
      return [];
    }

    return (
      text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []
    );
  }, [text]);

  const wordCount = words.length;

  const characterCount = text.length;

  /*
   * -------------------------------------------------------
   * Reading progress
   * -------------------------------------------------------
   */

  const progress =
    currentWord >= 0 && wordCount > 0
      ? Math.min(
          100,
          Math.round(
            ((currentWord + 1) / wordCount) * 100
          )
        )
      : 0;

  /*
   * -------------------------------------------------------
   * Get sentence index for current word
   * -------------------------------------------------------
   */

  function getSentenceIndex(wordIndex) {
    let wordCounter = 0;

    for (
      let i = 0;
      i < sentences.length;
      i += 1
    ) {
      const sentenceWords =
        sentences[i].trim().match(/\S+/g) || [];

      const sentenceLength =
        sentenceWords.length;

      if (
        wordIndex >= wordCounter &&
        wordIndex <
          wordCounter + sentenceLength
      ) {
        return i;
      }

      wordCounter += sentenceLength;
    }

    return -1;
  }

  /*
   * -------------------------------------------------------
   * Find first word of sentence
   * -------------------------------------------------------
   */

  function getFirstWordOfSentence(sentenceIndex) {
    let wordIndex = 0;

    for (let i = 0; i < sentenceIndex; i += 1) {
      wordIndex +=
        sentences[i]
          .trim()
          .match(/\S+/g)?.length || 0;
    }

    return wordIndex;
  }

  /*
   * -------------------------------------------------------
   * Start speech from a specific word
   * -------------------------------------------------------
   */

  function speakFromWord(startIndex = 0) {
    if (!speechSupported || !text.trim()) {
      return;
    }

    window.speechSynthesis.cancel();

    const wordsToSpeak =
      words.slice(startIndex);

    if (wordsToSpeak.length === 0) {
      return;
    }

    const speechText =
      wordsToSpeak.join(" ");

    const utterance =
      new SpeechSynthesisUtterance(
        speechText
      );

    utterance.rate = speed;
    utterance.pitch = 1;
    utterance.volume = 1;

    const voice = voices.find(
      (item) =>
        item.voiceURI === selectedVoice
    );

    if (voice) {
      utterance.voice = voice;
    }

    /*
     * Real-time speech boundary event.
     */

    utterance.onboundary = (event) => {
      if (event.name !== "word") {
        return;
      }

      const spokenBefore =
        speechText.slice(
          0,
          event.charIndex
        );

      const wordsAlreadySpoken =
        spokenBefore.trim() === ""
          ? 0
          : spokenBefore
              .trim()
              .split(/\s+/).length;

      const actualIndex =
        startIndex + wordsAlreadySpoken;

      setCurrentWord(actualIndex);

      setCurrentSentence(
        getSentenceIndex(actualIndex)
      );
    };

    utterance.onstart = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    utterance.onpause = () => {
      setIsPaused(true);
    };

    utterance.onresume = () => {
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentWord(-1);
      setCurrentSentence(-1);
    };

    utterance.onerror = (event) => {
      if (
        event.error !== "canceled" &&
        event.error !== "interrupted"
      ) {
        console.error(
          "Speech synthesis error:",
          event
        );
      }

      setIsPlaying(false);
      setIsPaused(false);
    };

    utteranceRef.current = utterance;

    window.speechSynthesis.speak(
      utterance
    );
  }

  /*
   * -------------------------------------------------------
   * Play
   * -------------------------------------------------------
   */

  function handlePlay() {
    if (!speechSupported) {
      return;
    }

    if (!text.trim()) {
      return;
    }

    if (isPaused) {
      window.speechSynthesis.resume();

      setIsPaused(false);
      setIsPlaying(true);

      return;
    }

    speakFromWord(
      currentWord >= 0
        ? currentWord
        : 0
    );
  }

  /*
   * -------------------------------------------------------
   * Pause
   * -------------------------------------------------------
   */

  function handlePause() {
    if (!window.speechSynthesis) {
      return;
    }

    window.speechSynthesis.pause();

    setIsPaused(true);
  }

  /*
   * -------------------------------------------------------
   * Stop
   * -------------------------------------------------------
   */

  function handleStop() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    setIsPlaying(false);
    setIsPaused(false);
    setCurrentWord(-1);
    setCurrentSentence(-1);
  }

  /*
   * -------------------------------------------------------
   * Previous sentence
   * -------------------------------------------------------
   */

  function handlePreviousSentence() {
    if (sentences.length === 0) {
      return;
    }

    let targetSentence;

    if (currentSentence <= 0) {
      targetSentence = 0;
    } else {
      targetSentence =
        currentSentence - 1;
    }

    const targetWord =
      getFirstWordOfSentence(
        targetSentence
      );

    setCurrentSentence(
      targetSentence
    );

    setCurrentWord(targetWord);

    if (isPlaying) {
      speakFromWord(targetWord);
    }
  }

  /*
   * -------------------------------------------------------
   * Next sentence
   * -------------------------------------------------------
   */

  function handleNextSentence() {
    if (sentences.length === 0) {
      return;
    }

    const targetSentence = Math.min(
      sentences.length - 1,
      currentSentence + 1
    );

    const targetWord =
      getFirstWordOfSentence(
        targetSentence
      );

    setCurrentSentence(
      targetSentence
    );

    setCurrentWord(targetWord);

    if (isPlaying) {
      speakFromWord(targetWord);
    }
  }

  /*
   * -------------------------------------------------------
   * Text change
   * -------------------------------------------------------
   */

  function handleTextChange(event) {
    handleStop();

    setText(event.target.value);
  }

  /*
   * -------------------------------------------------------
   * Clear text
   * -------------------------------------------------------
   */

  function handleClear() {
    handleStop();

    setText("");
  }

  /*
   * -------------------------------------------------------
   * Load sample text
   * -------------------------------------------------------
   */

  function handleLoadSample() {
    handleStop();

    setText(SAMPLE_TEXT);
  }

  /*
   * -------------------------------------------------------
   * Update accessibility settings
   * -------------------------------------------------------
   */

  function updateSetting(key, value) {
    const updated = {
      ...settings,
      [key]: value,
    };

    setSettings(updated);

    localStorage.setItem(
      "readease-accessibility",
      JSON.stringify(updated)
    );
  }

  /*
   * -------------------------------------------------------
   * Keyboard shortcuts
   * -------------------------------------------------------
   */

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

      if (event.code === "Space") {
        event.preventDefault();

        if (isPlaying && !isPaused) {
          handlePause();
        } else {
          handlePlay();
        }
      }

      if (
        event.key === "ArrowLeft"
      ) {
        handlePreviousSentence();
      }

      if (
        event.key === "ArrowRight"
      ) {
        handleNextSentence();
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyboard
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyboard
      );
    };
  }, [
    isPlaying,
    isPaused,
    currentSentence,
    currentWord,
    text,
    speed,
    selectedVoice,
    voices,
  ]);

  return (
    <div className="min-h-screen bg-[#F5F7F6] px-4 py-6 text-[#27332F] sm:px-6 lg:px-8">

      <div className="mx-auto max-w-[1380px]">

        {/* =================================================
            PAGE HEADER
        ================================================= */}

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">

          <div>

            <div className="mb-2 inline-flex rounded-full bg-[#E7F2EF] px-3 py-1 text-xs font-semibold text-[#31746B]">
              Reading assistance
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-[#26332E] sm:text-3xl">
              Real-Time Reader
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#71807A]">
              Listen to your text while following the
              words on screen. Customize the reading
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

        {/* =================================================
            BROWSER WARNING
        ================================================= */}

        {!speechSupported && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">

            <h2 className="text-sm font-semibold text-red-800">
              Text-to-speech is unavailable
            </h2>

            <p className="mt-1 text-sm leading-5 text-red-700">
              Your browser does not currently support
              the speech features required by this reader.
              Please try a modern browser such as Chrome
              or Microsoft Edge.
            </p>

          </div>
        )}

        {/* =================================================
            MAIN CONTENT
        ================================================= */}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">

          {/* =================================================
              READER PANEL
          ================================================= */}

          <main className="min-w-0 overflow-hidden rounded-2xl border border-[#DDE6E2] bg-white shadow-sm">

            {/* Panel header */}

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

            {/* =================================================
                TEXT INPUT
            ================================================= */}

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
                rows={7}
                placeholder="Paste an article, paragraph, study material, or any text here..."
                className="w-full resize-y rounded-xl border border-[#D7E0DC] bg-[#FBFCFB] p-4 text-sm leading-6 text-[#34413C] outline-none transition placeholder:text-[#A0AAA5] focus:border-[#397F76] focus:bg-white focus:ring-4 focus:ring-[#397F76]/10"
              />

              <div className="mt-2 flex justify-between text-xs text-[#89948F]">

                <span>
                  {characterCount} characters
                </span>

                <span>
                  {wordCount} words
                </span>

              </div>

            </div>

            {/* =================================================
                PLAYER
            ================================================= */}

            <div className="border-y border-[#E7ECEA] bg-[#FBFCFB] px-5 py-4 sm:px-6">

              <div className="flex flex-wrap items-center gap-2">

                {!isPlaying || isPaused ? (
                  <button
                    type="button"
                    onClick={handlePlay}
                    disabled={
                      !speechSupported ||
                      !text.trim()
                    }
                    className="rounded-lg bg-[#397F76] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2F6D66] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPaused
                      ? "Resume"
                      : "Play"}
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
                  disabled={
                    !isPlaying &&
                    !isPaused
                  }
                  className="rounded-lg border border-[#D7E0DC] bg-white px-4 py-2.5 text-sm font-medium text-[#58655F] transition hover:bg-[#F3F6F4] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Stop
                </button>

                <div className="mx-1 hidden h-7 w-px bg-[#DDE5E1] sm:block" />

                <button
                  type="button"
                  onClick={
                    handlePreviousSentence
                  }
                  className="rounded-lg border border-[#D7E0DC] bg-white px-4 py-2.5 text-sm font-medium text-[#58655F] transition hover:bg-[#F3F6F4]"
                >
                  Previous
                </button>

                <button
                  type="button"
                  onClick={
                    handleNextSentence
                  }
                  className="rounded-lg border border-[#D7E0DC] bg-white px-4 py-2.5 text-sm font-medium text-[#58655F] transition hover:bg-[#F3F6F4]"
                >
                  Next
                </button>

              </div>

            </div>

            {/* =================================================
                PROGRESS
            ================================================= */}

            <div className="px-5 pt-5 sm:px-6">

              <div className="mb-2 flex items-center justify-between">

                <span className="text-xs font-medium text-[#68756F]">
                  Reading progress
                </span>

                <span className="text-xs font-semibold text-[#397F76]">
                  {progress}%
                </span>

              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-[#E3EAE7]">

                <div
                  className="h-full rounded-full bg-[#397F76] transition-all duration-200"
                  style={{
                    width: `${progress}%`,
                  }}
                />

              </div>

            </div>

            {/* =================================================
                READING DISPLAY
            ================================================= */}

            <div className="p-5 sm:p-6">

              <div
                className={`
                  min-h-[300px]
                  rounded-xl
                  border
                  border-[#DDE6E2]
                  bg-[#FAF9F3]
                  p-6
                  sm:p-8
                  ${settings.focusMode ? "bg-[#F4F1E8]" : ""}
                `}
              >

                <div
                  className={`
                    mx-auto w-full
                    ${
                      settings.readingWidth ===
                      "narrow"
                        ? "max-w-xl"
                        : settings.readingWidth ===
                          "wide"
                        ? "max-w-5xl"
                        : "max-w-3xl"
                    }
                    ${
                      settings.font ===
                      "opendyslexic"
                        ? "font-opendyslexic"
                        : settings.font ===
                          "serif"
                        ? "font-serif"
                        : "font-sans"
                    }
                  `}
                  style={{
                    fontSize: `${settings.fontSize}px`,
                    lineHeight:
                      settings.lineHeight,
                    letterSpacing: `${settings.letterSpacing}em`,
                  }}
                >

                  {words.length === 0 ? (
                    <div className="flex min-h-[240px] items-center justify-center text-center">

                      <div>

                        <p className="font-medium text-[#68756F]">
                          Your reading text will appear here.
                        </p>

                        <p className="mt-1 text-sm text-[#929C97]">
                          Enter or paste text above to begin.
                        </p>

                      </div>

                    </div>
                  ) : (
                    <p className="text-[#293631]">

                      {words.map(
                        (word, index) => {

                          const isCurrent =
                            index ===
                            currentWord;

                          const sentenceIndex =
                            getSentenceIndex(
                              index
                            );

                          const isSentence =
                            sentenceIndex ===
                            currentSentence;

                          let classes =
                            "mr-1 inline-block rounded-md px-1 py-0.5 transition-all duration-100";

                          if (
                            settings.sentenceHighlight &&
                            isSentence
                          ) {
                            classes +=
                              " bg-[#E9F3F0]";
                          }

                          if (isCurrent) {
                            classes +=
                              " bg-[#397F76] text-white shadow-sm";
                          }

                          if (
                            settings.focusMode &&
                            currentWord >= 0 &&
                            Math.abs(
                              index -
                                currentWord
                            ) > 5
                          ) {
                            classes +=
                              " opacity-35";
                          }

                          return (
                            <span
                              key={`${index}-${word}`}
                              className={
                                classes
                              }
                            >
                              {word}
                            </span>
                          );
                        }
                      )}

                    </p>
                  )}

                </div>

              </div>

            </div>

            {/* =================================================
                KEYBOARD SHORTCUTS
            ================================================= */}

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

              </div>

            </div>

          </main>

          {/* =================================================
              SETTINGS PANEL
          ================================================= */}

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
                  onClick={() =>
                    setShowSettings(
                      (value) => !value
                    )
                  }
                  className="text-xs font-medium text-[#397F76]"
                >
                  {showSettings
                    ? "Hide"
                    : "Show"}
                </button>

              </div>

            </div>

            {showSettings && (
              <div className="space-y-6 p-5">

                {/* Speed */}

                <div>

                  <div className="flex items-center justify-between">

                    <label className="text-sm font-medium text-[#3C4843]">
                      Reading speed
                    </label>

                    <span className="rounded-md bg-[#EFF4F2] px-2 py-1 text-xs font-semibold text-[#397F76]">
                      {speed}x
                    </span>

                  </div>

                  <input
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.25"
                    value={speed}
                    onChange={(event) =>
                      setSpeed(
                        Number(
                          event.target.value
                        )
                      )
                    }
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
                    onChange={(event) =>
                      setSelectedVoice(
                        event.target.value
                      )
                    }
                    className="w-full rounded-lg border border-[#D7E0DC] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#397F76] focus:ring-4 focus:ring-[#397F76]/10"
                  >

                    {voices.length === 0 ? (
                      <option value="">
                        Browser default
                      </option>
                    ) : (
                      voices.map(
                        (voice) => (
                          <option
                            key={
                              voice.voiceURI
                            }
                            value={
                              voice.voiceURI
                            }
                          >
                            {voice.name}{" "}
                            ({voice.lang})
                          </option>
                        )
                      )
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
                    onChange={(event) =>
                      updateSetting(
                        "font",
                        event.target.value
                      )
                    }
                    className="w-full rounded-lg border border-[#D7E0DC] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#397F76] focus:ring-4 focus:ring-[#397F76]/10"
                  >

                    <option value="system">
                      System UI
                    </option>

                    <option value="opendyslexic">
                      OpenDyslexic
                    </option>

                    <option value="serif">
                      Serif
                    </option>

                  </select>

                </div>

                {/* Font size */}

                <RangeSetting
                  label="Font size"
                  value={settings.fontSize}
                  min={14}
                  max={30}
                  step={1}
                  display={`${settings.fontSize}px`}
                  onChange={(value) =>
                    updateSetting(
                      "fontSize",
                      value
                    )
                  }
                />

                {/* Line height */}

                <RangeSetting
                  label="Line spacing"
                  value={settings.lineHeight}
                  min={1.2}
                  max={2.5}
                  step={0.1}
                  display={settings.lineHeight.toFixed(
                    1
                  )}
                  onChange={(value) =>
                    updateSetting(
                      "lineHeight",
                      value
                    )
                  }
                />

                {/* Reading width */}

                <div>

                  <p className="text-sm font-medium text-[#3C4843]">
                    Reading width
                  </p>

                  <div className="mt-2 grid grid-cols-3 gap-1.5">

                    {[
                      "narrow",
                      "medium",
                      "wide",
                    ].map(
                      (width) => (
                        <button
                          key={width}
                          type="button"
                          onClick={() =>
                            updateSetting(
                              "readingWidth",
                              width
                            )
                          }
                          className={`rounded-lg border px-2 py-2 text-xs font-medium capitalize transition ${
                            settings.readingWidth ===
                            width
                              ? "border-[#397F76] bg-[#EAF4F1] text-[#397F76]"
                              : "border-[#D7E0DC] text-[#68756F] hover:bg-[#F6F8F7]"
                          }`}
                        >
                          {width}
                        </button>
                      )
                    )}

                  </div>

                </div>

                {/* Toggle settings */}

                <div className="space-y-4 border-t border-[#E7ECEA] pt-5">

                  <Toggle
                    label="Sentence highlight"
                    enabled={
                      settings.sentenceHighlight
                    }
                    onChange={() =>
                      updateSetting(
                        "sentenceHighlight",
                        !settings.sentenceHighlight
                      )
                    }
                  />

                  <Toggle
                    label="Focus mode"
                    enabled={
                      settings.focusMode
                    }
                    onChange={() =>
                      updateSetting(
                        "focusMode",
                        !settings.focusMode
                      )
                    }
                  />

                </div>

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

                  <p className="text-[11px] text-[#89948F]">
                    Words
                  </p>

                </div>

                <div className="rounded-lg border border-[#E0E7E3] bg-white p-3">

                  <p className="text-lg font-semibold text-[#35423D]">
                    {sentences.length}
                  </p>

                  <p className="text-[11px] text-[#89948F]">
                    Sentences
                  </p>

                </div>

              </div>

            </div>

          </aside>

        </div>

      </div>
    </div>
  );
}

/*
 * ===========================================================
 * RANGE SETTING
 * ===========================================================
 */

function RangeSetting({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}) {
  return (
    <div>

      <div className="flex items-center justify-between">

        <label className="text-sm font-medium text-[#3C4843]">
          {label}
        </label>

        <span className="text-xs text-[#89948F]">
          {display}
        </span>

      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) =>
          onChange(
            Number(event.target.value)
          )
        }
        className="mt-3 w-full accent-[#397F76]"
      />

    </div>
  );
}

/*
 * ===========================================================
 * TOGGLE
 * ===========================================================
 */

function Toggle({
  label,
  enabled,
  onChange,
}) {
  return (
    <div className="flex items-center justify-between gap-4">

      <span className="text-sm text-[#58655F]">
        {label}
      </span>

      <button
        type="button"
        onClick={onChange}
        aria-pressed={enabled}
        className={`relative h-6 w-11 rounded-full transition ${
          enabled
            ? "bg-[#397F76]"
            : "bg-[#CBD5D1]"
        }`}
      >

        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
            enabled
              ? "translate-x-6"
              : "translate-x-1"
          }`}
        />

      </button>

    </div>
  );
}