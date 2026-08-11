import { Link } from "react-router-dom";
import { useState } from "react";

const features = [
  {
    number: "01",
    title: "Text Assistance",
    description:
      "Paste difficult text and adjust font size, spacing, line height and reading width to create a more comfortable reading experience.",
    to: "/text-assistance",
  },
  {
    number: "02",
    title: "Real-Time Reader",
    description:
      "Listen to your text while following the reading flow. Useful when reading long passages becomes difficult or tiring.",
    to: "/realtime-reader",
  },
  {
    number: "03",
    title: "Dyslexia Assistance",
    description:
      "Use reading-focused tools designed to reduce visual clutter and make dense text easier to scan and understand.",
    to: "/dyslexia-assistance",
  },
  {
    number: "04",
    title: "Progress Tracking",
    description:
      "Review your reading sessions, assisted reading time and activity so you can understand your usage over time.",
    to: "/progress-dashboard",
  },
];

const steps = [
  {
    number: "01",
    title: "Add your text",
    description:
      "Paste text from notes, assignments, articles or other reading material.",
  },
  {
    number: "02",
    title: "Make it comfortable",
    description:
      "Adjust the visual settings until the content feels easier to follow.",
  },
  {
    number: "03",
    title: "Read your way",
    description:
      "Read normally or use the real-time reader to listen while following along.",
  },
];

const benefits = [
  {
    title: "Reduce visual clutter",
    description:
      "Control spacing, reading width and typography so large blocks of text feel easier to scan.",
  },
  {
    title: "Read at your pace",
    description:
      "Pause, continue and adjust the reading experience instead of being forced into one fixed layout.",
  },
  {
    title: "Build consistent habits",
    description:
      "Use activity and progress information to understand your reading sessions over time.",
  },
];

