# KrishiHaat – Backend

## Project Overview

**KrishiHaat** is a farm-to-home harvest pre-order platform that connects farmers directly with buyers. It allows farmers to publish harvest batches and buyers to browse available crops, place pre-orders, and make secure online payments.

The backend provides REST APIs, authentication, role-based authorization, order management, payment processing, and AI-powered agricultural assistance.

## Live Backend URL

- **Backend:** https://krishihaat-server.onrender.com
- **Health Check:** https://krishihaat-server.onrender.com/health
- **Frontend:** https://krishihaat-client-jet.vercel.app

## Admin Demo Credentials

- **Email:** `admin@krishihaat.demo`
- **Password:** Use the updated demo admin password provided separately.

The demo admin account is configured through environment variables.

## Key Features

- RESTful API built with Express.js and TypeScript.
- MongoDB database integration.
- Better Auth authentication with MongoDB adapter.
- JWT-based authentication and role-based authorization.
- Three user roles: Admin, Operator (Farmer), and User (Buyer).
- Crop and harvest batch management.
- Batch browsing and availability management.
- Pre-order and order management.
- Stock availability and order processing.
- Stripe payment integration.
- Payment record management.
- Gemini AI-powered agricultural assistant.
- Demo account creation and database seeding.
- Environment-based configuration.
- Error handling and API validation.

## Database Collections

The application uses five main collections:

| Collection | Purpose |
|---|---|
| `users` | Application user profiles and roles |
| `crops` | Crop information |
| `batches` | Harvest batch details and availability |
| `orders` | Buyer pre-orders |
| `payments` | Payment records |

Better Auth manages its authentication data separately.

## Technologies Used

- Node.js
- Express.js
- TypeScript
- MongoDB
- Better Auth
- JWT
- Stripe
- Google Gemini API

## Main NPM Packages

- `express`
- `typescript`
- `tsx`
- `mongodb`
- `mongoose`
- `better-auth`
- `jsonwebtoken`
- `stripe`
- `cors`
- `dotenv`
- `bcryptjs`
- `nodemon`

## Environment Variables

Create a `.env` file in the backend root directory and configure the required values:

```env
MONGODB_URI=your_mongodb_connection_string

BETTER_AUTH_URL=http://localhost:5000
CLIENT_URL=http://localhost:3000

BETTER_AUTH_SECRET=your_better_auth_secret

STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

GEMINI_API_KEY=your_gemini_api_key
```

Configure the demo account email and password environment variables required by the seed script as well.

**Important:** Never commit `.env` files or expose API keys, database credentials, or passwords in a public repository.

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/ahFuhad/krishihaat-server.git
```

### 2. Navigate to the Project

```bash
cd krishihaat-server
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file and add the required configuration.

### 5. Run the Development Server

```bash
npm run dev
```

### 6. Build the Project

```bash
npm run build
```

### 7. Start the Production Server

```bash
npm start
```

## Deployment

The backend is deployed using **Render**.

- Hosting: Render
- Database: MongoDB Atlas
- Payment Gateway: Stripe
- AI Integration: Google Gemini API

## GitHub Repository

https://github.com/ahFuhad/krishihaat-server

## Author

**Muhammad Amir Hamza Fuhad**

Project: KrishiHaat – Farm-to-Home Harvest Pre-Order Platform
