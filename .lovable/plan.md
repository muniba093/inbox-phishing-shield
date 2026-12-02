# PhishGuard: private scan memory and information pages

## What will change
- Add a signed-in History page where each user can review full submitted scan details and analysis results, correct a result, and delete one or all saved scans.
- Give the AI private, account-specific context from prior scan summaries and corrections the user explicitly submits. Keep raw earlier scan content in History, but do not resend it as AI memory; do not train Gemini automatically.
- Add public Safety Guide, How It Works, and FAQ pages, and link them from the site navigation and footer.
- Update privacy and limitation copy so it clearly explains saved scan details, per-account AI memory, and that detector results are guidance rather than proof.

## Implementation approach
- Persist scans in an account-owned Cloud table with full input, result, summary, and optional user correction fields; protect all reads and changes with owner-only access policies.
- Use authenticated server functions for saving, listing, correcting, deleting, and loading recent memory context. Keep the existing authenticated Gemini request path; include only a bounded set of prior summaries and explicit corrections, never prior raw inputs.
- Put History under an authenticated route. Keep the three informational pages public, each with its own title, description, social metadata, and explicit sitemap inclusion.
- Keep the existing scanner modes and outputs intact. Add validation/tests for saved record shape, memory-context filtering, and ownership boundaries; verify a signed-in scan appears in History and can be deleted.

## Technical details
- Reuse the current email, profile, and website input/analysis schemas. Add shared history/feedback schemas and a bounded query for recent records.
- Store user IDs as UUIDs, enable row-level security, add explicit grants and per-user policies, and index owner plus creation time.
- Full details remain accessible only to the signed-in account. AI memory receives only previous summaries, verdicts, explanations, and user-entered corrections; it is context, not model training.
