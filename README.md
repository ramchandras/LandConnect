# LandConnect – Land Marketplace Mobile Application

LandConnect is a mobile-based land marketplace application that connects Buyers, Sellers, and Brokers. Users can discover land properties, publish listings, communicate with interested buyers, and explore property locations through an interactive map.

## Features

### 1. User Authentication & Role Management
- User registration and login.
- Buyer, Seller, and Broker roles.
- Role-based access and permissions.
- Secure password hashing and JWT authentication.

### 2. Property Listings
- Browse available land properties.
- Create, edit, and delete property listings.
- View property details, pricing, area, and location.
- Search and filter properties.

### 3. Interactive Property Map
- OpenStreetMap integration using Leaflet.
- Property markers with location details.
- Property price and information popups.
- Navigation from map markers to property details.
- Current-location functionality with permission.

### 4. Buyer–Seller Communication
- In-app messaging.
- Conversation management.
- Message persistence using MongoDB.

### 5. Audio and Video Calling

Real-time audio and video calling using LiveKit.

Secure, token-based call authentication.

In-app calling interface.

Incoming call invitations and notifications.

Audio/video communication between users.

Status: Audio and video calling tested successfully.

## Technology Stack

| Component | Technology |
|---|---|
| Mobile Frontend | React Native, Expo |
| Navigation | Expo Router |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT, bcrypt |
| Maps | Leaflet, OpenStreetMap |
| Maps Integration | React Native WebView |
| Location | Expo Location |
| Audio/Video | LiveKit |
| Cloud Hosting | Render |
| Android Builds | Expo EAS Build |

## Project Structure

```text
LandConnect/
├── backend/
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── mobile/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── services/
│   │   ├── hooks/
│   │   └── constants/
│   ├── assets/
│   ├── app.json
│   ├── eas.json
│   └── package.json
│
└── README.md
```

## Live Backend

**Backend URL:**  
https://landconnect-ruv6.onrender.com

**Health Check:**  
https://landconnect-ruv6.onrender.com/api/health

## Installation and Setup

### Prerequisites
- Node.js and npm
- Git
- Expo development environment
- MongoDB Atlas account
- LiveKit account for calling functionality

### 1. Clone the Repository

```bash
git clone https://github.com/ramchandras/LandConnect.git
cd LandConnect
```

### 2. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
LIVEKIT_URL=your_livekit_url
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_api_secret
```

Start the backend:

```bash
node server.js
```

### 3. Setup Mobile Application

Open another terminal:

```bash
cd mobile
npm install
npx expo start
```

For a development client:

```bash
npx expo start --dev-client
```

## Production Deployment

The backend is hosted on Render and connected to MongoDB Atlas.

Android builds are managed through Expo Application Services (EAS).

Build the production APK:

```bash
eas build --profile production --platform android
```

## Security

- Passwords are hashed before database storage.
- JWT authentication protects authorized API operations.
- Environment variables are used for sensitive credentials.
- Secrets and environment files must not be committed to GitHub.

## Project Objective

The objective of LandConnect is to provide a centralized digital platform for land discovery, property management, and communication between buyers, sellers, and brokers.

## Developer

**Ramchandra Sharma**

GitHub: https://github.com/ramchandras

---

*LandConnect – Connecting people with the right land.*
