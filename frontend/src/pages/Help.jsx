const faqs = [
  {
    q: 'How do I change the font?',
    a: 'Go to Profile & accessibility and pick OpenDyslexic or stick with Segoe UI.',
  },
  {
    q: 'Can I use this without an account?',
    a: 'Yes for basic text tools. Saving progress needs a free account.',
  },
  {
    q: 'Does live reader work offline?',
    a: 'Not yet — it uses the browser speech API, which needs a connection on some devices.',
  },
  {
    q: 'Text looks too wide on my screen',
    a: 'Try narrowing the reading column in Text assistance or enable focus line mode.',
  },
]

export default function Help() {
  return (
    <div className="mx-auto max-w-3xl text-left">
      <h1 className="text-3xl">Help centre</h1>
      <p className="mt-3 text-ink-muted leading-relaxed">
        Quick answers. If something is still stuck, email support@readease.app
        (swap in your real address later).
      </p>

      <div className="mt-8 space-y-4">
        {faqs.map((item) => (
          <details
            key={item.q}
            className="group rounded-xl bg-white p-4 ring-1 ring-cream-dark open:ring-teal/30"
          >
            <summary className="cursor-pointer list-none font-medium text-ink marker:content-none">
              <span className="flex items-center justify-between gap-4">
                {item.q}
                <span className="text-ink-muted group-open:rotate-45 transition-transform">+</span>
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{item.a}</p>
          </details>
        ))}
      </div>

      <section className="mt-10 rounded-xl bg-cream-dark/50 p-6">
        <h2 className="text-lg">Keyboard shortcuts</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Play / pause reader</dt>
            <dd><kbd className="rounded bg-white px-2 py-0.5 font-mono text-xs">Space</kbd></dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Next sentence</dt>
            <dd><kbd className="rounded bg-white px-2 py-0.5 font-mono text-xs">→</kbd></dd>
          </div>
        </dl>
      </section>
    </div>
  )
}