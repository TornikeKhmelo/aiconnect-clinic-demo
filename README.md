# Lumen Family Clinic: an AI Connect demo

A clinic website whose assistant answers from the site's own pages and books appointments, running on **each visitor's own AI account** through [AI Connect](https://github.com/tensorpass/aiconnect). The site has no backend, holds no AI API key and pays nothing per answer.

Lumen Family Clinic is fictional. Prices, insurers, phone numbers and bookings are demo data.

## What it shows

- **RAG over the site's pages.** The pages are cut into passages under their headings and ranked with BM25 in the browser (`src/search.ts`). The visitor's model calls `search_site`, answers from the passages and links the page it used.
- **Tools in the browser.** `src/tools.ts` is an AI Connect `ToolSource` with five tools: `search_site`, `read_page`, `find_doctors`, `list_free_slots` and `book_appointment`. The four reading tools carry `readOnlyHint`.
- **Tool approval.** Approval runs in `auto` mode, and `book_appointment` always shows a confirmation card with the doctor, time, patient and price (`approvalDetails`) before it runs.
- **Guards.** The chat is scoped to the clinic, may only give the clinic's own email, and stops on internal names.
- **Safety in the prompt.** The assistant does not diagnose and sends emergencies to 112 first.
- **Free answers.** With a TensorPass site key, visitors without AI Wallet get 3 free answers, so anyone can try it without installing anything.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: add your TensorPass site key
npm run dev                  # http://localhost:5173
npm test                     # tool and search tests
npm run build                # typecheck + production build in dist/
```

To chat, either set the site key (3 free answers) or install [AI Wallet](https://tensorpass.app/wallet) and connect an AI account.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, import the repository. The Vite preset is detected automatically.
3. Add the environment variable `VITE_TENSORPASS_SITE_KEY` with your site key.
4. Deploy. `vercel.json` sends every path to `index.html`, so links like `/prices` in the assistant's answers work.

The site key is public: it only names your site on TensorPass's sign-in page and works on your domain and `localhost`. Create one at https://plan.tensorpass.app after signing in.

## Next step

Serve the same tools from an MCP server (`/api/mcp`) instead of the browser, and check each booking with a one-time approval token on the server, as AI Connect's tool approval guide describes.
