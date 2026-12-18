# Customer Conversations

*Assumption: All three interviews were conducted over asynchronous text chat (LinkedIn and WhatsApp), as participants preferred text over live calls. Each participant received the same initial outreach message and was asked the same five core questions one by one (model & use case, monthly bill, trying cheaper models, trust in a savings calculator, and awareness of caching/batch pricing).*

---

## Conversation 1 — P. G. K.

- **Initials:** P. G. K.
- **Role:** not provided
- **Company stage:** not provided
- **Pays for API usage?:** No paid APIs currently; uses Gemini with Google subscription and OpenCode free models (previously tried ChatGPT API via OpenRouter at `$30/m` for his website).
- **Approximate monthly LLM spend:** `$0/month` currently (`"it's completely free for me"`); previously `"$30/m"` on OpenRouter.
- **Format:** LinkedIn text chat, ~39 minutes (Dec 15, 2026, 7:10 PM – 7:49 PM IST)

### Direct Quotes
- `"I do use API keys sometimes to build things using AI. I simply handover my key to AI and it does the rest of the things"`
- `"I basically try to Automate my daily work like doing Content Research and Content Creation For that I use Antigravity Hydrogen Model these days and when the limit is over I switch to Opencode for mode Free Models like Deepseek V4 Flash and MiMo 4"`
- `"I use the Gemini with Google Subscription and OpenCode is Free so it's completely free for me"`
- `"I tried ChatGPT API using Openrouter once for my Website back then it use to cost $30/m"`

### Most Surprising Thing They Said
Even as someone who previously spent `$30/m` on OpenRouter ChatGPT API and automates daily content research and creation, he had no awareness of prompt caching or batch pricing, and now avoids variable API bills completely by switching between free-tier model limits.

### What it changed in my product:
Added a note under the workload form clarifying that TokenTrim is for pay-per-token API usage—if you only use a flat subscription or free models, your bill won't change (`src/app/page.tsx`).

---

## Conversation 2 — V. K.

- **Initials:** V. K.
- **Role:** not provided
- **Company stage:** not provided
- **Pays for API usage?:** No paid APIs; uses free APIs from Grok and Gemini alongside a Claude Pro subscription.
- **Approximate monthly LLM spend:** `"2k per month"` (currency/unit not stated) and `"$20/month"` for Claude Pro; `$0` on paid APIs.
- **Format:** WhatsApp text chat, ~80 minutes (Dec 15, 2026, 19:14 – 20:34 IST)

### Direct Quotes
- `"I've Claude pro n I use free APIs from Grok n Gemini No paid APIs"`
- `"For Claude it's 2k per month"` (currency/unit not stated)
- `"I have used the same plan since the beginning But I do change the models according to the work I do But it still the same price $20/month"`
- `"Depends on the tool or the app But I mostly don't use APIs So the price is fixed Doesn't matter"`
- `"Yeah I've a little idea regarding them They are used to reduce the consumption and cost while using APIs"`

### Most Surprising Thing They Said
Because he pays a fixed subscription (`"2k per month"` / `"$20/month"`) for Claude Pro and uses free-tier APIs from Grok and Gemini, a token-optimization tool does not change his bill (`"So the price is fixed Doesn't matter"`). This reinforced that TokenTrim must target users with variable, pay-per-token API spend.

### What it changed in my product:
Added a note under the workload form clarifying that TokenTrim is for pay-per-token API usage, not flat `$20/month` subscriptions or free models (`src/app/page.tsx`).

---

## Conversation 3 — A.

- **Initials:** A.
- **Role:** not provided (builds n8n workflows)
- **Company stage:** not provided
- **Pays for API usage?:** Uses `gemini 2.5 flash lite` for `n8n` workflows and free models by Grok; wrote `"Monthly 20 dlr"`.
- **Approximate monthly LLM spend:** `"Monthly 20 dlr"` (`"dlr"` written by respondent)
- **Format:** WhatsApp text chat, ~46 minutes (Dec 17, 2026, 14:35 – 15:21 IST)

### Direct Quotes
- `"I use gemini 2.5 flash lite for n8n wrkflow"`
- `"Monthly 20 dlr"` (`"dlr"` written by respondent)
- `"Sasta model I've used was free models by grok"` (original Hinglish; English: Cheaper model I've used was free models by Grok)
- `"Woh tool kitna accurate hai uske basis par trust krunga"` (original Hinglish; English: I will trust the tool based on how accurate it is)
- `"Batch pricing pe utna idea nhi hai"` (original Hinglish; English: I don't have much idea about batch pricing)

### Most Surprising Thing They Said
Even while running `gemini 2.5 flash lite` inside `n8n` automation workflows—which are often asynchronous and ideal for 24-hour batch discounts—he was unfamiliar with batch pricing (`"Batch pricing pe utna idea nhi hai"`). He also emphasized that he would only trust a savings calculator if its numbers are demonstrably accurate.

### What it changed in my product:
Added a collapsible "How we calculate this" trust panel on both the main results view and `/r/[id]` listing the pricing source URLs and last-checked dates (`src/components/ResultsView.tsx`), and added plain-English helper text under the `Cached %` and `Batch %` inputs (`src/app/page.tsx`).