export default function Home() {
  const [sampleText, setSampleText] = useState("");

  // Controls the highlighting preview on the home page.
  const [highlightEnabled, setHighlightEnabled] = useState(true);

  const handleTryText = () => {
    if (!sampleText.trim()) {
      return;
    }

    sessionStorage.setItem(
      "readease-home-text",
      sampleText.trim()
    );
  };

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#263238]">

      {/* =====================================================
          HERO SECTION
      ====================================================== */}

      <section className="mx-auto w-full max-w-[1400px] px-4 pb-8 pt-6 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-[#DFE6E2] bg-white shadow-sm">

          <div className="grid items-center lg:grid-cols-[1.15fr_0.85fr]">

            {/* LEFT SIDE */}

            <div className="px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">

              <div className="inline-flex items-center rounded-full border border-[#CDE0DB] bg-[#F0F7F5] px-3 py-1.5">
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#397F76]">
                  Dyslexia-friendly reading assistance
                </span>
              </div>

              <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-[1.12] tracking-tight text-[#263238] sm:text-5xl lg:text-[54px]">
                Make reading clearer,
                <span className="block text-[#397F76]">
                  calmer and easier to follow.
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-7 text-[#68746F] sm:text-lg">
                ReadEase is a reading assistance platform that helps
                you adjust difficult text, listen to content and create
                a reading environment that matches your needs.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">

                <Link
                  to="/register"
                  className="inline-flex items-center justify-center rounded-xl bg-[#397F76] px-5 py-3 text-sm font-semibold text-white no-underline shadow-sm transition hover:bg-[#2F6D66] focus:outline-none focus:ring-4 focus:ring-[#397F76]/20"
                >
                  Create free account
                </Link>

                <Link
                  to="/text-assistance"
                  className="inline-flex items-center justify-center rounded-xl border border-[#D8E0DC] bg-white px-5 py-3 text-sm font-semibold text-[#3E4B46] no-underline transition hover:bg-[#F6F8F7] focus:outline-none focus:ring-4 focus:ring-[#397F76]/10"
                >
                  Try text assistance
                </Link>

              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs text-[#78847F]">
                <span>Adjustable typography</span>
                <span>Real-time reading</span>
                <span>Progress tracking</span>
              </div>

            </div>

            {/* =================================================
                RIGHT SIDE READING PREVIEW
            ================================================== */}

            <div className="border-t border-[#E5EAE7] bg-[#F1F6F4] p-5 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">

              <div className="rounded-2xl border border-[#DCE6E2] bg-white p-5 shadow-sm">

                {/* Preview header */}

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-xs font-medium text-[#7B8782]">
                      Reading workspace
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#2E3C37]">
                      Comfortable reading mode
                    </p>
                  </div>

                  <span
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      highlightEnabled
                        ? "bg-[#EAF4F1] text-[#397F76]"
                        : "bg-[#F0F2F1] text-[#7A8580]"
                    }`}
                  >
                    {highlightEnabled ? "Highlighting on" : "Highlighting off"}
                  </span>

                </div>

                {/* =================================================
                    READING AREA
                ================================================== */}

                <div className="mt-5 rounded-xl bg-[#F8FAF9] p-5">

                  <div className="space-y-3 text-[17px] leading-8 tracking-[0.015em] text-[#37433F]">

                    <p>
                      Reading can become easier when the content has
                      enough space between lines and words.
                    </p>

                    <p
                      className={
                        highlightEnabled
                          ? "rounded-md bg-[#DCEFEA] px-2 py-1 transition-all duration-200"
                          : "rounded-md px-2 py-1 transition-all duration-200"
                      }
                    >
                      ReadEase lets you adjust the reading environment
                      to suit your individual needs.
                    </p>

                    <p>
                      You can also use the reader to listen while
                      following the text on screen.
                    </p>

                  </div>

                </div>

                {/* =================================================
                    PREVIEW SETTINGS
                ================================================== */}

                <div className="mt-5 grid grid-cols-3 gap-2">

                  <PreviewSetting
                    label="Font"
                    value="OpenDyslexic"
                  />

                  <PreviewSetting
                    label="Spacing"
                    value="1.6"
                  />

                  <PreviewSetting
                    label="Width"
                    value="Medium"
                  />

                </div>

                {/* =================================================
                    WORKING HIGHLIGHT TOGGLE
                ================================================== */}

                <button
                  type="button"
                  onClick={() =>
                    setHighlightEnabled((current) => !current)
                  }
                  aria-pressed={highlightEnabled}
                  className="mt-4 flex w-full items-center justify-between rounded-xl border border-[#E3E9E6] bg-white px-4 py-3 text-left transition hover:border-[#BFD5CF] hover:bg-[#FAFCFB] focus:outline-none focus:ring-4 focus:ring-[#397F76]/10"
                >

                  <div>

                    <p className="text-xs text-[#7A8580]">
                      Reading support
                    </p>

                    <p className="mt-0.5 text-sm font-medium text-[#34413C]">
                      Sentence highlighting
                    </p>

                    <p className="mt-1 text-xs text-[#89938F]">
                      {highlightEnabled
                        ? "The current sentence is highlighted."
                        : "Sentence highlighting is disabled."}
                    </p>

                  </div>

                  {/* Toggle */}

                  <div
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
                      highlightEnabled
                        ? "bg-[#397F76]"
                        : "bg-[#C8D1CD]"
                    }`}
                  >

                    <div
                      className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        highlightEnabled
                          ? "translate-x-6"
                          : "translate-x-1"
                      }`}
                    />

                  </div>

                </button>

              </div>

            </div>

          </div>

        </div>
      </section>

      {/* =====================================================
          QUICK TEXT TEST
      ====================================================== */}

      <section className="mx-auto w-full max-w-[1400px] px-4 py-4 sm:px-6 lg:px-8">

        <div className="rounded-2xl border border-[#DCE7E3] bg-[#EDF6F3] p-5 sm:p-6">

          <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">

            <div>

              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#397F76]">
                Quick text check
              </p>

              <h2 className="mt-2 text-xl font-semibold text-[#2B3934]">
                Try ReadEase before creating an account
              </h2>

              <p className="mt-2 max-w-lg text-sm leading-6 text-[#66746E]">
                Paste a short paragraph and continue to Text
                Assistance. Your text is kept in this browser session
                for the next page.
              </p>

            </div>

            <div>

              <textarea
                value={sampleText}
                onChange={(event) =>
                  setSampleText(event.target.value)
                }
                placeholder="Paste a short paragraph here..."
                rows={4}
                className="w-full resize-none rounded-xl border border-[#D5E1DD] bg-white px-4 py-3 text-sm leading-6 text-[#33413C] outline-none placeholder:text-[#9AA5A0] focus:border-[#397F76] focus:ring-4 focus:ring-[#397F76]/10"
              />

              <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

                <p className="text-xs text-[#7A8781]">
                  {sampleText.length} characters
                </p>

                <Link
                  to="/text-assistance"
                  onClick={handleTryText}
                  className={`inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold no-underline transition ${
                    sampleText.trim()
                      ? "bg-[#397F76] text-white hover:bg-[#2F6D66]"
                      : "pointer-events-none bg-[#D8E2DE] text-[#7D8984]"
                  }`}
                >
                  Open text assistance
                </Link>

              </div>

            </div>

          </div>

        </div>

      </section>

      {/* =====================================================
          FEATURES
      ====================================================== */}

      <section className="mx-auto w-full max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">

        <div className="max-w-2xl">

          <p className="text-sm font-semibold text-[#397F76]">
            Built around your reading experience
          </p>

          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#263238] sm:text-3xl">
            Tools that work together
          </h2>

          <p className="mt-3 text-sm leading-6 text-[#74807B] sm:text-base">
            Each part of ReadEase addresses a different stage
            of the reading process, from adjusting text to
            reviewing your reading activity.
          </p>

        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {features.map((feature) => (
            <Link
              key={feature.to}
              to={feature.to}
              className="group rounded-2xl border border-[#E0E6E3] bg-white p-5 no-underline shadow-sm transition hover:-translate-y-1 hover:border-[#C3D8D3] hover:shadow-md"
            >

              <div className="flex items-center justify-between">

                <span className="text-xs font-bold tracking-wider text-[#397F76]">
                  {feature.number}
                </span>

                <span className="text-[#82908A] transition-transform group-hover:translate-x-1">
                  →
                </span>

              </div>

              <h3 className="mt-7 text-base font-semibold text-[#2B3834]">
                {feature.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#74807B]">
                {feature.description}
              </p>

              <p className="mt-5 text-xs font-semibold text-[#397F76]">
                Explore tool
              </p>

            </Link>
          ))}

        </div>

      </section>

      {/* =====================================================
          HOW IT WORKS
      ====================================================== */}

      <section className="border-y border-[#E1E7E4] bg-white">

        <div className="mx-auto w-full max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">

          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:items-start">

            <div>

              <p className="text-sm font-semibold text-[#397F76]">
                Simple workflow
              </p>

              <h2 className="mt-2 text-2xl font-semibold text-[#263238] sm:text-3xl">
                Start reading in three steps
              </h2>

              <p className="mt-4 max-w-md text-sm leading-6 text-[#74807B]">
                You do not need to learn a complicated system.
                Choose the content you want to work with and
                adjust the experience as you go.
              </p>

            </div>

            <div className="grid gap-4 md:grid-cols-3">

              {steps.map((step) => (
                <div
                  key={step.number}
                  className="rounded-2xl border border-[#E2E8E5] bg-[#FAFBFA] p-5"
                >

                  <span className="text-xs font-bold text-[#397F76]">
                    {step.number}
                  </span>

                  <h3 className="mt-5 text-base font-semibold text-[#2B3834]">
                    {step.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#74807B]">
                    {step.description}
                  </p>

                </div>
              ))}

            </div>

          </div>

        </div>

      </section>

      {/* =====================================================
          BENEFITS
      ====================================================== */}

      <section className="mx-auto w-full max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">

        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">

          <div>

            <p className="text-sm font-semibold text-[#397F76]">
              Designed for flexibility
            </p>

            <h2 className="mt-2 text-2xl font-semibold text-[#263238] sm:text-3xl">
              Your reading environment should adapt to you.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-6 text-[#74807B]">
              Different people find different reading layouts
              comfortable. ReadEase focuses on giving you control
              instead of forcing everyone to use the same settings.
            </p>

            <Link
              to="/accessibility"
              className="mt-6 inline-flex rounded-lg border border-[#D7E0DC] bg-white px-4 py-2.5 text-sm font-semibold text-[#3E4B46] no-underline hover:bg-[#F5F7F6]"
            >
              Explore accessibility settings
            </Link>

          </div>

          <div className="grid gap-3">

            {benefits.map((benefit, index) => (
              <div
                key={benefit.title}
                className="flex gap-4 rounded-2xl border border-[#E0E6E3] bg-white p-5 shadow-sm"
              >

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF4F1] text-xs font-bold text-[#397F76]">
                  {index + 1}
                </div>

                <div>

                  <h3 className="text-sm font-semibold text-[#2B3834]">
                    {benefit.title}
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-[#74807B]">
                    {benefit.description}
                  </p>

                </div>

              </div>
            ))}

          </div>

        </div>

      </section>

      {/* =====================================================
          FINAL CTA
      ====================================================== */}

      <section className="mx-auto w-full max-w-[1400px] px-4 pb-10 sm:px-6 lg:px-8">

        <div className="rounded-3xl bg-[#2F6D66] px-6 py-10 sm:px-10 sm:py-12">

          <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">

            <div className="max-w-2xl">

              <p className="text-sm font-medium text-[#BFE0D9]">
                Start with a more comfortable reading experience
              </p>

              <h2 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">
                Make ReadEase part of your everyday reading workflow.
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#D7E9E5]">
                Create an account to save your preferences and
                track your reading activity across sessions.
              </p>

            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">

              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#2F6D66] no-underline hover:bg-[#F3F7F5]"
              >
                Create account
              </Link>

              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl border border-[#75A79F] px-5 py-3 text-sm font-semibold text-white no-underline hover:bg-[#397F76]"
              >
                Sign in
              </Link>

            </div>

          </div>

        </div>

      </section>

    </div>
  );
}


/* =========================================================
   PREVIEW SETTING COMPONENT
========================================================= */

function PreviewSetting({ label, value }) {
  return (
    <div className="rounded-lg border border-[#E4E9E7] bg-white px-3 py-2">

      <p className="text-[10px] uppercase tracking-wide text-[#8A9590]">
        {label}
      </p>

      <p className="mt-1 truncate text-xs font-medium text-[#52605B]">
        {value}
      </p>

    </div>
  );
}