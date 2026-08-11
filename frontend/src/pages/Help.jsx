import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const faqs = [
  {
    id: 1,
    category: "Getting Started",
    question: "How do I start using ReadEase?",
    answer:
      "Open Text Assistance or Dyslexia Assistance from the sidebar, paste or type your content, and adjust the reading settings. You can also use the Real-Time Reader to listen to your text.",
  },
  {
    id: 2,
    category: "Accessibility",
    question: "How do I change the font?",
    answer:
      "Open the accessibility or reading settings and choose the font that feels most comfortable. You can also adjust font size, line spacing and letter spacing.",
  },
  {
    id: 3,
    category: "Accessibility",
    question: "Which settings can I change?",
    answer:
      "ReadEase allows you to adjust font size, line spacing, letter spacing, reading width, background colour and sentence highlighting. These settings are designed to reduce visual clutter.",
  },
  {
    id: 4,
    category: "Reading Assistance",
    question: "How does the Real-Time Reader work?",
    answer:
      "Enter your text and start the reader. ReadEase uses your browser's built-in speech synthesis capability to read the content aloud. The current sentence can be highlighted while it is being spoken.",
  },
  {
    id: 5,
    category: "Reading Assistance",
    question: "Can I pause or stop the reader?",
    answer:
      "Yes. While the reader is active, you can pause, resume or stop the reading session using the controls below the reading area.",
  },
  {
    id: 6,
    category: "Reading Assistance",
    question: "Can I use ReadEase with long paragraphs?",
    answer:
      "Yes. ReadEase is designed to make longer content easier to scan. You can adjust the reading width, spacing and font size to create a more comfortable reading layout.",
  },
  {
    id: 7,
    category: "Account",
    question: "Can I use ReadEase without an account?",
    answer:
      "Basic reading assistance can be used without storing personal progress. An account is useful when you want your preferences, activity and progress to be associated with your profile.",
  },
  {
    id: 8,
    category: "Account",
    question: "How is my progress calculated?",
    answer:
      "Your progress dashboard can track reading sessions, reading time, words assisted and reading streaks. These values can be connected to your backend when your project database is enabled.",
  },
  {
    id: 9,
    category: "Accessibility",
    question: "Text looks too wide on my screen. What should I do?",
    answer:
      "Reduce the reading width from the reading settings. A narrower text column can make long lines easier to follow and can reduce visual fatigue.",
  },
  {
    id: 10,
    category: "Troubleshooting",
    question: "Why is the text-to-speech feature not working?",
    answer:
      "Make sure your browser supports speech synthesis and that your device has a voice available. Try refreshing the page and check that your browser is not blocking audio.",
  },
  {
    id: 11,
    category: "Troubleshooting",
    question: "Why are my reading settings not appearing?",
    answer:
      "ReadEase stores basic reading preferences in your browser. If browser storage has been cleared or disabled, your previous settings may not be available.",
  },
  {
    id: 12,
    category: "Troubleshooting",
    question: "What should I do if a page does not load correctly?",
    answer:
      "Refresh the page first. If the problem continues, check your browser console for errors and make sure the application backend and frontend services are running.",
  },
];

const categories = [
  "All",
  "Getting Started",
  "Reading Assistance",
  "Accessibility",
  "Account",
  "Troubleshooting",
];

const shortcuts = [
  {
    key: "Space",
    action: "Play or pause the reader",
  },
  {
    key: "Arrow Right",
    action: "Move to the next sentence",
  },
  {
    key: "Arrow Left",
    action: "Move to the previous sentence",
  },
  {
    key: "Escape",
    action: "Stop the active reader",
  },
];

