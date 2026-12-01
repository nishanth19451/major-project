// src/utils/assessmentUtils.js

export const ASSESSMENT_STORAGE_KEY = "readease_assessment_result";

export function calculateGazeMetrics(gazeSamples, assessmentDuration) {
  if (!Array.isArray(gazeSamples) || gazeSamples.length === 0) {
    return {
      totalSamples: 0,
      validSamples: 0,
      averageX: 0,
      averageY: 0,
      fixationCount: 0,
      averageFixationDuration: 0,
      saccadeCount: 0,
      regressions: 0,
      readingStability: 0,
      gazeCoverage: 0,
    };
  }

  const validSamples = gazeSamples.filter(
    (sample) =>
      Number.isFinite(sample.x) &&
      Number.isFinite(sample.y) &&
      Number.isFinite(sample.timestamp)
  );

  if (validSamples.length === 0) {
    return {
      totalSamples: gazeSamples.length,
      validSamples: 0,
      averageX: 0,
      averageY: 0,
      fixationCount: 0,
      averageFixationDuration: 0,
      saccadeCount: 0,
      regressions: 0,
      readingStability: 0,
      gazeCoverage: 0,
    };
  }

  const averageX =
    validSamples.reduce((sum, sample) => sum + sample.x, 0) /
    validSamples.length;

  const averageY =
    validSamples.reduce((sum, sample) => sum + sample.y, 0) /
    validSamples.length;

  /*
   * A fixation is approximated when consecutive gaze points
   * remain within a small visual distance.
   */

  const fixationThreshold = 45;
  const minimumFixationDuration = 100;

  let fixationCount = 0;
  let fixationDurations = [];

  let currentFixationStart = validSamples[0].timestamp;

  for (let i = 1; i < validSamples.length; i++) {
    const previous = validSamples[i - 1];
    const current = validSamples[i];

    const distance = Math.sqrt(
      Math.pow(current.x - previous.x, 2) +
        Math.pow(current.y - previous.y, 2)
    );

    if (distance > fixationThreshold) {
      const duration = current.timestamp - currentFixationStart;

      if (duration >= minimumFixationDuration) {
        fixationCount++;
        fixationDurations.push(duration);
      }

      currentFixationStart = current.timestamp;
    }
  }

  const lastDuration =
    validSamples[validSamples.length - 1].timestamp -
    currentFixationStart;

  if (lastDuration >= minimumFixationDuration) {
    fixationCount++;
    fixationDurations.push(lastDuration);
  }

  const averageFixationDuration =
    fixationDurations.length > 0
      ? fixationDurations.reduce((sum, value) => sum + value, 0) /
        fixationDurations.length
      : 0;

  /*
   * Saccade approximation:
   * large movement between consecutive gaze samples.
   */

  let saccadeCount = 0;

  for (let i = 1; i < validSamples.length; i++) {
    const previous = validSamples[i - 1];
    const current = validSamples[i];

    const distance = Math.sqrt(
      Math.pow(current.x - previous.x, 2) +
        Math.pow(current.y - previous.y, 2)
    );

    if (distance > 80) {
      saccadeCount++;
    }
  }

  /*
   * Regression approximation:
   * horizontal gaze movement significantly back toward
   * the previous reading position.
   */

  let regressions = 0;

  for (let i = 2; i < validSamples.length; i++) {
    const previous = validSamples[i - 1];
    const current = validSamples[i];
    const beforePrevious = validSamples[i - 2];

    const previousMovement = previous.x - beforePrevious.x;
    const currentMovement = current.x - previous.x;

    if (
      previousMovement > 30 &&
      currentMovement < -30
    ) {
      regressions++;
    }
  }

  /*
   * Stability is based on how much gaze position changes.
   */

  let totalMovement = 0;

  for (let i = 1; i < validSamples.length; i++) {
    const previous = validSamples[i - 1];
    const current = validSamples[i];

    totalMovement += Math.sqrt(
      Math.pow(current.x - previous.x, 2) +
        Math.pow(current.y - previous.y, 2)
    );
  }

  const durationMinutes = Math.max(assessmentDuration / 60000, 0.1);

  const movementPerMinute = totalMovement / durationMinutes;

  const readingStability = Math.max(
    0,
    Math.min(100, 100 - movementPerMinute / 15)
  );

  /*
   * Estimate the portion of the screen covered by gaze.
   */

  const xs = validSamples.map((sample) => sample.x);
  const ys = validSamples.map((sample) => sample.y);

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const screenWidth = window.innerWidth || 1280;
  const screenHeight = window.innerHeight || 720;

  const coverageWidth = Math.min(
    Math.max(maxX - minX, 0),
    screenWidth
  );

  const coverageHeight = Math.min(
    Math.max(maxY - minY, 0),
    screenHeight
  );

  const gazeCoverage = Math.round(
    ((coverageWidth * coverageHeight) /
      (screenWidth * screenHeight)) *
      100
  );

  return {
    totalSamples: gazeSamples.length,
    validSamples: validSamples.length,
    averageX: Math.round(averageX),
    averageY: Math.round(averageY),
    fixationCount,
    averageFixationDuration: Math.round(averageFixationDuration),
    saccadeCount,
    regressions,
    readingStability: Math.round(readingStability),
    gazeCoverage: Math.min(100, gazeCoverage),
  };
}

export function calculateAssessmentScore(answers) {
  if (!answers || answers.length === 0) {
    return 0;
  }

  const correct = answers.filter(
    (answer) => answer.correct
  ).length;

  return Math.round((correct / answers.length) * 100);
}

export function generateScreeningLevel(score, gazeMetrics) {
  const gazeConcern =
    gazeMetrics.regressions >= 8 ||
    gazeMetrics.averageFixationDuration >= 700 ||
    gazeMetrics.readingStability < 40;

  if (score >= 80 && !gazeConcern) {
    return {
      level: "Lower screening concern",
      description:
        "The assessment responses and recorded gaze behavior did not show strong indicators requiring further screening.",
    };
  }

  if (score >= 60) {
    return {
      level: "Moderate screening concern",
      description:
        "Some reading-performance or gaze-pattern measures suggest that additional assessment may be useful.",
    };
  }

  return {
    level: "Higher screening concern",
    description:
      "The assessment showed several areas that may benefit from further reading evaluation by a qualified professional.",
  };
}

export function saveAssessmentResult(result) {
  localStorage.setItem(
    ASSESSMENT_STORAGE_KEY,
    JSON.stringify(result)
  );
}

export function getAssessmentResult() {
  const saved = localStorage.getItem(
    ASSESSMENT_STORAGE_KEY
  );

  if (!saved) {
    return null;
  }

  try {
    return JSON.parse(saved);
  } catch {
    return null;
  }
}