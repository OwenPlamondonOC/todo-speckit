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
| Logout clears the session token, removes `user`, and opens login | Logout controller; profile dropdown **Log out** | Feature 1; menu entry moved in Feature 4 |
| Login and register are public. Every other route requires a session | Router `beforeEach` | Feature 1 |
| A signed-in user who opens login is sent home | Router `beforeEach` | Feature 1 |
| `MenuBar` is hidden on login and register. Signed-in routes show a user icon. The menu bar has no **Sign out** button | `App.vue`, `MenuBar.vue` | Feature 2 shell; Feature 4 replaces the name and **Sign out** |

## Lists

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| A list belongs to one user for its lifetime. Create sets `userId` from the session and ignores a body `userId` | List controller | Feature 2 |
| Reads, renames, and deletes include `userId` from the session. Another user's list is `404`, never `403` | `getAccessibleListOrNull` | Feature 2 |
| List names are trimmed. Empty names are rejected. Names longer than 100 characters are rejected | List controller; dashboard dialogs block an empty name before the request | Feature 2 |
| `GET /todo/lists` returns only the caller's lists, ordered alphabetically by name | List controller | Feature 2 |
| The home route is one lists view: **My Lists**, **+ New List**, and edit and delete actions on each row. An empty account sees **No lists yet. Create your first list.** | `Dashboard.vue` | Feature 2 |

## Todos

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| A todo belongs to one list and one user for its lifetime. Create sets `userId` from the session and `listId` from the owned list in the URL; body `userId` and `listId` are ignored | Todo controller | Feature 3 |
| New todos are stored with `completed: false` | Todo create | Feature 3 |
| Reads, updates, and deletes include `userId` from the session. Another user's list or todo is `404`, never `403` | `getAccessibleListOrNull`, `getAccessibleTodoOrNull` | Feature 3 |
| Todo titles are trimmed. Empty titles are rejected. Titles longer than 255 characters are rejected | Todo controller; add and edit dialogs block an empty title before the request | Feature 3 |
| Todos for a list are returned incomplete first, then by `createdAt` ascending | Todo list query | Feature 3 |
| Deleting a list deletes its todos | `List` hasMany `Todo` with `onDelete: CASCADE` | Feature 3 |
| Each list row has an **Items** control that opens that list's items dialog. **+ Add Item**, edit, and delete run in nested dialogs. An empty list shows **No todos in this list yet.** Completed titles are struck through | `Dashboard.vue` | Feature 3 |

## Profile

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| A user may read and update only their own profile. Another user's id is `404`, never `403` | `getAccessibleUserOrNull` | Feature 4 |
| Profile fields are trimmed. Username is stored lowercase. Empty required strings are rejected. Email uses the same pattern as registration | User controller; edit dialog `emailRules` | Feature 4 |
| Password on profile update is optional. A non-blank password must be at least 8 characters and is hashed. Omitting it leaves the current hash | User controller | Feature 4 |
| `role` is returned and is not editable from the profile form | User controller ignores body `role` | Feature 4 |
| The user icon opens a dropdown with full name, username, email, **Edit Profile**, and **Log out** | `MenuBar.vue` | Feature 4 |
| A successful profile save refreshes `localStorage` key `user` (keeping the session token) and dispatches `user-logged-in` | `MenuBar.vue` | Feature 4 |
| Edit Profile blocks an invalid email, a password shorter than 8 characters, and a confirmation that does not match before the request | Edit dialog rules | Feature 4 |
| An API error on save stays in the open dialog inside `<v-alert type="error">` | `MenuBar.vue` | Feature 4 |

## Feature provenance

| Area | Introduced |
|------|------------|
| Registration, session, route guard | Feature 1 |
| Private named lists and the lists dashboard | Feature 2 |
| Private todo items inside a list | Feature 3 |
| Self-only profile view, edit, and logout from the menu | Feature 4 |
