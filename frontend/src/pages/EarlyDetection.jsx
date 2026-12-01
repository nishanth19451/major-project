import { useEffect, useRef, useState } from "react";

export default function EarlyDetection() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const animationRef = useRef(null);

  const [cameraStatus, setCameraStatus] = useState("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [isTesting, setIsTesting] = useState(false);

  const [testStarted, setTestStarted] = useState(false);
  const [currentWord, setCurrentWord] = useState(0);
  const [readingTime, setReadingTime] = useState(0);

  const [eyeData, setEyeData] = useState({
    samples: 0,
    leftRightChanges: 0,
    estimatedFixations: 0,
    attentionScore: 0,
  });

  const words = [
    "The",
    "student",
    "reads",
    "a",
    "short",
    "passage",
    "carefully",
    "while",
    "the",
    "system",
    "observes",
    "reading",
    "patterns",
    "and",
    "eye",
    "movement.",
  ];

  /* ---------------------------------------------------------
     CAMERA
  --------------------------------------------------------- */

  const startCamera = async () => {
    setErrorMessage("");
    setCameraStatus("requesting");

    try {
      // Check browser support
      if (!navigator.mediaDevices) {
        throw new Error(
          "Camera access is not supported by this browser."
        );
      }

      if (!navigator.mediaDevices.getUserMedia) {
        throw new Error(
          "Your browser does not support camera access."
        );
      }

      // Stop an existing stream first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });

        streamRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: {
            ideal: 1280,
          },
          height: {
            ideal: 720,
          },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (!videoRef.current) {
        throw new Error("Video element is not available.");
      }

      videoRef.current.srcObject = stream;

      videoRef.current.onloadedmetadata = async () => {
        try {
          await videoRef.current.play();
          setCameraStatus("active");
        } catch (error) {
          console.error("Video playback error:", error);
          setCameraStatus("active");
        }
      };
    } catch (error) {
      console.error("Camera error:", error);

      setCameraStatus("error");

      if (error.name === "NotAllowedError") {
        setErrorMessage(
          "Camera permission was denied. Please allow camera access in your browser settings and try again."
        );
      } else if (error.name === "NotFoundError") {
        setErrorMessage(
          "No camera was found on this device."
        );
      } else if (error.name === "NotReadableError") {
        setErrorMessage(
          "The camera is already being used by another application."
        );
      } else if (error.name === "SecurityError") {
        setErrorMessage(
          "Camera access was blocked because this page is not running in a secure environment."
        );
      } else {
        setErrorMessage(
          error.message || "Unable to access the camera."
        );
      }
    }
  };

  /* ---------------------------------------------------------
     STOP CAMERA
  --------------------------------------------------------- */

  const stopCamera = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    setCameraStatus("idle");
  };

  /* ---------------------------------------------------------
     START DETECTION TEST
  --------------------------------------------------------- */

  const startTest = () => {
    if (cameraStatus !== "active") {
      setErrorMessage(
        "Please enable the camera before starting the detection test."
      );
      return;
    }

    setIsTesting(true);
    setTestStarted(true);
    setCurrentWord(0);
    setReadingTime(0);

    setEyeData({
      samples: 0,
      leftRightChanges: 0,
      estimatedFixations: 0,
      attentionScore: 0,
    });
  };

  /* ---------------------------------------------------------
     STOP TEST
  --------------------------------------------------------- */

  const stopTest = () => {
    setIsTesting(false);
  };

  /* ---------------------------------------------------------
     READING TIMER
  --------------------------------------------------------- */

  useEffect(() => {
    if (!isTesting) return;

    const timer = setInterval(() => {
      setReadingTime((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isTesting]);

  /* ---------------------------------------------------------
     DEMO EYE MOVEMENT ANALYSIS
     
     IMPORTANT:
     This is a frontend prototype.
     Actual eye tracking requires a computer-vision model
     such as MediaPipe Face Mesh / Face Landmarker or
     another gaze-estimation model.
  --------------------------------------------------------- */

  useEffect(() => {
    if (!isTesting) return;

    let previousPosition = 0;

    const analyzeMovement = () => {
      if (!videoRef.current) return;

      /*
        This prototype generates movement samples so that
        the UI can be tested.

        Replace this section with actual eye-landmark
        detection when your ML model is connected.
      */

      const randomMovement =
        Math.sin(Date.now() / 700) * 0.5 +
        Math.random() * 0.2;

      const currentPosition = randomMovement;

      const movement =
        Math.abs(currentPosition - previousPosition);

      previousPosition = currentPosition;

      setEyeData((previous) => {
        const samples = previous.samples + 1;

        const leftRightChanges =
          movement > 0.25
            ? previous.leftRightChanges + 1
            : previous.leftRightChanges;

        const estimatedFixations =
          movement < 0.12
            ? previous.estimatedFixations + 1
            : previous.estimatedFixations;

        const attentionScore = Math.min(
          100,
          Math.round(
            70 +
              Math.random() * 20 -
              Math.min(leftRightChanges / 10, 10)
          )
        );

        return {
          samples,
          leftRightChanges,
          estimatedFixations,
          attentionScore,
        };
      });

      animationRef.current =
        requestAnimationFrame(analyzeMovement);
    };

    animationRef.current =
      requestAnimationFrame(analyzeMovement);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isTesting]);

  /* ---------------------------------------------------------
     WORD PROGRESSION
  --------------------------------------------------------- */

  useEffect(() => {
    if (!isTesting) return;

    const interval = setInterval(() => {
      setCurrentWord((previous) => {
        if (previous >= words.length - 1) {
          setIsTesting(false);
          return previous;
        }

        return previous + 1;
      });
    }, 1200);

    return () => clearInterval(interval);
  }, [isTesting]);

  /* ---------------------------------------------------------
     CLEANUP WHEN PAGE IS LEFT
  --------------------------------------------------------- */

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      }

      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  /* ---------------------------------------------------------
     HELPERS
  --------------------------------------------------------- */

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const getResult = () => {
    if (eyeData.samples < 20) {
      return {
        title: "Continue the assessment",
        description:
          "More reading data is required before generating a useful result.",
      };
    }

    if (eyeData.attentionScore >= 75) {
      return {
        title: "Reading pattern looks consistent",
        description:
          "The observed reading session did not show strong indicators from the measured frontend signals.",
      };
    }

    return {
      title: "Some reading patterns need attention",
      description:
        "The session contains patterns that may be worth discussing with a qualified professional. This result is not a diagnosis.",
    };
  };

  const result = getResult();

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8">
          <div className="mb-3 inline-flex rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-700">
            Early Dyslexia Screening
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Reading & Eye Movement Assessment
          </h1>

          <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
            This assessment uses the device camera to observe reading-related
            eye movement patterns while you read a short passage.
          </p>
        </div>

        {/* Main layout */}
        <div className="grid gap-6 lg:grid-cols-3">

          {/* Camera section */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">

            <div className="border-b border-slate-200 px-6 py-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Camera check
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Position your face inside the camera frame.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      cameraStatus === "active"
                        ? "bg-green-500"
                        : cameraStatus === "error"
                        ? "bg-red-500"
                        : "bg-slate-300"
                    }`}
                  />

                  <span className="text-sm font-medium text-slate-600">
                    {cameraStatus === "active"
                      ? "Camera active"
                      : cameraStatus === "requesting"
                      ? "Requesting access..."
                      : cameraStatus === "error"
                      ? "Camera unavailable"
                      : "Camera not started"}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6">

              {/* Camera */}
              <div className="relative mx-auto aspect-video max-w-3xl overflow-hidden rounded-2xl bg-slate-950">

                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />

                {cameraStatus !== "active" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950">
                    <div className="max-w-sm px-6 text-center">
                      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800">
                        <div className="h-5 w-7 rounded border-2 border-slate-400" />
                      </div>

                      <h3 className="font-semibold text-white">
                        Camera access required
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        Allow camera access when your browser asks for
                        permission.
                      </p>
                    </div>
                  </div>
                )}

                {/* Face positioning guide */}
                {cameraStatus === "active" && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-64 w-48 rounded-[45%] border-2 border-white/60" />
                  </div>
                )}
              </div>

              {/* Error */}
              {errorMessage && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="text-sm font-medium text-red-800">
                    {errorMessage}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-red-700">
                    If permission was denied, click the camera icon near the
                    browser address bar and allow camera access for this site.
                  </p>
                </div>
              )}

              {/* Camera buttons */}
              <div className="mt-5 flex flex-wrap gap-3">
                {cameraStatus !== "active" ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    disabled={cameraStatus === "requesting"}
                    className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {cameraStatus === "requesting"
                      ? "Requesting camera..."
                      : "Enable camera"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Turn off camera
                  </button>
                )}

                {cameraStatus === "active" && !isTesting && (
                  <button
                    type="button"
                    onClick={startTest}
                    className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    Start assessment
                  </button>
                )}

                {isTesting && (
                  <button
                    type="button"
                    onClick={stopTest}
                    className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                  >
                    Stop assessment
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Status */}
          <aside className="space-y-6">

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-slate-900">
                Assessment status
              </h2>

              <div className="mt-5 space-y-4">

                <StatusItem
                  number="01"
                  title="Camera"
                  status={
                    cameraStatus === "active"
                      ? "Ready"
                      : "Waiting"
                  }
                />

                <StatusItem
                  number="02"
                  title="Reading test"
                  status={
                    isTesting
                      ? "In progress"
                      : testStarted
                      ? "Completed"
                      : "Waiting"
                  }
                />

                <StatusItem
                  number="03"
                  title="Analysis"
                  status={
                    eyeData.samples > 20
                      ? "Available"
                      : "Waiting"
                  }
                />

              </div>
            </div>

            <div className="rounded-2xl border border-teal-100 bg-teal-50 p-6">
              <h2 className="font-semibold text-teal-900">
                Before you begin
              </h2>

              <ul className="mt-4 space-y-3 text-sm leading-6 text-teal-800">
                <li>Keep your face clearly visible.</li>
                <li>Use a well-lit environment.</li>
                <li>Keep the device approximately at eye level.</li>
                <li>Read naturally without intentionally changing your speed.</li>
              </ul>
            </div>

          </aside>
        </div>

        {/* Reading test */}
        {testStarted && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-200 px-6 py-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Reading assessment
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Read the passage naturally from left to right.
                  </p>
                </div>

                <div className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700">
                  {formatTime(readingTime)}
                </div>
              </div>
            </div>

            <div className="p-6">

              <div className="mx-auto max-w-4xl rounded-2xl bg-slate-50 p-6 sm:p-8">

                <div className="flex flex-wrap gap-x-2 gap-y-3 text-xl leading-10 text-slate-700 sm:text-2xl">

                  {words.map((word, index) => (
                    <span
                      key={`${word}-${index}`}
                      className={`rounded-md px-1 transition-all duration-300 ${
                        index === currentWord && isTesting
                          ? "bg-teal-200 font-semibold text-teal-950"
                          : ""
                      }`}
                    >
                      {word}
                    </span>
                  ))}

                </div>

              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">

                <Metric
                  label="Words"
                  value={`${currentWord + 1}/${words.length}`}
                />

                <Metric
                  label="Movement samples"
                  value={eyeData.samples}
                />

                <Metric
                  label="Attention estimate"
                  value={`${eyeData.attentionScore}%`}
                />

              </div>
            </div>
          </section>
        )}

        {/* Results */}
        {eyeData.samples > 20 && !isTesting && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="flex flex-col justify-between gap-4 sm:flex-row">
              <div>
                <p className="text-sm font-medium text-teal-700">
                  Assessment result
                </p>

                <h2 className="mt-1 text-xl font-semibold text-slate-900">
                  {result.title}
                </h2>

                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                  {result.description}
                </p>
              </div>

              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-teal-50">
                <span className="text-xl font-bold text-teal-700">
                  {eyeData.attentionScore}%
                </span>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">

              <Metric
                label="Movement samples"
                value={eyeData.samples}
              />

              <Metric
                label="Estimated fixations"
                value={eyeData.estimatedFixations}
              />

              <Metric
                label="Left/right changes"
                value={eyeData.leftRightChanges}
              />

            </div>

            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm leading-6 text-amber-900">
                <strong>Important:</strong> This is an early-screening
                prototype, not a medical diagnosis. Eye movement can be
                affected by lighting, camera quality, fatigue, attention,
                device position, and many other factors. A qualified
                professional should evaluate any concerns.
              </p>
            </div>
          </section>
        )}

      </div>
    </div>
  );
}


/* ---------------------------------------------------------
   SMALL COMPONENTS
--------------------------------------------------------- */

function StatusItem({ number, title, status }) {
  const ready = status === "Ready";
  const progress = status === "In progress";
  const completed = status === "Completed";

  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
          ready || completed
            ? "bg-green-50 text-green-700"
            : progress
            ? "bg-teal-50 text-teal-700"
            : "bg-slate-100 text-slate-500"
        }`}
      >
        {number}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-800">
          {title}
        </p>

        <p className="text-xs text-slate-500">
          {status}
        </p>
      </div>
    </div>
  );
}


function Metric({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}