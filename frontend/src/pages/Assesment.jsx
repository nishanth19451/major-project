import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";



const MODEL_URL = "/models/face_landmarker.task";
const WASM_URL = "/mediapipe/wasm";

const TOTAL_TIME = 180;


const saveAssessmentToMongoDB = async (assessmentData) => {
  const session = JSON.parse(
    localStorage.getItem("readease_session") || "null"
  );

  const token = session?.token;

  if (!token) {
    throw new Error("Login session not found. Please log in again.");
  }

  const response = await fetch("http://localhost:5000/api/assessment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(assessmentData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Failed to save assessment.");
  }

  return data;
};



const ZONE = 15; 


const BLINK_CLOSE = 0.5; // score above this = eye closed
const BLINK_OPEN = 0.3;
const BLINK_SKIP = 0.4; // gaze samples are ignored above this (lid distorts iris)
const MIN_BLINK_MS = 40; // shorter = noise
const MAX_BLINK_MS = 800; 

// Movement counting (dead-band: a move counts once gaze travels this far)
const MOVE_X = 7; // % of horizontal range
const MOVE_Y = 8; // % of vertical range
const LINE_RETURN_MIN = 35; // leftward sweep this large = return to next line

// Smoothing (0-1, higher = more responsive, lower = steadier)
const SMOOTH_X = 0.5;
const SMOOTH_Y = 0.4;

// Calibration
const STEP_MS = 2600; // time per calibration dot
const SETTLE_MS = 1000; // ignore the first second while the eyes travel
const MIN_STEP_SAMPLES = 8;
const MIN_RANGE_U = 0.012; // minimum horizontal iris travel (fraction of eye width)
const MIN_RANGE_V = 0.006; // minimum vertical iris travel
const DEFAULT_V_RANGE = 0.04;

const CAL_STEPS = [
  { key: "center", label: "Look at the centre dot", pos: { left: "50%", top: "50%" } },
  { key: "left", label: "Now look at the dot on the left", pos: { left: "3%", top: "50%" } },
  { key: "right", label: "Now look at the dot on the right", pos: { left: "97%", top: "50%" } },
  { key: "top", label: "Now look at the dot at the top", pos: { left: "50%", top: "4%" } },
  { key: "bottom", label: "Now look at the dot at the bottom", pos: { left: "50%", top: "96%" } },
];

// Defaults used before calibration so the live view still moves.
// Looking at your own left moves the iris toward larger image-x (u > 0),
// looking up moves it toward smaller image-y (v < 0).
const DEFAULT_CAL = {
  uC: 0,
  uLeft: 0.08,
  uRight: -0.08,
  vC: 0,
  vTop: -DEFAULT_V_RANGE,
  vBottom: DEFAULT_V_RANGE,
  earOpen: 0.3,
};

const passages = [
  {
    id: 1,
    title: "The Importance of Sleep",
    text: `Sleep plays an important role in learning and memory. When people sleep well, the brain gets time to organize information that was learned during the day. Good sleep can also improve attention, concentration, and problem solving. Students who maintain a regular sleeping schedule may find it easier to focus during lessons and remember important information.`,
    question: "According to the passage, how can good sleep help students?",
    options: [
      "It removes the need to study",
      "It improves attention and memory",
      "It makes lessons shorter",
      "It prevents all mistakes",
    ],
    answer: 1,
  },
  {
    id: 2,
    title: "Learning Through Practice",
    text: `Practice is an important part of learning a new skill. Repeating a task gives the brain an opportunity to understand patterns and improve performance. However, practice is most useful when a person takes short breaks and pays attention to mistakes. Learning does not always happen quickly, but regular effort can produce steady improvement over time.`,
    question: "What does the passage say about regular practice?",
    options: [
      "It always produces immediate results",
      "It makes mistakes impossible",
      "It can lead to steady improvement",
      "It removes the need for breaks",
    ],
    answer: 2,
  },
  {
    id: 3,
    title: "Reading Environment",
    text: `The environment in which a person reads can affect concentration. A quiet room with comfortable lighting may make it easier to focus on a page. Reducing unnecessary distractions can also help readers maintain attention. Some people prefer larger text, increased spacing, or a shorter reading area because these changes can make reading more comfortable.`,
    question: "Which change may make reading more comfortable for some people?",
    options: [
      "Adding more distractions",
      "Using smaller text",
      "Increasing spacing",
      "Turning off all lighting",
    ],
    answer: 2,
  },
];

/* ------------------------------------------------------------------ */
/* HELPERS (pure functions)                                            */
/* ------------------------------------------------------------------ */

