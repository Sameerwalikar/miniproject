# D-Crypt — Privacy Gateway & Data Redaction Platform

> **Choose what stays before you share.**  
> D-Crypt is an intelligent privacy and data-redaction gateway built with **Next.js 14**, **FastAPI**, and **TailwindCSS**. It detects sensitive information, credentials, and PII across free-form text prompts and tabular datasets, empowering users to review, mask, hash, or drop sensitive elements before sending them to external LLMs or third parties.

---

## 📑 Table of Contents
1. [Architecture Overview](#-architecture-overview)
2. [Key Features](#-key-features)
   - [1. Secure Prompt (Text & LLM Gateway)](#1-secure-prompt-text--llm-gateway)
   - [2. Secure Dataset (CSV / Excel Redaction)](#2-secure-dataset-csv--excel-redaction)
   - [3. Dashboard & Activity Analytics](#3-dashboard--activity-analytics)
3. [Detection Pipeline & Supported Categories](#-detection-pipeline--supported-categories)
4. [Tech Stack](#-tech-stack)
5. [Project Layout](#-project-layout)
6. [Getting Started](#-getting-started)
   - [Backend Setup](#backend-setup)
   - [Frontend Setup](#frontend-setup)
7. [API Reference](#-api-reference)
8. [Testing & Verification](#-testing--verification)

---

## 🏛 Architecture Overview

```mermaid
flowchart TD
    subgraph Client["Frontend (Next.js 14 / TypeScript)"]
        UI["Modern Cosmic Dashboard"]
        SP_UI["Secure Prompt Interface"]
        SD_UI["Secure Dataset Interface"]
        OV_UI["Analytics & Overview"]
    end

    subgraph Gateway["Backend Privacy Gateway (FastAPI)"]
        Router["FastAPI Application Router"]
        
        subgraph PromptEngine["Secure Prompt Engine"]
            L1["Layer 1: Deterministic Regex & Checksums\n(Verhoeff, Luhn, phonenumbers)"]
            L2["Layer 2: Context-Keyword Secret Heuristics"]
            L3["Layer 3: Named Entity Recognition / NLP"]
            L4["Layer 4: Span Deduplication & Tie-breaking"]
            Transform["Back-to-Front Transform Engine"]
            Store["In-Memory Session Cache (UUID4 / TTL)"]
        end

        subgraph DatasetEngine["Secure Dataset Engine"]
            ColExtract["Column Header Extraction"]
            StreamProcessor["Pandas Stream Redactor\n(Mask, Drop, SHA-256 Hash)"]
        end
    end

    subgraph LLM["External World / LLMs"]
        TargetAPI["OpenAI / Anthropic / Third Parties"]
    end

    UI --> SP_UI & SD_UI & OV_UI
    SP_UI -->|POST /api/v1/prompts/analyze| L1
    L1 --> L2 --> L3 --> L4 --> Store
    SP_UI -->|POST /api/v1/prompts/secure| Transform
    Store --> Transform
    Transform --> TargetAPI

    SD_UI -->|POST /upload| ColExtract
    SD_UI -->|POST /redact| StreamProcessor
    StreamProcessor -->|Clean CSV Download| Client
```

---

## 🚀 Key Features

### 1. Secure Prompt (Text & LLM Gateway)
Protects raw prompts, chat queries, and free text from leaking private credentials or personal data to external AI models.

#### Workflow Diagram:
```mermaid
sequenceDiagram
    autonumber
    actor User as User / Developer
    participant FE as Next.js Dashboard
    participant BE as FastAPI Gateway
    participant Store as Session Store

    User->>FE: Pastes raw text with sensitive tokens
    FE->>BE: POST /api/v1/prompts/analyze { prompt }
    Note over BE: Runs 4-Layer Detection Pipeline<br/>Calculates Risk Score (0-100)
    BE->>Store: Saves prompt & findings (session UUID)
    BE-->>FE: Returns { prompt_id, findings, risk_score_before }
    
    Note over FE: Renders Findings Review List<br/>- Suggested actions pre-filled<br/>- Checks localStorage defaults<br/>- Live credential warning on 'Keep'
    User->>FE: Adjusts decisions (Keep / Mask / Drop)
    
    User->>FE: Clicks "Secure this prompt"
    FE->>BE: POST /api/v1/prompts/secure { prompt_id, decisions }
    Note over BE: Back-to-front replacement<br/>Calculates risk_score_after
    BE-->>FE: Returns { secured_prompt, diff, scores, summary }
    
    Note over FE: Displays Monospace Secured Output,<br/>1-Click Copy, Before/After Scores,<br/>and Color-Coded Inline Diff
```

- **4-Step User Experience**:
  1. **Input**: Textarea with real-time character/word counts and non-blocking scanning state.
  2. **Review**: Granular item-by-item actions (`Keep`, `Mask`, `Drop`). Remembers category preferences via `localStorage`. Warns user on high-risk credentials if kept.
  3. **Secure**: Server validates session and executes back-to-front span replacement.
  4. **Audit & Diff**: Renders side-by-side or inline strike-through diff view, showing exact modified spans and characters removed metric.

---

### 2. Secure Dataset (CSV / Excel Redaction)
Enables bulk sanitization for large data exports, CSVs, and spreadsheets before sharing across organizations.

#### Workflow Diagram:
```mermaid
flowchart LR
    A["📄 Upload File\n(.csv or .xlsx)"] --> B["🔍 Extract Columns\n(Reads zero-row header)"]
    B --> C["⚙️ Select Operation\n(Column + Action: Mask/Hash/Drop)"]
    C --> D["⚡ Stream Transform\n(Pandas In-Memory Processor)"]
    D --> E["📥 Download Sanitized CSV\n(redacted_filename.csv)"]
```

- **Header Sniffing**: Inspects column headers instantly without loading full datasets into memory.
- **Transformations Supported**:
  - **Mask**: Replaces entire columns with user-defined mask values (e.g. `***` or `[CONFIDENTIAL]`).
  - **Hash**: Irreversible cryptographic hashing using `SHA-256`.
  - **Drop**: Drops sensitive columns completely.
- **Direct Download**: Streams generated files straight to the browser with correct `Content-Disposition` headers.

---

### 3. Dashboard & Activity Analytics
A central command center providing visibility over protected assets, reduction metrics, and system activity.

```mermaid
graph TD
    A[Dashboard Home] --> B[Overview KPI Cards]
    A --> C[Activity Charts]
    A --> D[Coverage & Risk Reduction]
    A --> E[Recent Activity Stream]

    B --> B1[Prompts Secured: 12]
    B --> B2[Datasets Protected: 5]
    B --> B3[Files Shared: 8]
```

- **Visual Aesthetics**: Clean cosmic dark mode theme with Space Grotesk headings, Inter body typography, and burgundy (`#800020`) accent highlights.

---

## 🛡 Detection Pipeline & Supported Categories

The Secure Prompt engine utilizes an industry-grade, deterministic **4-Layer Detection Architecture**:

```mermaid
flowchart TD
    Input["Raw Prompt Text"] --> L1["Layer 1: Deterministic Regex & Checksums"]
    L1 --> L2["Layer 2: Context-Keyword Secret Heuristics"]
    L2 --> L3["Layer 3: Named Entity Recognition / NLP"]
    L3 --> L4["Layer 4: Span Merging & Tie-Breaking"]
    L4 --> Output["Clean Non-Overlapping Findings Contract"]

    subgraph L1_Details["Layer 1 Detectors"]
        L1A["Email: RFC Pattern"]
        L1B["Phone: Google phonenumbers (IN + Intl)"]
        L1C["Aadhaar: Verhoeff Dihedral Checksum"]
        L1D["Credit Card: Luhn Algorithm Validation"]
        L1E["PAN: Tax Identification Regex"]
        L1F["API Keys: OpenAI, AWS, GitHub, Stripe"]
        L1G["IP Addresses: IPv4 Octets & IPv6"]
        L1H["JWT: Standard 3-segment base64"]
    end
```

| Category | Layer | Detection & Validation Logic | Confidence | Suggested Default |
| :--- | :---: | :--- | :---: | :---: |
| **API_KEY** | 1 | Vendor prefix regex: `sk-...`, `AKIA...`, `ghp_...`, `sk_live_...` | High | `mask` |
| **SECRET** | 2 | Context keywords: `password`, `secret`, `token`, `key`, `pin` near `=`, `:`, or `is` | High | `mask` |
| **AADHAAR** | 1 | `\d{4}\s?\d{4}\s?\d{4}` verified with strict **Verhoeff checksum** | High | `mask` |
| **CREDIT_CARD** | 1 | 13–19 digit sequences verified with **Luhn algorithm** | High | `mask` |
| **PAN** | 1 | Standard Indian PAN format: `[A-Z]{5}[0-9]{4}[A-Z]` | High | `mask` |
| **PHONE** | 1 | `phonenumbers` library parsing with strict grouping for Indian and Intl formats | High | `mask` |
| **EMAIL** | 1 | `[\w.+-]+@[\w-]+\.[\w.-]+` | High | `mask` |
| **IP_ADDRESS** | 1 | Valid octet IPv4 (`0–255` bounds) and standard IPv6 formats | High | `mask` |
| **JWT** | 1 | Encoded token pattern: `eyJ...` | High | `mask` |
| **PERSON / LOC / ORG / DATE** | 3 | NLP / NER layer with Presidio/spaCy integration and fallback extractors | Medium / Ambiguous | `keep` |

---

## 🛠 Tech Stack

### Frontend
- **Framework**: [Next.js 14](https://nextjs.org/) (App Router, React 18, Server & Client Components)
- **Styling**: [TailwindCSS](https://tailwindcss.com/) with CSS variables and custom cosmic theme
- **Animations**: [Motion](https://motion.dev/) (Framer Motion)
- **Icons**: [Lucide React](https://lucide.dev/)
- **UI Components**: Base UI primitives with custom accessible component wrappers

### Backend
- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (Python 3.11+)
- **Server**: [Uvicorn](https://www.uvicorn.org/) (Asynchronous ASGI)
- **Data Validation**: [Pydantic v2](https://docs.pydantic.dev/)
- **Data Processing**: [Pandas](https://pandas.pydata.org/) & [OpenPyXL](https://openpyxl.readthedocs.io/)
- **Detection Utilities**: Google [`phonenumbers`](https://github.com/daviddrysdale/python-phonenumbers)

---

## 📂 Project Layout

```text
miniproject/
├── README.md
├── d-crypt/
│   ├── backend/
│   │   ├── app/
│   │   │   ├── main.py                  # FastAPI app entry point & CORS
│   │   │   ├── config.py                # Environment & settings
│   │   │   ├── modules/
│   │   │   │   └── columExtraction.py   # Dataset column extraction
│   │   │   ├── prompts/
│   │   │   │   ├── detect.py            # 4-layer detection pipeline & scoring
│   │   │   │   └── storage.py           # In-memory prompt session store
│   │   │   └── routers/
│   │   │       └── prompts.py           # /api/v1/prompts endpoints
│   │   ├── tests/
│   │   │   ├── test_prompt_detection.py # Detection & checksum unit tests
│   │   │   ├── test_prompt_transform.py # Transform & offset unit tests
│   │   │   ├── test_api_integration.py  # Live API analyze test
│   │   │   └── test_end_to_end.py       # Full end-to-end integration test
│   │   ├── requirements.txt
│   │   └── pyproject.toml
│   │
│   └── frontend/
│       ├── src/
│       │   ├── app/
│       │   │   ├── dashboard/
│       │   │   │   ├── page.tsx          # Overview dashboard
│       │   │   │   ├── secure-prompt/    # Secure Prompt UI
│       │   │   │   └── secure-dataset/   # Secure Dataset UI
│       │   │   ├── globals.css
│       │   │   └── layout.tsx
│       │   ├── components/
│       │   │   ├── dashboard/            # Dashboard widgets & charts
│       │   │   └── ui/                   # Reusable UI component library
│       │   ├── lib/
│       │   │   └── api/prompts.ts        # Typed API client for prompts
│       │   └── types/
│       │       └── prompt.ts             # Shared TypeScript interfaces
│       ├── tailwind.config.ts
│       └── package.json
```

---

## 🚦 Getting Started

### Prerequisites
- **Node.js**: v18+ or v20+
- **Python**: v3.11+ (Python 3.11 or 3.12 recommended)
- **Package Managers**: `npm` and `pip`

---

### Backend Setup

1. Open a terminal and navigate to the backend directory:
   ```bash
   cd d-crypt/backend
   ```
2. Create and activate a virtual environment (optional but recommended):
   ```bash
   python -m venv venv
   # Windows:
   .\venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI development server:
   ```bash
   python -m uvicorn app.main:app --reload --port 8000
   ```
   The API will be available at `http://localhost:8000`. You can explore interactive Swagger docs at `http://localhost:8000/docs`.

---

### Frontend Setup

1. Open a second terminal and navigate to the frontend directory:
   ```bash
   cd d-crypt/frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Launch the Next.js development server:
   ```bash
   npm run dev
   ```
4. Access the web application at `http://localhost:3000`.

---

## 🔌 API Reference

### Secure Prompt Endpoints

#### 1. Analyze Prompt
- **Endpoint**: `POST /api/v1/prompts/analyze`
- **Request Body**:
  ```json
  {
    "prompt": "Admin key: sk-abcdefghijklmnopqrstuvwxyz123456 on server 192.168.1.1"
  }
  ```
- **Response**:
  ```json
  {
    "prompt_id": "b3e0c01d-5a8e-4a6c-9418-2029589d9e64",
    "original_prompt": "Admin key: sk-abcdefghijklmnopqrstuvwxyz123456 on server 192.168.1.1",
    "findings": [
      {
        "id": "f1",
        "category": "API_KEY",
        "text": "sk-abcdefghijklmnopqrstuvwxyz123456",
        "start": 11,
        "end": 46,
        "confidence": "high",
        "suggested_action": "mask"
      },
      {
        "id": "f2",
        "category": "IP_ADDRESS",
        "text": "192.168.1.1",
        "start": 57,
        "end": 68,
        "confidence": "high",
        "suggested_action": "mask"
      }
    ],
    "risk_score_before": 100
  }
  ```

#### 2. Secure & Transform Prompt
- **Endpoint**: `POST /api/v1/prompts/secure`
- **Request Body**:
  ```json
  {
    "prompt_id": "b3e0c01d-5a8e-4a6c-9418-2029589d9e64",
    "decisions": [
      { "finding_id": "f1", "action": "mask" },
      { "finding_id": "f2", "action": "drop" }
    ]
  }
  ```
- **Response**:
  ```json
  {
    "secured_prompt": "Admin key: [API_KEY] on server",
    "risk_score_before": 100,
    "risk_score_after": 0,
    "summary": { "masked": 1, "dropped": 1, "kept": 0 },
    "diff": {
      "original": "Admin key: sk-abcdefghijklmnopqrstuvwxyz123456 on server 192.168.1.1",
      "secured": "Admin key: [API_KEY] on server",
      "findings": [ ... ]
    }
  }
  ```

---

### Secure Dataset Endpoints

#### 1. Extract Headers
- **Endpoint**: `POST /upload`
- **Body**: `multipart/form-data` with `file: File (.csv, .xlsx)`
- **Response**:
  ```json
  {
    "status": "success",
    "filename": "users.csv",
    "columns": ["id", "full_name", "email", "ssn"]
  }
  ```

#### 2. Redact File
- **Endpoint**: `POST /redact`
- **Body**: `multipart/form-data`
  - `file`: CSV or Excel file
  - `column`: Column name to alter
  - `action`: `"mask"` | `"hash"` | `"drop"`
  - `mask_value`: Optional string replacement (for `"mask"`)
- **Response**: Streamed sanitized `.csv` file attachment.

---

## 🧪 Testing & Verification

The backend includes a comprehensive automated test suite verifying checksum validations, back-to-front offset replacement, and end-to-end gateway flows:

```bash
# Run detection unit tests (Verhoeff, Luhn, phonenumbers, IP vs Phone)
python -m tests.test_prompt_detection

# Run transform unit tests (Back-to-front offsets, 404, 422, drop cleanup)
python -m tests.test_prompt_transform

# Run end-to-end integration test
python -m tests.test_end_to_end
```

To typecheck and build the frontend:
```bash
cd d-crypt/frontend
npx tsc --noEmit
npm run build
```

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).

---

## ⚡ Quick Share (Ephemeral One-Time File Transfer)

### 1. Feature Overview

**Quick Share** is an ephemeral, peer-to-peer-style file transfer feature integrated into the D-Crypt dashboard. While **Secure Prompt** sanitizes conversational text and **Secure Dataset** redacts tabular records, organizations and developers frequently need to exchange sensitive standalone files (cryptographic keys, credentials, certificates, logs, and private documents) directly with a recipient without leaving traces on unencrypted email servers, messaging platforms, or persistent cloud drives.

Quick Share addresses this challenge by enforcing **strict time-bounded availability** and **one-time redemption**:
- **Time-Bounded Expiry**: Active transfer sessions strictly expire **5 minutes (300 seconds)** after creation.
- **Single-Use Delivery**: Once downloaded, the session is consumed and the temporary file is unlinked from the server filesystem immediately.
- **Zero Persistent Traces**: Files are held exclusively in a private, unindexed temporary directory and are never stored in a permanent database or public storage bucket.

---

### 2. Architecture & Data Flow

The Quick Share system coordinates the Next.js 14 frontend and the FastAPI backend through dedicated endpoints, in-memory session synchronization, and an authorized polling mechanism.

#### End-to-End Transfer Flow Diagram:

```mermaid
sequenceDiagram
    autonumber
    actor Sender as Sender (Next.js Client)
    participant Gateway as FastAPI Router (/api/quick-share)
    participant Store as Service & In-Memory Store
    participant FS as Private Temp Storage
    actor Receiver as Receiver (Next.js Client)

    Note over Sender: Selects file (max 25 MB)<br/>Clicks "Send file"
    Sender->>Gateway: POST /api/quick-share/upload (multipart/form-data: file)
    Gateway->>FS: Stream chunks to disk (qs_<random_hex>.tmp)
    Gateway->>Store: Create session (code: "004281", sender_token, 300s TTL)
    Gateway-->>Sender: 201 Created { code: "004281", expires_in_seconds: 300, sender_token }

    Note over Sender: Displays formatted code "004 281"<br/>Starts 5-min countdown & background status poll (2s)
    Sender-)Gateway: GET /api/quick-share/status/{sender_token} (Periodic Poll)
    Gateway-->>Sender: 200 OK { status: "ready", seconds_left: 298 }

    Sender-->>Receiver: Shares 6-digit code out-of-band

    Note over Receiver: Enters code into brutalist monospace input<br/>Clicks "Download file"
    Receiver->>Gateway: POST /api/quick-share/claim { code: "004281" }
    Gateway->>Store: Check rate limit, code existence, and expiration
    Store-->>Gateway: Session validated (State: READY)
    Gateway-->>Receiver: 200 OK { filename: "report.pdf", size_bytes: 1048576 }
    Note over Receiver: Displays file preview & "Download now" button

    Receiver->>Gateway: GET /api/quick-share/download/004281
    Gateway->>Store: Atomically reserve session (State: READY -> RESERVED)
    Store-->>Gateway: Reservation acquired (Blocks concurrent downloads)
    Gateway->>FS: Read binary file stream (64 KB chunks)
    Gateway-->>Receiver: 200 OK Binary Attachment (RFC 5987 / RFC 6266 Headers)
    Note over Receiver: Browser triggers native file download
    
    Gateway->>Store: mark_consumed("004281")
    Store->>FS: unlink() temporary file immediately
    Note over Store: Session state transitioned to CONSUMED

    Sender-)Gateway: GET /api/quick-share/status/{sender_token} (Next poll)
    Gateway-->>Sender: 200 OK { status: "consumed", seconds_left: 245 }
    Note over Sender: Immediately stops countdown & polling<br/>Renders "File shared successfully!" success screen

    opt Repeat Download or Claim Attempt
        Receiver->>Gateway: POST /claim or GET /download/004281
        Gateway-->>Receiver: 410 Gone { detail: "This file has already been downloaded." }
    end
```

---

### 3. Session Lifecycle & State Machine

Quick Share governs each transfer through an atomic state machine protected by per-session locking:

```mermaid
flowchart TD
    Upload(["1. File Upload (POST /upload)"]) --> Chunk["Stream Chunks to Disk\n(Enforce 25 MB Limit)"]
    Chunk --> Gen["Generate Cryptographic 6-Digit Code\n& 32-Byte Sender Token"]
    Gen --> Ready["State: READY\n(TTL: Exactly 300 Seconds)"]

    Ready -->|"GET /status/{sender_token}"| PollReady["Return Status: 'ready'\nwith Remaining Seconds"]
    PollReady --> Ready

    Ready -->|"POST /claim"| ClaimCheck{"Code Valid &\nUnexpired?"}
    ClaimCheck -->|Yes| Meta["Return Metadata: { filename, size_bytes }\n(Does NOT Reserve or Consume)"]
    ClaimCheck -->|No / Expired| Err404["Return 404 Not Found"]

    Ready -->|"GET /download/{code}\n(Acquires Atomic Lock)"| Reserve{"Is State == READY\n& Not Expired?"}
    Reserve -->|Yes| Reserved["State: RESERVED\n(Blocks Concurrent Receivers)"]
    Reserve -->|Concurrent Attempt| Err409["Return 409 Conflict\n(Currently Downloading)"]
    Reserve -->|Expired| ExpireAction["State: EXPIRED\n(Unlink File, Return 404)"]

    Reserved -->|"Delivery Complete"| Consumed["State: CONSUMED\n(Unlink File Immediately)"]
    Reserved -->|"Transmission Interrupted"| Failed["State: EXPIRED\n(Unlink File, Invalidate Session)"]

    Consumed -->|"GET /status/{sender_token}"| SenderSuccess["Sender Poll Detects 'consumed'\n-> Transitions to Success Screen"]
    Consumed -->|"Subsequent Claim or Download"| Err410["Return 410 Gone\n(One-Time Use Policy)"]

    Ready -->|"now >= expires_at\n(5-Minute Boundary)"| Expired["State: EXPIRED\n(Opportunistic & Background Cleanup)"]
```

---

### 4. Sender & Receiver Workflows

#### Sender Workflow (`/dashboard/quick-share/send`)
1. **File Selection**: The sender drags and drops or browses any file into the animated hand-drawn doodle dropzone.
2. **Chunked Upload**: Clicking **Send file** initiates an HTTP POST request streaming chunks to the server, verifying that the payload does not exceed the **25 MB limit** and is not empty.
3. **Session Credentials**: The server returns:
   - A **6-digit numeric transfer code** (e.g. `004281`) formatted with leading zeros preserved.
   - A private, unpredictable 32-byte **sender session token** (`sender_token`).
   - The verified expiry duration (`expires_in_seconds: 300`).
4. **Code Sharing & Countdown**: The frontend displays the code formatted into groups of three digits (`004 281`), offers a 1-click **Copy code** button (with 2-second visual confirmation), and starts a live 5-minute countdown timer.
5. **Real-Time Completion**: A decoupled background polling worker checks the transfer status every 2 seconds. When the receiver finishes downloading, the interface immediately cancels all timers and renders the dedicated success screen.

#### Receiver Workflow (`/dashboard/quick-share/receive`)
1. **Code Entry**: The receiver enters the 6-digit code into a custom brutalist monospace input (`TRANSFER CODE`) with automated numeric sanitization and glitch/pulse focus animations.
2. **Non-Consuming Verification (Claim)**: Clicking **Download file** (or pressing `Enter`) issues `POST /api/quick-share/claim`. The backend validates the code, checks rate limits, and confirms the session is active and unexpired. Safe metadata (`filename` and `size_bytes`) is displayed alongside a green verification badge.
3. **One-Time Download**: Clicking **Download now** sends `GET /api/quick-share/download/{code}`:
   - The backend atomically reserves the session.
   - The file is streamed as a binary attachment with `Content-Disposition` and strict `no-cache` headers.
   - Upon transmission completion, the temporary file is deleted from disk and the session transitions to `CONSUMED`.
   - The receiver sees a confirmation (`Downloaded ✓`) and the form resets after 3 seconds. Any subsequent attempt to reuse the code returns `410 Gone`.

---

### 5. Backend Implementation & Storage Architecture

#### Dedicated Architecture
- **API Router** ([`backend/app/routers/quick_share.py`](file:///d:/miniproject/d-crypt/backend/app/routers/quick_share.py)): Implements clean REST endpoints registered with the FastAPI application in [`backend/app/main.py`](file:///d:/miniproject/d-crypt/backend/app/main.py).
- **Service & Storage Store** ([`backend/app/services/quick_share.py`](file:///d:/miniproject/d-crypt/backend/app/services/quick_share.py)): Implements `QuickShareStore`, managing memory-backed metadata, file I/O, rate limiting, and state transitions.

#### In-Memory Session Tracking
Sessions are represented as dataclass instances tracked in memory:
- `code`: 6-digit string (e.g., `"004281"`).
- `sender_token`: Cryptographically secure 32-byte string issued exclusively to the uploader.
- `file_path`: Internal filesystem path to the private temporary file.
- `filename`: Sanitized original filename.
- `content_type`: MIME type.
- `size_bytes`: Integer byte count.
- `created_at`: Unix timestamp of session creation.
- `expires_at`: Strict expiration boundary (`created_at + 300`).
- `status`: State enum (`READY`, `RESERVED`, `CONSUMED`, `EXPIRED`).
- `lock`: Dedicated per-session `threading.Lock` instance for atomic reservation.

#### Private Temporary Storage & Path Traversal Prevention
- Files are saved outside public web roots in a dedicated directory: `Path(tempfile.gettempdir()) / "dcrypt_quick_share"`.
- Internal files use randomized names (`qs_<hex>.tmp`) generated via `secrets.token_hex(16)`.
- Original filenames are sanitized using `os.path.basename` and regex stripping to remove null bytes, directory delimiters (`..`, `/`, `\`), and control characters before generating response headers.

---

### 6. Security & Concurrency Controls

| Mechanism | Implementation Detail | Technical Guarantee |
| :--- | :--- | :--- |
| **Cryptographic Randomness** | Python `secrets.randbelow(1000000)` and `secrets.token_urlsafe(32)` | Prevents code enumeration and unauthorized status snooping. |
| **Leading-Zero Preservation** | Formatted as string `f"{...:06d}"` | Guarantees exact 6-character transfer codes (e.g. `000421` is never cast to integer `421`). |
| **Atomic Concurrency Protection** | Global store lock + per-session `threading.Lock` | Prevents race conditions. Two simultaneous download requests for the same code will result in exactly one success and one `409 Conflict`. |
| **Lock Release During Streaming** | Lock is released immediately after status transitions to `RESERVED` | Unrelated downloads and uploads proceed concurrently without head-of-line blocking. |
| **One-Time Consumption** | `mark_consumed()` called upon stream completion | Files are deleted from disk instantly; repeat downloads are rejected with `410 Gone`. |
| **In-Memory Rate Limiting** | Sliding-window `InMemoryRateLimiter` (30 requests/min per IP) | Protects `/claim` and `/download` from brute-force code guessing. |
| **Strict 5-Minute Expiry** | Evaluated on every request against `time.time() >= session.expires_at` | Rejects redemption immediately at the boundary even before background cleanup sweeps run. |
| **Dual Cleanup Engine** | Opportunistic sweeps on API requests + 30-second periodic background `asyncio` task | Safely deletes orphaned files and reclaims system resources. |

---

### 7. Sender Completion Notification

The sender user interface features a real-time completion mechanism:
1. **Decoupled Lifecycle**: The status polling worker runs independently of the countdown timer. Polling depends strictly on `[sendState, senderToken]`, preventing interval teardowns when the seconds counter decrements.
2. **Authorized Polling**: The sender polls `GET /api/quick-share/status/{sender_token}` every 2 seconds using the secret `sender_token`. The receiver only possesses the public 6-digit code and has no access to the status token.
3. **Instant UI Transition**:
   - When the backend responds with `status: "consumed"`, the polling and countdown timers are terminated immediately.
   - The UI replaces the code and countdown card with a dedicated success screen displaying:
     - An emerald-pill `CheckCircle2` success icon.
     - **"File shared successfully!"**
     - **"Your recipient has downloaded the file successfully."**
     - A subtle, secondary **"Send again"** button.
4. **State Sanitization on Reset**: Clicking **Send again** clears all active tokens, file objects, and code states, resetting the component to the initial file dropzone without credential reuse.

---

### 8. Quick Share API Reference

#### 1. Upload File
- **Method & Path**: `POST /api/quick-share/upload`
- **Content-Type**: `multipart/form-data`
- **Request Parameters**:
  - `file`: Binary file upload (max 25 MB).
- **Responses**:
  - `201 Created`:
    ```json
    {
      "code": "004281",
      "expires_in_seconds": 300,
      "sender_token": "LjaQrbRNCPHHCIfH2LLXD-_WYAcrBW2j9hWvxmX1sFA"
    }
    ```
  - `400 Bad Request`: Empty or missing file.
  - `413 Content Too Large`: File exceeds 25 MB limit.

#### 2. Claim / Verify Code
- **Method & Path**: `POST /api/quick-share/claim`
- **Content-Type**: `application/json`
- **Request Body**:
  ```json
  {
    "code": "004281"
  }
  ```
- **Responses**:
  - `200 OK`:
    ```json
    {
      "filename": "quarterly-report.pdf",
      "size_bytes": 1048576
    }
    ```
  - `400 Bad Request`: Code is not exactly 6 digits.
  - `404 Not Found`: Code does not exist or has expired.
  - `409 Conflict`: File is currently being downloaded.
  - `410 Gone`: File has already been downloaded.
  - `429 Too Many Requests`: Rate limit exceeded.

#### 3. Download File (One-Time)
- **Method & Path**: `GET /api/quick-share/download/{code}`
- **Responses**:
  - `200 OK`: Binary stream (`application/octet-stream` or original MIME type) with headers:
    - `Content-Disposition: attachment; filename="<sanitized>"; filename*=UTF-8''<encoded>`
    - `Content-Length: <size_bytes>`
    - `Cache-Control: no-cache, no-store, must-revalidate`
    - `Pragma: no-cache`
    - `Expires: 0`
  - `404 Not Found`: Invalid or expired code.
  - `409 Conflict`: File is currently being downloaded.
  - `410 Gone`: File already consumed.

#### 4. Sender Status Polling
- **Method & Path**: `GET /api/quick-share/status/{sender_token}`
- **Responses**:
  - `200 OK`:
    ```json
    {
      "status": "ready",
      "seconds_left": 284
    }
    ```
    *(When consumed: `{ "status": "consumed", "seconds_left": 240 }`)*
  - `404 Not Found`: Invalid session token.

---

### 9. Local Development Architecture & Limitations

1. **In-Memory Volatility**: Transfer metadata and code mappings reside in the Python process memory. Restarting the backend service invalidates all active transfer sessions and unlinks any remaining temporary files on disk.
2. **Single-Worker Concurrency**: Session synchronization and rate limiting rely on process-level `threading.Lock` primitives. Deploying with multi-worker ASGI server configurations (e.g. `uvicorn --workers 4`) requires an external coordinator (such as Redis) to share sessions across worker processes.
3. **Delivery Confirmation Boundary**: The backend confirms the complete transmission of the HTTP byte stream to the client connection. It cannot verify whether the recipient's browser or operating system subsequently saved or opened the file.
4. **No Encryption at Rest / E2EE**: In this local development version, files are stored temporarily on the local disk unencrypted during their 5-minute lifespan. The feature does not provide end-to-end client-side encryption.

