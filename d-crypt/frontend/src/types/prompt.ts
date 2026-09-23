export type FindingConfidence = "high" | "medium" | "low" | "ambiguous";
export type FindingAction = "mask" | "drop" | "keep";

export interface Finding {
  id: string;
  category: string;
  text: string;
  start: number;
  end: number;
  confidence: FindingConfidence;
  suggested_action: FindingAction;
}

export interface PromptAnalyzeRequest {
  prompt: string;
}

export interface PromptAnalyzeResponse {
  prompt_id: string;
  original_prompt: string;
  findings: Finding[];
  risk_score_before: number;
}

export interface Decision {
  finding_id: string;
  action: FindingAction;
}

export interface PromptSecureRequest {
  prompt_id: string;
  decisions: Decision[];
}

export interface SecureSummary {
  masked: number;
  dropped: number;
  kept: number;
}

export interface SecureDiff {
  original: string;
  secured: string;
  findings: Finding[];
}

export interface PromptSecureResponse {
  secured_prompt: string;
  risk_score_before: number;
  risk_score_after: number;
  summary: SecureSummary;
  diff: SecureDiff;
}
