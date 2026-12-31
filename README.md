# Taskaro — Student Productivity Workspace

Taskaro helps students organize academic tasks, manage deadlines, track progress and stay focused during study sessions.

Developed as part of the **Growfinix Full Stack Development Internship**.

## Current Progress

| Task | Development Stage | Status |
|---|---|---|
| 1 | Frontend development | Implemented |
| 2 | Backend REST APIs | Implemented |
| 3 | Database and frontend integration | MongoDB persistence implemented in the API; frontend connection pending |
| 4 | Authentication and smart features | Planned |
| 5 | Testing, improvement and deployment | Planned |

The original frontend is included unchanged. It still uses browser localStorage for tasks and focus sessions. The new backend can be run and tested independently in Postman. Connecting the browser's task actions to the API and migrating existing browser data are separate steps.

## Features

- Responsive dashboard, live task statistics and completion tracking.
- Create, edit, delete, complete and reopen tasks.
- Task priorities, categories, subjects, deadlines and individual checklists.
- Search, sorting, status filters and a daily planner.
- Customizable focus timer and study session history.
- Backend REST APIs, MongoDB persistence, request validation, CORS and centralized error handling.

## Tech Stack

- **Frontend:** HTML5, CSS3, JavaScript, Bootstrap 5, Bootstrap Icons, localStorage.
- **Backend:** Node.js (20+), Express.js, JavaScript, REST APIs.
- **Database:** MongoDB and Mongoose.
- **Testing:** Postman, Node.js built-in test runner.
- **Environment configuration:** dotenv.
- **AI-assisted development:** ChatGPT was used to design the REST contract, identify edge cases and debug implementation. No ChatGPT/Gemini API key or runtime AI service is required.

## Project Structure

```text
Taskaro/
├── frontend/
│   ├── index.html
│   └── assets/
│       ├── css/style.css
│       └── js/app.js
├── backend/
│   ├── src/
│   │   ├── config/db.js                    # MongoDB connection
│   │   ├── controllers/task.controller.js  # CRUD operations
│   │   ├── middleware/                     # Input checks and error handler
│   │   │   ├── validate.middleware.js
│   │   │   └── error.middleware.js
│   │   ├── models/task.model.js            # Mongoose schema
│   │   ├── routes/task.routes.js           # REST routes
│   │   ├── app.js                          # Express configuration
│   │   └── server.js                       # Application entry point
│   ├── postman/Taskaro-API.postman_collection.json
│   ├── tests/
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── package-lock.json
└── README.md
```

Request flow:

```
Client / Postman
       │
       ▼
Express Server
       │
       ▼
API Routes
       │
       ▼
Validation Middleware
       │
       ▼
Controller
       │
       ▼
Mongoose Model
       │
       ▼
MongoDB Database
       │
       ▼
Controller
       │
       ▼
JSON Response
       │
       ▼
Client / Postman

Error → Error Handling Middleware → JSON Error Response
```

## How to Learn This Backend

Read the code in this order:

| Step | File | What to understand |
|---|---|---|
| 1 | `src/server.js` | Load the environment, connect to MongoDB and start Express. |
| 2 | `src/config/db.js` | Connect to MongoDB with Mongoose. |
| 3 | `src/app.js` | Register JSON parsing, CORS and the task routes. |
| 4 | `src/models/task.model.js` | Define the task fields, defaults and schema validation. |
| 5 | `src/routes/task.routes.js` | Map HTTP methods to their controller functions. |
| 6 | `src/controllers/task.controller.js` | Perform CRUD with async/await and try/catch. |
| 7 | `src/middleware/validate.middleware.js` | Reject invalid IDs, unknown fields and wrong input types. |
| 8 | `src/middleware/error.middleware.js` | Turn errors into clear HTTP responses. |

For example, the create request is mapped by a single route:

```js
router.post("/", validateTask, createTask);
```

The controller then calls `await Task.create(req.body)` and sends HTTP 201.
The middleware checks the raw input; the Mongoose schema checks allowed values,
required fields, actual calendar dates and maximum lengths. If Mongoose throws an
error, the controller calls `next(error)` to use the shared error handler.

