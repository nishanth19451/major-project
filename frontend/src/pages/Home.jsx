import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div className="mx-auto max-w-4xl">
      <section className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-cream-dark sm:p-10">
        <p className="text-sm font-medium text-teal">Dyslexia-friendly reading</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">
          Read with less effort, at your own pace
        </h1>
        <p className="mt-4 max-w-2xl text-ink-muted leading-relaxed">
          ReadEase helps you work through text with spacing controls, live reading,
          and tools tuned for people with dyslexia. Nothing flashy — just clearer pages.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/register"
            className="rounded-lg bg-teal px-5 py-2.5 text-sm font-medium text-white no-underline hover:bg-teal-dark"
          >
            Get started free
          </Link>
          <Link
            to="/text-assistance"
            className="rounded-lg border border-cream-dark bg-cream px-5 py-2.5 text-sm font-medium text-ink no-underline hover:bg-cream-dark"
          >
            Try text help
          </Link>
        </div>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          {
            title: 'Text assistance',
            desc: 'Paste a paragraph and adjust font, spacing, and highlights.',
            to: '/text-assistance',
          },
          {
            title: 'Live reader',
            desc: 'Follow along while text is read aloud, word by word.',
            to: '/realtime-reader',
          },
          {
            title: 'Track progress',
            desc: 'See reading time and sessions over the week.',
            to: '/progress-dashboard',
          },
        ].map((card) => (
          <Link
            key={card.to}
            to={card.to}
            className="rounded-xl bg-white p-5 text-left no-underline shadow-sm ring-1 ring-cream-dark transition hover:ring-teal/40"
          >
            <h2 className="text-lg text-ink">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{card.desc}</p>
          </Link>
        ))}
      </section>
    </div>
  )
}
