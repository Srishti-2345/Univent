import { Camera, CameraOff, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Notice } from "./ui.jsx";

const scannerId = "univent-check-in-camera";

export default function QrCameraScanner({ onToken, disabled = false }) {
  const scanner = useRef(null);
  const scanTimeout = useRef(null);
  const decoded = useRef(false);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [error, setError] = useState("");

  const stop = async () => {
    if (scanTimeout.current) {
      window.clearTimeout(scanTimeout.current);
      scanTimeout.current = null;
    }
    const currentScanner = scanner.current;
    scanner.current = null;
    setActive(false);
    setShowScanner(false);
    if (currentScanner?.isScanning) {
      try {
        await currentScanner.stop();
      } catch (stopError) {
        setError(`Could not stop the camera cleanly: ${stopError.message}`);
      }
    }
    currentScanner?.clear();
  };

  useEffect(() => () => {
    if (scanTimeout.current) window.clearTimeout(scanTimeout.current);
    const currentScanner = scanner.current;
    if (currentScanner?.isScanning) {
      currentScanner.stop().catch((stopError) => {
        console.error("Could not stop the check-in camera:", stopError);
      });
    }
  }, []);

  const start = async () => {
    setError("");
    setBusy(true);
    setShowScanner(true);
    decoded.current = false;
    try {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const { Html5Qrcode } = await import("html5-qrcode");
      const instance = new Html5Qrcode(scannerId);
      scanner.current = instance;
      await instance.start(
        { facingMode: "environment" },
        { fps: 12, qrbox: (viewfinderWidth, viewfinderHeight) => {
          const size = Math.min(viewfinderWidth, viewfinderHeight, 280);
          return { width: size, height: size };
        }, aspectRatio: 1 },
        async (decodedText) => {
          if (decoded.current) return;
          decoded.current = true;
          await Promise.resolve(onToken(decodedText));
          await stop();
        },
        () => {},
      );
      setActive(true);
      scanTimeout.current = window.setTimeout(() => {
        stop();
        setError("No QR code was detected. Hold the pass flat, fill the scan box, improve the light, or enter the token manually.");
      }, 30000);
    } catch (startError) {
      scanner.current?.clear();
      scanner.current = null;
      setShowScanner(false);
      setError(startError.message || "Camera could not start. Allow camera access or enter the token manually.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5">
      <Button variant="secondary" disabled={disabled || busy} onClick={active ? stop : start} className="w-full">
        {busy ? <LoaderCircle size={16} className="animate-spin" /> : active ? <CameraOff size={16} /> : <Camera size={16} />}
        {busy ? "Starting camera..." : active ? "Stop camera" : "Scan QR with camera"}
      </Button>
      {error && <Notice className="mt-3">{error}</Notice>}
      <div id={scannerId} className={`mt-4 overflow-hidden rounded-2xl ${showScanner ? "block" : "hidden"}`} />
      {!active && <p className="mt-2 text-center text-xs text-muted">Camera scanning requires browser permission. Manual token entry is always available.</p>}
    </div>
  );
}
