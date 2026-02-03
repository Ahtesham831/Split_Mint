# SplitMint - Setup & Run Instructions

## Prerequisites
- Node.js installed
- MongoDB installed and running locally on port 27017

## Project Structure
- `server/`: Backend (Express, MongoDB)
- `client/`: Frontend (React, Vite, Tailwind)

## How to Run

### 1. Start MongoDB
Ensure your local MongoDB instance is running.

### 2. Start the Server
Open a terminal:
```bash
cd server
npm install # (If not already installed)
node index.js
```
Server will run on `http://localhost:5000`.

### 3. Start the Client
Open another terminal:
```bash
cd client
npm run dev
```
Client will run on `http://localhost:5173`.

## Features Implemented
- **Authentication**: Login & Register with JWT.
- **Components**: Basic UI components (Button, Input, Card).
- **Pages**: Login, Register, Dashboard (Protected Route).
- **Theme**: Dark/Light mode support (Tailwind config ready).