const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function averagePoint(landmarks, indexes) {
  let x = 0;
  let y = 0;
  indexes.forEach((i) => {
    x += landmarks[i].x;
    y += landmarks[i].y;
  });
  return { x: x / indexes.length, y: y / indexes.length };
}

/**
 * Iris position inside one eye, measured in the eye's own frame:
 *   u = along the line between the eye corners (+ = image right)
 *   v = perpendicular to it                    (+ = image down)
 * Both are divided by the eye width, and x is scaled by the video aspect
 * ratio so distances are real. Because it uses the corner line, it keeps
 * working when the head is slightly tilted.
 */
function eyeOffsets(lm, irisIdx, cornerA, cornerB, aspect) {
  const iris = averagePoint(lm, irisIdx);
  let A = lm[cornerA];
  let B = lm[cornerB];
  if (A.x > B.x) [A, B] = [B, A];

  const ax = A.x * aspect;
  const bx = B.x * aspect;
  const dx = bx - ax;
  const dy = B.y - A.y;
  const len = Math.max(Math.hypot(dx, dy), 1e-4);

  const ux = dx / len;
  const uy = dy / len;
  const vx = -uy;
  const vy = ux;

  const ox = iris.x * aspect - (ax + bx) / 2;
  const oy = iris.y - (A.y + B.y) / 2;

  return {
    u: (ox * ux + oy * uy) / len,
    v: (ox * vx + oy * vy) / len,
  };
}

function dist(a, b, aspect) {
  return Math.hypot((a.x - b.x) * aspect, a.y - b.y);
}

// 6-point eye aspect ratio (fallback if blendshapes are unavailable)
function ear6(lm, ids, aspect) {
  const [p1, p2, p3, p4, p5, p6] = ids.map((i) => lm[i]);
  return (
    (dist(p2, p6, aspect) + dist(p3, p5, aspect)) /
    (2 * Math.max(dist(p1, p4, aspect), 1e-4))
  );
}

const RIGHT_EYE_EAR = [33, 160, 158, 133, 153, 144];
const LEFT_EYE_EAR = [362, 385, 387, 263, 373, 380];

/**
 * Maps a raw measurement to 0-100 using the calibrated centre and the two
 * ends. `lo` is the raw value when looking at the 0 end, `hi` at the 100 end.
 * Works whichever way the raw numbers run.
 */
function axisMap(value, centre, lo, hi) {
  const d = value - centre;
  const dLo = lo - centre;
  const dHi = hi - centre;

  if (Math.abs(dLo) > 1e-6 && d * dLo > 0) return clamp(50 - 50 * (d / dLo));
  if (Math.abs(dHi) > 1e-6 && d * dHi > 0) return clamp(50 + 50 * (d / dHi));
  return 50;
}

function classifyDirection(x, y) {
  const dx = x - 50;
  const dy = y - 50;

  if (Math.max(Math.abs(dx), Math.abs(dy)) < ZONE) return "Center";

  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "Left" : "Right";
  return dy < 0 ? "Top" : "Bottom";
}

/**
 * Dead-band movement tracker. A movement is counted each time the signal
 * travels at least `threshold` in one direction and then reverses.
 */
function newTracker() {
  return { pivot: null, ext: 0, dir: 0 };
}

function trackAxis(t, v, threshold, onMove) {
  if (t.pivot === null) {
    t.pivot = v;
    t.ext = v;
    t.dir = 0;
    return;
  }

  if (t.dir === 0) {
    if (v - t.pivot >= threshold) {
      t.dir = 1;
      t.ext = v;
    } else if (t.pivot - v >= threshold) {
      t.dir = -1;
      t.ext = v;
    }
    return;
  }

  if (t.dir === 1) {
    if (v > t.ext) {
      t.ext = v;
    } else if (t.ext - v >= threshold) {
      onMove(1, t.ext - t.pivot);
      t.pivot = t.ext;
      t.dir = -1;
      t.ext = v;
    }
  } else if (v < t.ext) {
    t.ext = v;
  } else if (v - t.ext >= threshold) {
    onMove(-1, t.pivot - t.ext);
    t.pivot = t.ext;
    t.dir = 1;
    t.ext = v;
  }
}

function flushAxis(t, threshold, onMove) {
  if (t.dir !== 0 && Math.abs(t.ext - t.pivot) >= threshold) {
    onMove(t.dir, Math.abs(t.ext - t.pivot));
  }
}

function countHorizontal(moves, dir, size) {
  if (dir > 0) {
    moves.right += 1;
  } else {
    moves.left += 1;
    if (size >= LINE_RETURN_MIN) moves.lineReturns += 1;
    else moves.regressions += 1;
  }
}

function countVertical(moves, dir) {
  if (dir > 0) moves.down += 1;
  else moves.up += 1;
}

