export default function About() {
  return (
    <div className="mx-auto max-w-3xl text-left">
      <h1 className="text-3xl">About ReadEase</h1>
      <p className="mt-4 text-ink-muted leading-relaxed">
        We built this app after talking to students and teachers who wanted reading
        tools that did not feel like medical software. The goal is simple: reduce visual
        clutter, give you control over how text looks, and let you practice reading
        without pressure.
      </p>
      <div className="mt-8 space-y-6">
        <section className="rounded-xl bg-white p-6 ring-1 ring-cream-dark">
          <h2 className="text-xl">Who it is for</h2>
          <p className="mt-2 text-ink-muted leading-relaxed">
            Anyone who finds dense paragraphs hard to scan — especially people with
            dyslexia, ADHD, or just a long day of screen reading.
          </p>
        </section>
        <section className="rounded-xl bg-white p-6 ring-1 ring-cream-dark">
          <h2 className="text-xl">What we focus on</h2>
          <ul className="mt-3 list-inside list-disc space-y-2 text-ink-muted">
            <li>Comfortable line height and letter spacing</li>
            <li>Calm backgrounds instead of pure white/black</li>
            <li>Optional dyslexia-friendly fonts</li>
            <li>Progress you can actually understand</li>
          </ul>
        </section>
        <section className="rounded-xl border border-teal/20 bg-teal/5 p-6">
          <h2 className="text-xl text-teal-dark">A note on privacy</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Your pasted text stays in the browser during demos. When you connect a
            backend later, keep uploads optional and explain what is stored.
          </p>
        </section>
      </div>
    </div>
  )
}