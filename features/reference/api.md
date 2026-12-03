# API Reference

**Status:** Feature 1 auth and session routes are in force. List storage arrives in Feature 2.

Base path: `/todo` (see `backend/server.js`). Authenticated routes require `Authorization: Bearer <token>`.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Process health check |
| `POST` | `/todo/register` | No | Create a user and session |
| `POST` | `/todo/login` | No | Authenticate and return a session |
| `POST` | `/todo/logout` | Yes | Clear the current session token |
| `GET` | `/todo/lists` | Yes | Lists owned by `req.user.id` |

## Auth payload

`POST /todo/register` returns **201**. `POST /todo/login` returns **200**. Both return flat JSON (no envelope):

```json
{
  "userId": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "fName": "Jane",
  "lName": "Doe",
  "role": "worker",
  "token": "<jwt>"
}
```

The password hash is never included.

`POST /todo/logout` returns **200** `{ "message": "Signed out." }` and stores an empty token on that session row.

`GET /todo/lists` returns **200** and a JSON array. Feature 1 has no list table, so the array is empty. Feature 2 replaces this handler with the caller's lists.

## Errors

`{ "message": "Human-readable explanation." }`

| Status | When | Message |
|--------|------|---------|
| 400 | Missing registration field | `First name is required.` / `Last name is required.` / `Email is required.` / `Username is required.` / `Password is required.` |
| 400 | Email fails the shared pattern | `Enter a valid email address.` |
| 400 | Password shorter than 8 characters | `Password must be at least 8 characters.` |
| 400 | Username already stored | `Username is already taken.` |
| 400 | Email already stored | `Email is already registered.` |
| 400 | Missing login field | `Username is required.` / `Password is required.` |
| 401 | Unknown username or wrong password | `Invalid username or password.` |
| 401 | Missing bearer token | `Unauthorized! No token provided.` |
| 401 | Expired, cleared, or unknown token | `Unauthorized! Session expired or invalid.` |

## Feature provenance

| Area | Introduced |
|------|------------|
| Register, login, logout, session token | Feature 1 |
| `GET /todo/lists` auth gate (empty until lists exist) | Feature 1 |
