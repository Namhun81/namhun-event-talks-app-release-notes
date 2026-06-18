# BigQuery Release Notes Hub

A premium‑styled, real‑time dashboard that aggregates **Google Cloud BigQuery release notes** from the public Atom/XML feed and presents them in a searchable, filterable timeline.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Setup & Development](#setup--development)
- [Running the App](#running-the-app)
- [Project Structure](#project-structure)
- [API](#api)
- [Frontend Interaction](#frontend-interaction)
- [Styling & Design](#styling--design)
- [Testing](#testing)
- [Contribution Guidelines](#contribution-guidelines)
- [License](#license)

---

## Features

- **Live feed loading** with animated spinner while the XML feed is fetched.
- **Statistics panel** showing total entries and counts per note type (Feature, Fix, Change, Deprecation, etc.).
- **Filter chips** to view only a specific type of release note.
- **Full‑text search** that filters the already‑loaded entries instantly on the client.
- **Graceful error handling** with a retry button and user‑friendly error UI.
- **Empty‑state UI** when no results match the current filter/search.
- **Scroll‑to‑top** button, **tweet‑compose modal**, and subtle micro‑animations for a premium experience.

---

## Tech Stack

- **Backend**: Python 3.11, Flask (no database – data fetched on‑demand).
- **Frontend**: Vanilla HTML, CSS (custom design system), JavaScript (ES‑modules).
- **Dependencies**: `requests`, `beautifulsoup4`, `lxml` (via `requirements.txt`).

---

## Prerequisites

- Python 3.11+ installed.
- `pip` available.
- Internet connectivity to reach `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.

---

## Setup & Development

```bash
# Clone the repository (if not already in the workspace)
git clone <repo‑url> bq-release-notes
cd bq-release-notes

# (Optional) Create a virtual environment
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

---

## Running the App

```bash
# Development server (auto‑reload is disabled; change `debug=True` in app.py if you need it)
python app.py
```

The server will start on `http://127.0.0.1:5000`. Open that URL in a browser to view the dashboard.

---

## Project Structure

```
.
├─ app.py                # Flask app, feed parsing, JSON API
├─ requirements.txt       # Python dependencies
├─ templates/
│   └─ index.html       # Base HTML page
├─ static/
│   ├─ css/
│   │   └─ style.css    # Premium UI styles (dark mode, glassmorphism, etc.)
│   └─ js/
│       └─ main.js      # Client‑side logic (fetch, render, UI interactions)
└─ README.md            # *You are reading it now*
```

---

## API

- `GET /api/release-notes`
  - Fetches the XML feed, parses it, and returns a JSON payload:
    ```json
    {
      "title": "BigQuery Release Notes",
      "updated": "2026-06-17T10:00:00Z",
      "entries": [
        {
          "title": "...",
          "date": "June 15, 2026",
          "id": "...",
          "items": [
            {"type": "feature", "type_label": "Feature", "content_html": "<p>…</p>", "content_text": "…"},
            …
          ]
        },
        …
      ]
    }
    ```
  - Errors are returned as `{ "error": "..." }` and are rendered by the client UI.

---

## Frontend Interaction

1. **Initial load** – `main.js` fetches `/api/release-notes`, shows a spinner, then renders stats and the timeline.
2. **Refresh** – Clicking the refresh button re‑calls the API and updates the UI.
3. **Filter chips** – Toggle a chip; the script shows/hides cards based on the `data-type` attribute.
4. **Search** – Real‑time client‑side filtering of visible cards.
5. **Error/Empty states** – UI overlays triggered when the fetch fails or no cards match the current filter/search.

---

## Styling & Design

The design follows a **premium aesthetic**:
- Dark background with a subtle “glow” effect (`.bg-glow`).
- Glass‑morphism cards using `backdrop-filter: blur(10px)`.
- Smooth hover transitions, animated icons via Lucide CDN, and a gently pulsing spinner.
- Google Fonts *Outfit* and *Plus Jakarta Sans* for modern typography.
- Responsive layout that works on desktop and mobile.

---

## Testing

Since the app is lightweight, manual testing is sufficient:
- Verify that the dashboard loads and displays entries.
- Simulate a network failure (e.g., disconnect internet) and confirm the error overlay appears.
- Test each filter chip and the search input for correct UI updates.
- Check that the “Refresh” button fetches fresh data without a full page reload.

---

## Contribution Guidelines

1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/awesome‑feature`).
3. Keep the code style consistent with the existing files (PEP 8 for Python, standard CSS/JS conventions).
4. Add/adjust unit tests if you introduce new backend logic.
5. Submit a pull request with a clear description of the change.

---

## License

This project is licensed under the **MIT License** – see the `LICENSE` file for details.