There are **no custom error classes, async-wrapper utilities or extra service
layers** in this learning version. It retains the original CRUD responses and
Postman collection. Start with the create and retrieve functions; then learn the
optional search, update and checklist logic.

## Backend Setup

### 1. Prerequisites

- Node.js 20 or later and npm.
- A running MongoDB server locally, or a MongoDB Atlas cluster.
- Postman (optional for manual API testing).

### 2. Install dependencies

Open the repository in VS Code and run:

```sh
cd backend
npm ci
```

### 3. Configure environment variables

Copy the template to a new `.env` file inside `backend/`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux/macOS:

```sh
cp .env.example .env
```

Example:

```env
PORT=5000
HOST=127.0.0.1
MONGODB_URI=mongodb://127.0.0.1:27017/taskaro
CORS_ORIGIN=http://localhost:5500,http://127.0.0.1:5500
NODE_ENV=development
```

For MongoDB Atlas, replace `MONGODB_URI` with the database connection URI provided by Atlas, using your own database user credentials, database name and authorized network access. Do not put the actual URI or password in Git or frontend code. `.env` is ignored by Git.

The local server binds to loopback by default. Change `HOST` only if you intentionally need network access. Add your actual frontend Live Server origin to `CORS_ORIGIN` if different (comma-separated origins, no trailing slash).

### 4. Start the server

```sh
npm run dev
```

Or run without watch mode:

```sh
npm start
```

The server connects to MongoDB before listening. If startup fails, check the URI, credentials, database availability and port. MongoDB creates the database/collection as needed.

Check the server at `http://localhost:5000/api/health`.

## REST API Documentation

**Base URL:** `http://localhost:5000/api`

**Request format:** JSON. For POST, PUT and PATCH, set `Content-Type: application/json`.

**Authentication:** None in this internship phase. Use this server for local development/testing; anyone with network access can otherwise read or modify all tasks. Authentication and student-specific ownership checks are required before public deployment. CORS is not authentication.

### Endpoint Summary

| Method | Endpoint | Description | Success status |
|---|---|---|---|
| GET | `/api/health` | Check API and database connection | 200 OK |
| POST | `/api/tasks` | Create a student task | 201 Created |
| GET | `/api/tasks` | List tasks, optionally filter/search/sort | 200 OK |
| GET | `/api/tasks/:id` | Retrieve one task | 200 OK |
| PUT | `/api/tasks/:id` | Replace all editable task fields | 200 OK |
| PATCH | `/api/tasks/:id` | Update selected fields | 200 OK |
| DELETE | `/api/tasks/:id` | Delete a task | 200 OK |

### Task Data Model and Validation

| Field | Type | Required / validation | Default |
|---|---|---|---|
| `id` | String | Read-only; 24-character MongoDB ObjectId | Generated |
| `title` | String | Required on POST and PUT; 1–100 characters after trimming | — |
| `description` | String | Optional; maximum 500 characters | `""` |
| `subject` | String | Optional; maximum 60 characters | `""` |
| `category` | String | `Academic`, `Project`, `Study`, `Personal` | `Academic` |
| `deadline` | String | Required on POST and PUT; real calendar date, `YYYY-MM-DD` | — |
| `priority` | String | `High`, `Medium`, `Low` | `Medium` |
| `status` | String | `pending`, `in-progress`, `completed` | `pending` |
| `checklist` | Array | Optional; up to 10 unique steps | `[]` |
| `previousStatus` | String | Read-only; `pending` or `in-progress` | `pending` |
| `createdAt` | Number | Read-only; Unix timestamp in milliseconds | Generated |
| `updatedAt` | Number | Read-only; Unix timestamp in milliseconds | Generated |

Each checklist item is an object with:

- `id`: optional nonempty string (maximum 128 characters); generated if omitted. IDs must be unique within one checklist. Preserve existing IDs when editing.
- `text`: required string, trimmed, 1–100 characters, no duplicate step text.
- `done`: optional boolean; defaults to `false`.

Unknown or read-only request fields are rejected. Server timestamps and IDs should not be sent in write requests. Invalid values, invalid IDs and impossible dates are rejected. Past deadlines are allowed so overdue tasks work correctly. Dates are stored as date-only strings to avoid timezone shifts.

### 1. Health Check

```http
GET /api/health
```

