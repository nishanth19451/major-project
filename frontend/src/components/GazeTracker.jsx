// src/components/GazeTracker.jsx

import { useEffect, useRef, useState } from "react";
import webgazer from "webgazer";

export default function GazeTracker({
  enabled,
  onGazeSample,
  onStatusChange,
}) {
  const [status, setStatus] = useState("Preparing camera...");
  const startedRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let mounted = true;

    async function startGazeTracking() {
      try {
        setStatus("Requesting camera access...");
        onStatusChange?.("requesting");

        /*
         * WebGazer uses the browser webcam and its gaze
         * prediction model.
         */

        webgazer
          .setRegression("ridge")
          .setTracker("TFFacemesh")
          .setGazeListener((data) => {
            if (!mounted || !data) {
              return;
            }

            if (
              !Number.isFinite(data.x) ||
              !Number.isFinite(data.y)
            ) {
              return;
            }

            const sample = {
              x: data.x,
              y: data.y,
              timestamp: Date.now(),
            };

            onGazeSample?.(sample);
          });

        await webgazer.begin();

        if (!mounted) {
          return;
        }

        webgazer.showVideoPreview(true);
        webgazer.showPredictionPoints(false);
        webgazer.showFaceOverlay(false);
        webgazer.showFaceFeedbackBox(false);

        startedRef.current = true;

        setStatus("Camera and gaze tracking active");
        onStatusChange?.("active");
      } catch (error) {
        console.error("WebGazer error:", error);

        if (!mounted) {
          return;
        }

        setStatus(
          "Camera access could not be started. Please check browser permissions."
        );

        onStatusChange?.("error");
      }
    }

    startGazeTracking();

    return () => {
      mounted = false;

      try {
        if (startedRef.current) {
          webgazer.pause();
          webgazer.clearGazeListener();
        }
      } catch (error) {
        console.error("Error stopping WebGazer:", error);
      }
    };
  }, [enabled, onGazeSample, onStatusChange]);

  if (!enabled) {
    return null;
  }

  return (
    <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center gap-3">
        <div
          className={`h-3 w-3 rounded-full ${
            status.includes("active")
              ? "bg-emerald-500"
              : status.includes("could")
              ? "bg-red-500"
              : "bg-amber-500"
          }`}
        />

        <div>
          <p className="text-sm font-semibold text-slate-800">
            Eye movement tracking
          </p>

          <p className="text-xs text-slate-500">
            {status}
          </p>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Keep your face reasonably centered and look naturally at
        the reading text. Your gaze coordinates are used only for
        this assessment session.
      </p>
    </div>
  );
}