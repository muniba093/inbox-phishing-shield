import { z } from "zod";

import {
  PhishingAnalysisSchema,
  PhishingInputSchema,
  SocialProfileAnalysisSchema,
  SocialProfileInputSchema,
  WebsiteAnalysisSchema,
  WebsiteInputSchema,
} from "@/lib/phishing.schema";

export const ScanModeSchema = z.enum(["email", "profile", "website"]);
export const CorrectionVerdictSchema = z.enum([
  "PHISHING",
  "SAFE",
  "SUSPICIOUS",
  "NO_STRONG_SIGNALS",
]);

const ScanSummarySchema = z.string().trim().min(1).max(500);

export const SaveScanSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("email"),
    summary: ScanSummarySchema,
    input_data: PhishingInputSchema,
    analysis: PhishingAnalysisSchema,
  }),
  z.object({
    mode: z.literal("profile"),
    summary: ScanSummarySchema,
    input_data: SocialProfileInputSchema,
    analysis: SocialProfileAnalysisSchema,
  }),
  z.object({
    mode: z.literal("website"),
    summary: ScanSummarySchema,
    input_data: WebsiteInputSchema,
    analysis: WebsiteAnalysisSchema,
  }),
]);

const CorrectionBaseSchema = z.object({
  id: z.string().uuid(),
  mode: ScanModeSchema,
  correction_verdict: CorrectionVerdictSchema.nullable(),
  correction_note: z.string().trim().max(1500),
});

export const ScanCorrectionSchema = CorrectionBaseSchema.refine(
  ({ mode, correction_verdict }) => {
    if (correction_verdict === null) return true;
    return mode === "email"
      ? correction_verdict === "PHISHING" || correction_verdict === "SAFE"
      : correction_verdict === "SUSPICIOUS" || correction_verdict === "NO_STRONG_SIGNALS";
  },
  { message: "Choose a verdict that matches this scan type.", path: ["correction_verdict"] },
);

const HistoryBaseSchema = z.object({
  id: z.string().uuid(),
  summary: ScanSummarySchema,
  created_at: z.string(),
  correction_verdict: CorrectionVerdictSchema.nullable(),
  correction_note: z.string().nullable(),
});

export const ScanHistoryRecordSchema = z.discriminatedUnion("mode", [
  HistoryBaseSchema.extend({
    mode: z.literal("email"),
    input_data: PhishingInputSchema,
    analysis: PhishingAnalysisSchema,
  }),
  HistoryBaseSchema.extend({
    mode: z.literal("profile"),
    input_data: SocialProfileInputSchema,
    analysis: SocialProfileAnalysisSchema,
  }),
  HistoryBaseSchema.extend({
    mode: z.literal("website"),
    input_data: WebsiteInputSchema,
    analysis: WebsiteAnalysisSchema,
  }),
]);

export const ScanMemorySourceSchema = z.object({
  mode: ScanModeSchema,
  summary: ScanSummarySchema,
  analysis: z.unknown(),
  correction_verdict: CorrectionVerdictSchema.nullable(),
  correction_note: z.string().nullable(),
});

export const ScanAnalysisSchema = z.union([
  PhishingAnalysisSchema,
  SocialProfileAnalysisSchema,
  WebsiteAnalysisSchema,
]);

export type ScanMode = z.infer<typeof ScanModeSchema>;
export type SaveScanInput = z.infer<typeof SaveScanSchema>;
export type ScanCorrectionInput = z.infer<typeof ScanCorrectionSchema>;
export type ScanHistoryRecord = z.infer<typeof ScanHistoryRecordSchema>;
export type ScanMemorySource = z.infer<typeof ScanMemorySourceSchema>;