**200 OK**:

```json
{
  "success": true,
  "message": "Taskaro API is running"
}
```

Returns **503 Service Unavailable** if the running API has lost its database connection. If MongoDB is unavailable on startup, the server does not begin listening.

### 2. Create Task

```http
POST /api/tasks
Content-Type: application/json
```

Request body:

```json
{
  "title": "Complete DBMS assignment",
  "description": "Finish normalization problems",
  "subject": "DBMS",
  "category": "Academic",
  "deadline": "2027-01-15",
  "priority": "High",
  "status": "in-progress",
  "checklist": [
    { "text": "Read notes", "done": true },
    { "text": "Solve questions", "done": false }
  ]
}
```

**201 Created** (illustrative IDs and timestamps):

```json
{
  "success": true,
  "message": "Task created",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "title": "Complete DBMS assignment",
    "description": "Finish normalization problems",
    "subject": "DBMS",
    "category": "Academic",
    "deadline": "2027-01-15",
    "priority": "High",
    "status": "in-progress",
    "previousStatus": "pending",
    "checklist": [
      { "id": "step-1", "text": "Read notes", "done": true },
      { "id": "step-2", "text": "Solve questions", "done": false }
    ],
    "createdAt": 1798603200000,
    "updatedAt": 1798603200000
  }
}
```

The response includes the `Location` header pointing to the new task's URL. Copy the returned `data.id` for subsequent requests. The minimum valid request is a title and deadline.

### 3. Retrieve All Tasks

```http
GET /api/tasks
```

Optional query parameters (combine with `&`):

| Parameter | Values / behavior |
|---|---|
| `status` | `pending`, `in-progress`, `completed` |
| `priority` | `High`, `Medium`, `Low` |
| `category` | `Academic`, `Project`, `Study`, `Personal` |
| `subject` | Exact case-sensitive subject, maximum 60 characters |
| `search` | Case-insensitive literal substring of title, description, subject or category; maximum 100 characters |
| `sort` | `newest` (default) or `deadline` (earliest first) |

Example:

```http
GET /api/tasks?status=pending&priority=High&search=DBMS&sort=deadline
```

**200 OK** response shape:

```json
{
  "success": true,
  "count": 0,
  "data": []
}
```

When there are matches, `data` contains complete task objects in the format shown in Create Task, and `count` is the number returned. An empty list is not an error. The list is not paginated for this small student dashboard; add pagination before using it with large datasets.

### 4. Retrieve a Single Task

```http
GET /api/tasks/507f1f77bcf86cd799439011
```

**200 OK** returns `{ "success": true, "data": <complete task object> }`.
Use an actual returned task ID. A malformed ID returns 400; a valid but nonexistent ID returns 404.

### 5. Replace Task (PUT)

```http
PUT /api/tasks/507f1f77bcf86cd799439011
Content-Type: application/json
```

```json
{
  "title": "Revise DBMS normalization",
  "description": "Finish assignment and revision",
  "subject": "DBMS",
  "category": "Academic",
  "deadline": "2027-01-20",
  "priority": "Medium",
  "status": "in-progress",
  "checklist": [
    { "id": "step-1", "text": "Read notes", "done": true }
  ]
}
```

**200 OK** returns `{ "success": true, "message": "Task updated", "data": <complete updated task object> }`.

PUT replaces every editable field: title/deadline are required; omitted optional fields are reset to their defaults. The server preserves the task ID and creation timestamp.

### 6. Partially Update Task (PATCH)

```http
PATCH /api/tasks/507f1f77bcf86cd799439011
Content-Type: application/json
```

```json
{
  "status": "completed"
}
```

**200 OK** returns the same update envelope as PUT. Only supplied editable fields change. Empty PATCH bodies are invalid.

When an unfinished task becomes completed, the server remembers its preceding status in `previousStatus`. To reopen it, send the stored `previousStatus` as `status`, e.g. `{"status":"in-progress"}`. To update checklist progress, send the complete checklist with existing IDs and the changed `done` values. A checklist array replaces the previous checklist; it is not merged item by item. Send `{"checklist":[]}` to clear it.

### 7. Delete Task

```http
DELETE /api/tasks/507f1f77bcf86cd799439011
```

