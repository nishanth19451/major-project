import { useMemo,useEffect } from "react";
import { Link } from "react-router-dom";


const STORAGE_KEY = "dyslexiaAssessmentResults";

const PASSAGE_TITLES = {
  1: "The Importance of Sleep",
  2: "Learning Through Practice",
  3: "Reading Environment",
};


const MIN_TRACKING_QUALITY = 50; 
const MIN_VALID_SAMPLES = 100;


const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const pct = (part, total) =>
  total > 0 ? Math.round((part / total) * 100) : 0;

function formatDuration(ms) {
  const totalSeconds = Math.round(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatDate(iso) {
  if (!iso) return "Unknown date";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown date";
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// Reads the saved results and fills in anything missing (older runs, etc.)
function loadResults() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const p = JSON.parse(raw);
    const g = p.gaze || {};

    const duration = num(p.duration);
    const blinks = num(p.blinks);

    return {
      completedAt: p.completedAt,
      duration,
      comprehensionScore: num(p.comprehensionScore),
      correctAnswers: num(p.correctAnswers),
      totalQuestions: num(p.totalQuestions, 3),
      trackingQuality: num(p.trackingQuality),
      blinks,
      blinkRatePerMinute:
        p.blinkRatePerMinute !== undefined
          ? num(p.blinkRatePerMinute)
          : duration > 0
          ? Number((blinks / (duration / 60000)).toFixed(1))
          : 0,
      averageBlinkDuration: num(p.averageBlinkDuration),
      averageResponseTime: num(p.averageResponseTime),
      gaze: {
        validSamples: num(g.validSamples),
        left: num(g.left),
        center: num(g.center),
        right: num(g.right),
        top: num(g.top),
        middle: num(g.middle),
        bottom: num(g.bottom),
        averageX: num(g.averageX, 50),
        averageY: num(g.averageY, 50),
        horizontalDeviation: num(g.horizontalDeviation),
        verticalDeviation: num(g.verticalDeviation),
        rightMovements: num(g.rightMovements),
        leftMovements: num(g.leftMovements),
        upMovements: num(g.upMovements),
        downMovements: num(g.downMovements),
        lineReturns: num(g.lineReturns),
        regressions: num(g.regressions),
        regressionRate: num(g.regressionRate),
      },
      answers: Array.isArray(p.answers) ? p.answers : [],
    };
  } catch (error) {
    console.error("Could not read assessment results:", error);
    return null;
  }
}

/**
 * Turns the raw numbers into indicators. Thresholds are rough screening
 * heuristics for a webcam test, not clinical cut-offs.
 */
function evaluate(r) {
  const g = r.gaze;
  const avgSeconds = r.averageResponseTime / 1000;

  const reliable =
    r.trackingQuality >= MIN_TRACKING_QUALITY &&
    g.validSamples >= MIN_VALID_SAMPLES;

  const indicators = [];

  // Comprehension
  {
    const score = r.comprehensionScore;
    const status = score >= 100 ? "good" : score >= 67 ? "note" : "high";
    indicators.push({
      label: "Comprehension",
      value: `${r.correctAnswers} of ${r.totalQuestions} correct (${score}%)`,
      detail:
        status === "good"
          ? "All comprehension questions were answered correctly."
          : status === "note"
          ? "One question was answered incorrectly."
          : "Most comprehension questions were answered incorrectly.",
      status,
      points: status === "good" ? 0 : status === "note" ? 1 : 2,
      counts: true,
    });
  }

  // Reading speed per passage
  {
    const status = avgSeconds > 100 ? "high" : avgSeconds > 75 ? "note" : "good";
    indicators.push({
      label: "Time per passage",
      value: avgSeconds > 0 ? `${Math.round(avgSeconds)} s on average` : "No data",
      detail:
        status === "good"
          ? "Passages were read and answered at a typical pace."
          : "Passages took longer than the typical pace for this short text.",
      status: avgSeconds > 0 ? status : "good",
      points: avgSeconds > 0 ? (status === "high" ? 2 : status === "note" ? 1 : 0) : 0,
      counts: true,
    });
  }

  // Regressions (re-reading)
  {
    const rate = g.regressionRate;
    const status = rate > 0.4 ? "high" : rate > 0.25 ? "note" : "good";
    indicators.push({
      label: "Re-reading (regressions)",
      value: `${Math.round(rate * 100)}% of horizontal movements`,
      detail:
        status === "good"
          ? "Few movements back to earlier text."
          : "A noticeable share of eye movements went back to earlier text.",
      status: reliable ? status : "good",
      points: reliable ? (status === "high" ? 2 : status === "note" ? 1 : 0) : 0,
      counts: reliable,
    });
  }

  // Blink rate (informational only: webcam blink counts vary a lot)
  {
    const rate = r.blinkRatePerMinute;
    const unusual = rate < 4 || rate > 35;
    indicators.push({
      label: "Blink rate",
      value: `${rate} per minute (${r.blinks} total)`,
      detail: unusual
        ? "Outside the usual range. Webcam blink counts vary with lighting and glasses, so treat this as informational."
        : "Within the usual range for screen reading.",
      status: unusual ? "note" : "good",
      points: 0,
      counts: false,
    });
  }

  // Tracking quality
  indicators.push({
    label: "Tracking quality",
    value: `${r.trackingQuality}% of frames (${g.validSamples} gaze samples)`,
    detail: reliable
      ? "Enough usable eye-tracking data was recorded."
      : "Not enough usable eye data. The eye-movement results are unreliable.",
    status: reliable ? "good" : "high",
    points: 0,
    counts: false,
  });

  const points = indicators.reduce((s, i) => s + i.points, 0);

  let level = "Low";
  if (points >= 4) level = "High";
  else if (points >= 2) level = "Moderate";

  return { indicators, points, level, reliable };
}

/* ------------------------------------------------------------------ */
/* COMPONENT                                                           */
/* ------------------------------------------------------------------ */

const STATUS_STYLES = {
  good: "bg-emerald-100 text-emerald-700",
  note: "bg-amber-100 text-amber-800",
  high: "bg-rose-100 text-rose-700",
};

const STATUS_LABELS = {
  good: "Typical",
  note: "Worth noting",
  high: "Elevated",
};

const LEVEL_STYLES = {
  Low: "border-emerald-200 bg-emerald-50 text-emerald-900",
  Moderate: "border-amber-200 bg-amber-50 text-amber-900",
  High: "border-rose-200 bg-rose-50 text-rose-900",
};

const LEVEL_TEXT = {
  Low: "Few reading-difficulty indicators were found in this session.",
  Moderate:
    "Some reading-difficulty indicators were found. Consider repeating the assessment and discussing the results with a specialist.",
  High: "Several reading-difficulty indicators were found. A professional assessment is recommended.",
};

export default function AssessmentResults() {
  const results = useMemo(() => loadResults(), []);
  const analysis = useMemo(
    () => (results ? evaluate(results) : null),
    [results]
  );
  const saveAssessmentToMongoDB = async (results) => {
  const session = JSON.parse(
    localStorage.getItem('readease_session') || 'null'
  )

  const token = session?.token

  if (!token) {
    throw new Error('Please log in again. JWT token not found.')
  }

  const response = await fetch(
    'http://localhost:5000/api/assessment',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(results),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Assessment saving failed')
  }

  return data
}


  function downloadJson() {
    const blob = new Blob([JSON.stringify(results, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "readease-assessment-results.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  /* ---------------------------- EMPTY STATE ---------------------------- */

  if (!results) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-16 text-slate-900">
        <div className="mx-auto max-w-lg rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold">No results found</h1>
          <p className="mt-3 text-slate-600">
            Complete the reading assessment first and your results will appear
            here.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/assessment"
              className="rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Start assessment
            </Link>
            <Link
              to="/dashboard"
              className="rounded-lg bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-200"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const g = results.gaze;
  const horizontalTotal = g.left + g.center + g.right;
  const verticalTotal = g.top + g.middle + g.bottom;

  /* -------------------------------- UI -------------------------------- */

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 print:bg-white">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
              ReadEase Assessment
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Your assessment results
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Completed {formatDate(results.completedAt)} · Duration{" "}
              {formatDuration(results.duration)}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={downloadJson}
              className="rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-200"
            >
              Download data
            </button>
          </div>
        </div>

        {/* Summary */}
        <section
          className={`rounded-2xl border p-6 ${LEVEL_STYLES[analysis.level]}`}
        >
          <p className="text-sm font-semibold">Reading-difficulty indicators</p>
          <h2 className="mt-1 text-3xl font-bold">{analysis.level}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6">
            {LEVEL_TEXT[analysis.level]}
          </p>

          {!analysis.reliable && (
            <p className="mt-4 rounded-lg bg-white/70 p-3 text-sm font-medium">
              Eye tracking recorded too little usable data, so this summary
              relies mainly on comprehension and timing. Retake the assessment
              with good front lighting and your face fully in view for more
              reliable results.
            </p>
          )}
        </section>

        {/* Headline numbers */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <BigStat
            label="Comprehension"
            value={`${results.comprehensionScore}%`}
            note={`${results.correctAnswers} of ${results.totalQuestions} correct`}
          />
          <BigStat
            label="Avg. time per passage"
            value={`${Math.round(results.averageResponseTime / 1000)} s`}
            note="Reading plus answering"
          />
          <BigStat
            label="Blinks"
            value={results.blinks}
            note={`${results.blinkRatePerMinute} per minute`}
          />
          <BigStat
            label="Tracking quality"
            value={`${results.trackingQuality}%`}
            note={`${g.validSamples} gaze samples`}
          />
        </div>

        {/* Indicators */}
        <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-xl font-semibold">Indicators in detail</h2>

          <div className="mt-4 divide-y divide-slate-200">
            {analysis.indicators.map((item) => (
              <div
                key={item.label}
                className="flex flex-wrap items-start justify-between gap-3 py-4"
              >
                <div className="max-w-xl">
                  <p className="font-semibold">{item.label}</p>
                  <p className="mt-0.5 text-sm font-medium text-slate-700">
                    {item.value}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    {item.detail}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                    STATUS_STYLES[item.status]
                  }`}
                >
                  {STATUS_LABELS[item.status]}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Gaze */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-xl font-semibold">Where the eyes looked</h2>
            <p className="mt-1 text-sm text-slate-500">
              Share of gaze samples in each screen zone.
            </p>

            <h3 className="mt-6 text-sm font-semibold text-slate-700">
              Horizontal
            </h3>
            <div className="mt-3 space-y-3">
              <Bar label="Left" value={pct(g.left, horizontalTotal)} />
              <Bar label="Centre" value={pct(g.center, horizontalTotal)} />
              <Bar label="Right" value={pct(g.right, horizontalTotal)} />
            </div>

            <h3 className="mt-6 text-sm font-semibold text-slate-700">
              Vertical
            </h3>
            <div className="mt-3 space-y-3">
              <Bar label="Top" value={pct(g.top, verticalTotal)} />
              <Bar label="Middle" value={pct(g.middle, verticalTotal)} />
              <Bar label="Bottom" value={pct(g.bottom, verticalTotal)} />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <MiniStat
                label="Horizontal spread"
                value={g.horizontalDeviation.toFixed(1)}
              />
              <MiniStat
                label="Vertical spread"
                value={g.verticalDeviation.toFixed(1)}
              />
            </div>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-xl font-semibold">Eye movements</h2>
            <p className="mt-1 text-sm text-slate-500">
              Number of times the gaze travelled in each direction.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <MoveCard label="Right" value={g.rightMovements} />
              <MoveCard label="Left" value={g.leftMovements} />
              <MoveCard label="Up" value={g.upMovements} />
              <MoveCard label="Down" value={g.downMovements} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <MoveCard
                label="Line returns"
                value={g.lineReturns}
                hint="Large sweeps back to the next line"
              />
              <MoveCard
                label="Regressions"
                value={g.regressions}
                hint="Smaller moves back to re-read"
              />
            </div>

            <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              Webcam tracking cannot see very small eye movements, so these
              counts reflect larger movements across the text.
            </p>
          </section>
        </div>

        {/* Per-passage */}
        <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-xl font-semibold">Passage by passage</h2>

          {results.answers.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No answers were recorded.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-3 pr-4 font-medium">Passage</th>
                    <th className="py-3 pr-4 font-medium">Answer</th>
                    <th className="py-3 font-medium">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {results.answers.map((answer, index) => (
                    <tr
                      key={`${answer.passageId}-${index}`}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="py-3 pr-4 font-medium">
                        {PASSAGE_TITLES[answer.passageId] ||
                          `Passage ${answer.passageId}`}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            answer.correct
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {answer.correct ? "Correct" : "Incorrect"}
                        </span>
                      </td>
                      <td className="py-3">
                        {answer.timeMs
                          ? `${Math.round(answer.timeMs / 1000)} s`
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Next steps */}
        <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-xl font-semibold">What to do next</h2>

          <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
            <li>
              Repeat the assessment on another day, in good lighting, to see
              whether the pattern is consistent.
            </li>
            <li>
              If the indicators are Moderate or High, speak with a teacher,
              educational psychologist or learning specialist. They can run
              validated tests.
            </li>
            <li>
              A routine eye exam can rule out vision problems that make reading
              harder.
            </li>
            <li>
              Reading comfort can help: larger text, wider line spacing, short
              breaks and a quiet place to read.
            </li>
          </ul>
        </section>

        {/* Disclaimer */}
        <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm leading-6 text-teal-800">
          This is a screening tool, not a diagnosis. Eye measurements are
          approximate webcam-based estimates, and the thresholds used here are
          general guides rather than clinical cut-offs. Dyslexia can only be
          diagnosed by a qualified professional.
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          <Link
            to="/assessment"
            className="rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Retake assessment
          </Link>
          <Link
            to="/dashboard"
            className="rounded-lg bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-200"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SMALL COMPONENTS                                                    */
/* ------------------------------------------------------------------ */

function BigStat({ label, value, note }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </div>
  );
}

function Bar({ label, value }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="text-slate-500">{value}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-teal-600"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function MoveCard({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}