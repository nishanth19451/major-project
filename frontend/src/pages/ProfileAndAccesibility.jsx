import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const DEFAULT_SETTINGS = {
  font: "system",
  fontSize: 18,
  letterSpacing: 0.02,
  lineHeight: 1.7,
  readingWidth: "medium",
  sentenceHighlight: true,
  focusLine: false,
  highContrast: false,
  reducedMotion: false,
  background: "soft",
};

const FONT_OPTIONS = [
  {
    value: "system",
    label: "System UI",
    description: "Clean and familiar",
    className: "font-sans",
  },
  {
    value: "opendyslexic",
    label: "OpenDyslexic",
    description: "Dyslexia-friendly font",
    className: "font-opendyslexic",
  },
  {
    value: "serif",
    label: "Readable Serif",
    description: "Traditional reading style",
    className: "font-serif",
  },
];

const BACKGROUND_OPTIONS = [
  {
    value: "soft",
    label: "Soft",
    color: "bg-[#F8FAF9]",
  },
  {
    value: "cream",
    label: "Warm",
    color: "bg-[#FAF7EF]",
  },
  {
    value: "white",
    label: "White",
    color: "bg-white",
  },
];

export default function ProfileAndAccessibility() {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
  });

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");

  const [saved, setSaved] = useState(false);

  const [activeSection, setActiveSection] = useState("accessibility");

  /*
   * Load saved user information and accessibility settings.
   */

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("readease-user");
      const savedSettings = localStorage.getItem(
        "readease-accessibility"
      );

      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);

        setProfile({
          name: parsedUser.name || "",
          email: parsedUser.email || "",
        });
      }

      if (savedSettings) {
        const parsedSettings = JSON.parse(savedSettings);

        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsedSettings,
        });
      }
    } catch (error) {
      console.error("Unable to load saved ReadEase settings:", error);
    }
  }, []);

  /*
   * Update a single accessibility setting.
   */

  const updateSetting = (key, value) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSaved(false);
  };

  /*
   * Save profile and accessibility settings.
   */

  const handleSave = () => {
    try {
      const existingUser = localStorage.getItem("readease-user");

      let userData = {};

      if (existingUser) {
        userData = JSON.parse(existingUser);
      }

      const updatedUser = {
        ...userData,
        name: profile.name.trim(),
        email: profile.email.trim(),
      };

      localStorage.setItem(
        "readease-user",
        JSON.stringify(updatedUser)
      );

      localStorage.setItem(
        "readease-accessibility",
        JSON.stringify(settings)
      );

      setSaved(true);

      setTimeout(() => {
        setSaved(false);
      }, 3000);
    } catch (error) {
      console.error("Unable to save ReadEase settings:", error);
    }
  };

  /*
   * Reset accessibility settings.
   */

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    setSaved(false);
  };

  /*
   * Determine preview background.
   */

  const previewBackground = {
    soft: "bg-[#F8FAF9]",
    cream: "bg-[#FAF7EF]",
    white: "bg-white",
  }[settings.background];

  /*
   * Determine reading width.
   */

  const previewWidth = {
    narrow: "max-w-md",
    medium: "max-w-2xl",
    wide: "max-w-4xl",
  }[settings.readingWidth];

  /*
   * Determine font.
   */

  const previewFont = {
    system: "font-sans",
    opendyslexic: "font-opendyslexic",
    serif: "font-serif",
  }[settings.font];

  return (
    <div className="min-h-screen bg-[#F5F7F5] px-4 py-6 text-[#263238] sm:px-6 lg:px-8">

      <div className="mx-auto max-w-[1400px]">

        {/* =====================================================
            PAGE HEADER
        ====================================================== */}

        <div className="mb-6">

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

            <div>

              <p className="text-sm font-semibold text-[#397F76]">
                Account settings
              </p>

              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#263238] sm:text-3xl">
                Profile & Accessibility
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#71807A]">
                Manage your account information and customize
                ReadEase to create a reading experience that works
                better for you.
              </p>

            </div>

            <Link
              to="/dashboard"
              className="inline-flex w-fit items-center rounded-lg border border-[#D9E2DE] bg-white px-4 py-2.5 text-sm font-medium text-[#43514C] no-underline shadow-sm transition hover:bg-[#F7F9F8]"
            >
              Back to dashboard
            </Link>

          </div>

        </div>

        {/* =====================================================
            MAIN LAYOUT
        ====================================================== */}

        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">

          {/* =================================================
              SIDEBAR
          ================================================== */}

          <aside className="h-fit rounded-2xl border border-[#DFE6E2] bg-white p-2 shadow-sm">

            <button
              type="button"
              onClick={() => setActiveSection("accessibility")}
              className={`w-full rounded-xl px-4 py-3 text-left text-sm transition ${activeSection === "accessibility"
                  ? "bg-[#EAF4F1] font-semibold text-[#397F76]"
                  : "text-[#66736E] hover:bg-[#F5F7F6]"
                }`}
            >
              <span className="block">
                Accessibility
              </span>

              <span className="mt-0.5 block text-xs font-normal text-[#87928E]">
                Reading preferences
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection("profile")}
              className={`mt-1 w-full rounded-xl px-4 py-3 text-left text-sm transition ${activeSection === "profile"
                  ? "bg-[#EAF4F1] font-semibold text-[#397F76]"
                  : "text-[#66736E] hover:bg-[#F5F7F6]"
                }`}
            >
              <span className="block">
                Profile
              </span>

              <span className="mt-0.5 block text-xs font-normal text-[#87928E]">
                Account information
              </span>
            </button>

          </aside>

          {/* =================================================
              CONTENT
          ================================================== */}

          <main className="min-w-0">

            {/* =================================================
                PROFILE SECTION
            ================================================== */}

            {activeSection === "profile" && (
              <section className="rounded-2xl border border-[#DFE6E2] bg-white shadow-sm">

                <div className="border-b border-[#E5EAE7] px-5 py-5 sm:px-7">

                  <h2 className="text-lg font-semibold text-[#2D3A36]">
                    Profile information
                  </h2>

                  <p className="mt-1 text-sm text-[#78847F]">
                    Keep your account information up to date.
                  </p>

                </div>

                <div className="space-y-6 px-5 py-6 sm:px-7">

                  {/* Name */}

                  <div>

                    <label
                      htmlFor="profile-name"
                      className="mb-2 block text-sm font-medium text-[#394640]"
                    >
                      Full name
                    </label>

                    <input
                      id="profile-name"
                      type="text"
                      value={profile.name}
                      onChange={(event) => {
                        setProfile((current) => ({
                          ...current,
                          name: event.target.value,
                        }));

                        setSaved(false);
                      }}
                      placeholder="Enter your name"
                      className="w-full rounded-xl border border-[#D8E1DD] bg-white px-4 py-3 text-sm text-[#33413C] outline-none transition placeholder:text-[#9AA5A0] focus:border-[#397F76] focus:ring-4 focus:ring-[#397F76]/10"
                    />

                  </div>

                  {/* Email */}

                  <div>

                    <label
                      htmlFor="profile-email"
                      className="mb-2 block text-sm font-medium text-[#394640]"
                    >
                      Email address
                    </label>

                    <input
                      id="profile-email"
                      type="email"
                      value={profile.email}
                      onChange={(event) => {
                        setProfile((current) => ({
                          ...current,
                          email: event.target.value,
                        }));

                        setSaved(false);
                      }}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-[#D8E1DD] bg-white px-4 py-3 text-sm text-[#33413C] outline-none transition placeholder:text-[#9AA5A0] focus:border-[#397F76] focus:ring-4 focus:ring-[#397F76]/10"
                    />

                  </div>

                  {/* Password */}

                  <div>

                    <label
                      htmlFor="profile-password"
                      className="mb-2 block text-sm font-medium text-[#394640]"
                    >
                      Change password
                    </label>

                    <div className="relative">

                      <input
                        id="profile-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(event) =>
                          setPassword(event.target.value)
                        }
                        placeholder="Enter a new password"
                        className="w-full rounded-xl border border-[#D8E1DD] bg-white px-4 py-3 pr-24 text-sm text-[#33413C] outline-none transition placeholder:text-[#9AA5A0] focus:border-[#397F76] focus:ring-4 focus:ring-[#397F76]/10"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowPassword((current) => !current)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-[#397F76] hover:bg-[#EDF6F3]"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>

                    </div>

                    <p className="mt-2 text-xs text-[#8A9590]">
                      Password changes should be connected to your
                      backend authentication system when deployed.
                    </p>

                  </div>

                </div>

              </section>
            )}

            {/* =================================================
                ACCESSIBILITY SECTION
            ================================================== */}

            {activeSection === "accessibility" && (
              <div className="space-y-6">

                {/* Typography */}

                <section className="rounded-2xl border border-[#DFE6E2] bg-white shadow-sm">

                  <div className="border-b border-[#E5EAE7] px-5 py-5 sm:px-7">

                    <h2 className="text-lg font-semibold text-[#2D3A36]">
                      Typography
                    </h2>

                    <p className="mt-1 text-sm text-[#78847F]">
                      Change how text appears throughout your
                      reading experience.
                    </p>

                  </div>

                  <div className="space-y-6 px-5 py-6 sm:px-7">

                    {/* Font */}

                    <div>

                      <label className="text-sm font-medium text-[#394640]">
                        Reading font
                      </label>

                      <div className="mt-3 grid gap-3 sm:grid-cols-3">

                        {FONT_OPTIONS.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() =>
                              updateSetting(
                                "font",
                                option.value
                              )
                            }
                            className={`rounded-xl border p-4 text-left transition ${settings.font === option.value
                                ? "border-[#397F76] bg-[#EDF6F3] ring-2 ring-[#397F76]/10"
                                : "border-[#DFE6E2] bg-white hover:border-[#C6D5D0]"
                              }`}
                          >

                            <p
                              className={`text-base font-medium text-[#34413C] ${option.className}`}
                            >
                              {option.label}
                            </p>

                            <p className="mt-1 text-xs text-[#89948F]">
                              {option.description}
                            </p>

                          </button>
                        ))}

                      </div>

                    </div>

                    {/* Font size */}

                    <RangeSetting
                      label="Font size"
                      description="Increase or decrease the size of reading text."
                      value={`${settings.fontSize}px`}
                      min={14}
                      max={28}
                      step={1}
                      inputValue={settings.fontSize}
                      onChange={(value) =>
                        updateSetting("fontSize", value)
                      }
                    />

                    {/* Letter spacing */}

                    <RangeSetting
                      label="Letter spacing"
                      description="Give individual letters more room when needed."
                      value={`${settings.letterSpacing.toFixed(2)}em`}
                      min={0}
                      max={0.12}
                      step={0.01}
                      inputValue={settings.letterSpacing}
                      onChange={(value) =>
                        updateSetting("letterSpacing", value)
                      }
                    />

                    {/* Line height */}

                    <RangeSetting
                      label="Line spacing"
                      description="Increase space between lines to make paragraphs easier to follow."
                      value={settings.lineHeight.toFixed(1)}
                      min={1.2}
                      max={2.4}
                      step={0.1}
                      inputValue={settings.lineHeight}
                      onChange={(value) =>
                        updateSetting("lineHeight", value)
                      }
                    />

                    {/* Reading width */}

                    <div>

                      <label className="text-sm font-medium text-[#394640]">
                        Reading width
                      </label>

                      <div className="mt-3 grid grid-cols-3 gap-2">

                        {["narrow", "medium", "wide"].map(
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
                              className={`rounded-lg border px-3 py-2.5 text-sm font-medium capitalize transition ${settings.readingWidth === width
                                  ? "border-[#397F76] bg-[#EDF6F3] text-[#397F76]"
                                  : "border-[#DDE5E1] bg-white text-[#66736E] hover:bg-[#F7F9F8]"
                                }`}
                            >
                              {width}
                            </button>
                          )
                        )}

                      </div>

                    </div>

                  </div>

                </section>

                {/* Reading assistance */}

                <section className="rounded-2xl border border-[#DFE6E2] bg-white shadow-sm">

                  <div className="border-b border-[#E5EAE7] px-5 py-5 sm:px-7">

                    <h2 className="text-lg font-semibold text-[#2D3A36]">
                      Reading assistance
                    </h2>

                    <p className="mt-1 text-sm text-[#78847F]">
                      Enable features that can make reading easier
                      to follow.
                    </p>

                  </div>

                  <div className="divide-y divide-[#E8ECEA]">

                    <SettingToggle
                      title="Sentence highlighting"
                      description="Highlight the sentence currently being read."
                      enabled={settings.sentenceHighlight}
                      onChange={() =>
                        updateSetting(
                          "sentenceHighlight",
                          !settings.sentenceHighlight
                        )
                      }
                    />

                    <SettingToggle
                      title="Focus line"
                      description="Keep attention on a smaller horizontal reading area."
                      enabled={settings.focusLine}
                      onChange={() =>
                        updateSetting(
                          "focusLine",
                          !settings.focusLine
                        )
                      }
                    />

                    <SettingToggle
                      title="High contrast"
                      description="Increase contrast between reading text and the background."
                      enabled={settings.highContrast}
                      onChange={() =>
                        updateSetting(
                          "highContrast",
                          !settings.highContrast
                        )
                      }
                    />

                    <SettingToggle
                      title="Reduced motion"
                      description="Reduce interface transitions and movement."
                      enabled={settings.reducedMotion}
                      onChange={() =>
                        updateSetting(
                          "reducedMotion",
                          !settings.reducedMotion
                        )
                      }
                    />

                  </div>

                </section>

                {/* Background */}

                <section className="rounded-2xl border border-[#DFE6E2] bg-white shadow-sm">

                  <div className="border-b border-[#E5EAE7] px-5 py-5 sm:px-7">

                    <h2 className="text-lg font-semibold text-[#2D3A36]">
                      Reading background
                    </h2>

                    <p className="mt-1 text-sm text-[#78847F]">
                      Select a background that feels comfortable for
                      longer reading sessions.
                    </p>

                  </div>

                  <div className="grid gap-3 p-5 sm:grid-cols-3 sm:p-7">

                    {BACKGROUND_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          updateSetting(
                            "background",
                            option.value
                          )
                        }
                        className={`rounded-xl border p-3 text-left transition ${settings.background === option.value
                            ? "border-[#397F76] ring-2 ring-[#397F76]/10"
                            : "border-[#DFE6E2] hover:border-[#C6D5D0]"
                          }`}
                      >

                        <div
                          className={`h-20 rounded-lg border border-[#E1E5E3] ${option.color}`}
                        />

                        <p className="mt-3 text-sm font-medium text-[#394640]">
                          {option.label}
                        </p>

                      </button>
                    ))}

                  </div>

                </section>

                {/* Live Preview */}

                <section className="rounded-2xl border border-[#DFE6E2] bg-white shadow-sm">

                  <div className="border-b border-[#E5EAE7] px-5 py-5 sm:px-7">

                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">

                      <div>

                        <h2 className="text-lg font-semibold text-[#2D3A36]">
                          Live reading preview
                        </h2>

                        <p className="mt-1 text-sm text-[#78847F]">
                          See how your current settings affect
                          reading content.
                        </p>

                      </div>

                      <span className="rounded-lg bg-[#EDF6F3] px-3 py-1.5 text-xs font-medium text-[#397F76]">
                        Preview
                      </span>

                    </div>

                  </div>

                  <div className="p-5 sm:p-7">

                    <div
                      className={`rounded-xl border border-[#E0E6E3] p-5 transition-all ${previewBackground
                        } ${settings.highContrast
                          ? "text-[#111816]"
                          : "text-[#394640]"
                        }`}
                    >

                      <div
                        className={`mx-auto w-full ${previewWidth} ${previewFont}`}
                        style={{
                          fontSize: `${settings.fontSize}px`,
                          letterSpacing: `${settings.letterSpacing}em`,
                          lineHeight: settings.lineHeight,
                        }}
                      >

                        <p
                          className={
                            settings.focusLine
                              ? "rounded-md bg-[#E8F1EE] px-3 py-1"
                              : ""
                          }
                        >
                          Reading becomes more manageable when the
                          page gives you control over how information
                          is displayed.
                        </p>

                        <p
                          className={`mt-5 rounded-md px-3 py-1 transition-all ${settings.sentenceHighlight
                              ? "bg-[#DCEFEA]"
                              : ""
                            }`}
                        >
                          Adjusting spacing and typography can help
                          create a more comfortable reading environment.
                        </p>

                        <p className="mt-5">
                          You can change these preferences at any time
                          from your accessibility settings.
                        </p>

                      </div>

                    </div>

                  </div>

                </section>

              </div>
            )}

            {/* =================================================
                SAVE CONTROLS
            ================================================== */}

            <div className="mt-6 flex flex-col justify-between gap-3 rounded-2xl border border-[#DFE6E2] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">

              <div>

                {saved ? (
                  <>
                    <p className="text-sm font-semibold text-[#397F76]">
                      Settings saved
                    </p>

                    <p className="mt-0.5 text-xs text-[#7C8984]">
                      Your preferences are stored in this browser.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-medium text-[#3D4944]">
                      Changes are ready to save
                    </p>

                    <p className="mt-0.5 text-xs text-[#7C8984]">
                      Save your preferences to keep them after
                      refreshing the page.
                    </p>
                  </>
                )}

              </div>

              <div className="flex gap-2">

                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg border border-[#D9E2DE] bg-white px-4 py-2.5 text-sm font-medium text-[#596660] transition hover:bg-[#F5F7F6]"
                >
                  Reset
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="rounded-lg bg-[#397F76] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2F6D66] focus:outline-none focus:ring-4 focus:ring-[#397F76]/15"
                >
                  Save changes
                </button>

              </div>

            </div>

          </main>

        </div>

      </div>

    </div>
  );
}


