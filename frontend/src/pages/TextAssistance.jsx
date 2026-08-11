import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

const DEFAULT_TEXT = `Reading can sometimes feel difficult when a page contains too much text, small fonts, or closely spaced lines.

This reading assistant helps you adjust the way text appears on the screen. You can increase the font size, change spacing, use a dyslexia-friendly font, and highlight the text you are currently reading.

Take your time and read at your own pace.`

const FONT_OPTIONS = {
  system: {
    label: 'System font',
    className: 'font-sans',
  },
  dyslexia: {
    label: 'Dyslexia-friendly',
    className: 'font-[OpenDyslexic,Arial,sans-serif]',
  },
}

const SIZE_OPTIONS = {
  medium: {
    label: 'Medium',
    className: 'text-lg',
  },
  large: {
    label: 'Large',
    className: 'text-xl',
  },
  xlarge: {
    label: 'Extra large',
    className: 'text-2xl',
  },
}

const SPACING_OPTIONS = {
  normal: {
    label: 'Normal',
    className: 'leading-normal tracking-normal',
  },
  relaxed: {
    label: 'Relaxed',
    className: 'leading-relaxed tracking-wide',
  },
  wide: {
    label: 'Wide',
    className: 'leading-loose tracking-wider',
  },
}

const WIDTH_OPTIONS = {
  narrow: {
    label: 'Narrow',
    className: 'max-w-2xl',
  },
  comfortable: {
    label: 'Comfortable',
    className: 'max-w-3xl',
  },
  wide: {
    label: 'Wide',
    className: 'max-w-4xl',
  },
}

function getBionicParts(word) {
  if (!word.trim()) {
    return [{ text: word, bold: false }]
  }

  const cleanWord = word.replace(/[^\p{L}\p{N}]/gu, '')

  if (cleanWord.length <= 3) {
    return [{ text: word, bold: false }]
  }

  const boldLength = Math.ceil(cleanWord.length * 0.45)

  let characterCount = 0
  let firstPart = ''
  let secondPart = ''

  for (const character of word) {
    if (characterCount < boldLength && /[\p{L}\p{N}]/u.test(character)) {
      firstPart += character
      characterCount += 1
    } else {
      secondPart += character
    }
  }

  return [
    { text: firstPart, bold: true },
    { text: secondPart, bold: false },
  ]
}

function BionicText({ text }) {
  const words = text.split(/(\s+)/)

  return (
    <>
      {words.map((word, index) => {
        if (/^\s+$/.test(word)) {
          return word
        }

        const parts = getBionicParts(word)

        return (
          <span key={`${word}-${index}`}>
            {parts.map((part, partIndex) =>
              part.bold ? (
                <strong
                  key={`${index}-${partIndex}`}
                  className="font-bold text-slate-900"
                >
                  {part.text}
                </strong>
              ) : (
                <span key={`${index}-${partIndex}`}>{part.text}</span>
              ),
            )}
          </span>
        )
      })}
    </>
  )
}

function HighlightedText({ text, enabled }) {
  const paragraphs = text.split(/\n+/).filter(Boolean)

  return (
    <div className="space-y-5">
      {paragraphs.map((paragraph, index) => (
        <p
          key={`${paragraph}-${index}`}
          className={
            enabled
              ? 'rounded-lg px-3 py-2 transition-colors hover:bg-amber-100'
              : ''
          }
        >
          {paragraph}
        </p>
      ))}
    </div>
  )
}

