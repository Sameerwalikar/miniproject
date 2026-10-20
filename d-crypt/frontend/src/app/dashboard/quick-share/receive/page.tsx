"use client";

import * as React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, ArrowLeft } from "lucide-react";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const BACKEND = "http://127.0.0.1:8000";

type ReceiveState = "idle" | "checking" | "success";

interface ClaimResult {
  filename: string;
  size_bytes: number;
}

export default function QuickShareReceivePage() {
  const [receiveState, setReceiveState] = useState<ReceiveState>("idle");
  const [codeInput, setCodeInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [claimResult, setClaimResult] = useState<ClaimResult | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus the input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const resetReceive = useCallback(() => {
    setReceiveState("idle");
    setCodeInput("");
    setError(null);
    setClaimResult(null);
    setDownloaded(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/\D/g, "").slice(0, 6);
    setCodeInput(cleaned);
    if (error) setError(null);
  };

  const handleVerify = async () => {
    if (codeInput.length !== 6) return;

    setReceiveState("checking");
    setError(null);

    try {
      const res = await fetch(`${BACKEND}/api/quick-share/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeInput }),
      });

      if (!res.ok) {
        setReceiveState("idle");
        setError("Invalid or expired code. Check with the sender.");
        return;
      }

      const data: ClaimResult = await res.json();
      setClaimResult(data);
      setReceiveState("success");
    } catch {
      setReceiveState("idle");
      setError("Invalid or expired code. Check with the sender.");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && codeInput.length === 6) {
      handleVerify();
    }
  };

  const handleDownload = async () => {
    if (!codeInput || !claimResult) return;

    try {
      const res = await fetch(
        `${BACKEND}/api/quick-share/download/${codeInput}`
      );

      if (!res.ok) throw new Error("Download failed");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = claimResult.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setDownloaded(true);
      setTimeout(() => resetReceive(), 3000);
    } catch {
      setError("Download failed. Try again.");
      setReceiveState("idle");
    }
  };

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

      {/* Centered Receive Card */}
      <div className="mx-auto max-w-lg rounded-2xl border border-[#1B1D22] bg-[#0A0B0E] p-8 shadow-xl">
        <h2 className="font-display text-xl font-medium tracking-tight text-[#F4F2EC]">
          Receive a file
        </h2>
        <p className="mt-1 text-sm text-[#8B8F98]">
          Enter the 6-digit code from the sender.
        </p>

        <div className="mt-6">
          {/* STATE 1: idle */}
          {receiveState === "idle" && (
            <div className="flex min-h-52 flex-col items-center justify-center">
              <input
                ref={inputRef}
                type="text"
                value={codeInput}
                onChange={handleCodeChange}
                onKeyDown={handleKeyDown}
                maxLength={6}
                inputMode="numeric"
                pattern="\d{6}"
                placeholder="000000"
                className="w-full border-b-2 border-[#1B1D22] bg-transparent py-4 text-center font-mono text-3xl tracking-[0.4em] text-[#F4F2EC] outline-none transition-colors duration-200 placeholder:text-[#8B8F98]/40 focus:border-[#800020]"
              />

              {error && (
                <p className="mt-3 text-sm text-rose-400">{error}</p>
              )}

              <div className="mt-8">
                <button
                  type="button"
                  onClick={handleVerify}
                  disabled={codeInput.length !== 6}
                  className={`rounded-lg px-6 py-2.5 text-sm font-medium transition-all duration-150 ${
                    codeInput.length === 6
                      ? "bg-[#800020] text-[#F4F2EC] hover:bg-[#800020]/90 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                      : "bg-[#800020] text-[#F4F2EC] opacity-40 cursor-not-allowed"
                  }`}
                >
                  Download file
                </button>
              </div>
            </div>
          )}

          {/* STATE 2: checking */}
          {receiveState === "checking" && (
            <div className="flex min-h-52 flex-col items-center justify-center">
              <Loader2 className="h-9 w-9 animate-spin text-[#E899A8]" />
              <p className="mt-4 text-sm text-[#8B8F98]">Verifying code...</p>
            </div>
          )}

          {/* STATE 3: success */}
          {receiveState === "success" && claimResult && (
            <div className="flex min-h-52 flex-col items-center justify-center">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#E899A8]" />
                <span className="font-display text-base text-[#F4F2EC]">
                  File found!
                </span>
              </div>

              <p className="mt-3 text-sm text-[#8B8F98]">
                {claimResult.filename}{" "}
                <span className="text-[#8B8F98]/60">
                  ({formatBytes(claimResult.size_bytes)})
                </span>
              </p>

              {!downloaded ? (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="rounded-lg bg-[#800020] px-6 py-2.5 text-sm font-medium text-[#F4F2EC] transition-all duration-150 hover:bg-[#800020]/90 hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Download now
                  </button>
                </div>
              ) : (
                <p className="mt-6 text-sm text-[#E899A8]">Downloaded ✓</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
