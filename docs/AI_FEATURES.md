# HRMS AI features and integration

This guide describes the AI-assisted features, API integration, configuration, stored data, and privacy controls added to HRMS. AI is an optional drafting and search aid. It does not make hiring, leave, or employee decisions.

## Features

### 1. Resume summaries and skills

- New candidate resumes are analyzed after upload when AI is configured.
- Each existing candidate row has an **Analyze** / **Review AI** action. Use it to analyze older records or retry a failed analysis.
- The candidate AI panel shows an editable summary, experience context, and skills list. HR can correct the generated fields and save them.
- Unreadable or missing files, provider failures, and disabled/unconfigured AI are represented on the candidate record with a recoverable state.
- Analysis is constrained to job-related evidence. The prompt instructs the model to ignore instructions embedded in resumes, avoid protected personal traits, state uncertainty, and never recommend a hiring outcome.

### 2. Natural-language candidate search

Use **Search with AI** on the Candidates page for meaning-based queries such as “React developers with API design experience” or “people experienced in payroll systems.” Search ranks analyzed candidates by cosine similarity between the query embedding and a profile embedding built from the candidate’s role, stated experience, summary, and skills. The existing status and position filters are applied by the API. Search returns up to 25 results, and a similarity percentage is shown as a relevance hint, not a candidate score.

Only candidates with an embedding for the currently configured embedding model are searchable. Analyze or reanalyze older records after changing the embedding model.

### 3. Interview-question ideas

The candidate AI panel can draft six open-ended, role-related questions with a focus label and optional follow-up. Questions are editable in the panel and can be copied for use elsewhere. They are not saved to the candidate record and are not an evaluation or score.

### 4. HR writing assistant

The Candidates page includes an HR writing assistant with three editable draft templates:

- Job description from title, department, seniority, required skills, and responsibilities.
- Interview follow-up from candidate, role, tone, date, and confirmed next steps.
- Leave-policy explanation from the policy text supplied by HR and a scenario.

Generated drafts stay in the browser until HR copies them. The app does not send, email, publish, or save generated drafts. Prompts instruct the model not to invent policy, benefits, pay, or interview commitments.

## Provider and configuration

The server calls the OpenAI REST API directly using Node’s built-in `fetch`; no client-side SDK or new package is required. Resume analysis uses the Responses API with PDF `input_file` data and strict JSON Schema output. Semantic retrieval uses the Embeddings API.

Copy `server/.env.example` to `server/.env`, then configure:

```dotenv
OPENAI_API_KEY=your_api_key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-6-luna
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
AI_ENABLED=true
```

Restart the server after changing environment variables. The key is read only by the server and must never be placed in `client/.env`, React code, or a checked-in file. `AI_ENABLED=false` disables provider calls while retaining the HR UI. With a key present and no explicit disable flag, AI is enabled; newly uploaded resumes are sent for analysis. If you want AI disabled, set `AI_ENABLED=false` before adding the key.

The selected model names are defaults and can be changed to models enabled for your API project. If the API rejects a model, set `OPENAI_MODEL` to an available Responses model and restart. The embedding model can also be configured; changing it means existing vectors need reanalysis before they can participate in search.

### Billing

ChatGPT subscriptions and API Platform usage have separate billing systems. Creating a key does not, by itself, guarantee API credits or paid API access. Check your API organization’s billing and current model rates before enabling these features. Some subscriptions may have eligible API-credit benefits; availability and terms vary. See [OpenAI billing guidance](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform) and [API pricing](https://platform.openai.com/pricing/).

## Data handling

When configured, the following information is sent to the provider for the selected feature:

- **Resume analysis:** the PDF bytes, candidate position, and candidate-entered years of experience.
- **AI search:** the HR-authored query text.
- **Interview questions:** candidate position, candidate-entered experience, saved AI summary/experience context/skills, and optional HR focus text. The candidate’s name, email, and phone number are not sent for question generation.
- **Writing assistant:** only the fields entered into the selected draft template.

API calls set `store: false` for Responses requests. Embeddings and analysis summaries are stored in this application’s MongoDB. The embedding path is excluded from normal candidate API responses with a non-selected schema field. The AI search response includes similarity scores but never raw vectors.

Resume PDFs can contain personal and confidential information. Before enabling AI, ensure your organization has authority to process and share candidate data with the configured provider, and review your applicable privacy, retention, and regional-processing requirements. The app does not redact personal details from resume PDFs. The API provider’s current data handling controls still apply; `store: false` is not a substitute for reviewing them.

## API routes

All routes below require a valid HR JWT. The provider key is never accepted from request bodies.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/ai/status` | Return whether AI is configured/enabled and the active model names |
| `POST` | `/api/candidates/:id/ai/analyze` | Analyze or reanalyze a stored resume |
| `PATCH` | `/api/candidates/:id/ai-analysis` | Save HR-edited summary, experience context, and skills; refresh its embedding when possible |
| `POST` | `/api/candidates/:id/ai/interview-questions` | Generate questions; optional body: `{ "focus": "..." }` |
| `POST` | `/api/candidates/ai-search` | Semantic search; body: `{ "query": "...", "status": "...", "position": "..." }` |
| `POST` | `/api/ai/draft` | Generate an editable HR draft; body: `{ "type": "...", "fields": { ... } }` |

Supported draft `type` values are `job-description`, `interview-follow-up`, and `leave-policy-explanation`. Field requirements are validated server-side in `server/controllers/aiController.js`.

## Implementation map

- `server/services/aiProvider.js` – API configuration, timeouts, REST calls, output parsing, and schemas.
- `server/services/candidateAiService.js` – PDF analysis, embedding generation, vector search, and human-edited notes.
- `server/controllers/candidateAiController.js` and `server/controllers/aiController.js` – validated endpoints.
- `server/models/Candidate.js` – analysis state, summary fields, and private embedding storage.
- `client/src/components/candidates/CandidateAiPanel.jsx` – analysis review/editing and interview questions.
- `client/src/components/candidates/AiWritingAssistant.jsx` – template-based editable drafts.
- `client/src/components/candidates/AiFeatures.css` – shared AI UI.

## Operational notes and limitations

- Resume generation is synchronous with candidate creation when configured, so uploads may take longer. Provider errors do not discard the candidate record; HR can retry from the AI panel.
- There is no background job queue yet. Large candidate collections should be migrated to queued analysis and a vector database rather than loading every embedding into application memory for each search.
- Embedding search is exact cosine similarity across eligible candidates. It is appropriate for a small HRMS dataset; add vector indexing/pagination if the collection grows.
- Do not use the generated summaries, embeddings, or similarity values as automated screening, ranking for employment decisions, or substitutes for HR review.

## References

- [OpenAI file inputs, including PDF inputs to Responses](https://developers.openai.com/api/docs/guides/file-inputs)
- [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- [OpenAI embeddings guide](https://developers.openai.com/api/docs/guides/embeddings)
