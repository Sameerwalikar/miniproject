"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  Copy,
  Check,
  RotateCcw,
  Eye,
  Columns,
  ArrowRight,
  Loader2,
  Lock,
} from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Finding,
  FindingAction,
  PromptAnalyzeResponse,
  PromptSecureResponse,
} from "@/types/prompt";
import { analyzePrompt, securePrompt, ApiError } from "@/lib/api/prompts";
import { cn } from "@/lib/utils";

// Map raw backend category codes to clean, human-readable labels
const CATEGORY_DISPLAY_MAP: Record<string, string> = {
  AADHAAR: "Aadhaar Number",
  PHONE: "Phone Number",
  EMAIL: "Email Address",
  API_KEY: "API Key / Token",
  SECRET: "Password / Secret",
  PAN: "PAN Card Number",
  CREDIT_CARD: "Credit Card Number",
  IP_ADDRESS: "IP Address",
  JWT: "JSON Web Token (JWT)",
  PERSON: "Person Name",
  DATE_TIME: "Date & Time",
  LOC: "Location",
  ORG: "Organization",
};

// High-risk sensitive categories requiring explicit warning if user chooses "keep"
const SENSITIVE_CATEGORIES = new Set([
  "API_KEY",
  "SECRET",
  "AADHAAR",
  "CREDIT_CARD",
  "PAN",
]);

const STORAGE_KEY_CATEGORY_DEFAULTS = "d-crypt:prompt-category-defaults";

function getCategoryDefaults(): Record<string, FindingAction> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CATEGORY_DEFAULTS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveCategoryDefault(category: string, action: FindingAction) {
  if (typeof window === "undefined") return;
  try {
    const current = getCategoryDefaults();
    current[category] = action;
    localStorage.setItem(STORAGE_KEY_CATEGORY_DEFAULTS, JSON.stringify(current));
  } catch {
    // Ignore storage quota / access errors
  }
}

function StarBurstSvg() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlSpace="preserve"
      version="1.1"
      className="star-svg"
      style={{
        shapeRendering: "geometricPrecision",
        textRendering: "geometricPrecision",
        imageRendering: "auto",
        fillRule: "evenodd",
        clipRule: "evenodd",
      }}
      viewBox="0 0 784.11 815.53"
    >
      <defs />
      <g id="Layer_x0020_1">
        <path
          className="star-fil0"
          d="M392.05 0c-20.9,210.08 -184.06,378.41 -392.05,407.78 207.96,29.37 371.12,197.68 392.05,407.74 20.93,-210.06 184.09,-378.37 392.05,-407.74 -207.98,-29.38 -371.16,-197.69 -392.06,-407.78z"
        />
      </g>
    </svg>
  );
}

