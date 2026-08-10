import { Link } from 'react-router-dom'

const features = [
  {
    title: 'Text assistance',
    description:
      'Paste homework, articles, or notes and adjust font size, line spacing, and bionic reading before you start.',
    to: '/text-assistance',
  },
  {
    title: 'Live reader',
    description:
      'Listen to text read aloud with adjustable speed. Follow along word by word instead of losing your place.',
    to: '/realtime-reader',
  },
  {
    title: 'Dyslexia tools',
    description:
      'Enable helpers like syllable splitting, focus lines, and colour overlays — one at a time, at your pace.',
    to: '/dyslexia-assistance',
  },
  {
    title: 'Progress dashboard',
    description:
      'See reading time, session counts, and weekly trends so improvement feels visible, not vague.',
    to: '/progress-dashboard',
  },
  {
    title: 'Activity log',
    description:
      'Review recent sessions, how long you spent, and jump back into unfinished reading.',
    to: '/activity',
  },
  {
    title: 'Profile & accessibility',
    description:
      'Save font choices, contrast mode, letter spacing, and motion settings to your account.',
    to: '/profile-and-accessibility',
  },
]

const values = [
  {
    title: 'Clarity over clutter',
    text: 'Screens stay calm. Controls are labelled plainly. Nothing competes with the words you are trying to read.',
  },
  {
    title: 'Control in your hands',
    text: 'You choose spacing, fonts, and tools. What helps one person may not help another — and that is fine.',
  },
  {
    title: 'Progress without pressure',
    text: 'Reading streaks and charts are meant to encourage, not shame. Small, steady sessions count.',
  },
]

const steps = [
  {
    step: '01',
    title: 'Create an account',
    text: 'Sign up free and set accessibility preferences that follow you across the app.',
  },
  {
    step: '02',
    title: 'Format your text',
    text: 'Use text assistance or the live reader to make content easier to scan and hear.',
  },
  {
    step: '03',
    title: 'Track and improve',
    text: 'Check your dashboard and progress page to see how your reading habit grows over time.',
  },
]

