# READYLINK
### AI-Assisted Community Disaster Risk Identification and Reporting Web System

READYLINK is a web-based disaster risk identification and reporting system designed to support community-level disaster awareness and reporting in **Barangay Alangilan, Batangas City, Philippines**.

The system allows community members to submit hazard reports, view reported incidents on a risk map, and receive preliminary AI-assisted assessments.

> **Disclaimer:** READYLINK is an academic project and a supporting tool for disaster risk awareness. AI-generated assessments are preliminary and must not replace official warnings, professional assessments, or instructions from local disaster response authorities.

## Features

- **Hazard Reporting** – Submit reports about observed hazards in the community.
- **AI-Assisted Assessment** – Uses Google's Gemini API for preliminary hazard assessment.
- **Risk Map** – Displays reported hazards and their locations.
- **Report Management** – Allows authorized administrators to review and manage reports.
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
├── data/
├── server/
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── scripts/
│   │   ├── db.js
│   │   ├── config.js
│   │   └── server.js
│   ├── tests/
│   ├── data/
│   ├── uploads/
│   ├── .env.example
│   └── package.json
├── index.html
└── README.md
```

## Requirements

- Node.js 20.12.0 or later
- npm (included with Node.js)
- A modern web browser
- Internet connection for external services such as Gemini and Photon

Check your installed versions:

```powershell
node --version
npm.cmd --version
```

## Installation and Configuration

The following instructions use **Windows PowerShell**.

### 1. Clone the Repository

```powershell
git clone https://github.com/zner07/Aberya_ReadyLink.git
```

Navigate to the project directory:

```powershell
cd Aberya_ReadyLink
```

### 2. Navigate to the Server Directory

```powershell
cd server
```

### 3. Install Dependencies

```powershell
npm.cmd install
```

This installs the required Node.js dependencies for the backend.

### 4. Create the Environment File

Copy the provided environment template:

```powershell
Copy-Item .env.example .env
```

Open the environment file:

```powershell
notepad .env
```

The `.env` file stores application configuration and private credentials. Do not upload or commit this file to GitHub.

### 5. Configure Google Gemini API

READYLINK uses Google's Gemini API for AI-assisted hazard classification.

**Step A – Obtain a Gemini API key**

1. Open [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Sign in with your Google account.
3. Create an API key.
4. Copy the generated key and keep it private.

**Step B – Configure the `.env` file**

Find the AI configuration section:

```env
AI_PROVIDER=gemini
# GEMINI_API_KEY=your-gemini-api-key-here
GEMINI_MODEL=gemini-3.5-flash-lite
AI_TIMEOUT_MS=8000
```

Uncomment the API key line and replace the placeholder with your actual key:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=YOUR_ACTUAL_GEMINI_API_KEY
GEMINI_MODEL=gemini-3.5-flash-lite
AI_TIMEOUT_MS=8000
```

Replace `YOUR_ACTUAL_GEMINI_API_KEY` with the key obtained from Google AI Studio.

**Important security reminders:**
- Never publish your Gemini API key.
- Never put the API key in frontend JavaScript or HTML files.
- Never commit `server/.env` to GitHub.
- Keep the key only in the backend environment configuration.
- Do not share your `.env` file in screenshots, public repositories, or messages.

If `AI_PROVIDER=gemini` but no API key is configured, READYLINK uses its local fallback assessment instead of making an external Gemini request.

### 6. Configure the Administrator Account

READYLINK does not have a default administrator account.

From the `server` directory, run:

```powershell
npm.cmd run admin:setup
```

Follow the prompts:

1. Enter an administrator username.
2. Enter a password with at least 12 characters. The password will not be displayed while typing.
3. Re-enter the password to confirm.

The setup script automatically writes these values to `server/.env`:

- `ADMIN_USERNAME`
- `ADMIN_PASSWORD_HASH`
- `ADMIN_SESSION_SECRET`

The password itself is not stored as plain text. The setup script also creates a backup of an existing `.env` file before updating it.

Keep the environment file and its backup private.

### 7. Start the Application

Make sure you are inside the `server` directory.

Run:

