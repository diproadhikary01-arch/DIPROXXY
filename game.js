
// ========================================
// DIPROXXY - CLASSIC 2D GAME ENGINE
// Version 0.2
// ========================================

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const hpText = document.getElementById("hp");
const scoreText = document.getElementById("score");
const menu = document.getElementById("menu");
const controls = document.getElementById("controls");

let W = innerWidth;
let H = innerHeight;

let running = false;
let animationId = null;
let score = 0;
let lastBotSpawn = 0;

const FLOOR_HEIGHT = 70;

const input = {
    left: false,
    right: false,
    jump: false,
    jet: false,
    shoot: false
};

let player;
let bots = [];
let bullets = [];
let particles = [];

// ========================================
// CANVAS SIZE
// ========================================

function resizeCanvas() {
    W = innerWidth;
    H = innerHeight;

    canvas.width = W;
    canvas.height = H;
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// ========================================
// PLAYER
// ========================================

function createPlayer() {
    return {
        x: 100,
        y: H - FLOOR_HEIGHT - 60,
        vx: 0,
        vy: 0,
        width: 30,
        height: 43,
        hp: 100,
        direction: 1,
        onGround: false,
        alive: true
    };
}

// ========================================
// BOT
// ========================================

function createBot(x) {
    return {
        x,
        y: H - FLOOR_HEIGHT - 60,
        vx: 0,
        vy: 0,
        hp: 3,
        width: 30,
        height: 43,
        direction: -1,
        alive: true
    };
}

function spawnBots() {
    bots = [];

    for (let i = 0; i < 4; i++) {
        bots.push(createBot(W * 0.45 + i * 75));
    }
}

// ========================================
// GAME START
// ========================================

function startGame() {
    if (running) return;

    score = 0;
    bullets = [];
    particles = [];
    lastBotSpawn = Date.now();

    player = createPlayer();

    spawnBots();

    menu.style.display = "none";
    controls.style.display = "flex";

    running = true;

    showWeapon();
    updateHUD();

    cancelAnimationFrame(animationId);
    gameLoop();
}

// ========================================
// PLAYER MOVEMENT
// ========================================

function updatePlayer() {
    if (!player.alive) return;

    const acceleration = 0.65;
    const maxSpeed = 4;

    if (input.left) {
        player.vx -= acceleration;
        player.direction = -1;
    }

    if (input.right) {
        player.vx += acceleration;
        player.direction = 1;
    }

    if (!input.left && !input.right) {
        player.vx *= 0.82;
    }

    player.vx = Math.max(
        -maxSpeed,
        Math.min(maxSpeed, player.vx)
    );

    // Jump
    if (input.jump && player.onGround) {
        player.vy = -10;
        player.onGround = false;
    }

    // Jetpack
    if (input.jet) {
        player.vy -= 0.55;
    }

    // Gravity
    player.vy += 0.42;
    player.vy = Math.min(player.vy, 9);

    player.x += player.vx;
    player.y += player.vy;

    // World boundaries
    player.x = Math.max(
        0,
        Math.min(W - player.width, player.x)
    );

    // Ground collision
    const floor = H - FLOOR_HEIGHT;

    if (player.y + player.height >= floor) {
        player.y = floor - player.height;
        player.vy = 0;
        player.onGround = true;
    } else {
        player.onGround = false;
    }

    // Screen boundary
    if (player.y < 0) {
        player.y = 0;
        player.vy = 0;
    }
}

// ========================================
// SHOOTING - WEAPON SYSTEM
// ========================================

function shoot() {
    if (!input.shoot || !player.alive) return;

    if (typeof WeaponSystem === "undefined") return;

    const shots = WeaponSystem.shoot(
        player.x + player.width / 2,
        player.y + 18,
        player.direction
    );

    bullets.push(...shots);
}

// ========================================
// BOT AI
// ========================================

function updateBots() {
    bots.forEach(bot => {
        if (!bot.alive) return;

        const distance = player.x - bot.x;

        if (Math.abs(distance) < 450) {
            bot.direction = distance > 0 ? 1 : -1;
            bot.vx = bot.direction * 1.1;
        } else {
            bot.vx = 0;
        }

        bot.x += bot.vx;

        bot.x = Math.max(
            0,
            Math.min(W - bot.width, bot.x)
        );

        // Bot gravity
        bot.vy += 0.4;
        bot.y += bot.vy;

        const floor = H - FLOOR_HEIGHT;

        if (bot.y + bot.height >= floor) {
            bot.y = floor - bot.height;
            bot.vy = 0;
        }
    });

    bots = bots.filter(bot => bot.alive);

    // Respawn bots
    if (
        bots.length < 4 &&
        Date.now() - lastBotSpawn > 2000
    ) {
        bots.push(createBot(W - 60));
        lastBotSpawn = Date.now();
    }
}

// ========================================
// BULLET SYSTEM
// ========================================

function updateBullets() {
    bullets.forEach(bullet => {
        if (bullet.life <= 0) return;

        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        bullet.life--;

        if (bullet.owner === "player") {
            bots.forEach(bot => {
                if (!bot.alive || bullet.life <= 0) return;

                const hit =
                    bullet.x > bot.x - 5 &&
                    bullet.x < bot.x + bot.width + 5 &&
                    bullet.y > bot.y - 5 &&
                    bullet.y < bot.y + bot.height;

                if (hit) {
                    bot.hp -= bullet.damage || 1;
                    bullet.life = 0;

                    if (bot.hp <= 0) {
                        bot.alive = false;
                        score += 10;

                        createParticles(
                            bot.x + 15,
                            bot.y + 15
                        );
                    }
                }
            });
        }
    });

    bullets = bullets.filter(b =>
        b.life > 0 &&
        b.x > -20 &&
        b.x < W + 20 &&
        b.y > -20 &&
        b.y < H + 20
    );
}

// ========================================
// PARTICLES
// ========================================

function createParticles(x, y) {
    for (let i = 0; i < 8; i++) {
        particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            life: 25
        });
    }
}

