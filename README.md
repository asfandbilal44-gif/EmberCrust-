# EmberCrust Kitchen

Full-stack food ordering, live kitchen tracking, and admin management application built with React, Vite, Tailwind CSS, Express, and Node SQLite.

## Run Locally in VS Code & Browser

1. Extract or open this project folder in **VS Code**.
2. Make sure **Node.js v22+** is installed (`node -v`).
3. Copy `.env.example` to `.env` if you want to customize environment variables (optional for local use):
   - `ADMIN_PASSCODE` — Optional preset passcode for Kitchen Admin (if omitted, you can claim one on first visit in the UI).
4. Install dependencies and start the full-stack server:
   ```bash
   npm install
   npm run dev
   ```
5. Open **`http://localhost:3000`** in your browser.

## Build & Production Start

```bash
npm run build
npm start
```

## GitHub & Deployment Notes

- Push the repository to GitHub (`.gitignore` excludes `node_modules`, `dist`, and local `.db` files).
- **Important for Vercel vs Full-Stack Hosts:** Because this app uses an embedded SQLite file (`data/embercrust.db` locally or `/tmp/embercrust-data/embercrust.db` on Vercel), deployments on **Render**, **Railway**, **Fly.io**, or **Google Cloud Run** keep persistent disk storage cleanly. On Vercel serverless, `/tmp` storage resets between cold starts unless connected to an external database (e.g., Turso or PostgreSQL).
