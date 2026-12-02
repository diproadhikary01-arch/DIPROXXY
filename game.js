
/* ========================================
   DIPROXXY - CLASSIC 2D GAME ENGINE
   VERSION 0.4
======================================== */

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const hpText = document.getElementById("hp");
const scoreText = document.getElementById("score");
const menu = document.getElementById("menu");
const controls = document.getElementById("controls");
const hud = document.getElementById("hud");
const gameOver = document.getElementById("gameOver");
const finalScore = document.getElementById("finalScore");
const grenadeText = document.getElementById("grenadeCount");
const settingsMenu = document.getElementById("settingsMenu");

let W = innerWidth;
let H = innerHeight;

let running = false;
let animationId = null;
let score = 0;
let lastBotSpawn = 0;
let lastPlayerDamage = 0;
let grenadeCount = 3;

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
let grenades = [];

/* ========================================
   LANDSCAPE REQUEST
======================================== */

function requestLandscape() {
    if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock("landscape").catch(() => {
            console.log("Landscape lock unavailable on this device.");
        });
    }
}

/* ========================================
   CANVAS RESIZE
======================================== */

function resizeCanvas() {
    W = innerWidth;
    H = innerHeight;

    canvas.width = W;
    canvas.height = H;
}

resizeCanvas();

window.addEventListener("resize", resizeCanvas);
window.addEventListener("orientationchange", resizeCanvas);

/* ========================================
   PLAYER
======================================== */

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

/* ========================================
   BOTS
======================================== */

function createBot(x) {
    return {
        x: Math.max(0, Math.min(W - 30, x)),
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

/* ========================================
   GAME START
======================================== */

function startGame() {
    if (running) return;

    requestLandscape();

    score = 0;
    bullets = [];
    particles = [];
    grenades = [];
    grenadeCount = 3;

    lastBotSpawn = Date.now();
    lastPlayerDamage = 0;

    player = createPlayer();
    spawnBots();

    if (menu) menu.style.display = "none";
    if (settingsMenu) settingsMenu.style.display = "none";
    if (gameOver) gameOver.style.display = "none";

    if (hud) hud.style.display = "flex";
    if (controls) controls.style.display = "flex";

    Object.keys(input).forEach(key => input[key] = false);

    running = true;

    if (typeof WeaponSystem !== "undefined") {
        WeaponSystem.reset();
    }

    updateHUD();

    cancelAnimationFrame(animationId);
    gameLoop();
}

/* ========================================
   RESTART
======================================== */

function restartGame() {
    running = false;
    cancelAnimationFrame(animationId);
    startGame();
}

/* ========================================
   BACK TO MENU
======================================== */

function backToMenu() {
    running = false;

    cancelAnimationFrame(animationId);

    Object.keys(input).forEach(key => input[key] = false);

    if (hud) hud.style.display = "none";
    if (controls) controls.style.display = "none";
    if (gameOver) gameOver.style.display = "none";
    if (settingsMenu) settingsMenu.style.display = "none";
    if (menu) menu.style.display = "flex";
}

/* ========================================
   GAME OVER
======================================== */

function showGameOver() {
    running = false;

    if (controls) controls.style.display = "none";
    if (gameOver) gameOver.style.display = "flex";
    if (finalScore) finalScore.textContent = score;

    cancelAnimationFrame(animationId);
}

/* ========================================
   PLAYER MOVEMENT
======================================== */

function updatePlayer() {
    if (!player || !player.alive) return;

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

    if (input.jump && player.onGround) {
        player.vy = -10;
        player.onGround = false;
    }

    if (input.jet) {
        player.vy -= 0.55;
    }

    player.vy += 0.42;
    player.vy = Math.min(player.vy, 9);

    player.x += player.vx;
    player.y += player.vy;

    player.x = Math.max(
        0,
        Math.min(W - player.width, player.x)
    );

    const floor = H - FLOOR_HEIGHT;

    if (player.y + player.height >= floor) {
        player.y = floor - player.height;
        player.vy = 0;
        player.onGround = true;
    } else {
        player.onGround = false;
    }

    if (player.y < 0) {
        player.y = 0;
        player.vy = 0;
    }
}

/* ========================================
   SHOOTING
======================================== */

function shoot() {
    if (!input.shoot || !player || !player.alive) return;

    if (typeof WeaponSystem === "undefined") return;

    const shots = WeaponSystem.shoot(
        player.x + player.width / 2,
        player.y + 18,
        player.direction
    );

    if (shots && shots.length) {
        bullets.push(...shots);
    }
}

/* ========================================
   BOT AI
======================================== */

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

        bot.vy += 0.4;
        bot.y += bot.vy;

        const floor = H - FLOOR_HEIGHT;

        if (bot.y + bot.height >= floor) {
            bot.y = floor - bot.height;
            bot.vy = 0;
        }

        const touching =
            player.x < bot.x + bot.width &&
            player.x + player.width > bot.x &&
            player.y < bot.y + bot.height &&
            player.y + player.height > bot.y;

        if (
            touching &&
            Date.now() - lastPlayerDamage > 900
        ) {
            player.hp -= 5;
            lastPlayerDamage = Date.now();
        }
    });

    bots = bots.filter(bot => bot.alive);

    if (
        bots.length < 4 &&
        Date.now() - lastBotSpawn > 2000
    ) {
        bots.push(createBot(W - 60));
        lastBotSpawn = Date.now();
    }
}

