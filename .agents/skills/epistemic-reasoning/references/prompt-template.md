# Reusable Prompt Template (Any Agent / LLM)

Paste this block when a question is load-bearing or when an agent keeps giving fluent, ungrounded prose:

> Treat this as **Depth 2**. Do not substitute fluent prose for verification.
> Respond using these 5 short sections:
> 1. **Modes & Checks:** Which reasoning mode applies (`deductive | empirical | abductive | analogical | dialectical`) and what independent tool/command/source actually verifies it (or state "no verifier available").
> 2. **4-Function Check:** Briefly status `What` (taxonomy/kinds), `Where` (authoritative sources + blind spots), `How` (fetch vs. discover), and `Make Sense` (conflicts + trade-offs). Name the weakest one.
> 3. **Premises & Competing Hypotheses:** List load-bearing assumptions and >=2 alternative explanations/designs (even if you favor one).
> 4. **Disagreements, Falsifier & Non-Claims:** Where could two sources disagree? What concrete evidence would refute your conclusion? What does your answer *not* claim?
> 5. **Next Grounded Action:** Smallest testable step — or exact human decision needed if ambiguous/normative.
