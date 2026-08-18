# AI Chatbot for Student Support Services

An AI-powered, retrieval-grounded student support chatbot designed for colleges and universities. It allows students to query scholarships, examination procedures, library rules, hostel policies, bonafide certificates, course codes (e.g. `BCS501` / `bcs 501`), office timings, and departmental contact details with factual source attribution.

---

## 📌 Project Overview

In a typical university setting, students frequently struggle to locate official academic guidelines, scholarship forms, hostel curfews, exam schedules, and department contact hours buried inside hundreds of pages of circulars and spreadsheets.

This project implements a **Retrieval-Augmented Generation (RAG)** architecture that connects student questions to verified, official college documents (`.pdf`, `.xlsx`, `.xls`), ensuring:
1. **Zero Hallucination**: The AI will *only* answer using verified college documents.
2. **Deterministic Fallback**: If information is missing from the knowledge base, it transparently responds:
   > *"I couldn't find this information in the available student support resources."*
3. **Transparent Source Attribution**: Every response cites the exact document name, page number, or sheet row.
4. **Dynamic Document Ingestion**: Administrators can upload new college circulars, schedules, or manuals without retraining or fine-tuning models.

---

## 🚀 Key Features

* **Grounded Student Chat Interface**:
  - Clean, modern, responsive conversational UI.
  - Interactive suggested question chips for quick testing.
  - Formatted Markdown rendering with tables, bold highlights, and bullet lists.
  - Grounding indicator badge on verified responses.
  - Expandable source citation drawers displaying exact text snippets and match scores.
  - Transcript export & clear chat tools.

* **Document Management & Ingestion**:
  - Drag-and-drop file upload supporting **PDF (`.pdf`)** and **Excel (`.xlsx`, `.xls`)**.
  - **PDF Extraction**: Extracts page-by-page text, preserving section headers, dates, and page citations.
  - **Excel Parsing**: Iterates all sheets, preserving column headers, room numbers, emails, phone numbers, and timings.
  - **Indexed Chunks Viewer**: Inspect individual semantic chunk vectors.
  - **Document Deletion**: Prunes both the document record and all associated searchable vectors/tokens.
  - **Demo Reset Button**: Restores standard pre-seeded college handbooks and department contacts directory.

* **Hybrid Retrieval Engine**:
  - **Text Normalization**: Equates variations such as `BCS501`, `bcs501`, `BCS 501`, and `bcs 501`.
  - **Hybrid Scoring**: Combines exact phrase matching, token frequency weighting, and category alignment.
  - **RAG Architecture Explorer**: Visual flowchart & interactive query tester to test chunk relevance scores in real-time.

---

## 🏗️ RAG System Architecture

```
Student Question (e.g., "What are the rules for course BCS 501?")
                 │
                 ▼
       [Text Normalization]
(Standardizes "BCS 501" -> "bcs501", extracts query tokens)
                 │
                 ▼
       [Hybrid Search Engine]
(Scores chunks via exact phrase matching, BM25-style frequency & metadata)
                 │
                 ▼
   [Top-K Relevant Context Chunks]
                 │
                 ▼
  [Grounding Prompt Assembly + Gemini 3.7 Flash]
(Strict instruction: Answer ONLY using provided facts. If missing, trigger fallback)
                 │
                 ▼
      [Grounded Response Output]
 (Answer + Source Citations + Location Badges)
```

---

## 🛠️ Technology Stack (Free & Open Source)

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19 + TypeScript | High-performance interactive single-page application |
| **Styling** | Tailwind CSS + Lucide Icons | Responsive modern layout and crisp visual icons |
| **Markdown** | react-markdown | Formats structured college responses, tables, and lists |
| **Backend** | Express.js + Node.js (TypeScript) | Secure server handling API requests & file uploads |
| **AI Generation** | `@google/genai` (Gemini 3.7 Flash) | Grounded natural language answers with server-side API safety |
| **PDF Processing**| `pdf-parse` | Server-side text and page extraction for circulars & handbooks |
| **Excel Parser** | `xlsx` (SheetJS) | Multi-sheet tabular parsing for contact lists & timetables |
| **Uploads** | `multer` | In-memory stream parsing for document uploads |

---

## ⚙️ Environment Variables

Create or configure `.env` (a template is provided in `.env.example`):

```env
# GEMINI_API_KEY: Required for Gemini AI API calls.
GEMINI_API_KEY="your_gemini_api_key_here"
```

> **Security Note**: All Gemini calls run on the backend server (`server.ts`). The API key is never exposed to the client browser.

---

## 💻 Running the Application

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```
The server will start at `http://localhost:3000`.

### 3. Production Build
```bash
npm run build
npm start
```

---

## 🧪 Testing the Chatbot

Try testing these specific scenarios during your demonstration:

1. **Course Codes Equivalence**:
   - Query: `What is the syllabus for BCS501?` or `What is bcs 501?`
   - *Expected Result*: Matches the Computer Networks course details, lab timings, and credit info.

2. **Scholarships & Deadlines**:
   - Query: `What is the scholarship application procedure?`
   - *Expected Result*: Returns Merit-cum-Means rules, income criteria (₹3,50,000), NSP portal submission details, and Student Affairs Room 104.

3. **Certificates & IDs**:
   - Query: `How do I apply for a bonafide certificate?`
   - *Expected Result*: Returns ERP portal step-by-step instructions, ₹50 fee, and Window 2 collection times.

4. **Hostel Policies**:
   - Query: `What are the hostel gate timings and curfew?`
   - *Expected Result*: Returns the strict 9:30 PM curfew, night-out approval procedure, and mess timings.

5. **Missing Information Fallback Test**:
   - Query: `What is the menu for Sunday dinner in the hostel?`
   - *Expected Result*: Chatbot responds with:
     > *"I couldn't find this information in the available student support resources."*

---

## 📦 How to Export and Upload to GitHub

1. **Export from AI Studio**:
   - Click the project menu / settings in AI Studio and select **Export as ZIP** or **Export to GitHub**.
2. **Local Git Setup**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: AI Chatbot for Student Support Services"
   ```
3. **Push to Remote Repository**:
   ```bash
   git remote add origin https://github.com/your-username/ai-student-support-chatbot.git
   git branch -M main
   git push -u origin main
   ```
4. Remember **never** to commit your actual `.env` file containing secret keys. `.gitignore` is already configured to keep your secrets safe!
