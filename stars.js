// stars.js - Canvas starfield background

class StarField {
    constructor(canvasId, options = {}) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;

        this.ctx = this.canvas.getContext("2d");
        this.options = {
            starCount: options.starCount || 250,
            shootingStarChance: options.shootingStarChance || 0.0015
        };

        this.stars = [];
        this.shootingStars = [];
        this.midnightMode = false;
        this.rafId = null;

        this.resize = this.resize.bind(this);
        this.animate = this.animate.bind(this);

        this.resize();
        this.createStars();
        window.addEventListener("resize", this.resize);
        this.animate();
    }

    resize() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createStars() {
        this.stars = [];
        for (let i = 0; i < this.options.starCount; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                r: Math.random() * 1.6 + 0.2,
                a: Math.random() * 0.8 + 0.2,
                tw: Math.random() * 0.02 + 0.004
            });
        }
    }

    spawnShootingStar() {
        this.shootingStars.push({
            x: Math.random() * this.canvas.width,
            y: Math.random() * (this.canvas.height * 0.45),
            vx: Math.random() * 8 + 8,
            vy: Math.random() * 2 + 1.5,
            len: Math.random() * 80 + 50,
            life: 1
        });
    }

    drawBackground() {
        const c1 = this.midnightMode ? "#02040f" : "#020b2d";
        const c2 = this.midnightMode ? "#050a1f" : "#081540";
        const g = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        g.addColorStop(0, c1);
        g.addColorStop(1, c2);
        this.ctx.fillStyle = g;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    drawStars() {
        for (const s of this.stars) {
            s.a += (Math.random() - 0.5) * s.tw;
            if (s.a < 0.15) s.a = 0.15;
            if (s.a > 1) s.a = 1;

            this.ctx.beginPath();
            this.ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(255,255,255,${s.a})`;
            this.ctx.fill();
        }
    }

    drawShootingStars() {
        for (let i = this.shootingStars.length - 1; i >= 0; i--) {
            const s = this.shootingStars[i];

            const tailX = s.x - s.vx * (s.len / 20);
            const tailY = s.y - s.vy * (s.len / 20);

            const g = this.ctx.createLinearGradient(s.x, s.y, tailX, tailY);
            g.addColorStop(0, `rgba(255,255,255,${s.life})`);
            g.addColorStop(1, "rgba(255,255,255,0)");

            this.ctx.strokeStyle = g;
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(s.x, s.y);
            this.ctx.lineTo(tailX, tailY);
            this.ctx.stroke();

            s.x += s.vx;
            s.y += s.vy;
            s.life -= 0.015;

            if (s.life <= 0) {
                this.shootingStars.splice(i, 1);
            }
        }
    }

    animate() {
        if (!this.ctx || !this.canvas) return;

        this.drawBackground();
        this.drawStars();

        if (Math.random() < this.options.shootingStarChance) {
            this.spawnShootingStar();
        }
        this.drawShootingStars();

        this.rafId = requestAnimationFrame(this.animate);
    }

    setMidnightMode(enabled) {
        this.midnightMode = !!enabled;
    }

    destroy() {
        if (this.rafId) cancelAnimationFrame(this.rafId);
        window.removeEventListener("resize", this.resize);
    }
}

window.StarField = StarField;
