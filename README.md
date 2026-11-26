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

## Application Flow

```mermaid
flowchart TD
    A["Employee submits an access request"] --> B["Next.js validates the request"]
    B --> C["SQLite saves it as Pending"]
    C --> D["Manager opens the pending request"]
    D --> E{"Manager decision"}
    E -->|Approve| F["Save as Approved"]
    E -->|Reject| G["Validate the rejection reason"]
    G --> H["Save as Rejected"]
    F --> I["Show the updated status and history"]
    H --> I
```

1. **Submit a request.** In **Employee** view, enter your name, choose GitHub, AWS, Slack, or Google Workspace, and explain why you need access. The React form sends the request to `POST /api/requests`. The Next.js backend validates the fields and saves the request as **Pending**, along with the creator’s name and submission time.

2. **View requests.** The page loads requests from `GET /api/requests`. Both roles can see all requests and filter the list by **Pending**, **Approved**, or **Rejected**.

3. **Review a request.** Switch the **View as** dropdown to **Manager**, open a pending request, and enter your name. Select **Approve** or **Reject**. Rejection requires a reason. The backend saves the first valid decision, and the request can no longer be approved or rejected again.

4. **Check the history.** Expand **History** on any request to see who created it and when. After a decision, it also shows who approved or rejected it, when they did so, and the rejection reason if applicable.

5. **Restart the app.** Requests, decisions, and timestamps are stored in `data/requests.sqlite`. When the app starts again, the request list loads the saved records from the same file.

The role dropdown and entered names simulate employee and manager identities. The app records decisions, while access to the selected system is managed separately.

## AI tools used

I used OpenAI Codex to help build the Next.js app, write automated tests, and verify the build and API workflow.
