"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/ui/Icon";

const WIDTH = 320;
const HEIGHT = 148;
const PIECE = 42;
const MAX_X = WIDTH - PIECE - 8;
const CAPTCHA_IMAGES = [
  "/captcha-scene-01.jpg",
  "/captcha-scene-02.jpg",
  "/captcha-scene-03.jpg",
  "/captcha-scene-04.jpg",
  "/captcha-scene-05.jpg",
];

function puzzlePath(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const tab = size * 0.24;
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x + size * 0.34, y);
  context.bezierCurveTo(x + size * 0.28, y - tab, x + size * 0.72, y - tab, x + size * 0.66, y);
  context.lineTo(x + size, y);
  context.lineTo(x + size, y + size * 0.34);
  context.bezierCurveTo(x + size + tab, y + size * 0.28, x + size + tab, y + size * 0.72, x + size, y + size * 0.66);
  context.lineTo(x + size, y + size);
  context.lineTo(x, y + size);
  context.closePath();
}

export default function LocalSliderCaptcha({ onVerified }: { onVerified: (verified: boolean) => void }) {
  const imageCanvas = useRef<HTMLCanvasElement>(null);
  const pieceCanvas = useRef<HTMLCanvasElement>(null);
  const sourceImage = useRef<HTMLImageElement | null>(null);
  const hasStartedChallenges = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [target, setTarget] = useState({ x: 220, y: 52 });
  const [position, setPosition] = useState(0);
  const [verified, setVerified] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [message, setMessage] = useState("Geser kepingan ke bagian yang kosong");

  useEffect(() => setIsMounted(true), []);
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (autoCloseTimer.current) clearTimeout(autoCloseTimer.current);
  }, []);

  const drawChallenge = useCallback((targetX: number, targetY: number) => {
    const image = sourceImage.current;
    const canvas = imageCanvas.current;
    const piece = pieceCanvas.current;
    const context = canvas?.getContext("2d");
    const pieceContext = piece?.getContext("2d");
    if (!image || !canvas || !piece || !context || !pieceContext) return;

    const scale = Math.max(WIDTH / image.naturalWidth, HEIGHT / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    const sourceX = (drawWidth - WIDTH) / 2;
    const sourceY = (drawHeight - HEIGHT) / 2;

    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.drawImage(image, -sourceX, -sourceY, drawWidth, drawHeight);
    puzzlePath(context, targetX, targetY, PIECE);
    context.fillStyle = "rgba(8, 24, 38, 0.64)";
    context.fill();
    context.strokeStyle = "rgba(255, 255, 255, 0.75)";
    context.lineWidth = 2;
    context.stroke();

    piece.width = PIECE + 8;
    piece.height = PIECE + 8;
    pieceContext.clearRect(0, 0, piece.width, piece.height);
    pieceContext.save();
    pieceContext.translate(4 - targetX, 4 - targetY);
    puzzlePath(pieceContext, targetX, targetY, PIECE);
    pieceContext.clip();
    pieceContext.drawImage(image, -sourceX, -sourceY, drawWidth, drawHeight);
    pieceContext.restore();
    pieceContext.save();
    pieceContext.translate(4 - targetX, 4 - targetY);
    puzzlePath(pieceContext, targetX, targetY, PIECE);
    pieceContext.strokeStyle = "white";
    pieceContext.lineWidth = 2;
    pieceContext.stroke();
    pieceContext.restore();
  }, []);

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      sourceImage.current = image;
      drawChallenge(target.x, target.y);
    };
    image.src = CAPTCHA_IMAGES[imageIndex];
  }, [drawChallenge, imageIndex]);

  useEffect(() => {
    if (isOpen) drawChallenge(target.x, target.y);
  }, [drawChallenge, isOpen, target]);

  function resetChallenge() {
    const x = 178 + Math.round(Math.random() * 78);
    const y = 38 + Math.round(Math.random() * 44);
    setImageIndex((current) => {
      if (!hasStartedChallenges.current) {
        hasStartedChallenges.current = true;
        return current;
      }
      return (current + 1) % CAPTCHA_IMAGES.length;
    });
    setTarget({ x, y });
    setPosition(0);
    setVerified(false);
    setMessage("Geser kepingan ke bagian yang kosong");
    onVerified(false);
  }

  function openChallenge() {
    setIsClosing(false);
    resetChallenge();
    setIsOpen(true);
  }

  function closeChallenge() {
    if (isClosing) return;
    if (autoCloseTimer.current) {
      clearTimeout(autoCloseTimer.current);
      autoCloseTimer.current = null;
    }
    setIsClosing(true);
    closeTimer.current = setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      closeTimer.current = null;
    }, 180);
  }

  function finishDrag() {
    if (Math.abs(position - target.x) <= 6) {
      setVerified(true);
      setMessage("Verifikasi berhasil");
      onVerified(true);
      autoCloseTimer.current = setTimeout(closeChallenge, 1500);
      return;
    }
    setMessage("Belum pas. Coba geser lagi.");
    setPosition(0);
    onVerified(false);
  }

  return (
    <div className="mt-4">
      <div className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-white/35 bg-white/[0.12] px-3.5 py-2.5 text-sm text-white shadow-sm">
        <button
          type="button"
          role="checkbox"
          aria-checked={verified}
          aria-label="Saya bukan robot"
          onClick={() => verified ? (setVerified(false), onVerified(false)) : openChallenge()}
          className={`flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${verified ? "border-emerald-300 bg-emerald-500 text-white" : "border-white/70 bg-white/10 hover:bg-white/20"}`}
        >
          {verified && <Icon name="check" className="text-[16px]" />}
        </button>
        <span className="flex-1">Saya bukan robot</span>
        <span className="text-[10px] font-semibold tracking-wide text-white/70">GuBook</span>
      </div>

      {isMounted && isOpen && createPortal(
        <div
          className={`fixed inset-0 z-[120] grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm ${isClosing ? "animate-[captcha-fade-out_180ms_ease-in_both]" : "animate-[captcha-fade-in_180ms_ease-out_both]"}`}
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) closeChallenge(); }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="local-captcha-title" className={`w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl ${isClosing ? "animate-[captcha-panel-out_180ms_ease-in_both]" : "animate-[captcha-panel-in_180ms_ease-out_both]"}`}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="local-captcha-title" className="text-base font-semibold">Verifikasi keamanan</h2>
                <p className="mt-1 text-xs text-slate-600">Geser kepingan ke bagian gambar yang kosong.</p>
              </div>
              <button type="button" onClick={closeChallenge} aria-label="Tutup captcha" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><Icon name="close" /></button>
            </div>
            <div className="relative mx-auto aspect-[320/148] w-full max-w-[320px] overflow-hidden rounded-md border border-slate-200 bg-slate-900/40">
              <canvas ref={imageCanvas} width={WIDTH} height={HEIGHT} className="block h-full w-full" aria-hidden="true" />
              <canvas
                ref={pieceCanvas}
                width={PIECE + 8}
                height={PIECE + 8}
                className="pointer-events-none absolute drop-shadow-lg"
                style={{ left: `calc(${(position / WIDTH) * 100}% - 4px)`, top: `${(target.y / HEIGHT) * 100}%` }}
                aria-hidden="true"
              />
            </div>
            <input
              aria-label="Geser untuk menyusun puzzle captcha"
              type="range"
              min={0}
              max={MAX_X}
              value={Math.min(position, MAX_X)}
              disabled={verified}
              onChange={(event) => setPosition(Number(event.target.value))}
              onPointerUp={finishDrag}
              onKeyUp={(event) => { if (event.key.startsWith("Arrow")) finishDrag(); }}
              className="mt-3 block h-9 w-full cursor-grab accent-[#0056B3] active:cursor-grabbing"
            />
            <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-600">
              <span role="status" aria-live="polite">{message}</span>
              {!verified && <button type="button" onClick={resetChallenge} aria-label="Muat captcha baru" title="Muat captcha baru" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800"><Icon name="refresh" className="text-[18px]" /></button>}
            </div>
            {verified && <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-800 animate-[captcha-fade-in_240ms_ease-out_both]"><Icon name="check_circle" className="text-[19px]" />Terverifikasi</div>}
          </section>
        </div>,
        document.body,
      )}
    </div>
  );
}
