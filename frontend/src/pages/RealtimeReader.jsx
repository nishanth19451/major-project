import { useState } from 'react'

const sampleText =
  'The quick brown fox jumps over the lazy dog. Reading aloud can help you catch words you might skip when scanning silently.'

export default function RealtimeReader() {
  const [text, setText] = useState(sampleText)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  function togglePlay() {
    if (isPlaying && window.speechSynthesis) {
      window.speechSynthesis.cancel()
      setIsPlaying(false)
      return
    }

    if (!window.speechSynthesis) return

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = speed
    utterance.onend = () => setIsPlaying(false)
    window.speechSynthesis.speak(utterance)
    setIsPlaying(true)
  }

  return (
    <div className="mx-auto max-w-3xl text-left">
      <h1 className="text-2xl">Live reader</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Paste text below and listen with the browser&apos;s speech engine.
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        className="mt-6 w-full rounded-xl border border-cream-dark bg-white p-4 text-base leading-relaxed"
        aria-label="Text to read aloud"
      />

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={togglePlay}
          className="rounded-lg bg-teal px-5 py-2 text-sm font-medium text-white hover:bg-teal-dark"
        >
          {isPlaying ? 'Stop' : 'Play'}
        </button>

        <label className="flex items-center gap-2 text-sm text-ink-muted">
          Speed
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="rounded-md border border-cream-dark bg-white px-2 py-1"
          >
            <option value={0.75}>0.75×</option>
            <option value={1}>1×</option>
            <option value={1.25}>1.25×</option>
          </select>
        </label>
      </div>

      <div className="mt-8 rounded-xl bg-cream p-5 leading-loose tracking-wide">
        {text.split(' ').map((word, i) => (
          <span
            key={`${word}-${i}`}
            className={`mr-1.5 inline-block ${i === 0 && isPlaying ? 'rounded bg-warm/30 px-0.5' : ''}`}
          >
            {word}
          </span>
        ))}
      </div>

      <p className="mt-4 text-xs text-ink-muted">
        Word highlighting is basic here — sync it to speech boundaries when you have time.
      </p>
    </div>
  )
}
