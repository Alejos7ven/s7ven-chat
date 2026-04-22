# S7VEN Chat 🚀

A real-time, multi-user chat application built with **React**, **GraphQL (Apollo)**, and **Sequelize (SQLite)**. It features a sleek dark-mode design, real-time messaging, typing indicators, and user presence tracking.

## ✨ Features

- **Real-time Messaging**: Instant message delivery using GraphQL Subscriptions (WebSockets).
- **Presence Indicators**: See who is online with real-time status dots.
- **Typing Indicators**: Visual feedback when someone is typing to you.
- **Responsive Design**: Optimized for both Desktop and Mobile (preventing iOS zoom and handling dynamic viewport heights).
- **JWT Authentication**: Secure login and registration system.
- **Glassmorphism UI**: Modern aesthetic with blurred backgrounds and sleek gradients.

## 🛠️ Tech Stack

- **Frontend**: React (Vite), TypeScript, Apollo Client, Redux Toolkit, Lucide React.
- **Backend**: Node.js, Express, Apollo Server, GraphQL, Sequelize (SQLite), JWT.

## 🚀 Getting Started

### Prerequisites

- Node.js (v16+)
- npm or yarn

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/react-chat.git
   cd react-chat
   ```

2. **Backend Setup**:
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Start the server
   npm start
   ```

3. **Frontend Setup**:
   ```bash
   cd ../frontend
   npm install
   # Start the development server
   npm run dev
   ```

## 📝 Environment Variables

Create a `.env` file in the `backend` folder with the following:

```env
PORT=4000
JWT_SECRET=your_super_secret_key
```

## 📱 Mobile Optimization

The app is fully responsive and handles:
- **100dvh**: Ensures the UI fills the screen stably on mobile browsers despite shifting toolbars.
- **Non-Zoom Inputs**: Prevents automatic zooming when focusing inputs on iOS.

---

Built with ❤️ by [Alejos7ven](https://github.com/Alejos7ven)