export default function About() {
  return (
    <div className="relative -mx-4 -my-6 overflow-hidden sm:-mx-6 lg:-mx-8">
      {/* hero */}
      <section className="relative border-b border-cream-dark bg-gradient-to-br from-teal/10 via-cream to-warm/10 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="pointer-events-none absolute -left-16 top-8 h-56 w-56 rounded-full bg-teal/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-10 bottom-0 h-64 w-64 rounded-full bg-warm/15 blur-3xl" />

        <div className="relative mx-auto max-w-4xl text-left">
          <p className="inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-teal-dark ring-1 ring-teal/20">
            About this application
          </p>
          <h1 className="mt-5 text-3xl font-semibold leading-tight text-ink sm:text-4xl lg:text-5xl">
            Reading support built for people with dyslexia
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
            This web application helps you read, listen, and practice with less visual
            strain. It combines formatting tools, live reading, personalised settings,
            and simple progress tracking — designed to feel like everyday software, not
            clinical equipment.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white no-underline shadow-md shadow-teal/20 hover:bg-teal-dark"
            >
              Get started
            </Link>
            <Link
              to="/help"
              className="rounded-xl border border-cream-dark bg-white/80 px-5 py-2.5 text-sm font-medium text-ink no-underline hover:bg-white"
            >
              Visit help centre
            </Link>
          </div>
        </div>
      </section>

      {/* mission */}
      <section className="mx-auto max-w-4xl px-4 py-14 text-left sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-white p-8 ring-1 ring-cream-dark sm:p-10">
          <h2 className="text-2xl">Our mission</h2>
          <p className="mt-4 text-ink-muted leading-relaxed">
            Reading should not feel like a fight against the page. We built this platform
            after hearing from students, parents, and teachers who wanted tools that respect
            how dyslexia affects scanning, focus, and stamina — without talking down to users
            or burying settings behind jargon.
          </p>
          <p className="mt-4 text-ink-muted leading-relaxed">
            Every screen aims to reduce noise: generous spacing, readable type, soft
            backgrounds, and optional helpers you can turn on only when you need them.
          </p>
        </div>
      </section>

      {/* who it's for */}
      <section className="border-y border-cream-dark bg-white/60 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-left">
          <h2 className="text-2xl">Who it is for</h2>
          <p className="mt-3 max-w-2xl text-ink-muted leading-relaxed">
            The app is for anyone who finds dense text hard to process — especially people
            with dyslexia, but also students with long reading lists, adults returning to study,
            or anyone who wants a calmer way to work through words on a screen.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: 'Students',
                detail: 'Essays, textbooks, and revision notes formatted the way you read best.',
              },
              {
                label: 'Educators',
                detail: 'A supportive environment to recommend, not a replacement for teaching.',
              },
              {
                label: 'Self-learners',
                detail: 'Articles and emails at your pace, with tools you control.',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-cream/60 p-5 ring-1 ring-cream-dark"
              >
                <p className="font-semibold text-ink">{item.label}</p>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* features */}
      <section className="mx-auto max-w-4xl px-4 py-14 text-left sm:px-6 lg:px-8">
        <h2 className="text-2xl">What you can do here</h2>
        <p className="mt-3 max-w-2xl text-ink-muted leading-relaxed">
          These are the main areas of the application. Each one focuses on a different part
          of the reading experience, from preparing text to measuring progress.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {features.map((feature) => (
            <Link
              key={feature.title}
              to={feature.to}
              className="group rounded-xl bg-white p-5 no-underline ring-1 ring-cream-dark transition hover:ring-teal/40"
            >
              <h3 className="text-lg text-ink group-hover:text-teal-dark">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {feature.description}
              </p>
              <span className="mt-3 inline-block text-sm font-medium text-teal-dark">
                Open page →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section className="border-t border-cream-dark bg-gradient-to-b from-cream to-white px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-left">
          <h2 className="text-2xl">How it works</h2>
          <p className="mt-3 text-ink-muted">Three steps from signup to steady reading.</p>

          <ol className="mt-8 space-y-4">
            {steps.map((item) => (
              <li
                key={item.step}
                className="flex gap-5 rounded-xl bg-white p-5 ring-1 ring-cream-dark sm:items-start"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal/10 text-sm font-bold text-teal-dark">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-lg">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* values */}
      <section className="mx-auto max-w-4xl px-4 py-14 text-left sm:px-6 lg:px-8">
        <h2 className="text-2xl">What we believe</h2>
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {values.map((item) => (
            <article
              key={item.title}
              className="rounded-xl border border-teal/15 bg-teal/5 p-5"
            >
              <h3 className="text-lg text-teal-dark">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* accessibility */}
      <section className="border-y border-cream-dark bg-white px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-left">
          <h2 className="text-2xl">Accessibility first</h2>
          <p className="mt-3 max-w-2xl text-ink-muted leading-relaxed">
            Dyslexia-friendly design is not a single font choice — it is a set of habits
            woven through the whole app.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              'Large base text and relaxed line height across pages',
              'High-contrast focus rings on links, buttons, and inputs',
              'Optional OpenDyslexic and wide letter-spacing in profile settings',
              'Calm cream palette instead of harsh pure white',
              'Keyboard-friendly forms on login, register, and settings',
              'Clear error messages that explain what to fix, not just that something failed',
            ].map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 rounded-lg bg-cream/50 px-4 py-3 text-sm text-ink-muted"
              >
                <span className="mt-0.5 text-teal-dark" aria-hidden="true">
                  ✓
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* privacy */}
      <section className="mx-auto max-w-4xl px-4 py-14 text-left sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-sage/30 bg-sage/5 p-8">
          <h2 className="text-xl">Privacy & your data</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            In the current demo, accounts and pasted text are stored locally in your browser.
            When you connect a real backend, keep uploads optional, explain what is saved,
            and let users delete their data. Reading content is personal — treat it that way.
          </p>
        </div>
      </section>

      {/* cta */}
      <section className="border-t border-cream-dark bg-teal px-4 py-12 text-center sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-2xl text-white">Ready to try it?</h2>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            Create a free account, set your reading preferences, and open the dashboard
            to explore text help, live reading, and progress tools.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/register"
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-teal-dark no-underline hover:bg-cream"
            >
              Create account
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-white/40 px-5 py-2.5 text-sm font-medium text-white no-underline hover:bg-white/10"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
