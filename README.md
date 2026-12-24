# StreamVault

A full-stack private video streaming and adaptive MP4 compression platform built with **React 19**, **Vite**, **FastAPI**, **FFmpeg**, and **Supabase**.

StreamVault serves uploaded videos from private Supabase Storage buckets using short-lived signed URLs, tracks per-user playback progress, provides an adaptive H.264 MP4 compressor with SSIM quality verification, and includes an admin dashboard for library management and analytics.

---

## Features

### Streaming & Library
- **Private signed streams:** Videos and thumbnails live in private Supabase Storage buckets (`videos`, `thumbnails`) and are served via 30-minute signed URLs.
- **Category browsing & library:** Browse all videos or filter by category with batch-signed, cached thumbnails.
- **Resume playback & watch history:** Automatically saves playback position per user and video, resumes where you left off, and lets users view or clear their history.

### Adaptive MP4 Compression
Available both as a standalone tool (`/compress`) for all authenticated users and optionally during admin uploads:
- **H.264 (`libx264`) encoding** with `veryfast` preset, `yuv420p` pixel format, lossless audio copy (`-c:a copy`), and `+faststart` for web streaming.
- **Selectable quality targets (CRF):**
  - `16` — High quality (minimal loss, tries `[16, 23]`)
  - `18` — Balanced default (tries `[18, 23]`)
  - `23` — Max savings (tries `[23]`)
- **Quality & safety verification:**
  - Validates MP4 signature (`ftyp`) and enforces a **50 MB** upload limit.
  - Skips non-`yuv420p` and HDR (`smpte2084`, `arib-std-b67`) inputs safely.
  - Verifies output preserves resolution, frame rate, and duration.
  - Computes **SSIM** and rejects outputs below **0.98**.
  - Retains the original file if compression doesn't reduce size or fails checks.
- **Detailed telemetry:** Returns per-attempt CRF, size, SSIM, and encode time via a Base64-encoded `X-Compression-Stats` response header (standalone) or persisted to the database (admin uploads).

### Authentication & Access Control
- Supabase email/password authentication with signup, login, logout, and forgot/reset password flows.
- Role-based access (`user` / `admin`) backed by the `profiles` table.
- All protected API routes verify the Supabase JWT Bearer token (with a short 45s SHA-256-keyed cache on the backend).

### Admin Dashboard
- **Overview metrics:** Total videos, compressed count, total bytes saved, overall savings percentage, total views, and unique viewers.
- **Video management:** Upload MP4 videos (auto-generating duration and JPEG thumbnails via FFmpeg/FFprobe), edit title/description/category, and delete videos (database row + storage cleanup).
- **Compression analytics:** Aggregate and per-video savings, SSIM scores, encoding presets, processing time, attempts, resolution, and FPS.
- **Viewer tracking:** Per-video viewer list showing name, email, role, progress percentage, completion status, and last-watched timestamp.

### Performance & Caching
- Route-level code splitting for secondary, tool, and admin pages.
- Frontend in-memory GET cache with in-flight request deduplication and mutation-based invalidation.
- Backend TTL caches for signed thumbnail URLs (20 min), categories (5 min), video list (30s), verified auth tokens (45s), and admin email lookups (60s).
- FastAPI `GZipMiddleware` for responses larger than 500 bytes.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, Lucide React, `@supabase/supabase-js`, Oxlint |
| Backend | Python, FastAPI, Uvicorn, Pydantic, PyJWT, `supabase-py` |
| Media Processing | FFmpeg & FFprobe (`libx264`, SSIM filter, thumbnail extraction) |
| Auth, DB & Storage | Supabase (PostgreSQL, Auth, private Storage buckets) |

---

## Project Structure

```text
StreamVault/
├── backend/
│   ├── dependencies/
│   │   └── auth.py                # JWT verification, token cache, admin guard
│   ├── routes/
│   │   ├── admin.py               # Upload, CRUD, overview, compression stats, viewers
│   │   ├── auth.py                # /api/auth/me and /api/auth/admin-check
│   │   ├── compress.py            # Standalone /api/compress endpoint
│   │   ├── history.py             # Watch history and progress endpoints
│   │   └── videos.py              # Categories, video list, signed stream URLs
│   ├── services/
│   │   ├── supabase_client.py     # Supabase service client
│   │   ├── video_compressor.py    # Adaptive libx264 + SSIM pipeline
│   │   └── video_processor.py     # Duration probe & thumbnail generation
│   ├── backfill_videos.py         # Backfill missing thumbnails & durations
│   ├── config.py                  # Loads backend/.env variables
│   ├── main.py                    # FastAPI app, middleware, router registration
│   └── requirements.txt
├── src/
│   ├── components/                # Navbar, Sidebar, VideoPlayer, VideoCard, route guards
│   ├── context/AuthContext.jsx    # Supabase session & role state
│   ├── pages/                     # Library, watch, compressor, auth & admin pages
│   ├── services/                  # API client (with cache) & Supabase client
│   ├── styles/                    # Feature-specific stylesheets
│   ├── utils/formatters.js        # Display helpers (bytes, duration, SSIM)
│   ├── App.jsx                    # Route definitions & lazy loading
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js
```