/* =========================================================
   RANGE SETTING
========================================================= */

function RangeSetting({
  label,
  description,
  value,
  min,
  max,
  step,
  inputValue,
  onChange,
}) {
  return (
    <div>

      <div className="flex items-start justify-between gap-4">

        <div>

          <label className="text-sm font-medium text-[#394640]">
            {label}
          </label>

          <p className="mt-1 text-xs leading-5 text-[#89948F]">
            {description}
          </p>

        </div>

        <span className="shrink-0 rounded-md bg-[#F1F5F3] px-2.5 py-1 text-xs font-semibold text-[#56645E]">
          {value}
        </span>

      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={inputValue}
        onChange={(event) =>
          onChange(Number(event.target.value))
        }
        className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#DCE5E1] accent-[#397F76]"
      />

      <div className="mt-1 flex justify-between text-[11px] text-[#9AA39F]">
        <span>{min}</span>
        <span>{max}</span>
      </div>

    </div>
  );
}


/* =========================================================
   TOGGLE SETTING
========================================================= */

function SettingToggle({
  title,
  description,
  enabled,
  onChange,
}) {
  return (
    <div className="flex items-center justify-between gap-5 px-5 py-5 sm:px-7">

      <div>

        <p className="text-sm font-medium text-[#394640]">
          {title}
        </p>

        <p className="mt-1 max-w-2xl text-xs leading-5 text-[#89948F]">
          {description}
        </p>

      </div>

      <button
        type="button"
        onClick={onChange}
        aria-pressed={enabled}
        aria-label={`${title}: ${enabled ? "on" : "off"}`}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-4 focus:ring-[#397F76]/10 ${enabled
            ? "bg-[#397F76]"
            : "bg-[#C8D1CD]"
          }`}
      >

        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${enabled
              ? "translate-x-6"
              : "translate-x-1"
            }`}
        />

      </button>

    </div>
  );
}