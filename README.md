# Access Request App

A single Next.js project with a React interface, Next.js Route Handlers, and SQLite through Node’s built-in `node:sqlite` module.

## Run locally

Install Node.js 24 LTS and npm. Open a terminal in the extracted `access-request-app` folder.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app creates `data/requests.sqlite` on first use and keeps it across restarts. Set `ACCESS_DB_PATH` to use another writable file path.

## Try the workflow

1. In **Employee** view, submit a name, system, and reason. The request appears as **Pending**.
2. Switch to **Manager** view. Enter the manager’s name and select **Approve** or **Reject**. Rejection requires a reason.
3. Open **History** on the request to see the creator, decision maker, timestamps, and rejection reason if applicable. Timestamps are stored in UTC and displayed in the browser’s local time zone.

The role dropdown and entered names simulate identities for this assignment. Anyone who can reach the app can switch roles. Decisions are recorded in SQLite and permissions in the external systems are managed separately.

## API

| Method | Endpoint | JSON body |
| --- | --- | --- |
| GET | `/api/requests` | |
| POST | `/api/requests` | `{ "employee": "Asha Rao", "system": "GitHub", "reason": "Review pull requests" }` |
| POST | `/api/requests/:id/approve` | `{ "manager": "Ravi Shah" }` |
| POST | `/api/requests/:id/reject` | `{ "manager": "Ravi Shah", "reason": "Use the existing team workflow" }` |

A second decision on a completed request returns HTTP 409. SQLite stores the decision and its history fields together.

## Tests and production build

```sh
npm test
npm run build
npm start
```

The five automated tests cover creation, field validation, approval, rejection, duplicate decisions, and persistence. They run against isolated databases.

## AI tools used

OpenAI Codex generated the Next.js interface, API handlers, SQLite storage, tests, and README. It also ran tests and checked the production build and API workflow.