```powershell
npm.cmd start
```

The backend starts using the configured host and port. By default, it uses:

```text
http://127.0.0.1:3000
```

Keep the PowerShell window open while using the application.

### 8. Open READYLINK

Open these addresses in your browser:

| Interface | URL |
|---|---|
| Public Website | http://localhost:3000/ |
| Admin Dashboard | http://localhost:3000/admin/ |
| API Health Check | http://localhost:3000/api/health |

Use the administrator credentials created during the admin setup when signing in to the admin dashboard.

## Additional Environment Configuration

The following variables are available in `server/.env`.

| Variable | Purpose | Default |
|---|---|---|
| `NODE_ENV` | Application environment | `development` |
| `HOST` | Server host address | `127.0.0.1` |
| `PORT` | Server port | `3000` |
| `DB_DRIVER` | SQLite database driver | `auto` |
| `DB_FILE` | SQLite database location | `data/readylink.db` |
| `UPLOADS_DIR` | Uploaded photo storage directory | `uploads` |
| `MAX_PHOTO_BYTES` | Maximum accepted photo size | `5242880` |
| `AI_PROVIDER` | AI assessment provider | `gemini` |
| `GEMINI_API_KEY` | Private Gemini API credential | Not configured |
| `GEMINI_MODEL` | Gemini model identifier | `gemini-3.5-flash-lite` |
| `AI_TIMEOUT_MS` | Gemini request timeout | `8000` |
| `GEOCODER` | Geocoding provider | `photon` |
| `GEOCODER_TIMEOUT_MS` | Geocoding request timeout | `5000` |
| `ADMIN_USERNAME` | Administrator username | Not configured |
| `ADMIN_PASSWORD_HASH` | Hashed administrator password | Not configured |
| `ADMIN_SESSION_SECRET` | Administrator session secret | Not configured |
| `ADMIN_SESSION_HOURS` | Administrator session duration | `8` |
| `ADMIN_WRITES` | Controls administrator write operations | `auto` |

For production hosting, review the `HOST`, `NODE_ENV`, `ADMIN_WRITES`, database, uploads, and administrator settings before deployment. Use HTTPS for public access.

## Testing

To run the automated test suite, open another PowerShell window, navigate to the server directory, and execute:

```powershell
npm.cmd test
```

Additional test commands:

```powershell
npm.cmd run test:unit
```

```powershell
npm.cmd run test:integration
```

## Stopping the Server

To stop the local server, return to the PowerShell window running the application and press:

```text
Ctrl + C
```

To start it again:

```powershell
npm.cmd start
```

## Troubleshooting

**1. Gemini assessment is not working**

- Check that `AI_PROVIDER=gemini` is configured.
- Check that `GEMINI_API_KEY` is present and valid in `server/.env`.
- Confirm that the selected Gemini model is available to your API key.
- Check your internet connection.
- Review the server terminal for Gemini API errors.

If Gemini is unavailable, times out, or returns an invalid assessment, READYLINK may use its deterministic fallback assessment.

**2. Admin sign-in is unavailable**

Run the setup command again from the `server` directory:

```powershell
npm.cmd run admin:setup
```

Restart the server afterward.

**3. Port 3000 is already in use**

Stop the other application using the port or configure a different `PORT` value in `server/.env`.

**4. Dependencies are missing**

From the `server` directory, run:

```powershell
npm.cmd install
```

## Current Limitations

- AI-generated assessments may be inaccurate and require human verification.
- The deterministic fallback uses predefined rules and does not analyze uploaded photos.
- Offline report synchronization requires the application to remain open and regain internet connectivity.
- External services such as Gemini and Photon require internet access.
- Reports and uploaded files depend on the configured storage environment.
- Temporary or free hosting environments may not provide persistent storage.
- External services may have availability, quota, or rate limitations.
- Maximum concurrent-user capacity has not been established through load testing.

## Project Purpose

READYLINK aims to support community disaster awareness by providing an accessible platform for hazard reporting, location visualization, and AI-assisted preliminary risk identification.

**Developed as an academic project for Barangay Alangilan, Batangas City, Philippines.**
