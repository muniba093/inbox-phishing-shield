import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  SaveScanSchema,
  ScanCorrectionSchema,
  ScanHistoryRecordSchema,
} from "@/lib/scan-history.schema";

const HISTORY_COLUMNS =
  "id, mode, summary, input_data, analysis, correction_verdict, correction_note, created_at";

export const saveScanToHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => SaveScanSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("scan_history")
      .insert({
        user_id: context.userId,
        mode: data.mode,
        summary: data.summary,
        input_data: data.input_data,
        analysis: data.analysis,
      })
      .select(HISTORY_COLUMNS)
      .single();

    if (error || !row) {
      console.error("Could not save scan history", error?.message);
      throw new Error("Your scan finished, but it could not be saved to history.");
    }

    return ScanHistoryRecordSchema.parse(row);
  });

export const listScanHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("scan_history")
      .select(HISTORY_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      console.error("Could not load scan history", error.message);
      throw new Error("Your scan history could not be loaded. Please try again.");
    }

    return (data ?? []).flatMap((row) => {
      const parsed = ScanHistoryRecordSchema.safeParse(row);
      if (!parsed.success) {
        console.error("Skipped invalid scan history record", parsed.error.message);
        return [];
      }
      return [parsed.data];
    });
  });

export const updateScanCorrection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ScanCorrectionSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("scan_history")
      .update({
        correction_verdict: data.correction_verdict,
        correction_note: data.correction_note || null,
      })
      .eq("id", data.id)
      .eq("mode", data.mode);

    if (error) {
      console.error("Could not update scan correction", error.message);
      throw new Error("Your correction could not be saved. Please try again.");
    }

    return { saved: true };
  });

export const deleteScanHistoryItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("scan_history")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);

    if (error) {
      console.error("Could not delete scan history item", error.message);
      throw new Error("This scan could not be deleted. Please try again.");
    }

    return { deleted: true };
  });

export const clearScanHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("scan_history")
      .delete()
      .eq("user_id", context.userId);

    if (error) {
      console.error("Could not clear scan history", error.message);
      throw new Error("Your scan history could not be cleared. Please try again.");
    }

    return { deleted: true };
  });