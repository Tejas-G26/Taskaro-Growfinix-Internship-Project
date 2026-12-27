# Taskaro

A responsive student task manager that helps students organize academic work, manage deadlines, and track progress.

## Features
- Responsive dashboard and navigation
- Live task statistics and completion rate
- Create, edit, delete, complete and reopen tasks
- Title and deadline validation
- Categories, priorities, status filters, search and sorting
- Local browser persistence using localStorage
- Keyboard-accessible native dialogs and labeled form controls

## Tech stack
HTML5, CSS3, vanilla JavaScript, Bootstrap 5.3 (CDN). Custom CSS implements the minimal black theme and responsive grid and provides core styling even without the CDN.

## Run locally
1. Open the extracted Taskaro folder in VS Code.
2. Open `frontend/index.html` using the Live Server extension (or serve the frontend with a local HTTP server).
3. On the first visit, six dated sample tasks are created. You can edit or delete them. Data is stored in the browser and survives refresh on the same origin.

## Structure
```
Taskaro/
└── frontend/
    ├── index.html
    └── assets/
       ├── css/style.css
       ├── js/app.js
       └── README.md
```

## Implementation
- HTML: semantic navigation, dashboard, task-card template, accessible dialogs.
- CSS: reusable theme variables, flexible layouts, responsive breakpoints and focus states.
- JavaScript: state, safe DOM rendering using textContent, form handling, statistics, and local persistence.

## Data model
Each task has an id, title, description, category, deadline (YYYY-MM-DD), priority, status, createdAt and previousStatus (used to reopen a completed task). Status values: pending, in-progress, completed.
