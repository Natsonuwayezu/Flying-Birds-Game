class FlappyBird {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Game state
        this.gameState = 'start'; // 'start', 'playing', 'paused', 'gameOver'
        this.score = 0;
        this.bestScore = localStorage.getItem('flappyBirdBest') || 0;
        this.isMuted = localStorage.getItem('flappyBirdMuted') === 'true';
        
        // Game objects
        this.bird = null;
        this.pipes = [];
        this.particles = [];
        
        // Game settings - Slightly more challenging
        this.gravity = 0.2;
        this.jumpForce = -4;
        this.pipeSpeed = 2;
        this.pipeGap = 250;
        this.pipeWidth = 70;
        
        // Animation
        this.lastTime = 0;
        this.animationId = null;
        
        // UI elements
        this.elements = {
            overlay: document.getElementById('gameOverlay'),
            startScreen: document.getElementById('startScreen'),
            gameOverScreen: document.getElementById('gameOverScreen'),
            currentScore: document.getElementById('current-score'),
            bestScore: document.getElementById('best-score'),
            finalScore: document.getElementById('finalScore'),
            newBest: document.getElementById('newBest'),
            startBtn: document.getElementById('startBtn'),
            restartBtn: document.getElementById('restartBtn'),
            pauseBtn: document.getElementById('pauseBtn'),
            muteBtn: document.getElementById('muteBtn')
        };
        
        this.init();
    }
    
    init() {
        this.resizeCanvas();
        this.setupEventListeners();
        this.updateUI();
        this.createParticles();
        this.gameLoop();
    }
    
    resizeCanvas() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        
        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;
        
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        
        // Update canvas dimensions for game logic
        this.canvasWidth = rect.width;
        this.canvasHeight = rect.height;
    }
    
    setupEventListeners() {
        // Window resize
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Game controls
        this.elements.startBtn.addEventListener('click', () => this.startGame());
        this.elements.restartBtn.addEventListener('click', () => this.startGame());
        this.elements.pauseBtn.addEventListener('click', () => this.togglePause());
        this.elements.muteBtn.addEventListener('click', () => this.toggleMute());
        
        // Input handlers
        this.canvas.addEventListener('click', () => this.handleInput());
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.handleInput();
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.handleInput();
            }
            if (e.code === 'KeyP') {
                this.togglePause();
            }
        });
        
        // Prevent context menu on canvas
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    
    handleInput() {
        if (this.gameState === 'playing') {
            this.bird.flap();
            this.playSound('flap');
        }
    }
    
    startGame() {
        // Ensure canvas is properly sized
        this.resizeCanvas();
        
        // Safety check for canvas dimensions
        if (this.canvasWidth <= 0 || this.canvasHeight <= 0) {
            console.warn('Canvas not properly initialized, retrying...');
            setTimeout(() => this.startGame(), 100);
            return;
        }
        
        this.gameState = 'playing';
        this.score = 0;
        this.pipes = [];
        this.particles = [];
        
        // Create bird (ensure canvas dimensions are available)
        this.bird = new Bird(this.canvasWidth * 0.2, this.canvasHeight * 0.5);
        
        // Hide overlay
        this.elements.overlay.style.display = 'none';
        
        // Update pause button
        this.elements.pauseBtn.textContent = '⏸️ Pause';
        
        this.updateUI();
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.elements.pauseBtn.textContent = '▶️ Resume';
            this.elements.overlay.style.display = 'flex';
            this.elements.startScreen.style.display = 'block';
            this.elements.gameOverScreen.style.display = 'none';
            this.elements.startScreen.querySelector('h2').textContent = 'Paused';
            this.elements.startScreen.querySelector('p').textContent = 'Tap to resume';
            this.elements.startBtn.textContent = 'Resume';
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.elements.pauseBtn.textContent = '⏸️ Pause';
            this.elements.overlay.style.display = 'none';
        }
    }
    
    toggleMute() {
        this.isMuted = !this.isMuted;
        localStorage.setItem('flappyBirdMuted', this.isMuted);
        this.updateUI();
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        
        // Update best score
        const isNewBest = this.score > this.bestScore;
        if (isNewBest) {
            this.bestScore = this.score;
            localStorage.setItem('flappyBirdBest', this.bestScore);
        }
        
        // Show game over screen
        this.elements.overlay.style.display = 'flex';
        this.elements.startScreen.style.display = 'none';
        this.elements.gameOverScreen.style.display = 'block';
        this.elements.finalScore.textContent = this.score;
        this.elements.newBest.style.display = isNewBest ? 'block' : 'none';
        
        this.updateUI();
        this.playSound('gameOver');
    }
    
    updateUI() {
        this.elements.currentScore.textContent = this.score;
        this.elements.bestScore.textContent = this.bestScore;
        this.elements.muteBtn.textContent = this.isMuted ? '🔇 Sound' : '🔊 Sound';
    }
    
    createParticles() {
        // Create floating background particles
        for (let i = 0; i < 20; i++) {
            this.particles.push({
                x: Math.random() * this.canvasWidth,
                y: Math.random() * this.canvasHeight,
                size: Math.random() * 3 + 1,
                speedX: Math.random() * 0.5 - 0.25,
                speedY: Math.random() * 0.5 - 0.25,
                opacity: Math.random() * 0.5 + 0.1,
                color: Math.random() > 0.5 ? '#ffffff' : '#f0f8ff'
            });
        }
    }
    
    updateParticles() {
        this.particles.forEach(particle => {
            particle.x += particle.speedX;
            particle.y += particle.speedY;
            
            // Wrap around screen
            if (particle.x < 0) particle.x = this.canvasWidth;
            if (particle.x > this.canvasWidth) particle.x = 0;
            if (particle.y < 0) particle.y = this.canvasHeight;
            if (particle.y > this.canvasHeight) particle.y = 0;
        });
    }
    
    update(deltaTime) {
        if (this.gameState !== 'playing') return;
        
        // Update bird
        this.bird.update(deltaTime);
        
        // Check ground collision (bird positioned from center) - More forgiving
        const collisionSize = this.bird.size * 0.8;
        if (this.bird.y + collisionSize / 2 > this.canvasHeight - 20 || this.bird.y - collisionSize / 2 < 0) {
            this.gameOver();
            return;
        }
        
        // Update pipes
        this.updatePipes(deltaTime);
        
        // Update particles
        this.updateParticles();
    }
    
    updatePipes(deltaTime) {
        // Don't add pipes during grace period
        const timeSinceStart = Date.now() - this.bird.gameStartTime;
        const graceActive = timeSinceStart < this.bird.gracePeriod;
        
        // Add new pipes (but not during grace period) - Slightly closer spacing
        if (!graceActive && (this.pipes.length === 0 || this.pipes[this.pipes.length - 1].x < this.canvasWidth - 380)) {
            this.addPipe();
        }
        
        // Update existing pipes
        this.pipes.forEach((pipe, index) => {
            pipe.x -= this.pipeSpeed;
            
            // Check if pipe passed bird (score)
            if (!pipe.scored && pipe.x + this.pipeWidth < this.bird.x) {
                pipe.scored = true;
                this.score++;
                this.playSound('score');
                this.updateUI();
            }
            
            // Check collision
            if (this.checkCollision(this.bird, pipe)) {
                this.gameOver();
                return;
            }
        });
        
        // Remove off-screen pipes
        this.pipes = this.pipes.filter(pipe => pipe.x + this.pipeWidth > 0);
    }
    
    addPipe() {
        const minHeight = 60; // More generous minimum
        const maxHeight = this.canvasHeight - this.pipeGap - minHeight - 20;
        
        // Bias towards center positions for easier gameplay (slightly reduced bias)
        const centerBias = 0.2;
        const randomFactor = (Math.random() - 0.5) * (1 - centerBias);
        const centerPosition = (minHeight + maxHeight) / 2;
        const topHeight = centerPosition + randomFactor * (maxHeight - minHeight);
        
        this.pipes.push({
            x: this.canvasWidth,
            topHeight: Math.max(minHeight, Math.min(maxHeight, topHeight)),
            bottomY: Math.max(minHeight, Math.min(maxHeight, topHeight)) + this.pipeGap,
            scored: false
        });
    }
    
    checkCollision(bird, pipe) {
        // Slightly smaller collision box for more forgiving gameplay
        const collisionSize = bird.size * 0.8;
        const birdLeft = bird.x - collisionSize / 2;
        const birdRight = bird.x + collisionSize / 2;
        const birdTop = bird.y - collisionSize / 2;
        const birdBottom = bird.y + collisionSize / 2;
        
        const pipeLeft = pipe.x;
        const pipeRight = pipe.x + this.pipeWidth;
        
        // Check if bird is in pipe's X range
        if (birdRight > pipeLeft && birdLeft < pipeRight) {
            // Check collision with top or bottom pipe
            if (birdTop < pipe.topHeight || birdBottom > pipe.bottomY) {
                return true;
            }
        }
        
        return false;
    }
    
    render() {
        // Clear canvas with gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvasHeight);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(0.7, '#87CEEB');
        gradient.addColorStop(1, '#90EE90');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        // Render particles
        this.renderParticles();
        
        // Render ground
        this.renderGround();
        
        // Render pipes
        this.pipes.forEach(pipe => this.renderPipe(pipe));
        
        // Render bird
        if (this.bird) {
            this.bird.render(this.ctx);
            
            // Show grace period indicator
            const timeSinceStart = Date.now() - this.bird.gameStartTime;
            if (timeSinceStart < this.bird.gracePeriod) {
                this.renderGracePeriodIndicator();
            }
        }
        
        // Render clouds
        this.renderClouds();
    }
    
    renderParticles() {
        this.particles.forEach(particle => {
            this.ctx.save();
            this.ctx.globalAlpha = particle.opacity;
            this.ctx.fillStyle = particle.color;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        });
    }
    
    renderGround() {
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(0, this.canvasHeight - 20, this.canvasWidth, 20);
        
        // Grass texture
        this.ctx.fillStyle = '#228B22';
        this.ctx.fillRect(0, this.canvasHeight - 20, this.canvasWidth, 5);
    }
    
    renderPipe(pipe) {
        const gradient = this.ctx.createLinearGradient(pipe.x, 0, pipe.x + this.pipeWidth, 0);
        gradient.addColorStop(0, '#4CAF50');
        gradient.addColorStop(0.5, '#45a049');
        gradient.addColorStop(1, '#3d8b40');
        
        this.ctx.fillStyle = gradient;
        
        // Top pipe
        this.ctx.fillRect(pipe.x, 0, this.pipeWidth, pipe.topHeight);
        
        // Bottom pipe
        this.ctx.fillRect(pipe.x, pipe.bottomY, this.pipeWidth, this.canvasHeight - pipe.bottomY);
        
        // Pipe caps
        this.ctx.fillStyle = '#388E3C';
        this.ctx.fillRect(pipe.x - 5, pipe.topHeight - 30, this.pipeWidth + 10, 30);
        this.ctx.fillRect(pipe.x - 5, pipe.bottomY, this.pipeWidth + 10, 30);
    }
    
    renderClouds() {
        // Simple cloud rendering
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        
        const cloudPositions = [
            { x: 50, y: 50 },
            { x: 200, y: 80 },
            { x: 350, y: 40 },
            { x: 100, y: 120 }
        ];
        
        cloudPositions.forEach(cloud => {
            this.renderCloud(cloud.x, cloud.y);
        });
    }
    
    renderCloud(x, y) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, 20, 0, Math.PI * 2);
        this.ctx.arc(x + 25, y, 35, 0, Math.PI * 2);
        this.ctx.arc(x + 50, y, 20, 0, Math.PI * 2);
        this.ctx.arc(x + 30, y - 20, 25, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    renderGracePeriodIndicator() {
        const timeSinceStart = Date.now() - this.bird.gameStartTime;
        const remaining = Math.max(0, this.bird.gracePeriod - timeSinceStart);
        const opacity = Math.sin((timeSinceStart / 300) % (Math.PI * 2)) * 0.3 + 0.7; // Slower pulse
        
        // Render "TAP TO START" message
        this.ctx.save();
        this.ctx.globalAlpha = opacity;
        this.ctx.fillStyle = '#ffffff';
        this.ctx.strokeStyle = '#333333';
        this.ctx.lineWidth = 2;
        this.ctx.font = 'bold 20px Arial'; // Slightly smaller font
        this.ctx.textAlign = 'center';
        
        const text = 'TAP TO FLAP! (Balanced Mode)';
        const x = this.canvasWidth / 2;
        const y = this.canvasHeight / 2 - 50;
        
        this.ctx.strokeText(text, x, y);
        this.ctx.fillText(text, x, y);
        this.ctx.restore();
    }
    
    playSound(type) {
        if (this.isMuted) return;
        
        // Simple audio feedback using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            switch (type) {
                case 'flap':
                    oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
                    oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.1);
                    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.1);
                    break;
                case 'score':
                    oscillator.frequency.setValueAtTime(500, audioContext.currentTime);
                    oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
                    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.2);
                    break;
                case 'gameOver':
                    oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
                    oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.5);
                    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.5);
                    break;
            }
        } catch (e) {
            console.log('Audio not supported');
        }
    }
    
    gameLoop(currentTime = 0) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.render();
        
        this.animationId = requestAnimationFrame((time) => this.gameLoop(time));
    }
}

