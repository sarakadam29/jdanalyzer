# JD Analyzer Project Overview

## 1. Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript + React
- **Styling**: Tailwind CSS (via `tailwindcss` and `@tailwindcss/postcss`)
- **PDF parsing**: `pdfjs-dist`
- **AI integration**: Google Gemini REST API
- **Local data**: `src/lib/course.json` for course recommendations
- **Linting**: ESLint

## 2. Project Structure

```
jdanalyzer/
├── app/
│   ├── api/
│   │   ├── analyze-jd/route.ts
│   │   └── parse-pdf/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analyze-jd/route.ts
│   │   │   └── parse-pdf/route.ts
│   └── lib/
│       └── course.json
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── eslint.config.mjs
└── README.md
```

### Notes on structure

- `app/page.tsx` is the client page where the user uploads a JD PDF and triggers analysis.
- `app/api/parse-pdf/route.ts` is the server route that extracts text from the uploaded PDF.
- `app/api/analyze-jd/route.ts` is the server route that sends the extracted JD text to Gemini and returns structured JSON plus course recommendations.
- `src/lib/course.json` contains static course recommendation data keyed to skills.

## 3. User Flow

1. **Upload PDF**
   - The user selects a `.pdf` file on the home page.
2. **Parse PDF**
   - `app/page.tsx` sends the file to `/api/parse-pdf`.
   - The API route uses `pdfjs-dist` to read pages and extract text.
3. **Analyze JD**
   - The extracted text is sent to `/api/analyze-jd`.
   - That route builds a Gemini prompt and calls the Gemini REST API.
4. **Format response**
   - The API parses Gemini output into JSON.
   - Required skills are matched against `course.json`.
5. **Render results**
   - The page displays:
     - job title
     - experience level
     - required skills
     - responsibilities
     - nice-to-have skills
     - course recommendations

## 4. Key Files and Responsibilities

- `app/page.tsx`
  - Client-side React component
  - Handles file selection
  - Calls `/api/parse-pdf` and `/api/analyze-jd`
  - Displays results and errors

- `app/api/parse-pdf/route.ts`
  - Accepts multipart form upload
  - Loads PDF using `pdfjs-dist`
  - Extracts page text and returns it as `{ text }`

- `app/api/analyze-jd/route.ts`
  - Reads parsed JD text from request body
  - Builds a Gemini prompt for structured analysis
  - Calls Gemini REST API
  - Parses Gemini response into JSON
  - Matches skills to `course.json`
  - Returns final analysis object

- `src/lib/course.json`
  - Static recommendations database
  - Used to map skills like `React`, `Node.js`, `Docker` to course links

## 5. Problems You Faced

### 5.1 Gemini API integration issues

- The initial integration used invalid Gemini request fields and endpoint paths.
- `generate` was wrong for the current Gemini REST model, it must use `:generateContent`.
- The request body needed `contents` and `generationConfig`, not old `prompt`, `temperature`, `maxOutputTokens` top-level fields.
- Some older Gemini model names or SDK usage were invalid for the current account.
- Parsing the returned text failed when Gemini returned markdown or extra `````json`` blocks.

### 5.2 Duplicate route files

- There are duplicate API route files in both `app/api/...` and `src/app/api/...`.
- This causes confusion about which file is active in production / dev.
- The working route is the one under `app/api` for the current Next.js app.

### 5.3 PDF parsing and worker setup

- `pdfjs-dist` requires a worker script to be loaded correctly in server-side code.
- The route sets `GlobalWorkerOptions.workerSrc` with a file URL pointing to `pdf.worker.mjs`.
- Without that, PDF text extraction can fail or throw runtime errors.

### 5.4 JSON parsing & response formatting

- Gemini sometimes returns content wrapped in markdown fences or not as raw JSON.
- The code strips `````json`` and fences, then attempts `JSON.parse`.
- If Gemini output is malformed, the route returns a clear `Gemini returned invalid JSON` error.

### 5.5 Environment and API key handling

- The Gemini API key must be set in `.env.local` as `GEMINI_API_KEY`.
- If the key is missing, the analyze route throws an explicit error.

## 6. Current Status

- The app builds successfully with `npm run build`.
- The `/api/parse-pdf` route extracts PDF text.
- The `/api/analyze-jd` route now uses the valid Gemini REST payload.
- The UI uploads PDF, analyzes JD, and renders results.

## 7. Suggestions for future improvement

- Clean up or remove the duplicate `src/app/api` route files once the active route is confirmed.
- Add stronger JSON validation for the Gemini response shape.
- Add user-friendly UI loading/error states for network/API failures.
- Expand course matching logic to handle skill synonyms and partial matches more reliably.
- Add E2E tests for the file upload and API flow.
- Store parsed course recommendations in a backend DB if you want dynamic updates later.

## 8. How to run the project

1. Install dependencies:
   ```bash
   npm install
   ```
2. Add the Gemini API key to `.env.local`:
   ```env
   GEMINI_API_KEY=your_key_here
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open the app at `http://localhost:3000`

## 9. Notes

- The project is designed as a PDF JD analyzer + course recommender.
- The main logic lives in server routes, while the page acts as the uploader and display layer.
- The biggest challenge was making the Gemini REST integration compatible with the current API format.