**200 OK**:

```json
{
  "success": true,
  "message": "Task deleted"
}
```

No request body needed. Deleting a missing task returns 404.

## HTTP Status Codes and Error Handling

| Status | Meaning |
|---|---|
| 200 OK | Successful retrieval, update, delete or health check |
| 201 Created | Task successfully created |
| 400 Bad Request | Invalid fields, malformed JSON, invalid ID or query |
| 403 Forbidden | Browser origin not allowed by CORS |
| 404 Not Found | Task or route not found |
| 409 Conflict | Concurrent database update conflict or duplicate-key error; reload then retry |
| 413 Payload Too Large | JSON body exceeds 32 KB |
| 415 Unsupported Media Type | Write request lacks valid JSON Content-Type or encoding is unsupported |
| 500 Internal Server Error | Unexpected server/database error |
| 503 Service Unavailable | Database unavailable while server is running |

Example: invalid `title`:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "title", "message": "Title is required" }
  ]
}
```

Example: missing task:

```json
{
  "success": false,
  "message": "Task not found"
}
```

All API errors use a consistent JSON response, with optional field-level details. Stack traces and database internals are not included. Request validation whitelists editable fields and rejects unexpected query parameters; Mongoose also validates documents before saving.

## Test with Postman

1. Start MongoDB and the backend.
2. Open Postman and click **Import**.
3. Select `backend/postman/Taskaro-API.postman_collection.json`.
4. Keep the collection variable `baseUrl` set to `http://localhost:5000/api` (or your actual server URL).
5. Run requests in order: Health → Create → List → Get by ID → Update → Complete → Reopen → Replace → Delete → error examples.
6. The create request saves the returned task ID automatically. Run the collection with a disposable test database, not a database containing important tasks.

Assertions verify expected status codes and response fields. Re-running creates and deletes a new demo task.

## Automated Tests

From `backend/`:

```sh
npm test
```

Runs model-validation tests, Express HTTP smoke tests, and the CRUD HTTP contract (including request validation and state transitions) using isolated model mocks. No MongoDB instance is required for these tests.

**Verification:** All 9 automated tests passed in the simplified version. They include multiple individual validation and CRUD assertions. The live-database integration test was skipped because no TEST_MONGODB_URI was configured; a disposable MongoDB process could not start in the earlier workspace test. Run the integration test with your local or Atlas test database before submission.

For full integration testing, use a separate MongoDB test instance. Configure `TEST_MONGODB_URI` in your local `.env` or environment.

```powershell
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27017"
npm run test:integration
```

Linux/macOS:

```sh
TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm run test:integration
```

The integration test creates a randomly named test database, exercises CRUD and validation through real HTTP requests and removes only that generated test database afterward. Use a MongoDB user with permission to create/drop databases on a test instance. Without `TEST_MONGODB_URI`, the integration test is skipped.

## Frontend Integration Contract

Open `frontend/index.html` using the VS Code Live Server extension. At this stage the supplied frontend is unchanged, so the browser's tasks remain local. To connect it during the integration phase:

- Replace task loading with `GET /api/tasks` and use the response's `data` array.
- Send the editable task form fields to POST when creating, PUT/PATCH to update, and DELETE to remove. Use the server-returned `id` instead of a browser-generated task ID.
- Use returned `data` to update client state only after successful requests; show errors using the existing toast/form validation.
- Preserve date strings and numeric timestamps so the existing dashboard, sorting, planner and focus UI can consume the API's task format.
- Keep focus-session history in localStorage until a separate focus-session API is designed. Existing local tasks are not automatically imported.

Example API call for frontend integration:

```js
const API_URL = "http://localhost:5000/api";

async function fetchTasks() {
  const response = await fetch(API_URL + "/tasks");
  const result = await response.json();
  if (!response.ok) throw new Error(result.message);
  return result.data;
}
```

The frontend's current sorting by priority and daily date views already operate on a loaded array; they may remain client-side.

## Existing Frontend Assets

The supplied HTML, CSS and JavaScript have been copied without modification. The original repository's screenshot assets were not included in the supplied files; retain your existing `docs/screenshots/` directory when copying the backend and updated README into your repository.

## Author

Tejas Ghule — Computer Engineering Student