export default function Help() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState("All");

  const [openFaqs, setOpenFaqs] =
    useState(new Set());

  const [showShortcuts, setShowShortcuts] =
    useState(false);

  const [shortcutMessage, setShortcutMessage] =
    useState(
      "Press a key to test the keyboard controls."
    );

  /*
   * Filter FAQs whenever search/category changes.
   */
  const filteredFaqs = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    return faqs.filter((faq) => {
      const matchesCategory =
        selectedCategory === "All" ||
        faq.category === selectedCategory;

      const matchesSearch =
        !query ||
        faq.question
          .toLowerCase()
          .includes(query) ||
        faq.answer
          .toLowerCase()
          .includes(query) ||
        faq.category
          .toLowerCase()
          .includes(query);

      return (
        matchesCategory &&
        matchesSearch
      );
    });
  }, [search, selectedCategory]);

  /*
   * Toggle individual FAQ.
   */
  const toggleFaq = (id) => {
    setOpenFaqs((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  /*
   * Open every visible FAQ.
   */
  const expandAll = () => {
    setOpenFaqs(
      new Set(
        filteredFaqs.map(
          (faq) => faq.id
        )
      )
    );
  };

  /*
   * Close every FAQ.
   */
  const collapseAll = () => {
    setOpenFaqs(new Set());
  };

  /*
   * Keyboard shortcut tester.
   *
   * This does not control the reader itself.
   * It simply lets users verify that keyboard
   * input is being received by the page.
   */
  useEffect(() => {
    const handleKeyDown = (event) => {
      let message = "";

      if (event.code === "Space") {
        message =
          "Space detected — this shortcut can play or pause the reader.";
      } else if (
        event.code === "ArrowRight"
      ) {
        message =
          "Right Arrow detected — this shortcut can move to the next sentence.";
      } else if (
        event.code === "ArrowLeft"
      ) {
        message =
          "Left Arrow detected — this shortcut can move to the previous sentence.";
      } else if (
        event.code === "Escape"
      ) {
        message =
          "Escape detected — this shortcut can stop the reader.";
      }

      if (message) {
        setShortcutMessage(message);
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#F6F8F6]">

      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">

        {/* =================================================
            HEADER
        ================================================= */}

        <section className="rounded-2xl border border-[#E1E6E3] bg-white px-5 py-6 shadow-sm sm:px-7">

          <div className="max-w-3xl">

            <p className="text-sm font-medium text-[#397F76]">
              ReadEase Support
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#263238] sm:text-4xl">
              How can we help?
            </h1>

            <p className="mt-3 text-sm leading-6 text-[#68746F] sm:text-base">
              Find answers about reading assistance,
              accessibility settings, your account and
              using ReadEase effectively.
            </p>

          </div>

          {/* SEARCH */}

          <div className="mt-6 max-w-3xl">

            <label
              htmlFor="help-search"
              className="sr-only"
            >
              Search Help Centre
            </label>

            <div className="relative">

              <input
                id="help-search"
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Search for an answer..."
                className="h-12 w-full rounded-xl border border-[#DCE2DE] bg-[#FAFBFA] px-4 pr-12 text-sm text-[#263238] outline-none transition placeholder:text-[#9AA39F] focus:border-[#397F76] focus:ring-4 focus:ring-[#397F76]/10"
              />

              <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#87928D]">

                <SearchIcon />

              </div>

            </div>

          </div>

        </section>

        {/* =================================================
            QUICK ACCESS
        ================================================= */}

        <section className="mt-5">

          <div className="mb-3 flex items-center justify-between">

            <div>

              <h2 className="text-lg font-semibold text-[#263238]">
                Quick access
              </h2>

              <p className="mt-1 text-sm text-[#74807B]">
                Go directly to the tool you need.
              </p>

            </div>

          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            <QuickLink
              to="/text-assistance"
              title="Text Assistance"
              description="Format and simplify difficult text."
            />

            <QuickLink
              to="/realtime-reader"
              title="Real-Time Reader"
              description="Listen to text with sentence highlighting."
            />

            <QuickLink
              to="/accessibility"
              title="Accessibility"
              description="Manage your reading preferences."
            />

            <QuickLink
              to="/progress-dashboard"
              title="Progress"
              description="Review your reading activity."
            />

          </div>

        </section>

        {/* =================================================
            MAIN CONTENT
        ================================================= */}

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">

          {/* =================================================
              FAQ SECTION
          ================================================= */}

          <section className="min-w-0 rounded-2xl border border-[#E1E6E3] bg-white shadow-sm">

            {/* FAQ HEADER */}

            <div className="border-b border-[#E8ECE9] p-5 sm:p-6">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                <div>

                  <h2 className="text-xl font-semibold text-[#263238]">
                    Frequently asked questions
                  </h2>

                  <p className="mt-1 text-sm text-[#74807B]">
                    Search or select a category to
                    find the information you need.
                  </p>

                </div>

                <div className="flex gap-2">

                  <button
                    type="button"
                    onClick={expandAll}
                    className="rounded-lg border border-[#DCE2DE] px-3 py-2 text-xs font-medium text-[#52605B] hover:bg-[#F6F8F7]"
                  >
                    Expand all
                  </button>

                  <button
                    type="button"
                    onClick={collapseAll}
                    className="rounded-lg border border-[#DCE2DE] px-3 py-2 text-xs font-medium text-[#52605B] hover:bg-[#F6F8F7]"
                  >
                    Collapse
                  </button>

                </div>

              </div>

              {/* CATEGORY FILTER */}

              <div className="mt-5 flex gap-2 overflow-x-auto pb-1">

                {categories.map(
                  (category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(
                          category
                        )
                      }
                      className={`whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition ${
                        selectedCategory ===
                        category
                          ? "bg-[#397F76] text-white"
                          : "border border-[#DCE2DE] bg-white text-[#68746F] hover:bg-[#F5F7F6]"
                      }`}
                    >
                      {category}
                    </button>
                  )
                )}

              </div>

            </div>

            {/* FAQ RESULTS */}

            <div className="p-4 sm:p-5">

              {filteredFaqs.length > 0 ? (
                <div className="space-y-2">

                  {filteredFaqs.map(
                    (faq) => {
                      const isOpen =
                        openFaqs.has(
                          faq.id
                        );

                      return (
                        <article
                          key={faq.id}
                          className={`overflow-hidden rounded-xl border transition ${
                            isOpen
                              ? "border-[#BFD7D2] bg-[#FAFCFB]"
                              : "border-[#E5E9E7] bg-white"
                          }`}
                        >

                          <button
                            type="button"
                            onClick={() =>
                              toggleFaq(
                                faq.id
                              )
                            }
                            aria-expanded={
                              isOpen
                            }
                            className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
                          >

                            <div className="min-w-0">

                              <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[#397F76]">
                                {faq.category}
                              </span>

                              <span className="block text-sm font-semibold leading-5 text-[#263238]">
                                {faq.question}
                              </span>

                            </div>

                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm transition ${
                                isOpen
                                  ? "rotate-45 border-[#397F76] text-[#397F76]"
                                  : "border-[#DCE2DE] text-[#75817C]"
                              }`}
                            >
                              +
                            </span>

                          </button>

                          {isOpen && (
                            <div className="border-t border-[#E8ECE9] px-4 pb-4 pt-3">

                              <p className="max-w-3xl text-sm leading-6 text-[#68746F]">
                                {faq.answer}
                              </p>

                            </div>
                          )}

                        </article>
                      );
                    }
                  )}

                </div>
              ) : (
                <EmptySearch
                  search={search}
                  onClear={() => {
                    setSearch("");
                    setSelectedCategory(
                      "All"
                    );
                  }}
                />
              )}

            </div>

          </section>

          {/* =================================================
              RIGHT SIDEBAR
          ================================================= */}

          <aside className="space-y-5">

            {/* GETTING STARTED */}

            <section className="rounded-2xl border border-[#E1E6E3] bg-white p-5 shadow-sm">

              <h2 className="text-base font-semibold text-[#263238]">
                Getting started
              </h2>

              <p className="mt-1 text-sm leading-5 text-[#74807B]">
                New to ReadEase? Start with these
                basic steps.
              </p>

              <div className="mt-5 space-y-4">

                <Step
                  number="01"
                  title="Enter your text"
                  description="Paste or type the content you want to read."
                />

                <Step
                  number="02"
                  title="Adjust the layout"
                  description="Change font size, spacing and reading width."
                />

                <Step
                  number="03"
                  title="Start reading"
                  description="Use the reader to listen to your content."
                />

              </div>

            </section>

            {/* KEYBOARD SHORTCUTS */}

            <section className="rounded-2xl border border-[#E1E6E3] bg-white shadow-sm">

              <button
                type="button"
                onClick={() =>
                  setShowShortcuts(
                    (previous) =>
                      !previous
                  )
                }
                className="flex w-full items-center justify-between p-5 text-left"
              >

                <div>

                  <h2 className="text-base font-semibold text-[#263238]">
                    Keyboard shortcuts
                  </h2>

                  <p className="mt-1 text-xs text-[#74807B]">
                    Navigate reading tools more easily.
                  </p>

                </div>

                <span className="text-sm font-medium text-[#397F76]">
                  {showShortcuts
                    ? "Hide"
                    : "Show"}
                </span>

              </button>

              {showShortcuts && (
                <div className="border-t border-[#E8ECE9] p-5">

                  <div className="space-y-3">

                    {shortcuts.map(
                      (shortcut) => (
                        <div
                          key={shortcut.key}
                          className="flex items-center justify-between gap-4"
                        >

                          <span className="text-sm text-[#68746F]">
                            {shortcut.action}
                          </span>

                          <kbd className="shrink-0 rounded-md border border-[#D7DEDA] bg-[#F7F8F7] px-2.5 py-1 font-mono text-[11px] font-medium text-[#45514C]">
                            {shortcut.key}
                          </kbd>

                        </div>
                      )
                    )}

                  </div>

                  {/* SHORTCUT TESTER */}

                  <div className="mt-5 rounded-xl bg-[#F3F7F5] p-3">

                    <p className="text-xs font-semibold text-[#397F76]">
                      Shortcut tester
                    </p>

                    <p className="mt-1 text-xs leading-5 text-[#71807A]">
                      {shortcutMessage}
                    </p>

                  </div>

                </div>
              )}

            </section>

            {/* BROWSER SUPPORT */}

            <section className="rounded-2xl border border-[#D8E7E3] bg-[#F0F7F5] p-5">

              <h2 className="text-base font-semibold text-[#2F6D66]">
                Browser support
              </h2>

              <p className="mt-2 text-sm leading-5 text-[#60716C]">
                ReadEase works best in modern browsers
                such as Chrome, Edge, Firefox and Safari.
                Text-to-speech availability can vary by
                device and browser.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">

                <span className="rounded-full bg-white px-3 py-1 text-xs text-[#52605B]">
                  Chrome
                </span>

                <span className="rounded-full bg-white px-3 py-1 text-xs text-[#52605B]">
                  Edge
                </span>

                <span className="rounded-full bg-white px-3 py-1 text-xs text-[#52605B]">
                  Firefox
                </span>

                <span className="rounded-full bg-white px-3 py-1 text-xs text-[#52605B]">
                  Safari
                </span>

              </div>

            </section>

          </aside>

        </div>

        {/* =================================================
            CONTACT SUPPORT
        ================================================= */}

        <section className="mt-5 rounded-2xl border border-[#E1E6E3] bg-white p-5 shadow-sm sm:p-6">

          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

            <div>

              <p className="text-sm font-medium text-[#397F76]">
                Still need help?
              </p>

              <h2 className="mt-1 text-xl font-semibold text-[#263238]">
                We are here to help you use ReadEase.
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#74807B]">
                If you encounter a problem that is not
                covered here, contact the project support
                team or check the relevant application
                page for more information.
              </p>

            </div>

            <div className="flex flex-wrap gap-3">

              <a
                href="mailto:support@readease.app"
                className="rounded-lg bg-[#397F76] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2F6D66]"
              >
                Contact Support
              </a>

              <Link
                to="/dashboard"
                className="rounded-lg border border-[#D8DFDB] px-4 py-2.5 text-sm font-medium text-[#52605B] hover:bg-[#F7F8F7]"
              >
                Back to Dashboard
              </Link>

            </div>

          </div>

        </section>

        {/* =================================================
            FOOTER NOTE
        ================================================= */}

        <div className="py-6 text-center">

          <p className="text-xs text-[#8A9490]">
            ReadEase provides reading assistance tools
            and does not replace professional assessment
            or educational support.
          </p>

        </div>

      </div>

    </div>
  );
}

/* =========================================================
   QUICK LINK
========================================================= */

function QuickLink({
  to,
  title,
  description,
}) {
  return (
    <Link
      to={to}
      className="group rounded-xl border border-[#E1E6E3] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#BFD5D0] hover:shadow-md"
    >

      <div className="flex items-start justify-between gap-3">

        <div>

          <h3 className="text-sm font-semibold text-[#263238]">
            {title}
          </h3>

          <p className="mt-1 text-xs leading-5 text-[#74807B]">
            {description}
          </p>

        </div>

        <span className="text-sm text-[#397F76] transition-transform group-hover:translate-x-0.5">
          →
        </span>

      </div>

    </Link>
  );
}

/* =========================================================
   STEP
========================================================= */

function Step({
  number,
  title,
  description,
}) {
  return (
    <div className="flex gap-3">

      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF4F1] text-[10px] font-bold text-[#397F76]">
        {number}
      </div>

      <div>

        <p className="text-sm font-medium text-[#263238]">
          {title}
        </p>

        <p className="mt-0.5 text-xs leading-5 text-[#74807B]">
          {description}
        </p>

      </div>

    </div>
  );
}

/* =========================================================
   EMPTY SEARCH
========================================================= */

function EmptySearch({
  search,
  onClear,
}) {
  return (
    <div className="flex min-h-[280px] items-center justify-center px-5 py-10">

      <div className="max-w-sm text-center">

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F4F2] text-[#697670]">
          <SearchIcon />
        </div>

        <h3 className="mt-4 text-base font-semibold text-[#263238]">
          No matching answers
        </h3>

        <p className="mt-2 text-sm leading-6 text-[#74807B]">
          We could not find an answer matching
          {search ? ` "${search}"` : " your search"}.
          Try another keyword or clear the filters.
        </p>

        <button
          type="button"
          onClick={onClear}
          className="mt-4 rounded-lg bg-[#397F76] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2F6D66]"
        >
          Clear search
        </button>

      </div>

    </div>
  );
}

/* =========================================================
   SEARCH ICON
========================================================= */

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle
        cx="11"
        cy="11"
        r="7"
      />
      <path d="m20 20-4-4" />
    </svg>
  );
}