export default function TextAssistance() {
  const [text, setText] = useState(DEFAULT_TEXT)

  const [font, setFont] = useState('system')
  const [fontSize, setFontSize] = useState('large')
  const [spacing, setSpacing] = useState('relaxed')
  const [width, setWidth] = useState('comfortable')

  const [bionicReading, setBionicReading] = useState(false)
  const [lineHighlight, setLineHighlight] = useState(false)

  const [copied, setCopied] = useState(false)

  const wordCount = useMemo(() => {
    return text.trim() ? text.trim().split(/\s+/).length : 0
  }, [text])

  const characterCount = text.length

  const estimatedReadingTime = useMemo(() => {
    if (!wordCount) return 0

    return Math.max(1, Math.ceil(wordCount / 180))
  }, [wordCount])

  const previewClasses = `
    ${FONT_OPTIONS[font].className}
    ${SIZE_OPTIONS[fontSize].className}
    ${SPACING_OPTIONS[spacing].className}
    ${WIDTH_OPTIONS[width].className}
  `

  function resetSettings() {
    setFont('system')
    setFontSize('large')
    setSpacing('relaxed')
    setWidth('comfortable')
    setBionicReading(false)
    setLineHighlight(false)
  }

  function clearText() {
    setText('')
    setCopied(false)
  }

  async function copyText() {
    if (!text.trim()) return

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)

      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f6f8f7] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <header className="mb-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">
                Reading tools
              </p>

              <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                Text assistance
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Adjust text to create a reading environment that feels
                comfortable for you. Your changes are applied instantly to the
                preview.
              </p>
            </div>

            <Link
              to="/realtime-reader"
              className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2"
            >
              Open real-time reader
            </Link>
          </div>
        </header>

        {/* Statistics */}
        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Words
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {wordCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Characters
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {characterCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Reading time
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {estimatedReadingTime} min
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Reading mode
            </p>
            <p className="mt-1 text-lg font-bold text-teal-700">
              {bionicReading ? 'Bionic' : 'Standard'}
            </p>
          </div>
        </section>

        {/* Main workspace */}
        <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">

          {/* Controls */}
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">
                Reading preferences
              </h2>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Change these settings to make reading more comfortable.
              </p>
            </div>

            <div className="space-y-6 p-5">

              {/* Font */}
              <div>
                <label
                  htmlFor="font"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Font
                </label>

                <select
                  id="font"
                  value={font}
                  onChange={(e) => setFont(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                >
                  {Object.entries(FONT_OPTIONS).map(([value, option]) => (
                    <option key={value} value={value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Font size */}
              <div>
                <label
                  htmlFor="font-size"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Text size
                </label>

                <select
                  id="font-size"
                  value={fontSize}
                  onChange={(e) => setFontSize(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                >
                  {Object.entries(SIZE_OPTIONS).map(([value, option]) => (
                    <option key={value} value={value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Spacing */}
              <div>
                <label
                  htmlFor="spacing"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Line and letter spacing
                </label>

                <select
                  id="spacing"
                  value={spacing}
                  onChange={(e) => setSpacing(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                >
                  {Object.entries(SPACING_OPTIONS).map(([value, option]) => (
                    <option key={value} value={value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reading width */}
              <div>
                <label
                  htmlFor="reading-width"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Reading width
                </label>

                <select
                  id="reading-width"
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                >
                  {Object.entries(WIDTH_OPTIONS).map(([value, option]) => (
                    <option key={value} value={value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Toggles */}
              <div className="border-t border-slate-200 pt-5">
                <p className="mb-3 text-sm font-semibold text-slate-800">
                  Reading aids
                </p>

                <div className="space-y-3">

                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-teal-300 hover:bg-teal-50/40">
                    <input
                      type="checkbox"
                      checked={bionicReading}
                      onChange={(e) => setBionicReading(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />

                    <span>
                      <span className="block text-sm font-medium text-slate-800">
                        Bionic reading
                      </span>

                      <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                        Emphasise the beginning of words to help visual scanning.
                      </span>
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-teal-300 hover:bg-teal-50/40">
                    <input
                      type="checkbox"
                      checked={lineHighlight}
                      onChange={(e) => setLineHighlight(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />

                    <span>
                      <span className="block text-sm font-medium text-slate-800">
                        Line focus
                      </span>

                      <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                        Highlight paragraphs when you move your pointer over them.
                      </span>
                    </span>
                  </label>

                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 border-t border-slate-200 pt-5">
                <button
                  type="button"
                  onClick={resetSettings}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Reset
                </button>

                <button
                  type="button"
                  onClick={clearText}
                  className="flex-1 rounded-lg border border-red-200 bg-white px-3 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50"
                >
                  Clear text
                </button>
              </div>
            </div>
          </aside>

          {/* Editor + Preview */}
          <section className="min-w-0 space-y-6">

            {/* Text editor */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Your text
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Paste an article, assignment, notes, or any text you want
                    to make easier to read.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={copyText}
                  disabled={!text.trim()}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copied ? 'Copied' : 'Copy text'}
                </button>
              </div>

              <div className="p-5">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste or type your text here..."
                  aria-label="Text to format"
                  className="min-h-[230px] w-full resize-y rounded-xl border border-slate-300 bg-slate-50 p-4 text-base leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-100"
                />
              </div>
            </div>

            {/* Preview */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

              <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Reading preview
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    This is how your formatted text will appear.
                  </p>
                </div>

                <span className="w-fit rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">
                  Live preview
                </span>
              </div>

              <div className="bg-[#fbfaf6] p-5 sm:p-8 lg:p-10">
                <article
                  className={`
                    mx-auto
                    min-h-[350px]
                    ${previewClasses}
                    text-slate-800
                    transition-all
                    duration-200
                  `}
                >
                  {text.trim() ? (
                    bionicReading ? (
                      <div className="space-y-5">
                        {text.split(/\n+/).filter(Boolean).map((paragraph, index) => (
                          <p
                            key={`${paragraph}-${index}`}
                            className={
                              lineHighlight
                                ? 'rounded-lg px-3 py-2 transition-colors hover:bg-amber-100'
                                : ''
                            }
                          >
                            <BionicText text={paragraph} />
                          </p>
                        ))}
                      </div>
                    ) : (
                      <HighlightedText
                        text={text}
                        enabled={lineHighlight}
                      />
                    )
                  ) : (
                    <div className="flex min-h-[300px] items-center justify-center text-center">
                      <div>
                        <p className="font-medium text-slate-600">
                          Your reading preview is empty
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                          Enter some text above to see the formatted version.
                        </p>
                      </div>
                    </div>
                  )}
                </article>
              </div>

              {/* Preview footer */}
              <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-slate-500">
                  {wordCount} words · approximately {estimatedReadingTime} minute
                  {estimatedReadingTime === 1 ? '' : 's'} of reading
                </div>

                <Link
                  to="/realtime-reader"
                  state={{ text }}
                  className={`inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                    text.trim()
                      ? 'bg-teal-700 text-white hover:bg-teal-800'
                      : 'pointer-events-none bg-slate-200 text-slate-400'
                  }`}
                >
                  Continue to real-time reader
                </Link>
              </div>
            </div>

          </section>
        </div>
      </div>
    </main>
  )
}