# API Rate Limiting & Abuse Prevention System

## Overview
This is a scalable API rate limiting and abuse prevention system built with Node.js, Express, Redis, and MongoDB. It features JWT authentication, multi-strategy rate limiting (User, IP, Endpoint), and abuse prevention mechanisms like temporary blocking and blacklisting.

## Features
- **Authentication**: JWT-based auth with User/Admin roles.
- **Rate Limiting**:
  - **Per-IP**: 200 req/min (Global).
  - **Per-User**: Free (100 req/min), Paid (1000 req/min), Admin (Unlimited).
  - **Per-Endpoint**: Custom limits (e.g., 20 req/min for `/api/reports`).
- **Abuse Prevention**:
  - Temporary blocking (5 min) after repeated violations.
  - Blacklisting/Whitelisting of IPs.
- **Audit Logging**: Logs all rate limit violations to MongoDB.

## Tech Stack
- **Node.js & Express**
- **Redis** (ioredis) - For high-performance rate limiting counters and block state.
- **MongoDB** (Mongoose) - For User data and Audit logs.
- **JWT** - For secure authentication.

## Setup

1. **Prerequisites**:
   - Node.js
   - MongoDB
   - Redis

2. **Installation**:
   ```bash
   npm install
   ```

3. **Configuration**:
   Create a `.env` file:
   ```env
   PORT=3000
   MONGO_URI=mongodb://localhost:27017/rate-limiter-app
   REDIS_HOST=localhost
   REDIS_PORT=6379
   JWT_SECRET=your_secret_key
   ```

4. **Run**:
   ```bash
   npm run dev
   ```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register a new user.
- `POST /api/auth/login` - Login and get JWT.

### Protected
- `GET /api/dashboard` - User dashboard (Rate limited by User plan).
- `GET /api/reports` - Reports (Rate limited to 20 req/min).

### Public
- `GET /api/public` - Public endpoint (Rate limited by IP).

## Testing
Run the test script to simulate traffic:
```bash
node scripts/test_limits.js
```