export default function SecurePromptPage() {
  // Step 1: Input text state
  const [promptText, setPromptText] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  // Step 2: Findings review state
  const [analyzeData, setAnalyzeData] = useState<PromptAnalyzeResponse | null>(
    null
  );
  const [decisions, setDecisions] = useState<Record<string, FindingAction>>({});

  // Step 3 & 4: Secure transform state
  const [isSecuring, setIsSecuring] = useState(false);
  const [secureError, setSecureError] = useState<string | null>(null);
  const [secureResult, setSecureResult] =
    useState<PromptSecureResponse | null>(null);

  // UI helpers
  const [copied, setCopied] = useState(false);
  const [diffViewMode, setDiffViewMode] = useState<"side-by-side" | "diff">(
    "diff"
  );

  // Character and word count
  const charCount = promptText.length;
  const wordCount = promptText.trim()
    ? promptText.trim().split(/\s+/).length
    : 0;

  // --- Step 1: Handle Prompt Analysis ---
  const handleScanPrompt = async () => {
    if (!promptText.trim()) return;

    setIsScanning(true);
    setScanError(null);
    setSecureError(null);
    setSecureResult(null);

    try {
      const data = await analyzePrompt(promptText);
      setAnalyzeData(data);

      // Pre-fill decisions checking remembered localStorage preference first, falling back to suggested_action
      const savedPreferences = getCategoryDefaults();
      const initialDecisions: Record<string, FindingAction> = {};
      data.findings.forEach((f) => {
        initialDecisions[f.id] = savedPreferences[f.category] || f.suggested_action;
      });
      setDecisions(initialDecisions);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setScanError(err.message);
      } else if (err instanceof Error) {
        setScanError(err.message);
      } else {
        setScanError("An unexpected error occurred while analyzing the prompt.");
      }
    } finally {
      setIsScanning(false);
    }
  };

  // --- Step 2: Toggle Decision for a specific finding ---
  const handleSetDecision = (
    findingId: string,
    action: FindingAction,
    category: string,
    suggestedAction: FindingAction
  ) => {
    setDecisions((prev) => ({
      ...prev,
      [findingId]: action,
    }));

    // If the user's selected action differs from suggested_action, persist preferred default for that category
    if (action !== suggestedAction) {
      saveCategoryDefault(category, action);
    }
  };

  // --- Step 3: Handle Secure Transform ---
  const handleSecurePrompt = async () => {
    if (!analyzeData) return;

    setIsSecuring(true);
    setSecureError(null);

    try {
      const payloadDecisions = Object.entries(decisions).map(
        ([finding_id, action]) => ({
          finding_id,
          action,
        })
      );

      const result = await securePrompt({
        prompt_id: analyzeData.prompt_id,
        decisions: payloadDecisions,
      });

      setSecureResult(result);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setSecureError(err.message);
      } else if (err instanceof Error) {
        setSecureError(err.message);
      } else {
        setSecureError("An unexpected error occurred while securing the prompt.");
      }
    } finally {
      setIsSecuring(false);
    }
  };

  // --- Reset Entire Flow ---
  const handleReset = () => {
    setPromptText("");
    setIsScanning(false);
    setScanError(null);
    setAnalyzeData(null);
    setDecisions({});
    setIsSecuring(false);
    setSecureError(null);
    setSecureResult(null);
    setCopied(false);
  };

  // --- Copy to Clipboard ---
  const handleCopy = () => {
    if (!secureResult?.secured_prompt) return;
    navigator.clipboard.writeText(secureResult.secured_prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Render Diff with inline highlights from offsets
  const renderInlineDiff = (
    originalText: string,
    findings: Finding[],
    decisionMap: Record<string, FindingAction>
  ) => {
    if (!findings || findings.length === 0) {
      return <span>{originalText}</span>;
    }

    // Sort findings by start offset ascending
    const sorted = [...findings].sort((a, b) => a.start - b.start);
    const elements: React.ReactNode[] = [];
    let lastIndex = 0;

    sorted.forEach((finding, idx) => {
      // Unflagged slice before this finding
      if (finding.start > lastIndex) {
        elements.push(
          <span key={`text-${idx}-${lastIndex}`}>
            {originalText.slice(lastIndex, finding.start)}
          </span>
        );
      }

      const action = decisionMap[finding.id] || finding.suggested_action;
      const spanText = originalText.slice(finding.start, finding.end);

      if (action === "drop") {
        elements.push(
          <span
            key={`drop-${finding.id}`}
            className="inline-block rounded bg-rose-500/20 px-1 py-0.5 text-rose-300 line-through decoration-rose-400 font-mono text-xs mx-0.5"
            title={`Dropped: [${finding.category}]`}
          >
            {spanText}
          </span>
        );
      } else if (action === "mask") {
        elements.push(
          <span
            key={`mask-${finding.id}`}
            className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300 font-mono text-xs mx-0.5 border border-amber-500/30"
            title={`Masked as [${finding.category}]`}
          >
            <span className="line-through opacity-70">{spanText}</span>
            <span className="text-[10px] font-bold text-amber-200">
              → [{finding.category}]
            </span>
          </span>
        );
      } else {
        // kept
        elements.push(
          <span
            key={`keep-${finding.id}`}
            className="inline-block rounded bg-emerald-500/15 px-1 py-0.5 text-emerald-200 font-mono text-xs mx-0.5"
            title="Kept as-is"
          >
            {spanText}
          </span>
        );
      }

      lastIndex = finding.end;
    });

    if (lastIndex < originalText.length) {
      elements.push(
        <span key={`tail-${lastIndex}`}>{originalText.slice(lastIndex)}</span>
      );
    }

    return elements;
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="border-[#800020]/40 bg-[#800020]/15 text-[#E899A8] uppercase tracking-wider text-[10px] font-semibold"
          >
            Privacy Gateway
          </Badge>
        </div>
        <h1 className="mt-2 font-display text-3xl font-light tracking-tight text-[#F4F2EC] sm:text-4xl">
          Secure Prompt
        </h1>
        <p className="mt-1 text-sm text-[#8B8F98]">
          Detect secrets, credentials, and PII in prompts before they reach
          external LLMs.
        </p>
      </div>

      {/* Global Errors Banner */}
      {(scanError || secureError) && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-4 text-rose-200 shadow-md">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-rose-300">
                Action Failed
              </h4>
              <p className="mt-1 text-xs text-rose-200/90 leading-relaxed">
                {scanError || secureError}
              </p>
            </div>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setScanError(null);
                setSecureError(null);
              }}
              className="text-rose-400 hover:text-rose-200 hover:bg-rose-900/30"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* STEP 1: Prompt Input Card */}
      <DashboardCard className="border border-[#1B1D22] bg-[#0A0B0E] p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <label
            htmlFor="prompt-input"
            className="text-xs font-semibold uppercase tracking-wider text-[#8B8F98]"
          >
            Raw Prompt Text
          </label>
          {analyzeData && (
            <span className="text-xs text-[#E899A8] font-medium">
              Read-only during inspection
            </span>
          )}
        </div>

        <div className="mt-3 relative">
          <textarea
            id="prompt-input"
            rows={5}
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            disabled={isScanning || analyzeData !== null}
            placeholder="Paste your prompt here (e.g. 'Generate SQL for customer with email alex@corp.org and api key sk-123456789012345678901234...')"
            className={cn(
              "w-full resize-y rounded-xl border border-[#1B1D22] bg-[#050608] p-4 text-sm font-normal text-[#F4F2EC] placeholder:text-[#8B8F98]/50 outline-none transition-all duration-200 focus:border-[#800020] focus:ring-1 focus:ring-[#800020]/30",
              analyzeData && "opacity-75 cursor-not-allowed bg-[#0D0F13]"
            )}
          />
        </div>

        {/* Footer info & Scan button */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#8B8F98]">
          <div className="flex items-center gap-3">
            <span>
              {charCount} characters · {wordCount} words
            </span>
          </div>

          <div className="flex items-center gap-2">
            {analyzeData ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="border-[#1B1D22] text-[#8B8F98] hover:text-[#F4F2EC] hover:bg-[#14161B]"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                Start over
              </Button>
            ) : (
              <Button
                size="sm"
                disabled={!promptText.trim() || isScanning}
                onClick={handleScanPrompt}
                className="star-btn rounded-xl bg-[#800020] text-[#F4F2EC] hover:bg-[#800020]/90 shadow-md transition-all active:scale-[0.98]"
              >
                {isScanning ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    Scanning prompt...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-5 w-5 text-[#E899A8] mr-1.5" />
                    Scan Prompt
                    <div className="star-1">
                      <StarBurstSvg />
                    </div>
                    <div className="star-2">
                      <StarBurstSvg />
                    </div>
                    <div className="star-3">
                      <StarBurstSvg />
                    </div>
                    <div className="star-4">
                      <StarBurstSvg />
                    </div>
                    <div className="star-5">
                      <StarBurstSvg />
                    </div>
                    <div className="star-6">
                      <StarBurstSvg />
                    </div>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DashboardCard>

      {/* STEP 2: Findings & Decision Review */}
      {analyzeData && !secureResult && (
        <div className="space-y-6">
          {analyzeData.findings.length === 0 ? (
            /* Success State when 0 findings */
            <DashboardCard className="border border-emerald-500/30 bg-emerald-950/10 p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-xl font-medium text-[#F4F2EC]">
                No sensitive information detected
              </h3>
              <p className="mt-1 text-sm text-[#8B8F98]">
                Your prompt appears clean and safe to transmit without
                redactions.
              </p>
              <div className="mt-6 flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                  className="border-[#1B1D22] text-[#F4F2EC] hover:bg-[#14161B]"
                >
                  Scan another prompt
                </Button>
              </div>
            </DashboardCard>
          ) : (
            /* Findings review panel */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="font-display text-lg font-medium text-[#F4F2EC]">
                    {analyzeData.findings.length} sensitive items found
                  </h2>
                  <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30">
                    Risk Score: {analyzeData.risk_score_before}/100
                  </Badge>
                </div>
                <span className="text-xs text-[#8B8F98]">
                  Select an action for each detected token
                </span>
              </div>

              {/* Rows List */}
              <div className="space-y-2">
                {analyzeData.findings.map((finding) => {
                  const currentAction =
                    decisions[finding.id] || finding.suggested_action;
                  const isSensitive = SENSITIVE_CATEGORIES.has(
                    finding.category
                  );
                  const isDangerousKeep =
                    isSensitive && currentAction === "keep";
                  const displayCategory =
                    CATEGORY_DISPLAY_MAP[finding.category] || finding.category;

                  return (
                    <div
                      key={finding.id}
                      className={cn(
                        "group flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-[#1B1D22] bg-[#0A0B0E] p-4 transition-all duration-200 hover:border-[#800020]/40",
                        isDangerousKeep && "border-amber-500/40 bg-amber-950/10"
                      )}
                    >
                      {/* Left: Category and Matched Substring */}
                      <div className="flex-1 space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#F4F2EC]">
                            {displayCategory}
                          </span>
                          <span
                            className={cn(
                              "text-[10px] uppercase font-mono tracking-wider px-1.5 py-0.5 rounded border",
                              finding.confidence === "high"
                                ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                                : finding.confidence === "medium"
                                ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                                : finding.confidence === "low"
                                ? "bg-sky-500/10 text-sky-300 border-sky-500/30"
                                : "bg-neutral-800/60 text-neutral-400 border-neutral-700/50" // ambiguous
                            )}
                          >
                            {finding.confidence} confidence
                          </span>
                          {finding.suggested_action === currentAction && (
                            <span className="text-[10px] text-emerald-400/80">
                              (Suggested)
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <code className="rounded bg-[#050608] px-2 py-1 font-mono text-xs text-[#E899A8] max-w-full truncate border border-[#1B1D22]">
                            {finding.text}
                          </code>
                        </div>

                        {/* Inline Warning for dangerous 'keep' */}
                        {isDangerousKeep && (
                          <div className="flex items-center gap-1.5 text-xs text-amber-300 font-medium pt-1">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <span>
                              This looks like a live credential or national ID —
                              keeping it as-is.
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Right: Keep | Mask | Drop button group */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          size="xs"
                          variant={
                            currentAction === "keep" ? "default" : "outline"
                          }
                          onClick={() =>
                            handleSetDecision(
                              finding.id,
                              "keep",
                              finding.category,
                              finding.suggested_action
                            )
                          }
                          className={cn(
                            "min-w-16 transition-all text-xs",
                            currentAction === "keep"
                              ? "bg-[#1B1D22] text-[#F4F2EC] hover:bg-[#252830] border border-[#8B8F98]/40"
                              : "border-[#1B1D22] text-[#8B8F98] hover:text-[#F4F2EC] hover:bg-[#14161B]"
                          )}
                        >
                          Keep
                        </Button>

                        <Button
                          type="button"
                          size="xs"
                          variant={
                            currentAction === "mask" ? "default" : "outline"
                          }
                          onClick={() =>
                            handleSetDecision(
                              finding.id,
                              "mask",
                              finding.category,
                              finding.suggested_action
                            )
                          }
                          className={cn(
                            "min-w-16 transition-all text-xs",
                            currentAction === "mask"
                              ? "bg-[#800020] text-[#F4F2EC] hover:bg-[#800020]/90"
                              : "border-[#1B1D22] text-[#8B8F98] hover:text-[#F4F2EC] hover:bg-[#14161B]"
                          )}
                        >
                          Mask
                        </Button>

                        <Button
                          type="button"
                          size="xs"
                          variant={
                            currentAction === "drop" ? "destructive" : "outline"
                          }
                          onClick={() =>
                            handleSetDecision(
                              finding.id,
                              "drop",
                              finding.category,
                              finding.suggested_action
                            )
                          }
                          className={cn(
                            "min-w-16 transition-all text-xs",
                            currentAction === "drop"
                              ? "bg-rose-600 text-white hover:bg-rose-700"
                              : "border-[#1B1D22] text-[#8B8F98] hover:text-rose-400 hover:bg-[#14161B]"
                          )}
                        >
                          Drop
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* STEP 3: "Secure this prompt" Trigger */}
              <div className="pt-4 flex justify-end">
                <Button
                  size="default"
                  onClick={handleSecurePrompt}
                  disabled={isSecuring}
                  className="rounded-xl bg-[#800020] text-[#F4F2EC] hover:bg-[#800020]/90 px-6 py-2.5 font-medium shadow-lg transition-all active:scale-[0.98]"
                >
                  {isSecuring ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Securing prompt...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-5 w-5 text-[#E899A8] mr-2" />
                      Secure this prompt
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 4: Results & Diff Section */}
      {secureResult && (
        <div className="space-y-6">
          {/* Top KPI row: Before vs After & Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Risk Before */}
            <DashboardCard className="border border-[#1B1D22] bg-[#0A0B0E] p-5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8F98]">
                Initial Risk Score
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-3xl font-light text-rose-400">
                  {secureResult.risk_score_before}
                </span>
                <span className="text-xs text-[#8B8F98]">/ 100</span>
              </div>
            </DashboardCard>

            {/* Risk After */}
            <DashboardCard
              variant={secureResult.risk_score_after === 0 ? "hero" : "default"}
              className={cn(
                "p-5",
                secureResult.risk_score_after === 0
                  ? "border border-emerald-500/30"
                  : "border border-[#1B1D22] bg-[#0A0B0E]"
              )}
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                Secured Risk Score
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-[#F4F2EC]">
                  {secureResult.risk_score_after}
                </span>
                <span className="text-xs text-[#F4F2EC]/80">/ 100</span>
              </div>
            </DashboardCard>

            {/* Actions Breakdown */}
            <DashboardCard className="border border-[#1B1D22] bg-[#0A0B0E] p-5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8F98]">
                Transformation Summary
              </span>
              <div className="mt-2 text-sm text-[#F4F2EC] flex flex-wrap gap-2">
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-amber-300 font-mono text-xs">
                  {secureResult.summary.masked} masked
                </span>
                <span className="rounded bg-rose-500/20 px-2 py-0.5 text-rose-300 font-mono text-xs">
                  {secureResult.summary.dropped} dropped
                </span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300 font-mono text-xs">
                  {secureResult.summary.kept} kept
                </span>
              </div>
              {/* Computed characters removed across masked/dropped items */}
              {(() => {
                const affectedFindings = secureResult.diff.findings.filter((f) => {
                  const action = decisions[f.id] || f.suggested_action;
                  return action === "mask" || action === "drop";
                });
                const charsRemoved = affectedFindings.reduce(
                  (sum, f) => sum + (f.end - f.start),
                  0
                );
                return (
                  <p className="mt-2 text-[11px] text-[#8B8F98]">
                    {charsRemoved} characters removed across{" "}
                    {affectedFindings.length} masked/dropped items.
                  </p>
                );
              })()}
            </DashboardCard>
          </div>

          {/* Secured Output Box */}
          <DashboardCard className="border border-[#1B1D22] bg-[#0A0B0E] p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <h3 className="font-display text-base font-medium text-[#F4F2EC]">
                  Secured Prompt
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="xs"
                  variant="outline"
                  onClick={handleCopy}
                  className="border-[#1B1D22] text-[#F4F2EC] hover:bg-[#14161B] text-xs"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400 mr-1.5" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 mr-1.5" />
                      Copy to clipboard
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#1B1D22] bg-[#050608] p-4 font-mono text-sm leading-relaxed text-[#F4F2EC] whitespace-pre-wrap select-all">
              {secureResult.secured_prompt}
            </div>
          </DashboardCard>

          {/* Diff / Audit View */}
          <DashboardCard className="border border-[#1B1D22] bg-[#0A0B0E] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B1D22] pb-4">
              <div>
                <h4 className="font-display text-base font-medium text-[#F4F2EC]">
                  Audit & Transformation Diff
                </h4>
                <p className="text-xs text-[#8B8F98]">
                  Review exactly which character spans were modified
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="xs"
                  variant={diffViewMode === "diff" ? "default" : "outline"}
                  onClick={() => setDiffViewMode("diff")}
                  className={cn(
                    "text-xs",
                    diffViewMode === "diff"
                      ? "bg-[#800020] text-white"
                      : "border-[#1B1D22] text-[#8B8F98]"
                  )}
                >
                  <Eye className="h-3.5 w-3.5 mr-1" />
                  Inline Diff
                </Button>
                <Button
                  size="xs"
                  variant={
                    diffViewMode === "side-by-side" ? "default" : "outline"
                  }
                  onClick={() => setDiffViewMode("side-by-side")}
                  className={cn(
                    "text-xs",
                    diffViewMode === "side-by-side"
                      ? "bg-[#800020] text-white"
                      : "border-[#1B1D22] text-[#8B8F98]"
                  )}
                >
                  <Columns className="h-3.5 w-3.5 mr-1" />
                  Side-by-Side
                </Button>
              </div>
            </div>

            <div className="mt-4">
              {diffViewMode === "diff" ? (
                /* Inline Highlight View */
                <div className="rounded-xl border border-[#1B1D22] bg-[#050608] p-4 text-sm leading-relaxed text-[#F4F2EC] font-sans">
                  {renderInlineDiff(
                    secureResult.diff.original,
                    secureResult.diff.findings,
                    decisions
                  )}
                </div>
              ) : (
                /* Side-by-side view */
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#8B8F98] uppercase">
                      Original Text
                    </span>
                    <div className="rounded-xl border border-[#1B1D22] bg-[#050608] p-3 text-xs font-mono text-[#F4F2EC]/80 leading-relaxed whitespace-pre-wrap">
                      {secureResult.diff.original}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-emerald-400 uppercase">
                      Secured Text
                    </span>
                    <div className="rounded-xl border border-[#1B1D22] bg-[#050608] p-3 text-xs font-mono text-[#F4F2EC] leading-relaxed whitespace-pre-wrap">
                      {secureResult.diff.secured}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Bar at bottom */}
            <div className="mt-6 pt-4 border-t border-[#1B1D22] flex justify-between items-center">
              <span className="text-xs text-[#8B8F98]">
                {secureResult.summary.masked} masked,{" "}
                {secureResult.summary.dropped} dropped,{" "}
                {secureResult.summary.kept} kept
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="border-[#1B1D22] text-[#F4F2EC] hover:bg-[#14161B]"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                Scan another prompt
              </Button>
            </div>
          </DashboardCard>
        </div>
      )}
    </div>
  );
}
