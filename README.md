# HRMS

A MERN application for HR teams to manage candidates, employee records, daily attendance, and leave requests.

## Requirements

- Node.js 20 or newer
- MongoDB

## Local setup

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a strong, random `JWT_SECRET`.
2. Copy `client/.env.example` to `client/.env` if the API is not at its local default.
3. Install dependencies and start the API:

   ```powershell
   cd server
   npm install
   npm run dev
   ```

4. In a second terminal, start the client:

   ```powershell
   cd client
   npm install
   npm start
   ```

The client runs at `http://localhost:3000`; the API runs at `http://localhost:5000`.

## First account and access

Registration creates the initial HR administrator only while the database has no users. After that, public registration is closed. An authenticated HR administrator can provision additional HR accounts through `POST /api/auth/users` with `{ "name", "email", "password" }`. All management API routes require a valid JWT with the `HR` role.

## Configuration

| Variable | Location | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Server | MongoDB connection string |
| `JWT_SECRET` | Server | Secret for signing access tokens |
| `TOKEN_EXPIRES_IN` | Server | JWT lifetime; defaults to `2h` |
| `PORT` | Server | API port; defaults to `5000` |
| `CLIENT_ORIGIN` | Server | Comma-separated allowed client origins |
| `BUSINESS_TIME_ZONE` | Server | Business date zone; defaults to `Asia/Kolkata` |
| `REACT_APP_API_BASE_URL` | Client | API base URL, including `/api` |
| `REACT_APP_BUSINESS_TIME_ZONE` | Client | Business date zone for attendance display |
| `OPENAI_API_KEY` | Server | Enables AI features when set; keep it out of client configuration |
| `OPENAI_MODEL` | Server | Responses model; defaults to `gpt-6-luna` |
| `OPENAI_EMBEDDING_MODEL` | Server | Embedding model; defaults to `text-embedding-3-small` |
| `OPENAI_BASE_URL` | Server | OpenAI API base URL |
| `AI_ENABLED` | Server | Set `false` to disable AI even when a key exists |

## Features

- Candidate records, hiring status, search, filters, and PDF resume upload/download
- Employee directory and attendance tracking
- Leave requests with optional PDF support, HR approval, and calendar display
- JWT authentication, protected API routes, and two-hour client session timeout
- Optional AI resume summaries, semantic candidate search, interview-question ideas, and editable HR drafts

PDF uploads are limited to 5 MB and stored under `server/uploads`. Use persistent, access-controlled storage and backups in production. The repository already contains three tracked PDFs in this directory; review whether they contain personal data and remove them from Git history if they should not be retained.

See [docs/AI_FEATURES.md](docs/AI_FEATURES.md) for the complete AI guide, data flows, setup, privacy notes, and API details. Adding an API key enables AI automatically unless `AI_ENABLED=false`; API usage requires API Platform access and billing or credits separate from ordinary ChatGPT usage.

## Project layout

- `client/` – React application
- `server/controllers/` – request handlers and business rules
- `server/models/` – Mongoose schemas
- `server/routes/` – API routing
- `server/middleware/` – authentication and upload handling
