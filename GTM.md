# Go-To-Market Plan (GTM)

## 1. Target User (Unvalidated Hypothesis)
I am targeting a **founding engineer or CTO at a seed or Series A SaaS startup (5–30 engineers)** that already has an AI feature in production and spends **`$1,000–$20,000/month`** on pay-per-token LLM APIs. Typically, the team picked a flagship model at launch and never revisited model tiers, prompt caching, or batch pricing.

*Honest note:* My first 3 conversations were with individual builders (two on free models or a flat `$20/month` subscription, and one paying `"Monthly 20 dlr"` on pay-per-use Gemini API for `n8n` workflows). The buyer I am targeting—a startup engineer with a `$1k–$20k/month` API bill—is still a **hypothesis I have not yet validated**.

## 2. The Trigger Moment & Search Intent
Teams look for a tool like TokenTrim when:
- Their monthly OpenAI or Anthropic invoice spikes unexpectedly.
- An investor asks about AI gross margins before a fundraise.
- A new, cheaper model launches and they want to know if switching is worth the engineering effort.

At that moment, they search for terms like `"reduce OpenAI API cost"`, `"LLM cost calculator"`, `"prompt caching savings"`, and `"batch API discount"`.

## 3. Where They Hang Out Online
- **Direct & early channels (where my first 3 conversations came from):** LinkedIn, WhatsApp, and the **n8n community forum** (where builders run automated LLM workflows).
- **Broader developer communities:** Hacker News (`Show HN`), `r/LLMDevs`, `r/SaaS`, Indie Hackers, X AI-engineering threads, and Product Hunt.

## 4. First 100 Users in 30 Days ($0 Paid Budget)
Here, a **"user"** is someone who completes a workload calculation (`100` reports in 30 days, targeting `~500` total visits, `~20` captured emails, and `~2` booked calls, matching the `20% / 20% / 10%` funnel in `UNIT_ECONOMICS.md`):

- **Week 1:** Follow up with my 3 interviewees and message 30 direct engineering contacts on LinkedIn and WhatsApp (`~20` reports).
- **Week 2:** Publish an **illustrative example** teardown (`"$5k/month support bot: where the waste actually is"`) on `Show HN`, `r/LLMDevs`, and `r/SaaS` (`~40` reports).
- **Week 3:** Share an X thread and an `n8n` community post demonstrating how 24-hour batch pricing and prompt caching cut automation workflow bills (`~25` reports).
- **Week 4:** Rely on organic sharing of `/r/[id]` report links and `1200×630` Open Graph preview cards in team Slack/Discord channels (`~15` reports).

*Note: These weekly targets are planning assumptions, not measured traffic.*

## 5. What Good Week-1 Numbers Look Like
- **Visits:** `~100`
- **Completed reports:** `~20`
- **Captured emails:** `~4`
- **Booked calls:** `0–1`
- **Viral signal:** At least `1` shared `/r/[id]` report link generating `≥10` visits

## 6. Channel Only Meterline Can Use
Inside Meterline's existing LLM gateway dashboard, Meterline can surface real-time overspend alerts and **opt-in, anonymized peer benchmarks** (*"teams with similar workloads spend X% less"*), using actual gateway traffic data (with explicit customer consent) that no standalone calculator has access to.