/* ========================================
   BULLETS
======================================== */

function updateBullets() {
    bullets.forEach(bullet => {
        if (bullet.life <= 0) return;

        bullet.x += bullet.vx;
        bullet.y += bullet.vy || 0;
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

/* ========================================
   GRENADE SYSTEM
======================================== */

function throwGrenade() {
    if (!running || grenadeCount <= 0 || !player) return;

    grenadeCount--;

    grenades.push({
        x: player.x + player.width / 2,
        y: player.y + 15,
        vx: player.direction * 5,
        vy: -6,
        timer: 90,
        exploded: false
    });

    updateHUD();
}

function updateGrenades() {
    grenades.forEach(g => {
        if (g.exploded) return;

        g.x += g.vx;
        g.y += g.vy;

        g.vy += 0.18;
        g.timer--;

        const floor = H - FLOOR_HEIGHT;

        if (g.y >= floor) {
            g.y = floor;
            g.vy *= -0.45;
            g.vx *= 0.7;
        }

        if (g.timer <= 0) {
            g.exploded = true;

            createParticles(g.x, g.y);

            bots.forEach(bot => {
                const dx = bot.x - g.x;
                const dy = bot.y - g.y;

                const distance = Math.sqrt(
                    dx * dx + dy * dy
                );

                if (distance < 120 && bot.alive) {
                    bot.hp -= 3;

                    if (bot.hp <= 0) {
                        bot.alive = false;
                        score += 10;
                    }
                }
            });
        }
    });

    grenades = grenades.filter(g => !g.exploded);
}

/* ========================================
   PARTICLES
======================================== */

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

/* ========================================
   CHARACTER DRAW
======================================== */

function drawCharacter(character, color) {
    ctx.save();

    ctx.fillStyle = color;

    ctx.fillRect(
        character.x,
        character.y,
        character.width,
        character.height
    );

    ctx.fillStyle = "#f0c39c";

    ctx.fillRect(
        character.x + 5,
        character.y - 15,
        21,
        19
    );

    ctx.fillStyle = "#303b49";

    ctx.fillRect(
        character.x + 3,
        character.y - 17,
        25,
        6
    );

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

/* ========================================
   BACKGROUND
======================================== */

function drawBackground() {
    const floor = H - FLOOR_HEIGHT;

    ctx.fillStyle = "#83b9d0";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#ffffff80";

    for (let i = 0; i < 5; i++) {
        const x = (i * 190 + 60) % W;
        const y = 90 + (i % 2) * 30;

        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.arc(x + 25, y, 28, 0, Math.PI * 2);
        ctx.fill();
    }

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

    ctx.fillStyle = "#526d43";
    ctx.fillRect(0, floor, W, FLOOR_HEIGHT);

    ctx.fillStyle = "#34472e";
    ctx.fillRect(0, floor + 12, W, 8);
}

/* ========================================
   DRAW GAME
======================================== */

function drawGame() {
    ctx.clearRect(0, 0, W, H);

    drawBackground();

    drawCharacter(player, "#293e58");

    bots.forEach(bot => {
        drawCharacter(bot, "#a52d32");
    });

    bullets.forEach(bullet => {
        ctx.fillStyle = bullet.color || "#ffe66b";

        ctx.fillRect(
            bullet.x,
            bullet.y,
            12,
            5
        );
    });

    grenades.forEach(g => {
        ctx.fillStyle = "#34472e";

        ctx.beginPath();
        ctx.arc(g.x, g.y, 7, 0, Math.PI * 2);
        ctx.fill();
    });

    particles.forEach(p => {
        ctx.fillStyle = "#ffbb55";
        ctx.globalAlpha = p.life / 25;
        ctx.fillRect(p.x, p.y, 4, 4);
        ctx.globalAlpha = 1;
    });
}

/* ========================================
   HUD
======================================== */

function updateHUD() {
    if (!player) return;

    if (hpText) {
        hpText.textContent = Math.max(0, player.hp);
    }

    if (scoreText) {
        scoreText.textContent = score;
    }

    if (grenadeText) {
        grenadeText.textContent = grenadeCount;
    }

    if (typeof showWeapon === "function") {
        showWeapon();
    }
}

/* ========================================
   MAIN GAME LOOP
======================================== */

function gameLoop() {
    if (!running) return;

    updatePlayer();
    updateBots();

    shoot();

    updateBullets();
    updateGrenades();
    updateParticles();

    drawGame();
    updateHUD();

    if (player.hp <= 0) {
        player.hp = 0;
        showGameOver();
        return;
    }

    animationId = requestAnimationFrame(gameLoop);
}

/* ========================================
   MOBILE CONTROLS
======================================== */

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

/* ========================================
   KEYBOARD CONTROLS
======================================== */

window.addEventListener("keydown", e => {
    if (e.code === "ArrowLeft" || e.code === "KeyA")
        input.left = true;

    if (e.code === "ArrowRight" || e.code === "KeyD")
        input.right = true;

    if (e.code === "Space") {
        e.preventDefault();
        input.jump = true;
    }

    if (e.code === "KeyW")
        input.jet = true;

    if (e.code === "KeyF")
        input.shoot = true;

    if (e.code === "KeyG")
        throwGrenade();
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

/* ========================================
   READY
======================================== */

console.log("DIPROXXY ENGINE VERSION 0.4 LOADED");
