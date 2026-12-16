# Orbit

A React dashboard for IT course completion with a local Node.js API, three roles, cohort comparisons, activity history and individual inboxes. The first visit seeds 18 enrollments. No accounts or passwords are bundled.

## Run the application

Use Node.js 22 or newer with npm. In the extracted Orbit-IT folder run

```sh
npm install
npm test
npm run dev
```

Open http://127.0.0.1:5175/ and register with a sample email and a unique demo password of 8–128 characters. The first account becomes Admin. Stop with Ctrl+C. Run npm run dev again after source changes to rebuild and restart. Alternatively run npm run build followed by npm start.

## Accounts and permissions

Click the initials at the top right to edit your name or login email, change the start page, choose compact rows, mute enrollment notifications or sign out. Start page changes apply on the next sign-in or reload. The first registered user administers the shared workspace. Register a second user through Create an account after signing out, or use a separate browser profile. A normal second tab shares the login cookie.

| Permission                                   | Viewer | Member | Admin |
| -------------------------------------------- | ------ | ------ | ----- |
| Browse enrollments, activity and analytics   | Yes    | Yes    | Yes   |
| Manage personal settings and inbox           | Yes    | Yes    | Yes   |
| Create and edit enrollments                  | No     | Yes    | Yes   |
| Delete enrollments and clear activity        | No     | No     | Yes   |
| Change another account’s role in Team access | No     | No     | Yes   |

All accounts start as Viewers after the first Admin. Accounts share enrollment data. Each account has its own notification read state. The bell opens the latest 100 in-app messages. Enrollment changes notify everyone who has enabled them, including the author. Role updates reach the affected user even when enrollment alerts are muted. A signed-in screen refreshes on focus and every ten seconds while visible.

## Demonstration

Open http://127.0.0.1:5175/?fail to simulate a failed load, then click Retry. The dashboard uses synthetic data for six students across three IT courses. Student IDs are independent of staff login accounts. Use only fictitious student records.

The cohort selector applies to the charts and table. Search and status filters affect only the table. With All cohorts selected, change ST-101 in Algorithms from In progress to Completed. The overall rate moves from 10/18 (56%) to 11/18 (61%). Check Activity and the notification bell. Click a student ID to edit the selected enrollment.

## Thesis connection

This prototype supports curriculum review through descriptive analytics. Completion means the share of enrollments currently marked Completed. It is neither a pass rate nor a forecast. A coordinator can investigate why a course has lower completion, checking deadlines and prerequisite coverage. Training and validating a model on historical cohorts would be a separate research step.

## Storage and scope

The classroom server binds to loopback. It stores a JSON snapshot in .orbit/education.json, excluded from Git. Passwords use PBKDF2 with a salt per account. The HttpOnly session cookie expires after eight hours. Restarting the process invalidates sessions and preserves accounts. Keep this app local and use fictitious data. Registration is open, with no email verification, password recovery, rate limiting or simultaneous edit conflict resolution.

The build also produces dist/Orbit.html. Download and open this file directly in a modern browser that supports Web Crypto and local file storage. It uses localStorage and sessionStorage to simulate accounts and roles on one browser. It has separate data and no trusted server. Never use real credentials there. For a multi-user demonstration use npm run dev.

## Project structure

src/main.jsx composes the app and injects the transport. src/core/Workspace.jsx shares request state via Context and useReducer. model.js owns enrollment rules and request transitions. accounts.js owns permissions, profile validation and notification delivery. service.js handles authentication and dispatches commands. api.js selects the transport through the application shell.

src/features groups dashboard, enrollments, activity, account and notifications by workflow. src/shared contains the dialog component. src/style.css provides responsive styling. server/app.js handles HTTP requests and sessions. server/start.js handles persistence and startup. tests covers domain behavior, offline storage, presenters and the HTTP API.

See the [report](docs/Technical-report.pdf), [diagram](docs/Architecture.pdf) and [six-minute defense](docs/Defense.md).
