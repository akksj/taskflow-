# TaskFlow — Real-Time Collaborative Project Manager

A full-stack MERN Kanban project management application where teams create boards, organize columns, drag-and-drop tasks, and collaborate in real time via Socket.io.

Built for the **Code A Nova Full Stack Development Internship**.

---

## Screenshots

### Main Dashboard
![TaskFlow Dashboard](docs/screenshots/dashboard.jpg)

### Real-Time Kanban Board
![TaskFlow Kanban Board](docs/screenshots/kanban-board.jpg)

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | React 18, Vite, Tailwind CSS, Zustand, `@dnd-kit`, Axios, React Router v6 |
| Backend | Node.js, Express.js, Socket.io (WebSockets), Express Validator |
| Database | MongoDB Atlas, Mongoose ODM (with ACID transactions) |
| Auth | JWT + Passport.js (Local + JWT dual strategies), HTTP-only cookies, `bcryptjs` |
| Testing | Jest, Supertest |
| Deployment | Vercel (Frontend) + Render (Backend) |

---

## Project Structure

```text
taskflow/
├── backend/
│   ├── config/          # MongoDB connection & Passport.js strategies
│   ├── controllers/     # Auth, Board, Column, and Task controllers
│   ├── middleware/      # JWT auth, board membership checks, validation, error handler
│   ├── models/          # User, Board, Column, Task Mongoose schemas
│   ├── routes/          # Express REST API routes
│   ├── sockets/         # Room-scoped Socket.io event handlers
│   ├── tests/           # Jest + Supertest API test suites
│   └── server.js        # Express + HTTP + Socket.io entrypoint
├── frontend/
│   ├── src/
│   │   ├── components/  # Sidebar, KanbanColumn, TaskCard, Modals, OnlineUsers
│   │   ├── layouts/     # AuthLayout, DashboardLayout
│   │   ├── pages/       # Landing, Login, Register, Dashboard, Boards, KanbanBoard, Profile, Settings, 404
│   │   ├── services/    # Axios API client & Socket.io client
│   │   └── store/       # Zustand stores (auth, board, theme)
│   └── vite.config.js
├── docs/
│   └── ERD.md           # MongoDB Entity-Relationship Diagram
├── .env.example
├── .gitignore
└── README.md
```

---

## Local Setup Instructions

### Prerequisites
- Node.js `>= 18.x`
- MongoDB Atlas cluster (replica set enabled for Mongoose transactions)

### 1. Configure Environment Variables

Copy the example env files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/taskflow?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_here_min_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Edit `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

### 2. Install Dependencies & Run

**Backend:**
```bash
cd taskflow/backend
npm install
npm run dev
```

**Frontend (in a second terminal):**
```bash
cd taskflow/frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Running Backend Tests

```bash
cd taskflow/backend
npm test
```

> Make sure `MONGO_URI` (or `MONGO_URI_TEST`) is set in `backend/.env` before running Jest.

---

## Two-Browser Real-Time Demo Instructions

1. Start both backend (`npm run dev`) and frontend (`npm run dev`).
2. Open **Browser Tab 1** at `http://localhost:5173`, register Account A, and create a new board.
3. Click **Share** on the board header and copy the shareable invite link (`/join/<token>`).
4. Open **Browser Tab 2** (Incognito or another browser) and register Account B, then paste the invite link to join the board.
5. Verify **Online Users** avatars appear in the header of both tabs.
6. Drag a task card from **To Do** to **In Progress** in Tab 1 — watch it move live in Tab 2 without refreshing.
7. Create, edit, or delete a task or column in Tab 2 — watch Tab 1 update instantaneously.

---

## Deployment Guide

### Backend (Render)
1. Create a new **Web Service** on Render pointing to `taskflow/backend`.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Set Environment Variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=<your-vercel-frontend-url>`

### Frontend (Vercel)
1. Import the repository on Vercel and set the **Root Directory** to `taskflow/frontend`.
2. Framework Preset: **Vite**.
3. Set Environment Variables:
   - `VITE_API_URL=<your-render-backend-url>`
   - `VITE_SOCKET_URL=<your-render-backend-url>`
4. Deploy.
