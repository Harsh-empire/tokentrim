# Unit Economics

All unit economics below are early-stage planning **assumptions** (to be replaced with real conversion data after launch) and **derived** figures computed from those assumptions.

## 1. Customer Value & Gross Margin
- **Monthly routed spend per converted customer (`assumption`):** **`$4,000/month`** (chosen as a conservative midpoint for a seed/Series A startup spending `$1k–$20k/month`).
- **Annual billed spend per customer (`derived`):** `$4,000 × 12 = $48,000/year`.
- **Gross margin (`assumption` + `derived`):** Meterline buys committed provider capacity at **`~32%` below list** (`0.68` of list) and sells to customers at **`20%` below list** (`0.80` of list, matching TokenTrim's `-20%` Meterline tier). Gross margin is `(0.80 - 0.68) ÷ 0.80 = 15%`.
- **Annual gross profit per customer (`derived`):** `$48,000 × 15% = $7,200/year`.
- **Customer retention (`assumption`):** `24` months (`2` years).
- **LTV (`derived`):** `$7,200/year × 2 years = $14,400`.

## 2. Funnel Assumptions & Path to $1M ARR in 18 Months
- **ARR definition (`assumption`):** Here, **`$1M ARR` = `$1,000,000` in annual billed spend routed through Meterline**. At a `15%` gross margin, `$1M` billed ARR yields **`$150,000/year` in Meterline gross profit** (`derived`: `$1,000,000 × 0.15`).
- **Customers needed (`derived`):** `$1,000,000 ÷ $48,000 = 20.83 ≈ 21` paid customers.
- **Funnel conversion rates (`assumption`, to be replaced with real data after launch):**
  - Visitor → Report: `20%` (`0.20`)
  - Report → Email capture: `20%` (`0.20`)
  - Email → Booked call: `10%` (`0.10`)
  - Booked call → Paid customer: `20%` (`0.20`)
- **End-to-end visitor-to-paid rate (`derived`):** `0.20 × 0.20 × 0.10 × 0.20 = 0.0008` (**`0.08%`**).
- **18-month funnel volume required for 21 customers (`derived`):**
  - Paid customers: `21`
  - Booked calls needed: `21 ÷ 0.20 = 105` calls
  - Emails needed: `105 ÷ 0.10 = 1,050` emails
  - Reports needed: `1,050 ÷ 0.20 = 5,250` reports
  - Visitors needed: `5,250 ÷ 0.20 = 26,250` visitors (`26,250 ÷ 18 ≈ 1,458` visitors/month)

## 3. Founder-Time CAC & LTV:CAC
- **Founder time rate (`assumption`):** **`$25/hour`** (conservative opportunity cost for an early-stage student/founder).
- **Total acquisition effort over 18 months (`assumption` + `derived`):** `15 hours/week × 78 weeks = 1,170 hours`, totaling **`$29,250`** (`1,170 × $25`).
- **Blended CAC (`derived`):** `$29,250 ÷ 21 customers = $1,392.86 ≈ $1,393`.
- **LTV:CAC ratio (`derived`):** `$14,400 ÷ $1,393 = 10.34 ≈ 10.3:1`.
- **Channel-wise CAC (`derived` / `assumption`):**
  - *LinkedIn/WhatsApp direct outreach:* `30` DMs × `~15 min` each = `7.5` founder hours (`$187.50` at `$25/hr`) → `20` reports × `20%` × `10%` × `20%` = `0.08` customers (`derived`) → **`$2,344` CAC** (`$187.50 ÷ 0.08`, `derived`).
  - *Community posts (`Show HN`, `r/LLMDevs`, `r/SaaS`, `n8n` forum):* `60` founder hours (`$1,500`) → `1,200` visitors → `0.96` customers (`1,200 × 0.08%`) → **`~$1,563` CAC** (`$1,500 ÷ 0.96`).
  - *Shareable `/r/[id]` + OG image loop:* **`$0` marginal cost** (`derived`).
  - *Meterline existing customer base (opt-in benchmarks):* `5` founder hours per account at `$25/hour` = `$125` (`assumption`), with `25%` of accounts converting (`assumption`) → **`$500` CAC** (`$125 ÷ 0.25`, `derived`).

## 4. What Would Have to Be True for $1M ARR (18 Months)
- **`~1,458` visitors/month** sustained over 18 months (`26,250` total).
- **`~1.2` new paid customers/month** (`21 ÷ 18`).
- **`20%` call-to-paid close rate** (`105` booked calls → `21` customers).
- **`24`-month average retention** at **`$4,000/month`** routed spend (`15%` gross margin).

## 5. Sensitivity Check
If every funnel conversion rate is cut in half (`0.10 × 0.10 × 0.05 × 0.10 = 0.005%`, or `1/16` of the base rate), reaching 21 customers would require **`16×` more visitors** (`26,250 × 16 = 420,000` visitors over 18 months, or `~23,333` visitors/month). This shows the plan is fragile if top-of-funnel conversion underperforms.