---

## Prerequisites

- **Node.js** (18+ recommended) and **npm**
- **Python** (3.10+ recommended)
- **FFmpeg** and **FFprobe** available on your system `PATH` (required for video compression, duration detection, and thumbnail generation)
- A **Supabase** project with Auth, PostgreSQL, and private Storage buckets configured

---

## Supabase Setup

Create two **private** Storage buckets:
- `videos`
- `thumbnails`

The backend expects the following tables and columns:
- **`profiles`**: `id` (matches `auth.users.id`), `full_name`, `role` (`"user"` or `"admin"`)
- **`categories`**: `id`, `name`
- **`videos`**: `id`, `title`, `description`, `category_id` (FK to `categories.id`), `storage_path`, `thumbnail_path`, `duration_seconds`, `uploaded_by`, `created_at`, plus compression metadata columns:
  - `original_size_bytes`, `compressed_size_bytes`, `saved_bytes`, `saved_percentage`
  - `compression_enabled`, `compression_applied`, `compression_quality`, `quality_score`
  - `compression_preset`, `processing_time_seconds`, `total_attempts`
  - `resolution_width`, `resolution_height`, `fps`, `compression_details` (JSON)
- **`watch_history`**: `user_id`, `video_id`, `progress_seconds`, `watched_at` (with a unique constraint on `(user_id, video_id)`)

To grant admin access to an account, set its `profiles.role` value to `'admin'`.

---

## Environment Variables

Create a `.env` file in the **project root** (frontend):

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_KEY=your_supabase_anon_or_publishable_key
VITE_API_URL=http://127.0.0.1:8000
```

> `VITE_API_URL` is optional and defaults to `http://127.0.0.1:8000`.

Create a `.env` file in **`backend/`** (backend):

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_SECRET_KEY=your_supabase_service_role_or_secret_key
```

---

## Getting Started

### 1. Run the backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

The API will be available at `http://127.0.0.1:8000` (interactive docs at `http://127.0.0.1:8000/docs`).

> **Note:** CORS in `backend/main.py` is currently configured for `http://localhost:5173`. Update `allow_origins` if you serve the frontend from a different origin.

### 2. Run the frontend

From the repository root in a separate terminal:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Available Scripts

### Frontend (project root)
| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint across the project |

### Backend (`backend/`)
| Command | Description |
| --- | --- |
| `uvicorn main:app --reload` | Start the FastAPI server with auto-reload |
| `python backfill_videos.py` | Generate missing thumbnails and durations for videos already stored in Supabase |

---

## API Overview

All endpoints except `/` and `/api/health` require `Authorization: Bearer <supabase_access_token>`.

### System & Auth
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Service status message |
| `GET` | `/api/health` | Public | Health check |
| `GET` | `/api/auth/me` | User | Current authenticated user & profile |
| `GET` | `/api/auth/admin-check` | Admin | Verify administrator access |

### Videos & Compression
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | User | List video categories |
| `GET` | `/api/videos` | User | List videos with signed thumbnail URLs |
| `GET` | `/api/videos/{video_id}/stream` | User | Get 30-minute signed streaming URL & metadata |
| `POST` | `/api/compress` | User | Compress an MP4 (`video`, `compression_quality`) and download the result with `X-Compression-Stats` |

### Watch History
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/history` | User | Get current user's watch history |
| `GET` | `/api/history/{video_id}` | User | Get saved playback position in seconds |
| `PUT` | `/api/history/{video_id}` | User | Save/update playback progress (`progress_seconds`) |
| `DELETE` | `/api/history` | User | Clear current user's watch history |

### Admin
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/overview` | Admin | Aggregate library, compression & view metrics |
| `GET` | `/api/admin/compression-stats` | Admin | Detailed compression summary & per-video stats |
| `GET` | `/api/admin/videos` | Admin | List all videos with view/completion counts |
| `POST` | `/api/admin/videos` | Admin | Upload MP4 with optional adaptive compression |
| `GET` | `/api/admin/videos/{video_id}` | Admin | Get single video details & compression metadata |
| `PUT` | `/api/admin/videos/{video_id}` | Admin | Update title, description & category |
| `DELETE` | `/api/admin/videos/{video_id}` | Admin | Delete video record and storage files |
| `GET` | `/api/admin/videos/{video_id}/viewers` | Admin | List viewers, progress & completion stats for a video |
