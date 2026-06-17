# Loan Management System (LOS)

This is a web-based Loan Management System with a Python Flask backend and a vanilla HTML/JS frontend.

## Prerequisites

- **Python 3.x** installed on your system.
- **Git** (optional, for version control).

## Setup

1. **Install Backend Dependencies**
   Open a terminal in the root directory and run:
   ```bash
   pip install -r backend/requirements.txt
   ```

## Running the Application

### 1. Start the Backend Server

The backend handles authentication and database operations.
Run this command in your terminal:

```bash
python backend/app.py
```

_You should see output indicating the server is running on `http://127.0.0.1:5000`._

### 2. Run the Frontend

You can simply open the `frontend/index.html` file in your browser.

**Recommended:** Use a live server extension (like "Live Server" in VS Code) for a better experience.

1. Right-click `frontend/index.html` in VS Code.
2. Select "Open with Live Server".

## Default Accounts

After running the backend, you can register a new account on the registration page.

## Database

The database is a SQLite file located at `backend/los.db`.
To inspect the users in the database, you can run:

```bash
python backend/inspect_db.py
```
