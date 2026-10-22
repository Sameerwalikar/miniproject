"use client";

import * as React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowLeft } from "lucide-react";
import styles from "./doodle-upload.module.css";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatCountdown(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatCode(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

const BACKEND =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";

type SendState = "idle" | "uploading" | "ready";

export default function QuickShareSendPage() {
  const [sendState, setSendState] = useState<SendState>("idle");
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [code, setCode] = useState("");
  const [senderToken, setSenderToken] = useState("");
  const [receiverStatus, setReceiverStatus] = useState<"ready" | "reserved" | "consumed" | "expired" | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Countdown timer
  useEffect(() => {
    if (sendState !== "ready" || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [sendState, secondsLeft]);

  // Polling for receiver download status
  useEffect(() => {
    if (
      sendState !== "ready" ||
      !senderToken ||
      receiverStatus === "consumed" ||
      secondsLeft <= 0
    ) {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      return;
    }

    const checkStatus = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/quick-share/status/${senderToken}`);
        if (res.ok) {
          const data = await res.json();
          if (data.status === "consumed") {
            setReceiverStatus("consumed");
          } else if (data.status === "expired") {
            setReceiverStatus("expired");
          }
        }
      } catch {
        // Ignore background polling network glitches
      }
    };

    // Initial check and periodic polling every 2.5s
    pollTimerRef.current = setInterval(checkStatus, 2500);

    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [sendState, senderToken, receiverStatus, secondsLeft]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  const resetSend = useCallback(() => {
    setSendState("idle");
    setSelectedFile(null);
    setCode("");
    setSenderToken("");
    setReceiverStatus(null);
    setSecondsLeft(0);
    setCopied(false);
    setError(null);
    setUploadProgress(0);
    setIsDragging(false);
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const handleFileSelect = (file: File) => {
    setError(null);
    setSelectedFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleBrowse = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleSendFile = async () => {
    if (!selectedFile) return;

    setSendState("uploading");
    setError(null);
    setUploadProgress(0);

    const startTime = Date.now();
    progressTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(elapsed / 1500, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setUploadProgress(eased * 90);
      if (t >= 1 && progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
    }, 30);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch(`${BACKEND}/api/quick-share/upload`, {
        method: "POST",
        body: formData,
      });

      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.detail || "Upload failed. Please try again.");
      }

      const data = await res.json();
      setUploadProgress(100);

      await new Promise((r) => setTimeout(r, 200));

      setCode(data.code);
      setSenderToken(data.sender_token || "");
      setSecondsLeft(data.expires_in_seconds ?? 300);
      setReceiverStatus("ready");
      setSendState("ready");
    } catch (err) {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      setSendState("idle");
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const isExpired = sendState === "ready" && secondsLeft <= 0;

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/dashboard/quick-share"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8B8F98] transition-colors hover:text-[#E899A8]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
      </div>

      {/* Centered Send Card */}
      <div className="mx-auto max-w-lg rounded-2xl border border-[#1B1D22] bg-[#0A0B0E] p-8 shadow-xl">
        <h2 className="font-display text-xl font-medium tracking-tight text-[#F4F2EC]">
          Send a file
        </h2>
        <p className="mt-1 text-sm text-[#8B8F98]">
          Drop your file here. Share the code. Done.
        </p>

        <div className="mt-6">
          {/* STATE 1: idle */}
          {sendState === "idle" && (
            <div>
              {/* SVG Jitter Filter for Doodle Effect */}
              <svg
                style={{
                  position: "absolute",
                  width: 0,
                  height: 0,
                  overflow: "hidden",
                }}
                aria-hidden="true"
              >
                <defs>
                  <filter
                    id="doodle-jitter"
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                  >
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency="0.04"
                      numOctaves={3}
                      result="noise"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="noise"
                      scale="1.5"
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                </defs>
              </svg>

              <label
                tabIndex={0}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`${styles.doodleUploadContainer} ${isDragging ? styles.isDragging : ""}`}
              >
                <input
                  ref={fileInputRef}
                  className={styles.hiddenFileInput}
                  type="file"
                  onChange={handleInputChange}
                />
                <div className={styles.doodleFolder}>
                  <div className={styles.folderBack}>
                    <div className={styles.folderTab} />
                  </div>
                  <div className={styles.doodlePapers}>
                    <div className={`${styles.paper} ${styles.file1}`}>
                      <div className={styles.scribbleLine} />
                      <div
                        className={`${styles.scribbleLine} ${styles.scribbleLineShort}`}
                      />
                      <div className={styles.scribbleLine} />
                    </div>
                    <div className={`${styles.paper} ${styles.file2}`}>
                      <svg
                        viewBox="0 0 24 24"
                        className={styles.doodleImageIcon}
                      >
                        <rect
                          x={3}
                          y={3}
                          width={18}
                          height={18}
                          rx={2}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        />
                        <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
                        <path
                          d="M21 15l-5-5L5 21"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>
                  <div className={styles.folderFront}>
                    <svg className={styles.folderSmile} viewBox="0 0 24 24">
                      <path
                        d="M 7 14 Q 12 19 17 14"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
                <div className={styles.doodleBtn}>
                  <span className={styles.btnText}>Choose a file</span>
                </div>
                <svg
                  className={`${styles.doodleDecor} ${styles.sparkle1}`}
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M12 0C12 6.6 17.4 12 24 12C17.4 12 12 17.4 12 24C12 17.4 6.6 12 0 12C6.6 12 12 6.6 12 0Z"
                    fill="var(--btn-hover)"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
                <svg
                  className={`${styles.doodleDecor} ${styles.star1}`}
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M12 2L15 9L22 10L17 15L18.5 22L12 18.5L5.5 22L7 15L2 10L9 9L12 2Z"
                    fill="var(--btn-hover)"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
                <svg className={styles.doodlePaperclip} viewBox="0 0 24 24">
                  <path
                    d="M 12 4 L 12 18 C 12 20 9 20 9 18 L 9 6 C 9 3 15 3 15 6 L 15 16 C 15 18 13 18 13 16 L 13 8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                </svg>
              </label>

              {selectedFile && (
                <div className="mt-5 flex items-center justify-between gap-4">
                  <p className="truncate text-sm text-[#8B8F98]">
                    {selectedFile.name}{" "}
                    <span className="text-[#8B8F98]/60">
                      ({formatBytes(selectedFile.size)})
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={handleSendFile}
                    className="shrink-0 rounded-lg bg-[#800020] px-6 py-2.5 text-sm font-medium text-[#F4F2EC] transition-all duration-150 hover:bg-[#800020]/90 hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Send file
                  </button>
                </div>
              )}

              {error && (
                <p className="mt-3 text-sm text-rose-400">{error}</p>
              )}
            </div>
          )}

          {/* STATE 2: uploading */}
          {sendState === "uploading" && (
            <div className="flex min-h-52 flex-col items-center justify-center">
              <div className="w-full max-w-xs">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1B1D22]">
                  <div
                    className="h-full rounded-full bg-[#800020] transition-all duration-100 ease-out"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="mt-4 text-center text-sm text-[#8B8F98]">
                  Uploading {selectedFile?.name}...
                </p>
                <div className="mt-3 text-center">
                  <button
                    type="button"
                    onClick={resetSend}
                    className="text-sm text-[#8B8F98] transition-colors duration-150 hover:text-[#F4F2EC]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STATE 3: ready */}
          {sendState === "ready" && (
            <div className="flex min-h-52 flex-col items-center justify-center">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#E899A8]" />
                <span className="font-display text-base text-[#F4F2EC]">
                  File ready to share
                </span>
              </div>

              <div className="mt-5 w-full rounded-xl border border-[#800020]/40 bg-[#800020]/15 p-6 text-center">
                <p className="font-mono text-4xl font-bold tracking-[0.3em] text-[#E899A8] sm:text-5xl">
                  {formatCode(code)}
                </p>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  disabled={isExpired}
                  className="rounded-lg border border-[#800020]/40 px-5 py-2.5 text-sm font-medium text-[#E899A8] transition-all duration-150 hover:bg-[#800020]/20 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {copied ? "Copied ✓" : "Copy code"}
                </button>
              </div>

              <div className="mt-4 text-center">
                {receiverStatus === "consumed" ? (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-center">
                    <p className="text-sm font-medium text-emerald-400">
                      Receiver downloaded the file successfully!
                    </p>
                  </div>
                ) : isExpired ? (
                  <p className="text-sm text-rose-400">
                    Code expired — share a new file
                  </p>
                ) : (
                  <p className="text-sm text-[#8B8F98]">
                    Expires in {formatCountdown(secondsLeft)}
                  </p>
                )}
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={resetSend}
                  className="text-sm text-[#8B8F98] transition-colors duration-150 hover:text-[#F4F2EC]"
                >
                  Share another file
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
