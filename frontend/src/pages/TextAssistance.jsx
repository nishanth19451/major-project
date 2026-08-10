import { useState } from 'react'

const defaultText =
  'Paste your homework, article, or notes here. Use the controls to make the text easier to read.'

function applyBionic(input) {
  return input.split(' ').map((word, i) => {
    if (word.length <= 3) return <span key={i}>{word} </span>
    const boldLen = Math.ceil(word.length * 0.45)
    return (
      <span key={i}>
        <strong>{word.slice(0, boldLen)}</strong>
        {word.slice(boldLen)}{' '}
      </span>
    )
  })
}

export default function TextAssistance() {
  const [rawText, setRawText] = useState(defaultText)
  const [fontSize, setFontSize] = useState('lg')
  const [spacing, setSpacing] = useState('loose')
  const [bionic, setBionic] = useState(false)

  const sizeClass = {
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
  }[fontSize]

  const spacingClass = {
    normal: 'leading-normal tracking-normal',
    relaxed: 'leading-relaxed tracking-wide',
    loose: 'leading-loose tracking-wider',
  }[spacing]

  return (
    <div className="mx-auto max-w-4xl text-left">
      <h1 className="text-2xl">Text assistance</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Format text before you read or send it to the live reader.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <label htmlFor="source-text" className="mb-2 block text-sm font-medium">
            Your text
          </label>
          <textarea
            id="source-text"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={12}
            className="w-full rounded-xl border border-cream-dark bg-white p-4 text-base"
          />

          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <label className="flex flex-col gap-1">
              Size
              <select
                value={fontSize}
                onChange={(e) => setFontSize(e.target.value)}
                className="rounded-md border border-cream-dark bg-white px-2 py-1"
              >
                <option value="base">Medium</option>
                <option value="lg">Large</option>
                <option value="xl">Extra large</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              Spacing
              <select
                value={spacing}
                onChange={(e) => setSpacing(e.target.value)}
                className="rounded-md border border-cream-dark bg-white px-2 py-1"
              >
                <option value="normal">Normal</option>
                <option value="relaxed">Relaxed</option>
                <option value="loose">Loose</option>
              </select>
            </label>

            <label className="flex items-end gap-2 pb-1">
              <input
                type="checkbox"
                checked={bionic}
                onChange={(e) => setBionic(e.target.checked)}
                className="h-4 w-4"
              />
              Bionic reading
            </label>
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Preview</p>
          <article
            className={`min-h-[280px] rounded-xl bg-white p-6 ring-1 ring-cream-dark ${sizeClass} ${spacingClass}`}
          >
            {bionic ? applyBionic(rawText) : rawText}
          </article>
        </div>
      </div>
    </div>
  )
}
