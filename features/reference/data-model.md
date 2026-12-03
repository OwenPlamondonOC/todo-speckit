# Data Model Reference

**Status:** Feature 1 user and session tables, the Feature 2 `lists` table, and the Feature 3 `todos` table are in force. Feature 4 reads and updates `users` and adds no columns.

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

### `todos`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `listId` | INTEGER FK | Required; references `lists.id`; cascade when the list is deleted |
| `title` | STRING(255) | Required; trimmed; max 255 characters |
| `completed` | BOOLEAN | Required; default `false` |
| `userId` | INTEGER FK | Required; references `users.id`; set from the session on create |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

## Associations

- `User` hasMany `Session` through `sessions.userId`
- `Session` belongsTo `User`
- `User` hasMany `List` through `lists.userId`
- `List` belongsTo `User`
- `List` hasMany `Todo` through `todos.listId`, `onDelete: CASCADE`
- `Todo` belongsTo `List`
- `User` hasMany `Todo` through `todos.userId`
- `Todo` belongsTo `User`

## Feature provenance

| Area | Introduced |
|------|------------|
| `users`, `sessions` | Feature 1 |
| `lists` | Feature 2 |
| `todos` | Feature 3 |
| Profile edits `users.fName`, `lName`, `email`, `username`, and optionally `password`. No new tables or columns | Feature 4 |
