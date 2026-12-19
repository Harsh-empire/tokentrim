# Product Metrics

## North Star Metric
**Weekly qualified calls booked** — defined as completed TokenTrim reports showing `>$1,000/month` in potential savings that convert to a booked Meterline conversation.

**Why this North Star:** A cost-optimization calculator is not a daily-habit tool; an engineering team only runs it a few times a year when bills spike or new models launch. Measuring Daily Active Users (DAU) would optimize for vanity clicks, whereas weekly qualified calls booked ties directly to Meterline's committed-capacity revenue.

## 3 Input Metrics
1. **Visitor → report completion rate:** Measures whether the landing page and Plain-English intake get pay-per-token teams through a full calculation.
2. **Report → email capture rate:** Measures whether the breakdown and trust panel are compelling enough for users to share their work email.
3. **Share-link visits per report (`/r/[id]`):** Measures the organic growth loop when engineers paste report links and `1200×630` Open Graph cards into team Slack channels.

## What to Instrument First
Before adding third-party analytics, log four lightweight events in Supabase:
- `report_created` (including `savings_band`: `<$50`, `$50–$1k`, `>$1k`)
- `email_captured`
- `call_clicked` (clicks on the `>$1,000/mo` **Talk to Meterline** CTA)
- `share_link_visited` (visits to `/r/[id]`)

## The Number That Would Change Direction
After **`200` completed reports**, if fewer than **`5%`** show `$1,000+/month` in savings—or if `report → call` conversion is below **`1%`**—we would revisit either our target user acquisition channels (shifting away from hobbyist/flat-subscription builders) or our pricing levers.
