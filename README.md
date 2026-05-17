# Spark Bridge

Spark Bridge is a SkillPod-based knowledge sharing platform connecting experienced IT contributors with seekers (students, freshers, and career switchers).

This repository contains:

- `server/` – Node.js + Express + MongoDB backend (TypeScript)
- `client/` – React + TypeScript frontend (Vite)

## Running locally

1. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

2. Backend

```bash
cd server
cp .env.example .env # or create .env
npm run dev
```

Environment variables (with defaults):

- `MONGO_URI` – MongoDB connection string (default `mongodb://localhost:27017/spark_bridge`)
- `PORT` – API port (default `4000`)
- `JWT_SECRET` – secret for JWT signing

3. Frontend

```bash
cd client
npm run dev
```

The app expects the API at `http://localhost:4000/api` by default.

## Key backend endpoints (MVP)

- Auth & users
  - `POST /api/auth/signup`
  - `POST /api/auth/login`
  - `GET /api/users/me`
  - `PUT /api/users/me`
- SkillPods
  - `POST /api/skillpods`
  - `GET /api/skillpods`
  - `GET /api/skillpods/:id`
  - `POST /api/skillpods/:id/contributors/request`
  - `POST /api/skillpods/:id/contributors/:userId/approve`
  - `DELETE /api/skillpods/:id/contributors/:userId`
  - `POST /api/skillpods/:id/join`
  - `DELETE /api/skillpods/:id/seekers/:userId`
  - `POST /api/skillpods/:id/seekers/:userId/block`
- Subscriptions (seekers)
  - `GET /api/subscriptions/me`
  - `POST /api/subscriptions/upgrade`
- Engagement
  - Discussions: `POST /api/skillpods/:podId/threads`, `GET /api/skillpods/:podId/threads`, `POST /api/threads/:threadId/messages`
  - Resources: `POST /api/skillpods/:podId/resources`, `GET /api/skillpods/:podId/resources`
  - Sessions: `POST /api/skillpods/:podId/sessions`, `GET /api/skillpods/:podId/sessions`, `POST /api/sessions/:sessionId/complete`
  - Mentorship: `POST /api/skillpods/:podId/mentorships`, `POST /api/mentorships/:id/accept`, `POST /api/mentorships/:id/complete`
- Contributor score
  - `GET /api/contributors/:id/score`


