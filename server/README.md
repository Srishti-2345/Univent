# Univent Event Manager

Express + MongoDB event management API with a small DOM-driven dashboard served from the same origin.

## Run locally

1. Install a local MongoDB server or create a MongoDB Atlas database.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your connection string.
3. From this directory, run `npm install` and then `npm run dev`.
4. Open the port configured by `PORT` in `.env` (or `http://localhost:3000` if `PORT` is unset).

The server waits for MongoDB before accepting traffic. `GET /api/health` reports API process health; it does not replace the database connection check in the server startup.

## API

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/events` | Create an event |
| GET | `/api/events` | List upcoming events, sorted by start date |
| GET | `/api/events?all=true` | List all events |
| GET | `/api/events?status=ongoing&q=design` | Filter by status and search title/location |
| GET | `/api/events/:id` | Get one event |
| PUT | `/api/events/:id` | Update an event |
| DELETE | `/api/events/:id` | Delete an event |

Events require `title`, `location`, `startDate`, `endDate`, and positive integer `capacity`. Optional fields are `description`, `registeredCount` (defaults to 0), and `status` (`upcoming`, `ongoing`, `completed`, or `cancelled`). End date must follow start date. Responses use `{ success, data }` for successful reads/writes and `{ success: false, error }` for errors.

## Authentication and event permissions

- `POST /api/auth/register` creates a `student` account; `POST /api/auth/login` returns a JWT.
- `GET /api/events` and `GET /api/events/:id` are readable without signing in.
- Creating, updating, and deleting events requires `Authorization: Bearer <token>` for a `club_admin` or `super_admin` account.
- `GET /api/users/profile` returns the signed-in user's profile. `PATCH /api/users/:id/role` is restricted to `super_admin`.

Set `JWT_SECRET` to a long random value in `.env` (a value has been generated in the local `.env` for this workspace). To create the first super admin, set `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD`, then run `npm run seed:admin`. Or register an account in the dashboard, set `SUPER_ADMIN_EMAIL` to that account's email, and run the seed command to promote it. Public registration never accepts an admin role. Sign in from the dashboard; regular accounts can view events but cannot change them.
