# Course Feedback Analytics Portal
HTML + CSS + JavaScript only. Data is stored in browser **localStorage**; charts use Chart.js from a CDN (internet needed).

## Run
Open the folder in VS Code → right-click `index.html` → **Open with Live Server** (or just double-click index.html).

## Demo logins
| Role | Email | Password |
|---|---|---|
| Admin | admin@college.edu | admin123 |
| Instructor | priya@college.edu (also rahul@college.edu) | inst123 |
| Student | student@college.edu | stud123 |

## Test checklist
1. Register a new student, log out, log in. 2. Student: give feedback (try anonymous); a second try for the same course is blocked. 3. Refresh: data stays. 4. Instructor: sees only own courses' stats/comments. 5. Admin: Analytics (filter + Export CSV), Compare Courses, add/edit/delete Courses, Users, Questions.

## Important note
localStorage is fine for a college demo but is **not a secure database**: passwords are stored as plain text, and anyone can edit data in browser dev tools. The role checks only hide pages in the browser; they are not real security. A real system needs a server-side backend with hashed passwords.
To reset all data: DevTools → Application → Local Storage → Clear.

## Files
`js/app.js` holds everything (storage, login, pages, analytics), organised in labelled sections. Each page's `<body data-page="...">` tells app.js which page to build.
