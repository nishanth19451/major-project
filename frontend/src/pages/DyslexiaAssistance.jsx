import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const SETTINGS_KEY = "readease_accessibility_settings";

const defaultSettings = {
  fontSize: 20,
  lineHeight: 1.8,
  letterSpacing: 0.04,
  maxWidth: 760,
  fontFamily: "readable",
  theme: "warm",
  highlightSentence: true,
};

const sampleText = `Reading should feel comfortable and manageable.

If a paragraph feels difficult to follow, breaking it into smaller sections can make the information easier to process.

ReadEase helps reduce visual clutter by allowing you to change the way text appears on the screen.

You can adjust the font size, spacing, reading width and highlighting to find the settings that work best for you.`;

export default function DyslexiaAssistance() {
  const { user } = useAuth();

  const userName =
    user?.name ||
    user?.username ||
    user?.email?.split("@")[0] ||
    "User";

  const firstName =
    userName.trim().split(" ")[0];

  const [text, setText] = useState("");
  const [settings, setSettings] =
    useState(defaultSettings);

  const [isReading, setIsReading] =
    useState(false);

  const [isPaused, setIsPaused] =
    useState(false);

  const [currentSentence, setCurrentSentence] =
    useState(-1);

  const [showSettings, setShowSettings] =
    useState(true);

  const speechRef = useRef(null);

  /*
   * Load saved accessibility preferences.
   */
  useEffect(() => {
    try {
      const saved =
        localStorage.getItem(
          SETTINGS_KEY
        );

      if (saved) {
        setSettings({
          ...defaultSettings,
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
   * Save accessibility preferences.
   */
  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify(settings)
      );
    } catch (error) {
      console.error(
        "Unable to save accessibility settings:",
        error
      );
    }
  }, [settings]);

  /*
   * Clean speech synthesis when leaving the page.
   */
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  /*
   * Split the user's text into readable sentences.
   */
  const sentences = useMemo(() => {
    if (!text.trim()) {
      return [];
    }

    return text
      .trim()
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean);
  }, [text]);

  /*
   * Update one accessibility setting.
   */
  const updateSetting = (
    key,
    value
  ) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  /*
   * Load example text.
   */
  const loadSampleText = () => {
    stopReading();
    setText(sampleText);
    setCurrentSentence(-1);
  };

  /*
   * Clear the reader.
   */
  const clearText = () => {
    stopReading();
    setText("");
    setCurrentSentence(-1);
  };

  /*
   * Reset all accessibility settings.
   */
  const resetSettings = () => {
    setSettings(defaultSettings);
  };

  /*
   * Speech synthesis.
   *
   * This uses the browser's built-in text-to-speech
   * capability, so no external API is required.
   */
  const startReading = () => {
    if (!text.trim()) {
      return;
    }

    if (
      !("speechSynthesis" in window)
    ) {
      alert(
        "Text-to-speech is not supported by this browser."
      );

      return;
    }

    window.speechSynthesis.cancel();

    setIsReading(true);
    setIsPaused(false);
    setCurrentSentence(0);

    readSentence(0);
  };

  /*
   * Read one sentence at a time.
   *
   * Reading sentence-by-sentence lets us highlight
   * the sentence currently being spoken.
   */
  const readSentence = (index) => {
    if (
      index >= sentences.length
    ) {
      setIsReading(false);
      setIsPaused(false);
      setCurrentSentence(-1);

      return;
    }

    const sentence =
      sentences[index];

    const utterance =
      new SpeechSynthesisUtterance(
        sentence
      );

    utterance.rate = 0.85;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setCurrentSentence(index);
      setIsReading(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      if (!window.speechSynthesis.paused) {
        readSentence(index + 1);
      }
    };

    utterance.onerror = () => {
      setIsReading(false);
      setIsPaused(false);
      setCurrentSentence(-1);
    };

    speechRef.current = utterance;

    window.speechSynthesis.speak(
      utterance
    );
  };

  /*
   * Pause reading.
   */
  const pauseReading = () => {
    if (
      !window.speechSynthesis.speaking
    ) {
      return;
    }

    window.speechSynthesis.pause();
    setIsPaused(true);
  };

  /*
   * Resume reading.
   */
  const resumeReading = () => {
    if (
      !window.speechSynthesis.paused
    ) {
      return;
    }

    window.speechSynthesis.resume();
    setIsPaused(false);
  };

  /*
   * Stop reading completely.
   */
  const stopReading = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setIsReading(false);
    setIsPaused(false);
    setCurrentSentence(-1);
    speechRef.current = null;
  };

  /*
   * Change font family.
   */
  const fontClass = {
    readable:
      "font-sans",
    dyslexic:
      "font-[Arial]",
    system:
      "font-[system-ui]",
  };

  /*
   * Theme styles.
   */
  const themeClasses = {
    warm:
      "bg-[#FFFDF7] text-[#263238]",
    cream:
      "bg-[#F7F4EA] text-[#263238]",
    white:
      "bg-white text-[#263238]",
  };

  return (
    <div className="min-h-screen w-full bg-[#F6F8F6]">

      <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">

        {/* =================================================
            PAGE HEADER
        ================================================= */}

        <section className="rounded-2xl border border-[#E1E6E3] bg-white p-5 shadow-sm sm:p-6">

          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

            <div>

              <div className="flex items-center gap-2 text-sm font-medium text-[#397F76]">

                <Link
                  to="/dashboard"
                  className="hover:underline"
                >
                  Dashboard
                </Link>

                <span className="text-[#A1AAA6]">
                  /
                </span>

                <span>
                  Dyslexia Assistance
                </span>

              </div>

              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#263238] sm:text-3xl">
                Reading Assistance
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#66737A]">
                Welcome, {firstName}. Adjust the
                appearance of your text and use
                reading assistance tools to make
                difficult content easier to follow.
              </p>

            </div>

            <div className="flex items-center gap-3">

              <button
                type="button"
                onClick={loadSampleText}
                className="rounded-lg border border-[#397F76] px-4 py-2.5 text-sm font-medium text-[#397F76] transition hover:bg-[#F0F6F4]"
              >
                Try Example
              </button>

              <button
                type="button"
                onClick={clearText}
                className="rounded-lg border border-[#D7DEDA] px-4 py-2.5 text-sm font-medium text-[#52605B] transition hover:bg-[#F7F8F7]"
              >
                Clear
              </button>

            </div>

          </div>

        </section>

        {/* =================================================
            WORKSPACE
        ================================================= */}

        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">

          {/* =================================================
              READING AREA
          ================================================= */}

          <main className="min-w-0">

            <section className="overflow-hidden rounded-2xl border border-[#E1E6E3] bg-white shadow-sm">

              {/* READER HEADER */}

              <div className="flex flex-col gap-3 border-b border-[#E8ECE9] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">

                <div>

                  <h2 className="text-base font-semibold text-[#263238]">
                    Reading Area
                  </h2>

                  <p className="mt-0.5 text-xs text-[#7A8580]">
                    Your changes appear immediately.
                  </p>

                </div>

                <div className="flex items-center gap-2">

                  {isReading && (
                    <span className="rounded-full bg-[#EAF4F1] px-3 py-1 text-xs font-medium text-[#397F76]">
                      Reading active
                    </span>
                  )}

                  {!text.trim() && (
                    <span className="rounded-full bg-[#F1F3F2] px-3 py-1 text-xs text-[#77827D]">
                      Waiting for text
                    </span>
                  )}

                </div>

              </div>

              {/* TEXT INPUT */}

              <div className="border-b border-[#E8ECE9] p-5">

                <label
                  htmlFor="reading-text"
                  className="text-sm font-semibold text-[#263238]"
                >
                  Enter or paste your text
                </label>

                <textarea
                  id="reading-text"
                  value={text}
                  onChange={(event) => {
                    stopReading();
                    setText(
                      event.target.value
                    );
                  }}
                  placeholder="Paste a paragraph, article, study material or any other text you want to make easier to read..."
                  className="mt-3 min-h-[150px] w-full resize-y rounded-xl border border-[#DCE2DE] bg-[#FAFBFA] p-4 text-sm leading-6 text-[#263238] outline-none transition placeholder:text-[#9AA39F] focus:border-[#397F76] focus:ring-2 focus:ring-[#397F76]/10"
                />

                <div className="mt-2 flex justify-between text-xs text-[#8A9490]">

                  <span>
                    {text.length.toLocaleString()} characters
                  </span>

                  <span>
                    {sentences.length}{" "}
                    {sentences.length === 1
                      ? "sentence"
                      : "sentences"}
                  </span>

                </div>

              </div>

              {/* READER */}

              <div
                className={`min-h-[430px] p-5 transition-colors sm:p-8 ${themeClasses[settings.theme]}`}
              >

                <div
                  className={`mx-auto transition-all ${fontClass[settings.fontFamily]}`}
                  style={{
                    maxWidth: `${settings.maxWidth}px`,
                    fontSize: `${settings.fontSize}px`,
                    lineHeight:
                      settings.lineHeight,
                    letterSpacing: `${settings.letterSpacing}em`,
                  }}
                >

                  {sentences.length > 0 ? (
                    <div className="space-y-4">

                      {sentences.map(
                        (
                          sentence,
                          index
                        ) => (
                          <p
                            key={`${sentence}-${index}`}
                            className={`rounded-lg px-2 py-1 transition-all duration-200 ${
                              settings.highlightSentence &&
                              currentSentence ===
                                index
                                ? "bg-[#DCEFEA] text-[#1F5F58] shadow-sm"
                                : ""
                            }`}
                          >
                            {sentence}
                          </p>
                        )
                      )}

                    </div>
                  ) : (
                    <div className="flex min-h-[350px] items-center justify-center">

                      <div className="max-w-md text-center">

                        <h3 className="text-xl font-semibold text-[#3B4542]">
                          Your reading space
                        </h3>

                        <p className="mt-3 text-sm leading-6 text-[#77827D]">
                          Paste or type text above to
                          see how ReadEase can change
                          its appearance for easier
                          reading.
                        </p>

                        <button
                          type="button"
                          onClick={loadSampleText}
                          className="mt-5 rounded-lg bg-[#397F76] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2F6D66]"
                        >
                          Load Example Text
                        </button>

                      </div>

                    </div>
                  )}

                </div>

              </div>

              {/* READING CONTROLS */}

              <div className="border-t border-[#E8ECE9] bg-white p-4 sm:p-5">

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                  <div className="flex flex-wrap gap-2">

                    {!isReading ? (
                      <button
                        type="button"
                        onClick={startReading}
                        disabled={!text.trim()}
                        className="rounded-lg bg-[#397F76] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2F6D66] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Read Aloud
                      </button>
                    ) : isPaused ? (
                      <button
                        type="button"
                        onClick={resumeReading}
                        className="rounded-lg bg-[#397F76] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2F6D66]"
                      >
                        Resume
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={pauseReading}
                        className="rounded-lg border border-[#397F76] px-4 py-2.5 text-sm font-semibold text-[#397F76] hover:bg-[#F0F6F4]"
                      >
                        Pause
                      </button>
                    )}

                    {isReading && (
                      <button
                        type="button"
                        onClick={stopReading}
                        className="rounded-lg border border-[#D7DEDA] px-4 py-2.5 text-sm font-medium text-[#52605B] hover:bg-[#F7F8F7]"
                      >
                        Stop
                      </button>
                    )}

                  </div>

                  {currentSentence >= 0 &&
                    sentences.length > 0 && (
                      <p className="text-xs text-[#7A8580]">
                        Sentence{" "}
                        {currentSentence + 1}{" "}
                        of{" "}
                        {sentences.length}
                      </p>
                    )}

                </div>

              </div>

            </section>

          </main>

          {/* =================================================
              ACCESSIBILITY SETTINGS
          ================================================= */}

          <aside className="min-w-0">

            <section className="rounded-2xl border border-[#E1E6E3] bg-white shadow-sm">

              <button
                type="button"
                onClick={() =>
                  setShowSettings(
                    (previous) =>
                      !previous
                  )
                }
                className="flex w-full items-center justify-between border-b border-[#E8ECE9] p-5 text-left"
              >

                <div>

                  <h2 className="text-base font-semibold text-[#263238]">
                    Reading Settings
                  </h2>

                  <p className="mt-1 text-xs text-[#7A8580]">
                    Customize your reading experience.
                  </p>

                </div>

                <span className="text-sm text-[#397F76]">
                  {showSettings
                    ? "Hide"
                    : "Show"}
                </span>

              </button>

              {showSettings && (
                <div className="space-y-6 p-5">

                  {/* FONT SIZE */}

                  <SettingGroup
                    title="Font size"
                    description={`${settings.fontSize}px`}
                  >

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          updateSetting(
                            "fontSize",
                            Math.max(
                              14,
                              settings.fontSize -
                                1
                            )
                          )
                        }
                        className="h-10 w-10 rounded-lg border border-[#D8DFDB] text-lg text-[#39443F] hover:bg-[#F5F7F6]"
                      >
                        −
                      </button>

                      <div className="flex-1 rounded-lg bg-[#F3F5F4] px-3 py-2 text-center text-sm font-medium text-[#39443F]">
                        {settings.fontSize}px
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          updateSetting(
                            "fontSize",
                            Math.min(
                              34,
                              settings.fontSize +
                                1
                            )
                          )
                        }
                        className="h-10 w-10 rounded-lg border border-[#D8DFDB] text-lg text-[#39443F] hover:bg-[#F5F7F6]"
                      >
                        +
                      </button>

                    </div>

                  </SettingGroup>

                  {/* LINE SPACING */}

                  <SettingGroup
                    title="Line spacing"
                    description={settings.lineHeight.toFixed(
                      1
                    )}
                  >

                    <input
                      type="range"
                      min="1.3"
                      max="2.5"
                      step="0.1"
                      value={
                        settings.lineHeight
                      }
                      onChange={(event) =>
                        updateSetting(
                          "lineHeight",
                          Number(
                            event.target.value
                          )
                        )
                      }
                      className="w-full accent-[#397F76]"
                    />

                    <div className="mt-2 flex justify-between text-[11px] text-[#8A9490]">
                      <span>Compact</span>
                      <span>Comfortable</span>
                      <span>Wide</span>
                    </div>

                  </SettingGroup>

                  {/* LETTER SPACING */}

                  <SettingGroup
                    title="Letter spacing"
                    description={`${settings.letterSpacing.toFixed(
                      2
                    )}em`}
                  >

                    <input
                      type="range"
                      min="0"
                      max="0.12"
                      step="0.01"
                      value={
                        settings.letterSpacing
                      }
                      onChange={(event) =>
                        updateSetting(
                          "letterSpacing",
                          Number(
                            event.target.value
                          )
                        )
                      }
                      className="w-full accent-[#397F76]"
                    />

                  </SettingGroup>

                  {/* TEXT WIDTH */}

                  <SettingGroup
                    title="Reading width"
                    description={`${settings.maxWidth}px`}
                  >

                    <input
                      type="range"
                      min="500"
                      max="900"
                      step="20"
                      value={
                        settings.maxWidth
                      }
                      onChange={(event) =>
                        updateSetting(
                          "maxWidth",
                          Number(
                            event.target.value
                          )
                        )
                      }
                      className="w-full accent-[#397F76]"
                    />

                    <div className="mt-2 flex justify-between text-[11px] text-[#8A9490]">
                      <span>Narrow</span>
                      <span>Wide</span>
                    </div>

                  </SettingGroup>

                  {/* FONT */}

                  <SettingGroup
                    title="Reading font"
                    description="Choose a comfortable typeface"
                  >

                    <div className="grid gap-2">

                      <FontButton
                        active={
                          settings.fontFamily ===
                          "readable"
                        }
                        onClick={() =>
                          updateSetting(
                            "fontFamily",
                            "readable"
                          )
                        }
                        title="Readable Sans"
                        preview="Clean and simple"
                      />

                      <FontButton
                        active={
                          settings.fontFamily ===
                          "dyslexic"
                        }
                        onClick={() =>
                          updateSetting(
                            "fontFamily",
                            "dyslexic"
                          )
                        }
                        title="Arial"
                        preview="Familiar letter shapes"
                      />

                      <FontButton
                        active={
                          settings.fontFamily ===
                          "system"
                        }
                        onClick={() =>
                          updateSetting(
                            "fontFamily",
                            "system"
                          )
                        }
                        title="System"
                        preview="Your device font"
                      />

                    </div>

                  </SettingGroup>

                  {/* BACKGROUND */}

                  <SettingGroup
                    title="Reading background"
                    description="Reduce harsh contrast"
                  >

                    <div className="grid grid-cols-3 gap-2">

                      <ThemeButton
                        active={
                          settings.theme ===
                          "warm"
                        }
                        onClick={() =>
                          updateSetting(
                            "theme",
                            "warm"
                          )
                        }
                        label="Warm"
                        className="bg-[#FFFDF7]"
                      />

                      <ThemeButton
                        active={
                          settings.theme ===
                          "cream"
                        }
                        onClick={() =>
                          updateSetting(
                            "theme",
                            "cream"
                          )
                        }
                        label="Cream"
                        className="bg-[#F7F4EA]"
                      />

                      <ThemeButton
                        active={
                          settings.theme ===
                          "white"
                        }
                        onClick={() =>
                          updateSetting(
                            "theme",
                            "white"
                          )
                        }
                        label="White"
                        className="bg-white"
                      />

                    </div>

                  </SettingGroup>

                  {/* HIGHLIGHT */}

                  <div className="flex items-center justify-between rounded-xl bg-[#F7F9F8] p-3">

                    <div>

                      <p className="text-sm font-medium text-[#263238]">
                        Sentence highlighting
                      </p>

                      <p className="mt-0.5 text-xs text-[#7A8580]">
                        Highlight text while reading aloud.
                      </p>

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateSetting(
                          "highlightSentence",
                          !settings.highlightSentence
                        )
                      }
                      className={`relative h-6 w-11 rounded-full transition ${
                        settings.highlightSentence
                          ? "bg-[#397F76]"
                          : "bg-[#CBD2CE]"
                      }`}
                      aria-label="Toggle sentence highlighting"
                    >

                      <span
                        className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                          settings.highlightSentence
                            ? "left-6"
                            : "left-1"
                        }`}
                      />

                    </button>

                  </div>

                  {/* RESET */}

                  <button
                    type="button"
                    onClick={resetSettings}
                    className="w-full rounded-lg border border-[#D8DFDB] px-4 py-2.5 text-sm font-medium text-[#52605B] hover:bg-[#F7F8F7]"
                  >
                    Reset Reading Settings
                  </button>

                </div>
              )}

            </section>

            {/* PRIVACY INFORMATION */}

            <div className="mt-4 rounded-2xl border border-[#D7E7E3] bg-[#F0F7F5] p-4">

              <p className="text-sm font-semibold text-[#2F6D66]">
                Your reading preferences
              </p>

              <p className="mt-1 text-xs leading-5 text-[#60716C]">
                Your display preferences are saved
                locally in this browser. The reading
                tools work directly on the page.
              </p>

              <Link
                to="/accessibility"
                className="mt-3 inline-block text-xs font-semibold text-[#397F76]"
              >
                Manage accessibility
              </Link>

            </div>

          </aside>

        </div>

      </div>

    </div>
  );
}

/* =========================================================
   SETTING GROUP
========================================================= */

function SettingGroup({
  title,
  description,
  children,
}) {
  return (
    <div>

      <div className="mb-3">

        <p className="text-sm font-semibold text-[#263238]">
          {title}
        </p>

        <p className="mt-0.5 text-xs text-[#7A8580]">
          {description}
        </p>

      </div>

      {children}

    </div>
  );
}

/* =========================================================
   FONT BUTTON
========================================================= */

function FontButton({
  active,
  onClick,
  title,
  preview,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border p-3 text-left transition ${
        active
          ? "border-[#397F76] bg-[#F0F7F5]"
          : "border-[#E1E6E3] hover:border-[#BFD3CE]"
      }`}
    >

      <p className="text-sm font-medium text-[#263238]">
        {title}
      </p>

      <p className="mt-0.5 text-xs text-[#7A8580]">
        {preview}
      </p>

    </button>
  );
}

/* =========================================================
   THEME BUTTON
========================================================= */

function ThemeButton({
  active,
  onClick,
  label,
  className,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-2 text-center transition ${
        active
          ? "border-[#397F76] ring-2 ring-[#397F76]/10"
          : "border-[#DCE2DE]"
      }`}
    >

      <span
        className={`mx-auto block h-8 rounded border border-[#E1E5E2] ${className}`}
      />

      <span className="mt-1 block text-[11px] text-[#66737A]">
        {label}
      </span>

    </button>
  );
}