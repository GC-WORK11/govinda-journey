# DESIGN ORACLE SPEC — chimera (chimera-02.vercel.app)
Written from measured production evidence 2026-12-01. Multi-agent research tool — the fleet's best product-in-hero integration.

## What peak-SOTA orgasmic looks like for this surface
Already close: the product runs in the hero — a live retrieval anyone can watch, honest freemium framing ("the reasoning unlocks with your own Gemini key"). Peak here is polish depth, not restructuring: the argument drama (scout/reader/synthesizer/critic) should feel like watching minds work, not a progress bar.

## VERIFIED STATE
- Product INLINE in the hero: working query input with live "agents working…" state and stage pipeline (scout · read · synthesize · critique) + example-question chips. ACTUALLY RUNNING in probe.
- Serif display type on dark, honest copy: "Chimera is not a chatbot. A scout retrieves real papers, a reader extracts findings, a synthesizer writes the brief, and a critic attacks it before you see a word."
- Compact 1436px — leanest fleet landing. Zero console errors.

## EXECUTABLE SPECS

### X1 — The pipeline stages should breathe with evidence
"scout · read · synthesize · critique" is currently a passive progress indicator. Exact change: each stage, when active, shows its live artifact count in microcopy — "scout — 14 papers found", "read — extracting findings (6/14)" — updating inline. The drama is in the numbers. Verify: run a query; every stage transition carries a real count, never a spinner alone.

### X2 — The critique moment deserves ceremony
The critic attacking the brief IS the product's soul — it should land with weight. Exact change: when the critique stage completes, its verdict appears with a 400ms settle animation (opacity+translate 4px) and a one-line summary of what survived attack, before the full brief. Verify: the completed run shows the critique verdict distinctly, not blended into uniform output.

### X3 — Dead-input resilience
Unverified: what happens with a nonsense query or when retrieval returns zero papers. Spec: the pipeline must degrade honestly — "the scout found nothing worth reading — rephrase?" — never a hang or a generic error. Verify: probe with "asdfghjkl" and a query with a semantically impossible premise; both produce warm honest endings.

### X4 — Gemini-key friction
The freemium unlock is honest but "add a gemini key" is a chore. Exact change: when the retrieval phase completes without a key, the unlock prompt appears exactly then — the moment of maximum curiosity — with the free-key-creation link inline. Verify: the key prompt appears at retrieval completion for keyless users, not before.

### X5 — Example chips freshness
The three example chips are static. Exact change: rotate one chip weekly from real past queries (privacy-safe: only owner's own queries) or curate seasonally — static examples read as abandoned within months. Verify: chips are data-driven, not hardcoded strings.
