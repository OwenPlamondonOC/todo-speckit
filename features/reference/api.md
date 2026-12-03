# API Reference

**Status:** Feature 1 auth, Feature 2 list CRUD, and Feature 3 todo items are in force.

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
| `DELETE` | `/todo/lists/:listId` | Yes | Delete a list owned by the caller; todos in that list are deleted with it |
| `GET` | `/todo/lists/:listId/todos` | Yes | Todos in a list owned by the caller |
| `POST` | `/todo/lists/:listId/todos` | Yes | Add a todo to a list owned by the caller |
| `PUT` | `/todo/todos/:id` | Yes | Update the title and/or `completed` flag of a todo owned by the caller |
| `DELETE` | `/todo/todos/:id` | Yes | Delete a todo owned by the caller |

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

`PUT /todo/lists/:listId` body is `{ "name": "Shopping" }`. Success is **200** with the updated list. `DELETE /todo/lists/:listId` success is **204** with an empty body. A non-numeric `listId` is **400** `{ "message": "List id must be a number." }`. A missing or unowned list is **404** `{ "message": "List with id=<id> not found." }`. Deleting a list also deletes its todos.

`GET /todo/lists/:listId/todos` returns **200** and a JSON array of that list's todos for the caller, ordered with incomplete todos first and then `createdAt` ascending. A missing or unowned list is **404** `{ "message": "List with id=<id> not found." }`.

`POST /todo/lists/:listId/todos` body is `{ "title": "Buy milk" }`. Any `userId` or `listId` in the body is ignored. `completed` is stored as `false`. Success is **201** with the todo object. The title is trimmed. An empty title is **400** `{ "message": "Todo title is required." }`. A title longer than 255 characters is **400** `{ "message": "Todo title must be 255 characters or fewer." }`.

```json
{
  "id": 10,
  "listId": 1,
  "title": "Buy milk",
  "completed": false,
  "userId": 42,
  "createdAt": "2026-07-02T12:05:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

`PUT /todo/todos/:id` accepts `{ "title": "Buy oat milk" }`, `{ "completed": true }`, or both. Success is **200** with the updated todo. `userId` and `listId` in the body are ignored. `DELETE /todo/todos/:id` success is **204** with an empty body. A non-numeric todo id is **400** `{ "message": "Todo id must be a number." }`. A missing or unowned todo is **404** `{ "message": "Todo with id=<id> not found." }`.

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
| 400 | Empty todo title | `Todo title is required.` |
| 400 | Todo title longer than 255 characters | `Todo title must be 255 characters or fewer.` |
| 400 | Todo update without title or completed | `Todo title or completed status is required.` |
| 400 | `completed` is not a boolean | `Completed must be true or false.` |
| 400 | Non-numeric todo id | `Todo id must be a number.` |
| 404 | Todo missing or owned by someone else | `Todo with id=<id> not found.` |

## Feature provenance

| Area | Introduced |
|------|------------|
| Register, login, logout, session token | Feature 1 |
| `GET /todo/lists` auth gate | Feature 1 |
| List create, rename, delete | Feature 2 |
| Todo list, create, update, delete | Feature 3 |
