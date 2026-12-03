# Data Model Reference

**Status:** Feature 1 user and session tables and the Feature 2 `lists` table are in force.

## Tables

### `users`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `fName` | STRING | Required |
| `lName` | STRING | Required |
| `email` | STRING | Required, unique |
| `username` | STRING(100) | Required, unique; stored lowercase |
| `password` | STRING(255) | Required; bcrypt hash only; excluded from the default query scope |
| `role` | STRING(20) | Required; default `worker` |

No timestamp columns.

### `sessions`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `token` | STRING(512) | Required; cleared to an empty string on logout |
| `email` | STRING | Required |
| `expirationDate` | DATE | Required; 24 hours after the session is created |
| `userId` | INTEGER FK | Required; references `users.id` |

No timestamp columns.

### `lists`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `name` | STRING(100) | Required; trimmed; max 100 characters |
| `userId` | INTEGER FK | Required; references `users.id`; set from the session on create |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

## Associations

- `User` hasMany `Session` through `sessions.userId`
- `Session` belongsTo `User`
- `User` hasMany `List` through `lists.userId`
- `List` belongsTo `User`

## Feature provenance

| Area | Introduced |
|------|------------|
| `users`, `sessions` | Feature 1 |
| `lists` | Feature 2 |
