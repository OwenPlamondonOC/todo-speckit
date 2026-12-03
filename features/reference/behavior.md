# Behavior & Rules Reference

**Living snapshot** of product rules currently in force.

These files answer: *"What rules does the app enforce right now?"*  
They do **not** authorize new scope — implement only from `features/feature-*.md`.

| File | Role |
|------|------|
| [api.md](./api.md) | Routes / payloads |
| [data-model.md](./data-model.md) | Tables / columns |
| **This file** | Ownership, sort, validation, UI rules |

## Auth

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| Sign-in is username + password | `POST /todo/login` | Feature 1 |
| Username is trimmed and stored lowercase | Register and login controllers | Feature 1 |
| New accounts get role `worker` | User model default; register ignores any client role | Feature 1 |
| Password hashed with bcrypt, 10 salt rounds; hash never returned | Register controller; User `defaultScope` | Feature 1 |
| Password must be at least 8 characters | Register controller and registration form | Feature 1 |
| Email required and must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | Register controller; shared `emailRules` | Feature 1 |
| Duplicate username → `Username is already taken.` | Register controller | Feature 1 |
| Duplicate email → `Email is already registered.` | Register controller | Feature 1 |
| Unknown user and wrong password share `Invalid username or password.` | Login controller | Feature 1 |
| Session lasts 24 hours and is stored server-side | JWT `expiresIn: 86400` and `sessions.expirationDate` | Feature 1 |
| Login reuses a non-expired session for that user | `issueSession` | Feature 1 |
| Client sends `Authorization: Bearer <token>` and stores the auth payload in `localStorage` key `user` | Axios interceptor; login and register views | Feature 1 |
| Missing, expired, or unknown token → `401` and the client clears `user` and opens login | `authenticate`; Axios response interceptor | Feature 1 |
| Logout clears the session token, removes `user`, and opens login | Logout controller; Home **Sign out** | Feature 1 |
| Login and register are public. Every other route requires a session | Router `beforeEach` | Feature 1 |
| A signed-in user who opens login is sent home | Router `beforeEach` | Feature 1 |
| Feature 1 has no `MenuBar`. Home shows the user's first name and a **Sign out** button | `Home.vue` | Feature 1 |
| `GET /todo/lists` requires a session and returns only that user's lists (none until Feature 2) | `authenticate` + list controller | Feature 1 |

## Feature provenance

| Area | Introduced |
|------|------------|
| Registration, session, route guard | Feature 1 |
