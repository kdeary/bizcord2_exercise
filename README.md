# Bizcord - Discord for Business

Welcome to the frontend of **Bizcord**, a web application designed as a learning exercise for backend development!

## The Goal
Your team's goal is to construct a backend to power this frontend. The frontend dynamically asks for a backend server URL on launch, allowing you to plug your independently developed server into the application and test your features in real-time.

## Tech Stack
- Frontend: React & Vite
- Real-time: Pure WebSockets (no socket.io)
- Styling: Modern CSS Variables & Glassmorphism

## Application Flow
1. **Server Connection**: First load will ask for a Server URL (e.g., `http://localhost:3000`). It pings `/api/health` to verify runtime status.
2. **Authentication**: Uses username and password. The backend provides a JWT used for subsequent auth requests and WS handshakes.
3. **Channels**: Create, view, and delete channels using standard REST endpoints.
4. **Real-time Chat**: Messages, user presence, replies, and reactions happen over `ws://{SERVER_URL}/ws`.
5. **Fluid Feedback**: Any errors returned by the API or WebSocket are instantly visually broadcasted via global notifications.

## Implementation Specification
Please check [API.md](./API.md) in the root directory for strict specifications on REST architecture, payload structures, and WebSocket schemas.

## The Built-in Grader
Navigate to `/grader` (e.g. `http://localhost:5173/grader`) on the frontend to access an automated test suite. You can input your server's base URL and the grader will run tests against your backend to ensure it complies with the specs.

## Running the App Locally
1. `npm install`
2. `npm run dev`
