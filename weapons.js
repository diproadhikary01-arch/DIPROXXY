
// ========================================
// DIPROXXY - WEAPON SYSTEM
// VERSION 0.3
// ========================================

const WeaponSystem = (() => {

    const weapons = [
        {
            id: "pistol",
            name: "PISTOL",
            damage: 1,
            fireRate: 350,
            bulletSpeed: 9,
            color: "#ffe66b",
            magazine: 12,
            ammo: 12,
            unlocked: true
        },
        {
            id: "shotgun",
            name: "SHOTGUN",
            damage: 2,
            fireRate: 750,
            bulletSpeed: 8,
            color: "#ff9b42",
            magazine: 5,
            ammo: 5,
            unlocked: true
        },
        {
            id: "rifle",
            name: "ASSAULT RIFLE",
            damage: 1,
            fireRate: 120,
            bulletSpeed: 12,
            color: "#a8ff70",
            magazine: 30,
            ammo: 30,
            unlocked: true
        },
        {
            id: "sniper",
            name: "SNIPER",
            damage: 3,
            fireRate: 1000,
            bulletSpeed: 17,
            color: "#80dfff",
            magazine: 5,
            ammo: 5,
            unlocked: true
        }
    ];

    let currentIndex = 0;
    let lastShot = 0;
    let reloading = false;
    let reloadTimer = null;

    function current() {
        return weapons[currentIndex];
    }

    function next() {
        currentIndex =
            (currentIndex + 1) % weapons.length;

        return current();
    }

    function previous() {
        currentIndex =
            (currentIndex - 1 + weapons.length) % weapons.length;

        return current();
    }

    function getAll() {
        return weapons;
    }

    // ====================================
    // SHOOT
    // ====================================

    function shoot(x, y, direction) {

        const weapon = current();
        const now = Date.now();

        if (reloading || weapon.ammo <= 0) {
            return [];
        }

        if (now - lastShot < weapon.fireRate) {
            return [];
        }

        lastShot = now;
        weapon.ammo--;

        if (weapon.id === "shotgun") {

            return [-0.18, -0.09, 0, 0.09, 0.18].map(angle => ({
                x,
                y,
                vx: direction * weapon.bulletSpeed,
                vy: angle * weapon.bulletSpeed,
                damage: weapon.damage,
                color: weapon.color,
                owner: "player",
                life: 100
            }));
        }

        return [{
            x,
            y,
            vx: direction * weapon.bulletSpeed,
            vy: 0,
            damage: weapon.damage,
            color: weapon.color,
            owner: "player",
            life: 100
        }];
    }

    // ====================================
    // RELOAD
    // ====================================

    function reload() {

        if (reloading) return false;

        const weapon = current();

        if (weapon.ammo >= weapon.magazine) {
            return false;
        }

        reloading = true;
        showWeapon();

        const reloadWeaponIndex = currentIndex;

        reloadTimer = setTimeout(() => {

            weapons[reloadWeaponIndex].ammo =
                weapons[reloadWeaponIndex].magazine;

            reloading = false;
            reloadTimer = null;

            showWeapon();

        }, 1500);

        return true;
    }

    // ====================================
    // RESET
    // ====================================

    function reset() {

        if (reloadTimer !== null) {
            clearTimeout(reloadTimer);
        }

        weapons.forEach(weapon => {
            weapon.ammo = weapon.magazine;
        });

        currentIndex = 0;
        lastShot = 0;
        reloading = false;
        reloadTimer = null;
    }

    function getReloading() {
        return reloading;
    }

    return {
        current,
        next,
        previous,
        getAll,
        shoot,
        reload,
        reset,
        getReloading
    };

})();

// ========================================
// WEAPON DISPLAY
// ========================================

function showWeapon() {

    const weapon = WeaponSystem.current();

    const nameDisplay =
        document.getElementById("weaponName");

    const ammoDisplay =
        document.getElementById("ammo");

    if (nameDisplay) {
        nameDisplay.textContent = weapon.name;
    }

    if (ammoDisplay) {
        ammoDisplay.textContent =
            WeaponSystem.getReloading()
                ? "RELOADING..."
                : weapon.ammo;
    }
}

// ========================================
// SWITCH WEAPON
// ========================================

function switchWeapon(direction) {

    if (typeof running !== "undefined" && !running) {
        return;
    }

    if (direction === "next") {
        WeaponSystem.next();
    } else {
        WeaponSystem.previous();
    }

    showWeapon();
}

// ========================================
// RELOAD BUTTON
// ========================================

function reloadWeapon() {

    if (typeof running !== "undefined" && !running) {
        return;
    }

    WeaponSystem.reload();
    showWeapon();
}

// ========================================
// MOBILE WEAPON BUTTONS
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    const nextButton =
        document.getElementById("nextWeapon");

    const previousButton =
        document.getElementById("previousWeapon");

    if (nextButton) {
        nextButton.addEventListener("click", () => {
            switchWeapon("next");
        });
    }

    if (previousButton) {
        previousButton.addEventListener("click", () => {
            switchWeapon("previous");
        });
    }

});

// ========================================
// KEYBOARD CONTROLS
// ========================================

window.addEventListener("keydown", event => {

    if (event.code === "KeyQ") {
        switchWeapon("previous");
    }

    if (event.code === "KeyE") {
        switchWeapon("next");
    }

    if (event.code === "KeyR") {
        reloadWeapon();
    }

});

console.log("DIPROXXY WEAPON SYSTEM VERSION 0.3 LOADED");
