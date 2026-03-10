const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Serve static files from current directory
app.use(express.static(__dirname));

// Store rooms in memory
const rooms = new Map();
const users = new Map();

io.on('connection', (socket) => {
    console.log('🌌 New cosmic connection:', socket.id);

    // Create room
    socket.on('create-room', (data) => {
        const { userName, roomCode } = data;
        console.log(`📡 Creating room: ${roomCode} for ${userName}`);

        if (!roomCode) {
            socket.emit('room-error', { message: 'Invalid room code' });
            return;
        }

        if (rooms.has(roomCode)) {
            socket.emit('room-error', { message: 'Room code already exists. Try again.' });
            return;
        }
        
        rooms.set(roomCode, {
            users: [{
                id: socket.id,
                name: userName,
                color: 'gold'
            }]
        });
        
        users.set(socket.id, { roomId: roomCode, name: userName });
        socket.join(roomCode);
        socket.emit('room-created', { roomCode, userName });
        console.log(`✅ Room ${roomCode} created`);
    });

    // Join room
    socket.on('join-room', (data) => {
        const { roomCode, userName } = data;
        console.log(`📡 Joining room: ${roomCode} as ${userName}`);
        
        const room = rooms.get(roomCode);
        if (!room) {
            socket.emit('room-error', { message: 'Room not found' });
            return;
        }
        
        if (room.users.length >= 2) {
            socket.emit('room-error', { message: 'Room is full' });
            return;
        }
        
        room.users.push({
            id: socket.id,
            name: userName,
            color: 'silver'
        });
        
        users.set(socket.id, { roomId: roomCode, name: userName });
        socket.join(roomCode);

        socket.emit('join-success', { roomCode, users: room.users });
        
        // Notify both users
        io.to(roomCode).emit('user-joined', { users: room.users });
        io.to(roomCode).emit('both-online');
        
        console.log(`✅ ${userName} joined ${roomCode}`);
    });

    // Chat messages
    socket.on('send-message', (data) => {
        const { roomId, message } = data;
        io.to(roomId).emit('new-message', message);
    });

    // Typing indicator
    socket.on('typing', (data) => {
        const { roomId } = data;
        socket.to(roomId).emit('user-typing', { userId: socket.id });
    });

    // Playback sync
    socket.on('play', (data) => {
        const { roomId, currentTime, songId } = data;
        socket.to(roomId).emit('sync-play', { currentTime, songId });
    });

    socket.on('pause', (data) => {
        const { roomId, currentTime } = data;
        socket.to(roomId).emit('sync-pause', { currentTime });
    });

    socket.on('seek', (data) => {
        const { roomId, currentTime } = data;
        socket.to(roomId).emit('sync-seek', { currentTime });
    });

    // Disconnect
    socket.on('disconnect', () => {
        console.log('👋 User disconnected:', socket.id);
        const user = users.get(socket.id);
        
        if (user) {
            const room = rooms.get(user.roomId);
            if (room) {
                room.users = room.users.filter(u => u.id !== socket.id);
                socket.to(user.roomId).emit('user-left', { userId: socket.id });
                
                // Delete room if empty
                if (room.users.length === 0) {
                    rooms.delete(user.roomId);
                    console.log(`🗑️ Room ${user.roomId} deleted`);
                }
            }
            users.delete(socket.id);
        }
    });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`
    ╔══════════════════════════════════════╗
    ║  🌌 COSMIC CONNECTION SERVER READY  ║
    ╠══════════════════════════════════════╣
    ║  📍 Local: http://localhost:${PORT}     ║
    ║  🚀 Share with friend!                ║
    ╚══════════════════════════════════════╝
    `);
});