const emptyMoves = () => ({
  right: 0,
  left: 0,
  up: 0,
  down: 0,
  lineReturns: 0,
  regressions: 0,
});

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------ */
/* COMPONENT                                                           */
/* ------------------------------------------------------------------ */

export default function Assessment() {
  const navigate = useNavigate();

  // Media refs
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);

  // Everything the tracking loop reads or writes is a ref (never stale)
  const runningRef = useRef(false);
  const calRef = useRef({ ...DEFAULT_CAL });
  const calCollectRef = useRef({ active: false, key: null, from: 0, data: {} });
  const calCancelRef = useRef(false);
  const smoothRef = useRef(null);

  const blinkRef = useRef({ closed: false, start: 0 });
  const blinkCountRef = useRef(0);
  const blinkDurationsRef = useRef([]);

  const gazeSamplesRef = useRef([]);
  const movesRef = useRef(emptyMoves());
  const trackXRef = useRef(newTracker());
  const trackYRef = useRef(newTracker());
  const totalFramesRef = useRef(0);
  const faceFramesRef = useRef(0);

  const startedAtRef = useRef(null);
  const passageStartRef = useRef(null);
  const answersRef = useRef([]);
  const passageIndexRef = useRef(0);
  const finishedRef = useRef(false);
  const lastUiUpdateRef = useRef(0);

  // UI state
  const [cameraStatus, setCameraStatus] = useState("idle");
  const [cameraError, setCameraError] = useState("");
  const [modelStatus, setModelStatus] = useState("loading");
  const [modelError, setModelError] = useState("");
  const [faceDetected, setFaceDetected] = useState(false);

  const [horizontal, setHorizontal] = useState(50);
  const [vertical, setVertical] = useState(50);
  const [direction, setDirection] = useState("Center");
  const [live, setLive] = useState({ blinks: 0, left: 0, right: 0, up: 0, down: 0 });

  const [calibrating, setCalibrating] = useState(false);
  const [calibrated, setCalibrated] = useState(false);
  const [calStepIndex, setCalStepIndex] = useState(0);
  const [calibrationMessage, setCalibrationMessage] = useState("");

  const [assessmentStarted, setAssessmentStarted] = useState(false);
  const [passageIndex, setPassageIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [sampleCount, setSampleCount] = useState(0);

  const currentPassage = passages[passageIndex];

  /* ---------------------------- CAMERA ---------------------------- */

  const startCamera = useCallback(async () => {
    setCameraError("");
    setCameraStatus("starting");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access is not supported by this browser.");
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        },
        audio: false,
      });

      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) throw new Error("Camera video element was not found.");

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();

      lastVideoTimeRef.current = -1;
      setCameraStatus("ready");
    } catch (error) {
      console.error("Camera error:", error);
      setCameraStatus("error");

      if (error.name === "NotAllowedError") {
        setCameraError(
          "Camera permission was denied. Allow camera access in your browser and reload the page."
        );
      } else if (error.name === "NotFoundError") {
        setCameraError("No camera was found. Connect a webcam and try again.");
      } else {
        setCameraError(error.message || "Unable to access the camera.");
      }
    }
  }, []);

  /* ------------------------ MEDIAPIPE SETUP ------------------------ */

  const initModel = useCallback(async (isCancelled = () => false) => {
    setModelStatus("loading");
    setModelError("");

    try {
      const response = await fetch(MODEL_URL);
      if (!response.ok) {
        throw new Error(
          `Model file not found (HTTP ${response.status}) at ${MODEL_URL}. Put face_landmarker.task in public/models/.`
        );
      }
      const buffer = new Uint8Array(await response.arrayBuffer());
      if (buffer.byteLength < 1_000_000) {
        throw new Error(
          `File at ${MODEL_URL} is only ${buffer.byteLength} bytes. It is probably an HTML page, not the real .task model. Check the file is in public/models/.`
        );
      }

      const vision = await FilesetResolver.forVisionTasks(WASM_URL);

      const create = (delegate) =>
        FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetBuffer: buffer, delegate },
          runningMode: "VIDEO",
          numFaces: 1,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
          outputFaceBlendshapes: true, // used for accurate blink detection
          outputFacialTransformationMatrixes: false,
        });

      let landmarker;
      try {
        landmarker = await create("GPU");
      } catch (gpuError) {
        console.warn("GPU delegate failed, trying CPU:", gpuError);
        landmarker = await create("CPU");
      }

      if (isCancelled()) {
        landmarker.close();
        return;
      }

      landmarkerRef.current = landmarker;
      setModelStatus("ready");
    } catch (error) {
      console.error("Face landmarker initialization failed:", error);
      if (!isCancelled()) {
        setModelError(error?.message || String(error));
        setModelStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    initModel(() => cancelled);

    return () => {
      cancelled = true;
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, [initModel]);

  useEffect(() => {
    startCamera();
    return () => {
      calCancelRef.current = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [startCamera]);

  /* ------------------------- TRACKING LOOP ------------------------- */

  useEffect(() => {
    if (cameraStatus !== "ready" || modelStatus !== "ready") return;

    let rafId;

    const loop = () => {
      rafId = requestAnimationFrame(loop);

      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (!video || !landmarker || video.readyState < 2) return;

      // Process each new video frame only once
      if (video.currentTime === lastVideoTimeRef.current) return;
      lastVideoTimeRef.current = video.currentTime;

      const nowMs = performance.now();

      let result;
      try {
        result = landmarker.detectForVideo(video, nowMs);
      } catch (error) {
        console.error("Face tracking error:", error);
        return;
      }

      const running = runningRef.current;
      if (running) totalFramesRef.current += 1;

      const lm = result?.faceLandmarks?.[0];

      // 478 = 468 face points + 10 iris points
      if (!lm || lm.length < 478) {
        setFaceDetected(false);
        blinkRef.current.closed = false;
        return;
      }

      setFaceDetected(true);
      if (running) faceFramesRef.current += 1;

      const aspect = video.videoWidth / video.videoHeight || 16 / 9;
      const cal = calRef.current;

      /* ---------- BLINK ---------- */

      const ear =
        (ear6(lm, RIGHT_EYE_EAR, aspect) + ear6(lm, LEFT_EYE_EAR, aspect)) / 2;

      let blinkScore;
      const shapes = result.faceBlendshapes?.[0]?.categories;

      if (shapes && shapes.length) {
        const l = shapes.find((c) => c.categoryName === "eyeBlinkLeft")?.score ?? 0;
        const r = shapes.find((c) => c.categoryName === "eyeBlinkRight")?.score ?? 0;
        blinkScore = (l + r) / 2;
      } else {
        // Fallback: how much narrower than this person's open-eye ratio
        blinkScore = clamp((1 - ear / cal.earOpen) / 0.55, 0, 1);
      }

      const blink = blinkRef.current;

      if (!blink.closed && blinkScore >= BLINK_CLOSE) {
        blink.closed = true;
        blink.start = nowMs;
      } else if (blink.closed && blinkScore <= BLINK_OPEN) {
        blink.closed = false;
        const duration = nowMs - blink.start;
        if (running && duration >= MIN_BLINK_MS && duration <= MAX_BLINK_MS) {
          blinkCountRef.current += 1;
          blinkDurationsRef.current.push(duration);
        }
      }

      const eyesOpen = !blink.closed && blinkScore < BLINK_SKIP;

      /* ---------- GAZE ---------- */

      if (eyesOpen) {
        const right = eyeOffsets(lm, [468, 469, 470, 471, 472], 33, 133, aspect);
        const left = eyeOffsets(lm, [473, 474, 475, 476, 477], 362, 263, aspect);

        const u = (right.u + left.u) / 2;
        const v = (right.v + left.v) / 2;

        // Collect calibration data for the dot currently shown
        const collect = calCollectRef.current;
        if (collect.active && nowMs >= collect.from) {
          collect.data[collect.key].push({ u, v, ear });
        }

        // Raw -> 0-100 using calibrated ranges (0 = left/top, 100 = right/bottom)
        const calX = axisMap(u, cal.uC, cal.uLeft, cal.uRight);
        const calY = axisMap(v, cal.vC, cal.vTop, cal.vBottom);

        const prev = smoothRef.current;
        const x = prev ? prev.x + SMOOTH_X * (calX - prev.x) : calX;
        const y = prev ? prev.y + SMOOTH_Y * (calY - prev.y) : calY;
        smoothRef.current = { x, y };

        const currentDirection = classifyDirection(x, y);

        if (running) {
          gazeSamplesRef.current.push({
            x,
            y,
            direction: currentDirection,
            passageId: passages[passageIndexRef.current].id,
            timestamp: Date.now(),
          });

          const moves = movesRef.current;
          trackAxis(trackXRef.current, x, MOVE_X, (dir, size) =>
            countHorizontal(moves, dir, size)
          );
          trackAxis(trackYRef.current, y, MOVE_Y, (dir) =>
            countVertical(moves, dir)
          );
        }
      }

      /* ---------- UI (throttled to ~10 updates per second) ---------- */

      if (nowMs - lastUiUpdateRef.current > 100) {
        lastUiUpdateRef.current = nowMs;

        const s = smoothRef.current;
        if (s) {
          setHorizontal(Math.round(s.x));
          setVertical(Math.round(s.y));
          setDirection(classifyDirection(s.x, s.y));
        }

        if (running) {
          const m = movesRef.current;
          setLive({
            blinks: blinkCountRef.current,
            left: m.left,
            right: m.right,
            up: m.up,
            down: m.down,
          });
          setSampleCount(gazeSamplesRef.current.length);
        }
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [cameraStatus, modelStatus]);

  /* -------------------------- CALIBRATION -------------------------- */

  async function startCalibration() {
    if (!faceDetected) {
      setCalibrationMessage(
        "Face not detected. Position your face in view first."
      );
      return;
    }

    calCancelRef.current = false;
    setCalibrated(false);
    setCalibrationMessage("");
    setCalibrating(true);

    const data = {};
    CAL_STEPS.forEach((step) => (data[step.key] = []));

    for (let i = 0; i < CAL_STEPS.length; i += 1) {
      setCalStepIndex(i);
      calCollectRef.current = {
        active: true,
        key: CAL_STEPS[i].key,
        from: performance.now() + SETTLE_MS,
        data,
      };

      await sleep(STEP_MS);

      if (calCancelRef.current) {
        calCollectRef.current.active = false;
        setCalibrating(false);
        setCalibrationMessage("Calibration cancelled.");
        return;
      }
    }

    calCollectRef.current.active = false;
    setCalibrating(false);

    // Make sure every dot collected enough samples
    for (const step of CAL_STEPS) {
      if (data[step.key].length < MIN_STEP_SAMPLES) {
        setCalibrationMessage(
          `Calibration failed: too few eye samples at the "${step.key}" dot. Improve front lighting, keep your face in view and try again.`
        );
        return;
      }
    }

    const med = (key, field) => median(data[key].map((s) => s[field]));

    const next = {
      uC: med("center", "u"),
      vC: med("center", "v"),
      uLeft: med("left", "u"),
      uRight: med("right", "u"),
      vTop: med("top", "v"),
      vBottom: med("bottom", "v"),
      earOpen: median(
        CAL_STEPS.flatMap((step) => data[step.key].map((s) => s.ear))
      ),
    };

    // Horizontal must be valid: left and right must be on opposite sides of centre
    const horizontalOk =
      Math.abs(next.uLeft - next.uRight) >= MIN_RANGE_U &&
      (next.uLeft - next.uC) * (next.uRight - next.uC) < 0;

    if (!horizontalOk) {
      setCalibrationMessage(
        "Calibration failed: left and right looked the same. Move your eyes (not your head) to each dot and try again."
      );
      return;
    }

    // Vertical is harder on a webcam: fall back to default sensitivity if weak
    const verticalOk =
      Math.abs(next.vBottom - next.vTop) >= MIN_RANGE_V &&
      (next.vTop - next.vC) * (next.vBottom - next.vC) < 0;

    if (!verticalOk) {
      next.vTop = next.vC - DEFAULT_V_RANGE;
      next.vBottom = next.vC + DEFAULT_V_RANGE;
    }

    calRef.current = next;
    smoothRef.current = null;
    setCalibrated(true);
    setCalibrationMessage(
      verticalOk
        ? "Calibration complete. Look around the screen: the small gaze pad on the video should follow your eyes."
        : "Calibration complete. Up/down eye movement was small, so default vertical sensitivity is being used."
    );
  }

  function cancelCalibration() {
    calCancelRef.current = true;
  }

  /* ------------------------ FINISH / RESULTS ------------------------ */

  const finishAssessment = useCallback(
    async (finalAnswers) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      runningRef.current = false;
      setAssessmentStarted(false);

      // Count any movement still in progress
      const moves = movesRef.current;
      flushAxis(trackXRef.current, MOVE_X, (dir, size) =>
        countHorizontal(moves, dir, size)
      );
      flushAxis(trackYRef.current, MOVE_Y, (dir) => countVertical(moves, dir));

      const samples = gazeSamplesRef.current;
      const validSamples = samples.length;
      const safe = validSamples > 0 ? samples : [{ x: 50, y: 50 }];

      const averageX = safe.reduce((s, i) => s + i.x, 0) / safe.length;
      const averageY = safe.reduce((s, i) => s + i.y, 0) / safe.length;

      const horizontalDeviation = Math.sqrt(
        safe.reduce((s, i) => s + (i.x - averageX) ** 2, 0) / safe.length
      );
      const verticalDeviation = Math.sqrt(
        safe.reduce((s, i) => s + (i.y - averageY) ** 2, 0) / safe.length
      );

      const left = samples.filter((i) => i.x < 50 - ZONE).length;
      const right = samples.filter((i) => i.x > 50 + ZONE).length;
      const center = validSamples - left - right;

      const top = samples.filter((i) => i.y < 50 - ZONE).length;
      const bottom = samples.filter((i) => i.y > 50 + ZONE).length;
      const middle = validSamples - top - bottom;

      const correctAnswers = finalAnswers.filter((a) => a.correct).length;
      const totalQuestions = passages.length;
      const comprehensionScore = Math.round(
        (correctAnswers / totalQuestions) * 100
      );

      const trackingQuality =
        totalFramesRef.current > 0
          ? Math.round((faceFramesRef.current / totalFramesRef.current) * 100)
          : 0;

      const duration = startedAtRef.current
        ? Date.now() - startedAtRef.current
        : 0;

      const averageResponseTime =
        finalAnswers.length > 0
          ? Math.round(
              finalAnswers.reduce((s, a) => s + a.timeMs, 0) /
                finalAnswers.length
            )
          : 0;

      const blinks = blinkCountRef.current;
      const blinkDurations = blinkDurationsRef.current;
      const minutes = duration / 60000;

      const forward = moves.right;
      const regressions = moves.regressions;

      const results = {
        completedAt: new Date().toISOString(),
        duration,
        comprehensionScore,
        correctAnswers,
        totalQuestions,
        trackingQuality,

        blinks,
        blinkRatePerMinute: minutes > 0 ? Number((blinks / minutes).toFixed(1)) : 0,
        averageBlinkDuration:
          blinkDurations.length > 0
            ? Math.round(
                blinkDurations.reduce((s, d) => s + d, 0) / blinkDurations.length
              )
            : 0,

        averageResponseTime,

        gaze: {
          validSamples,

          // time spent in each zone (sample counts)
          left,
          center,
          right,
          top,
          middle,
          bottom,

          averageX: Number(averageX.toFixed(2)),
          averageY: Number(averageY.toFixed(2)),
          horizontalDeviation: Number(horizontalDeviation.toFixed(2)),
          verticalDeviation: Number(verticalDeviation.toFixed(2)),

          // movement counts
          rightMovements: moves.right,
          leftMovements: moves.left,
          upMovements: moves.up,
          downMovements: moves.down,
          lineReturns: moves.lineReturns, // big leftward sweeps to the next line
          regressions, // smaller leftward moves (re-reading)
          saccades: moves.right + moves.left,
          forwardSaccades: forward,
          regressionRate:
            forward + regressions > 0
              ? Number((regressions / (forward + regressions)).toFixed(3))
              : 0,
        },

        answers: finalAnswers,
      };

     try {
  localStorage.setItem(
    "dyslexiaAssessmentResults",
    JSON.stringify(results)
  );
} catch (error) {
  console.error("Could not save results locally:", error);
  alert("Unable to save assessment results in the browser.");
  return;
}

// Save the same results to MongoDB
try {
  const response = await saveAssessmentToMongoDB(results);

  console.log("Assessment saved to MongoDB:", response);

  localStorage.setItem("dyslexiaAssessmentSaveStatus", "saved");
} catch (error) {
  console.error("MongoDB assessment save error:", error);

  localStorage.setItem("dyslexiaAssessmentSaveStatus", "failed");

  alert(
    `Assessment results could not be saved to MongoDB: ${error.message}`
  );
}

navigate("/assessment-results");
    },
    [navigate]
  );

  /* ------------------------------ TIMER ------------------------------ */

  useEffect(() => {
    if (!assessmentStarted) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [assessmentStarted]);

  useEffect(() => {
    if (assessmentStarted && timeLeft === 0) {
      finishAssessment(answersRef.current);
    }
  }, [timeLeft, assessmentStarted, finishAssessment]);

  /* ----------------------------- ACTIONS ----------------------------- */

  function startAssessment() {
    if (cameraStatus !== "ready") {
      alert("Please enable the camera before starting the assessment.");
      return;
    }
    if (modelStatus !== "ready") {
      alert("The eye-tracking model is not ready yet.");
      return;
    }
    if (!calibrated) {
      alert("Please complete the calibration first.");
      return;
    }

    // Reset all data
    gazeSamplesRef.current = [];
    movesRef.current = emptyMoves();
    trackXRef.current = newTracker();
    trackYRef.current = newTracker();
    blinkCountRef.current = 0;
    blinkDurationsRef.current = [];
    blinkRef.current = { closed: false, start: 0 };
    totalFramesRef.current = 0;
    faceFramesRef.current = 0;
    answersRef.current = [];
    passageIndexRef.current = 0;
    finishedRef.current = false;

    startedAtRef.current = Date.now();
    passageStartRef.current = Date.now();

    setSelectedAnswer(null);
    setPassageIndex(0);
    setTimeLeft(TOTAL_TIME);
    setSampleCount(0);
    setLive({ blinks: 0, left: 0, right: 0, up: 0, down: 0 });

    runningRef.current = true;
    setAssessmentStarted(true);
  }

  function nextPassage() {
    if (selectedAnswer === null) {
      alert("Please select an answer before continuing.");
      return;
    }

    const updated = [
      ...answersRef.current,
      {
        passageId: currentPassage.id,
        selectedAnswer,
        correct: selectedAnswer === currentPassage.answer,
        timeMs: Date.now() - passageStartRef.current,
      },
    ];
    answersRef.current = updated;

    if (passageIndex < passages.length - 1) {
      const next = passageIndex + 1;
      passageIndexRef.current = next;
      passageStartRef.current = Date.now();
      setPassageIndex(next);
      setSelectedAnswer(null);
    } else {
      finishAssessment(updated);
    }
  }

  /* -------------------------------- UI -------------------------------- */

  const canStart =
    cameraStatus === "ready" && modelStatus === "ready" && calibrated;

  const calStep = CAL_STEPS[calStepIndex];

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      {/* Calibration overlay */}
      {calibrating && (
        <div className="fixed inset-0 z-50 bg-slate-900/95">
          <div
            className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-teal-400 ring-8 ring-teal-400/30"
            style={calStep.pos}
          />

          <div className="absolute left-1/2 top-[22%] w-full max-w-md -translate-x-1/2 px-4 text-center text-white">
            <p className="text-sm text-slate-300">
              Step {calStepIndex + 1} of {CAL_STEPS.length}
            </p>
            <p className="mt-2 text-2xl font-semibold">{calStep.label}</p>
            <p className="mt-3 text-sm text-slate-300">
              Keep your head still and move only your eyes.
            </p>
          </div>

          <button
            type="button"
            onClick={cancelCalibration}
            className="absolute bottom-8 left-8 rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            Cancel
          </button>
        </div>
      )}

      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            ReadEase Assessment
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Reading and eye-movement assessment
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
            This assessment records approximate eye movement, reading activity,
            blink behaviour and responses to short reading questions.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
          {/* Camera */}
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-xl font-semibold">
                  Camera and eye tracking
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Keep your face visible and look naturally at the screen.
                </p>
              </div>

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  cameraStatus === "ready"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {cameraStatus === "ready" ? "Camera ready" : "Camera not ready"}
              </span>
            </div>

            <div className="relative aspect-video bg-slate-950">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-cover"
                style={{ transform: "scaleX(-1)" }}
              />

              <div className="absolute left-4 top-4 rounded-lg bg-black/70 px-4 py-2 text-sm text-white">
                {modelStatus === "loading"
                  ? "Loading eye-tracking model..."
                  : modelStatus === "error"
                  ? "Model failed to load"
                  : faceDetected
                  ? "Face detected"
                  : "Looking for face"}
              </div>

              {assessmentStarted && (
                <div className="absolute right-4 top-4 rounded-lg bg-black/70 px-4 py-2 text-xs text-white">
                  Samples: {sampleCount}
                </div>
              )}

              <div className="absolute bottom-4 left-4 rounded-xl bg-black/75 px-4 py-3 text-xs text-white">
                <div>Horizontal: {horizontal}%</div>
                <div>Vertical: {vertical}%</div>
                <div>Direction: {direction}</div>
              </div>

              {/* Gaze pad: the dot should follow your eyes */}
              <div className="absolute bottom-4 right-4 h-16 w-28 rounded-lg border border-white/40 bg-black/60">
                <div className="absolute left-1/2 top-0 h-full w-px bg-white/20" />
                <div className="absolute left-0 top-1/2 h-px w-full bg-white/20" />
                <div
                  className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-400"
                  style={{ left: `${horizontal}%`, top: `${vertical}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 border-t border-slate-200">
              <div className="p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Horizontal
                </p>
                <p className="mt-1 text-lg font-semibold">{horizontal}%</p>
              </div>
              <div className="border-x border-slate-200 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Vertical
                </p>
                <p className="mt-1 text-lg font-semibold">{vertical}%</p>
              </div>
              <div className="p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Direction
                </p>
                <p className="mt-1 text-lg font-semibold">{direction}</p>
              </div>
            </div>

            <div className="grid grid-cols-5 border-t border-slate-200">
              <Stat label="Blinks" value={live.blinks} />
              <Stat label="Left moves" value={live.left} bordered />
              <Stat label="Right moves" value={live.right} bordered />
              <Stat label="Up moves" value={live.up} bordered />
              <Stat label="Down moves" value={live.down} bordered />
            </div>

            {cameraError && (
              <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {cameraError}
              </div>
            )}

            {modelStatus === "error" && (
              <div className="m-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                <p className="font-semibold">
                  Eye tracking could not be initialized.
                </p>
                <p className="mt-1 break-words">{modelError}</p>
                <button
                  type="button"
                  onClick={() => initModel()}
                  className="mt-3 rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  Retry loading model
                </button>
              </div>
            )}

            {calibrationMessage && (
              <div className="mx-5 mt-5 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">
                {calibrationMessage}
              </div>
            )}

            <div className="flex flex-wrap gap-3 p-5">
              <button
                type="button"
                onClick={startCamera}
                disabled={assessmentStarted}
                className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Enable / Reload Camera
              </button>

              {!assessmentStarted && (
                <>
                  <button
                    type="button"
                    onClick={startCalibration}
                    disabled={
                      calibrating ||
                      cameraStatus !== "ready" ||
                      modelStatus !== "ready"
                    }
                    className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {calibrated ? "Recalibrate" : "1. Calibrate"}
                  </button>

                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={startAssessment}
                    className={`rounded-lg px-5 py-3 text-sm font-semibold text-white ${
                      canStart
                        ? "bg-teal-700 hover:bg-teal-800"
                        : "cursor-not-allowed bg-slate-300"
                    }`}
                  >
                    2. Start Assessment
                  </button>
                </>
              )}
            </div>
          </section>

          {/* Instructions */}
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-xl font-semibold">Assessment setup</h2>

            <div className="mt-6 space-y-6">
              <Instruction
                number="01"
                title="Position your face"
                text="Sit approximately 40–60 cm from the screen and keep your entire face visible with good front lighting."
              />
              <Instruction
                number="02"
                title="Keep your head still"
                text="Place your laptop or monitor on a stable surface and move only your eyes, not your head."
              />
              <Instruction
                number="03"
                title="Calibrate"
                text="Click Calibrate and follow the dot to the centre, left, right, top and bottom of the screen (about 13 seconds)."
              />
              <Instruction
                number="04"
                title="Check the gaze pad"
                text="After calibrating, the small pad on the video should follow your eyes left, right, up and down."
              />
              <Instruction
                number="05"
                title="Read naturally"
                text="Read each passage at your normal pace, then select the answer that fits best."
              />
            </div>

            <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm leading-6 text-teal-800">
              Eye movement measurements are approximate webcam-based estimates.
              They are assessment indicators and should not be treated as a
              medical diagnosis.
            </div>
          </section>
        </div>

        {/* Assessment */}
        {assessmentStarted && (
          <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-teal-700">
                  Reading assessment
                </p>
                <h2 className="mt-1 text-xl font-semibold">
                  Passage {passageIndex + 1} of {passages.length}
                </h2>
              </div>

              <div className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold">
                Time remaining: {formatTime(timeLeft)}
              </div>
            </div>

            <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-600 transition-all"
                style={{
                  width: `${((passageIndex + 1) / passages.length) * 100}%`,
                }}
              />
            </div>

            <article className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="text-xl font-semibold">{currentPassage.title}</h3>
              <p className="mt-5 text-lg leading-9 tracking-wide text-slate-800">
                {currentPassage.text}
              </p>
            </article>

            <div className="mt-8">
              <h3 className="text-lg font-semibold">
                {currentPassage.question}
              </h3>

              <div className="mt-4 grid gap-3">
                {currentPassage.options.map((option, index) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSelectedAnswer(index)}
                    className={`rounded-xl border p-4 text-left transition ${
                      selectedAnswer === index
                        ? "border-teal-600 bg-teal-50 ring-2 ring-teal-200"
                        : "border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50"
                    }`}
                  >
                    <span className="font-semibold">
                      {String.fromCharCode(65 + index)}.
                    </span>{" "}
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={nextPassage}
                className="rounded-lg bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800"
              >
                {passageIndex === passages.length - 1
                  ? "Finish Assessment"
                  : "Next Passage"}
              </button>
            </div>
          </section>
        )}

        {!assessmentStarted && (
          <div className="mt-6">
            <Link
              to="/dashboard"
              className="text-sm font-semibold text-teal-700 hover:text-teal-800"
            >
              Back to Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, bordered = false }) {
  return (
    <div className={`p-4 ${bordered ? "border-l border-slate-200" : ""}`}>
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function Instruction({ number, title, text }) {
  return (
    <div className="flex gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-sm font-bold text-teal-700">
        {number}
      </div>
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-slate-500">{text}</p>
      </div>
    </div>
  );
}