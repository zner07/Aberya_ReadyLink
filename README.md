# READYLINK
### AI-Assisted Community Disaster Risk Identification and Reporting Web System

READYLINK is a web-based disaster risk identification and reporting system designed to support community-level disaster awareness and reporting in **Barangay Alangilan, Batangas City, Philippines**.

The system allows community members to submit hazard reports, view reported incidents on a risk map, and receive preliminary AI-assisted assessments to support disaster risk awareness.

> **Disclaimer:** READYLINK is an academic project and a supporting tool for disaster risk awareness. AI-generated assessments are preliminary and must not replace official warnings, professional assessments, or instructions from local disaster response authorities.

## Features

- **Hazard Reporting** – Submit reports about observed hazards in the community.
- **AI-Assisted Assessment** – Uses Google's Gemini API to provide preliminary hazard assessments.
- **Risk Map** – Displays reported hazards and their locations.
- **Report Management** – Provides an interface for authorized administrators to review and manage reports.
- **Offline Report Queue** – Temporarily queues reports when the device is offline and synchronizes them when connectivity returns while the application remains open.
- **Duplicate Submission Protection** – Uses idempotency handling to help prevent duplicate report submissions.
- **Geolocation Support** – Supports location-related services through a geocoding provider.

## Technologies Used

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | SQLite |
| AI Integration | Google Gemini API |
| Geocoding | Photon |
| Testing | Node.js Test Runner |

## Project Structure

```text
Aberya_ReadyLink/
├── admin/
├── css/
├── js/
├── server/
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── db.js
│   │   ├── config.js
│   │   └── server.js
│   ├── tests/
│   ├── data/
│   ├── uploads/
│   └── package.json
├── index.html
└── README.md
```

## Requirements

- Node.js 20.12.0 or later
- npm
- A modern web browser
- Internet connection for external services such as Gemini and Photon

## Local Installation

1. Clone the repository:

```bash
git clone https://github.com/zner07/Aberya_ReadyLink.git
```

2. Navigate to the server directory:

```bash
cd Aberya_ReadyLink/server
```

3. Install dependencies:

```bash
npm install
```

4. Configure the required environment variables in a local `.env` file. Keep this file private and never commit it to GitHub.

5. Start the application:

```bash
npm start
```

6. Open the application in your browser:

- Public interface: `http://localhost:3000/`
- Admin interface: `http://localhost:3000/admin/`
- API health check: `http://localhost:3000/api/health`

## Environment Configuration

The server uses environment variables for application settings and sensitive credentials.

Common configuration variables include:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Application environment |
| `HOST` | Server host address |
| `PORT` | Server port |
| `DB_DRIVER` | Database driver |
| `DB_FILE` | SQLite database location |
| `UPLOADS_DIR` | Uploaded file storage directory |
| `AI_PROVIDER` | AI assessment provider |
| `GEMINI_API_KEY` | Gemini API credential |
| `GEMINI_MODEL` | Gemini model selection |
| `GEOCODER` | Geocoding provider |
| `ADMIN_USERNAME` | Administrator username |
| `ADMIN_PASSWORD_HASH` | Hashed administrator password |
| `ADMIN_SESSION_SECRET` | Administrator session secret |
| `ADMIN_WRITES` | Controls administrator write operations |

**Security:** Never publish API keys, passwords, password hashes, session secrets, or private environment files.

## Testing

To run the automated test suite:

```bash
npm test
```

The project uses Node.js's built-in test runner for automated unit and integration testing.

## Current Limitations

- AI-generated assessments may be inaccurate and require human verification.
- Offline report synchronization requires the application to remain open and regain internet connectivity.
- Reports and uploaded files depend on the configured storage environment.
- Temporary or free hosting environments may not provide persistent storage.
- External services may have availability, quota, or rate limitations.

## Project Purpose

READYLINK aims to support community disaster awareness by providing an accessible platform for hazard reporting, location visualization, and AI-assisted preliminary risk identification.

**Developed as an academic project for Barangay Alangilan, Batangas City.**