class Bird {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.velocityY = -1; // Even gentler start
        this.size = 30;
        this.rotation = 0;
        this.flapAnimation = 0;
        this.gracePeriod = 2000; // Longer grace period (2 seconds)
        this.gameStartTime = Date.now();
    }
    
    flap() {
        this.velocityY = -4; // Slightly stronger flap to match increased gravity
        this.flapAnimation = 1;
        // End grace period on first flap
        this.gracePeriod = 0;
    }
    
    update(deltaTime) {
        // Check if grace period is over
        const timeSinceStart = Date.now() - this.gameStartTime;
        const graceActive = timeSinceStart < this.gracePeriod;
        
        // Apply gravity (slightly increased)
        if (graceActive) {
            this.velocityY += 0.08; // Slightly more gravity during grace period
        } else {
            this.velocityY += 0.2; // Moderately increased normal gravity
        }
        
        this.y += this.velocityY;
        
        // Update rotation based on velocity (much more subtle)
        this.rotation = Math.max(-0.15, Math.min(0.15, this.velocityY * 0.02));
        
        // Update flap animation
        this.flapAnimation = Math.max(0, this.flapAnimation - 0.05);
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        // Bird body (circle)
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size / 2);
        gradient.addColorStop(0, '#FFD700');
        gradient.addColorStop(1, '#FFA500');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Wing
        ctx.fillStyle = '#FF6347';
        ctx.beginPath();
        const wingFlap = this.flapAnimation * 5; // More subtle wing animation
        ctx.ellipse(-5, -5 + wingFlap, 15, 8, -0.3, 0, Math.PI * 2);
        ctx.fill();
        
        // Eye
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(8, -8, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(10, -6, 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Beak
        ctx.fillStyle = '#FF8C00';
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(25, -2);
        ctx.lineTo(25, 2);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const game = new FlappyBird();
    
    // Prevent scrolling on touch devices
    document.addEventListener('touchmove', (e) => {
        e.preventDefault();
    }, { passive: false });
    
    // Handle page visibility for auto-pause
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && game.gameState === 'playing') {
            game.togglePause();
        }
    });
});
