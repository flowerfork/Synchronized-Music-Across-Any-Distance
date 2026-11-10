# 🌌 SYNCHRONISED MUSIC ACROSS ANY DISTANCE

### *Two people. Two places. One shared universe of music.*

What if distance didn't matter when it came to sharing your favourite songs?

**Synchronised Music Across Any Distance** is a web application built around that idea. It lets two people listen to music together in real time, chat while listening, and share a little virtual space even when they're miles apart.

The application brings this experience to life through a cosmic-themed interface, where users are represented by two stars that move closer when both are online. From synchronized music and shooting-star messages to shared constellations, every feature is designed to make listening together feel a little more special.

---

## ✨ Features

### 🎵 Listen Together
- Listen to the same song with another person in real time.
- Synchronize play, pause, and playback positions.
- Keep both users' music playback in sync using Socket.io.

### 💬 Cosmic Chat
- Send messages instantly while listening together.
- Messages appear as shooting stars across the screen.
- Chat without leaving the shared listening experience.

### 📍 Distance, Made Beautiful
- Calculate the geographical distance between both users.
- Use the Haversine formula for accurate distance calculation.
- Display distance in kilometers with creative, poetic interpretations.

### 🌙 Under the Same Moon
- A moon animation appears when both users are listening together.
- Displays the message "Under the same moon 🌙".
- Adds a visual reminder that two people can share a moment from different places.

### ⭐ Twin Stars
- Two stars represent the connected users.
- Gold and silver visual styling.
- The stars orbit closer when both users are online.

### 🌃 Midnight Mode
- Automatically detects late-night hours.
- Changes the interface to a darker nighttime theme.
- Creates a more relaxed atmosphere for late-night listening.

### 🌠 Shared Constellation
- Turns played songs into glowing stars.
- Connects the stars to create a shared constellation.
- Builds a visual collection of songs and memories.

---

## 🎨 The Design

The interface takes inspiration from cosmic visuals and ethereal fantasy aesthetics.

The design focuses on:
- Deep midnight backgrounds.
- Soft glowing stars and celestial elements.
- Muted gold, silver, and cosmic colours.
- Smooth animations and subtle transitions.
- A clean interface that keeps the experience immersive.

The idea is to make the application feel less like an ordinary music player and more like a small universe shared by two people.

---

## 🛠️ Built With

| Technology | What it's used for |
|---|---|
| HTML5 | Structuring the application |
| CSS3 | Styling, animations and responsive design |
| JavaScript | Application logic and interactivity |
| Node.js | Running the backend |
| Express.js | Handling server-side functionality |
| Socket.io | Real-time communication and music synchronization |

---

## 🏗️ How It Works

The application uses a client-server architecture.

**Frontend**
- Displays the galaxy-themed interface.
- Handles music controls and user interactions.
- Displays chat messages, distance and animations.

**Backend**
- Runs on Node.js and Express.js.
- Creates and manages listening rooms.
- Tracks connected users and their status.
- Handles communication between users.

**Real-Time Communication**
- Socket.io manages live connections.
- Shares playback events between users.
- Broadcasts chat messages.
- Updates connection status.

**Data Management**
- Stores room and user information.
- Maintains playback state.
- Organizes the song library.
- Keeps track of messages and shared listening activity.

---

## 📁 Project Structure

The project is organized around separate frontend and backend responsibilities.

```text
project/
│
├── public/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── assets/
│
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

*The structure above is an example. Update it to match your actual project folders and files.*

---

## 🚀 Getting Started

Want to run the project on your computer? Follow these steps.

### Requirements

- Node.js
- npm
- A code editor (VS Code recommended)
- A modern web browser

### 1. Clone the repository

```bash
git clone https://github.com/flowerfork/YOUR-REPOSITORY-NAME.git
```

### 2. Open the project folder

```bash
cd YOUR-REPOSITORY-NAME
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the server

```bash
node server.js
```

### 5. Open the application

Visit the following address in your browser:

```text
http://localhost:3000
```

*Make sure the port matches the one configured in your server.js file.*

---

## 🔭 What's Next?

There is plenty of room to expand this project. Some ideas for future improvements include:

- Integrating music streaming APIs.
- Adding AI-powered, mood-based music recommendations.
- Supporting more users in a single listening room.
- Improving playback synchronization and latency handling.
- Saving chat history and previously played songs.
- Adding more interactive themes and constellation effects.

---

## 🎯 Why This Project?

This project explores how web development and real-time communication can bring people together in simple but meaningful ways.

It combines frontend design, backend development, JavaScript, data structures, and real-time technologies to create something beyond a conventional music player.

---

## 👩‍💻 Developer

**Mahathi Chekka**  
B.Tech, Artificial Intelligence & Data Science  
KL University, Hyderabad

**Roll Number:** 2520080030

---

## 🌙 A Little Thought Behind the Project

*Distance is measured in kilometers, but connection is created through moments.*

Two people, listening to the same song, looking at the same virtual sky.

**SYNCHRONISED MUSIC ACROSS ANY DISTANCE** ✨ 
