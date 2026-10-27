import { Camera, CameraOff, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Notice } from "./ui.jsx";

const scannerId = "univent-check-in-camera";

export default function QrCameraScanner({ onToken, disabled = false }) {
  const scanner = useRef(null);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [error, setError] = useState("");

  const stop = async () => {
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
    try {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const { Html5Qrcode } = await import("html5-qrcode");
      const instance = new Html5Qrcode(scannerId);
      scanner.current = instance;
      await instance.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 230, height: 230 }, aspectRatio: 1 },
        async (decodedText) => {
          onToken(decodedText);
          await stop();
        },
        () => {},
      );
      setActive(true);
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
