# API Reference

**Status:** Feature 1 auth and Feature 2 list CRUD are in force.

Base path: `/todo` (see `backend/server.js`). Authenticated routes require `Authorization: Bearer <token>`.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Process health check |
| `POST` | `/todo/register` | No | Create a user and session |
| `POST` | `/todo/login` | No | Authenticate and return a session |
| `POST` | `/todo/logout` | Yes | Clear the current session token |
| `GET` | `/todo/lists` | Yes | Lists owned by `req.user.id`, alphabetical by name |
| `POST` | `/todo/lists` | Yes | Create a list owned by the caller |
| `PUT` | `/todo/lists/:listId` | Yes | Rename a list owned by the caller |
| `DELETE` | `/todo/lists/:listId` | Yes | Delete a list owned by the caller |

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

`GET /todo/lists` returns **200** and a JSON array of the caller's lists, ordered by `name` ascending. Each list is:

```json
{
  "id": 1,
  "name": "Groceries",
  "userId": 42,
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:00:00.000Z"
}
```

`POST /todo/lists` body is `{ "name": "Groceries" }`. Any `userId` in the body is ignored. Success is **201** with the list object. The name is trimmed. An empty name is **400** `{ "message": "List name is required." }`. A name longer than 100 characters is **400** `{ "message": "List name must be 100 characters or fewer." }`.

`PUT /todo/lists/:listId` body is `{ "name": "Shopping" }`. Success is **200** with the updated list. `DELETE /todo/lists/:listId` success is **204** with an empty body. A non-numeric `listId` is **400** `{ "message": "List id must be a number." }`. A missing or unowned list is **404** `{ "message": "List with id=<id> not found." }`.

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
| 400 | Empty list name | `List name is required.` |
| 400 | List name longer than 100 characters | `List name must be 100 characters or fewer.` |
| 400 | Non-numeric list id | `List id must be a number.` |
| 404 | List missing or owned by someone else | `List with id=<id> not found.` |

## Feature provenance

| Area | Introduced |
|------|------------|
| Register, login, logout, session token | Feature 1 |
| `GET /todo/lists` auth gate | Feature 1 |
| List create, rename, delete | Feature 2 |
