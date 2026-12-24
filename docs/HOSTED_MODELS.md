# Hosted language models: cost and limits

Prices read on the providers' own pages on 24 Dec 2026, in US dollars for a million tokens. **Nothing was signed up for, paid or connected.**

| Model | In | Out | 1,000 answers* | Remarks |
|---|---|---|---|---|
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/overview) | $0.10 | $0.50 | about $0.50 | price for prompts up to 100,000 tokens |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | $0.10 | $0.50 | about $0.50 | |
| [Gemini 3.5 Flash-Lite, paid](https://ai.google.dev/gemini-api/docs/pricing) | $0.30 | $2.50 | about $2.10 | |
| Gemini 3.5 Flash-Lite, free | 0 | 0 | 0 | Google may use the texts to improve its products, so it does not suit students' words |
| [Groq, gpt-oss-120b, free](https://console.groq.com/docs/rate-limits) | 0 | 0 | 0 | 100 requests a day for the whole site |

\* An estimate: 2,000 tokens in and 600 out for each answer, thinking included. Not measured. With Phi's largest allowed question and answer (12,000 and 1,500) one answer of the first two costs about $0.002.

**Suggestion:** Claude Haiku 5.5 or GPT-6 Luna, with a prepaid few dollars and no automatic top-up. Which one writes better Bengali has not been tested.

## Before switching one on

- reakha's yes, an account and a key. The key goes only into the server's settings.
- On Vercel each server counts by itself, so Phi's daily budget is not exact there (`PHI_ACCEPT_PER_SERVER_LIMITS`). A spending limit at the provider is the real stop.
- The privacy page already says that a question is sent to the provider named on the screen.
- A short test in Bengali and English first. The classifier and all rules stay, and work without it.