function updateParticles() {
    particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
    });

    particles = particles.filter(p => p.life > 0);
}

// ========================================
// DRAW PLAYER
// ========================================

function drawCharacter(character, color) {
    ctx.save();

    // Body
    ctx.fillStyle = color;
    ctx.fillRect(
        character.x,
        character.y,
        character.width,
        character.height
    );

    // Head
    ctx.fillStyle = "#f0c39c";
    ctx.fillRect(
        character.x + 5,
        character.y - 15,
        21,
        19
    );

    // Helmet
    ctx.fillStyle = "#303b49";
    ctx.fillRect(
        character.x + 3,
        character.y - 17,
        25,
        6
    );

    // Legs
    ctx.fillStyle = "#242a30";

    ctx.fillRect(
        character.x + 4,
        character.y + 43,
        8,
        13
    );

    ctx.fillRect(
        character.x + 19,
        character.y + 43,
        8,
        13
    );

    // Weapon
    ctx.fillStyle = "#222";

    const gunX =
        character.direction === 1
            ? character.x + 23
            : character.x - 12;

    ctx.fillRect(
        gunX,
        character.y + 12,
        20,
        6
    );

    ctx.restore();
}

// ========================================
// BACKGROUND
// ========================================

function drawBackground() {
    const floor = H - FLOOR_HEIGHT;

    // Sky
    ctx.fillStyle = "#83b9d0";
    ctx.fillRect(0, 0, W, H);

    // Clouds
    ctx.fillStyle = "#ffffff80";

    for (let i = 0; i < 5; i++) {
        let x = (i * 190 + 60) % W;

        ctx.beginPath();
        ctx.arc(x, 90 + i % 2 * 30, 22, 0, Math.PI * 2);
        ctx.arc(x + 25, 90 + i % 2 * 30, 28, 0, Math.PI * 2);
        ctx.fill();
    }

    // Mountains
    ctx.fillStyle = "#668a96";

    ctx.beginPath();
    ctx.moveTo(0, floor);

    for (let x = 0; x <= W; x += 80) {
        ctx.lineTo(
            x,
            floor - 65 - Math.sin(x * 0.015) * 35
        );
    }

    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();

    // Ground
    ctx.fillStyle = "#526d43";
    ctx.fillRect(0, floor, W, FLOOR_HEIGHT);

    ctx.fillStyle = "#34472e";
    ctx.fillRect(0, floor + 12, W, 8);
}

// ========================================
// DRAW GAME
// ========================================

function drawGame() {
    ctx.clearRect(0, 0, W, H);

    drawBackground();

    // Player
    drawCharacter(player, "#293e58");

    // Bots
    bots.forEach(bot => {
        drawCharacter(bot, "#a52d32");
    });

    // Bullets
    bullets.forEach(bullet => {
        ctx.fillStyle = bullet.color || "#ffe66b";

        ctx.fillRect(
            bullet.x,
            bullet.y,
            12,
            5
        );
    });

    // Particles
    particles.forEach(p => {
        ctx.fillStyle = "#ffbb55";
        ctx.globalAlpha = p.life / 25;

        ctx.fillRect(p.x, p.y, 4, 4);

        ctx.globalAlpha = 1;
    });
}

// ========================================
// HUD
// ========================================

function updateHUD() {
    hpText.textContent = player.hp;
    scoreText.textContent = score;
}

// ========================================
// MAIN GAME LOOP
// ========================================

function gameLoop() {
    if (!running) return;

    updatePlayer();
    updateBots();

    shoot();

    updateBullets();
    updateParticles();

    drawGame();
    updateHUD();

    animationId = requestAnimationFrame(gameLoop);
}

// ========================================
// MOBILE CONTROLS
// ========================================

function bindButton(id, action) {
    const button = document.getElementById(id);

    if (!button) return;

    button.addEventListener("pointerdown", e => {
        e.preventDefault();

        input[action] = true;

        button.setPointerCapture(e.pointerId);
    });

    const release = () => {
        input[action] = false;
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
}

bindButton("left", "left");
bindButton("right", "right");
bindButton("jump", "jump");
bindButton("jet", "jet");
bindButton("shoot", "shoot");

// ========================================
// KEYBOARD CONTROLS
// ========================================

window.addEventListener("keydown", e => {
    if (e.code === "ArrowLeft" || e.code === "KeyA")
        input.left = true;

    if (e.code === "ArrowRight" || e.code === "KeyD")
        input.right = true;

    if (e.code === "Space")
        input.jump = true;

    if (e.code === "KeyW")
        input.jet = true;

    if (e.code === "KeyF")
        input.shoot = true;
});

window.addEventListener("keyup", e => {
    if (e.code === "ArrowLeft" || e.code === "KeyA")
        input.left = false;

    if (e.code === "ArrowRight" || e.code === "KeyD")
        input.right = false;

    if (e.code === "Space")
        input.jump = false;

    if (e.code === "KeyW")
        input.jet = false;

    if (e.code === "KeyF")
        input.shoot = false;
});

// ========================================
// GAME ENGINE READY
// ========================================

console.log("DIPROXXY GAME ENGINE LOADED");
