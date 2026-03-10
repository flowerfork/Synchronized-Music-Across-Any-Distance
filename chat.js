// chat.js - Cosmic messaging system

class CosmicChat {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        this.options = {
            roomId: options.roomId || "default",
            userId: options.userId || "user-" + Math.random().toString(36).slice(2, 11),
            userName: options.userName || "Cosmic Traveler",
            userColor: options.userColor || "gold",
            socket: options.socket || null,
            ...options
        };

        this.messages = [];
        this.renderedMessageIds = new Set();
        this.typingUsers = new Set();
        this.socket = null;
        this.typingTimeout = null;

        this.init();
    }

    init() {
        this.messageContainer = this.container.classList.contains("messages-container")
            ? this.container
            : this.container.querySelector(".messages-container");
        this.input = document.getElementById("message-input");
        this.sendButton = document.getElementById("send-button");
        this.typingIndicator = document.getElementById("typing-indicator");

        this.bindEvents();
        this.connectSocket();
    }

    bindEvents() {
        if (this.input) {
            this.input.addEventListener("input", () => {
                if (this.sendButton) {
                    this.sendButton.disabled = !this.input.value.trim();
                }
                this.emitTyping();
            });

            this.input.addEventListener("keypress", (e) => {
                if (e.key === "Enter" && this.input.value.trim()) {
                    this.sendMessage();
                }
            });
        }

        if (this.sendButton) {
            this.sendButton.addEventListener("click", () => this.sendMessage());
        }
    }

    connectSocket() {
        if (this.options.socket) {
            this.socket = this.options.socket;
        } else if (typeof io === "function") {
            this.socket = io();
        }

        if (!this.socket) {
            console.warn("Socket.IO client is not available. Chat will not sync live.");
            return;
        }

        this.socket.on("new-message", (message) => {
            if (!message || message.roomId !== this.options.roomId) return;
            const isOwn = message.sender?.id === this.options.userId;
            this.addMessage(message, isOwn);
        });

        this.socket.on("user-typing", ({ userId, roomId }) => {
            if (!userId || roomId !== this.options.roomId || userId === this.options.userId) return;
            this.showTypingIndicator(userId);
        });
    }

    sendMessage(content = null) {
        const inputValue = this.input ? this.input.value.trim() : "";
        const messageContent = content || inputValue;
        if (!messageContent) return;

        const message = {
            id: "msg-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
            roomId: this.options.roomId,
            content: messageContent,
            sender: {
                id: this.options.userId,
                name: this.options.userName,
                color: this.options.userColor
            },
            timestamp: Date.now(),
            type: "text"
        };

        this.addMessage(message, true);

        if (this.input) {
            this.input.value = "";
        }
        if (this.sendButton) {
            this.sendButton.disabled = true;
        }

        if (this.socket) {
            this.socket.emit("send-message", {
                roomId: this.options.roomId,
                message
            });
        }
    }

    addMessage(message, isOwn) {
        if (!message || !this.messageContainer || this.renderedMessageIds.has(message.id)) return;

        this.messages.push(message);
        this.renderedMessageIds.add(message.id);

        const messageEl = document.createElement("div");
        messageEl.className = `message ${isOwn ? "own" : "other"} ${message.sender?.color || "silver"}`;
        messageEl.id = message.id;

        const time = new Date(message.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

        const senderName = isOwn ? "You" : (message.sender?.name || "Stargazer");
        const content = this.escapeHtml(message.content || "");

        messageEl.innerHTML = `
            <div class="message-tail"></div>
            <div class="message-content">
                <div class="message-header">
                    <span class="sender-name">${senderName}</span>
                    <span class="message-time">${time}</span>
                </div>
                <p class="message-text">${content}</p>
            </div>
        `;

        this.messageContainer.appendChild(messageEl);
        this.scrollToBottom();

        const welcome = this.messageContainer.querySelector(".message-welcome");
        if (welcome) welcome.remove();
    }

    emitTyping() {
        if (!this.socket) return;

        this.socket.emit("typing", { roomId: this.options.roomId });

        if (this.typingTimeout) {
            clearTimeout(this.typingTimeout);
        }

        this.typingTimeout = setTimeout(() => {
            if (this.typingIndicator) {
                this.typingIndicator.style.display = "none";
                this.typingIndicator.textContent = "";
            }
        }, 2000);
    }

    showTypingIndicator(userId) {
        this.typingUsers.add(userId);
        this.updateTypingIndicator();

        setTimeout(() => {
            this.typingUsers.delete(userId);
            this.updateTypingIndicator();
        }, 1200);
    }

    updateTypingIndicator() {
        if (!this.typingIndicator) return;

        if (this.typingUsers.size === 0) {
            this.typingIndicator.style.display = "none";
            this.typingIndicator.textContent = "";
            return;
        }

        this.typingIndicator.textContent = "Stargazer is typing...";
        this.typingIndicator.style.display = "block";
    }

    scrollToBottom() {
        if (!this.messageContainer) return;
        this.messageContainer.scrollTop = this.messageContainer.scrollHeight;
    }

    escapeHtml(text) {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
}

window.CosmicChat = CosmicChat;
