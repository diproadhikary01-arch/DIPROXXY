
// ========================================
// DIPROXXY - WEAPON SYSTEM
// Version 0.1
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
            ammo: Infinity,
            unlocked: true
        },
        {
            id: "shotgun",
            name: "SHOTGUN",
            damage: 2,
            fireRate: 750,
            bulletSpeed: 8,
            color: "#ff9b42",
            ammo: Infinity,
            unlocked: true
        },
        {
            id: "rifle",
            name: "ASSAULT RIFLE",
            damage: 1,
            fireRate: 120,
            bulletSpeed: 12,
            color: "#a8ff70",
            ammo: Infinity,
            unlocked: true
        },
        {
            id: "sniper",
            name: "SNIPER",
            damage: 3,
            fireRate: 1000,
            bulletSpeed: 17,
            color: "#80dfff",
            ammo: Infinity,
            unlocked: true
        }
    ];

    let currentIndex = 0;
    let lastShot = 0;

    function current() {
        return weapons[currentIndex];
    }

    function next() {
        currentIndex = (currentIndex + 1) % weapons.length;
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

    function shoot(x, y, direction) {

        const weapon = current();
        const now = Date.now();

        if (now - lastShot < weapon.fireRate) {
            return [];
        }

        lastShot = now;

        // Shotgun fires multiple pellets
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

    return {
        current,
        next,
        previous,
        getAll,
        shoot
    };

})();

// ========================================
// WEAPON DISPLAY
// ========================================

function showWeapon() {

    let display = document.getElementById("weaponName");

    if (display) {
        display.textContent = WeaponSystem.current().name;
    }
}

function switchWeapon(direction) {

    if (direction === "next") {
        WeaponSystem.next();
    } else {
        WeaponSystem.previous();
    }

    showWeapon();
}

// ========================================
// WEAPON KEYBOARD
// ========================================

window.addEventListener("keydown", event => {

    if (event.code === "KeyQ") {
        switchWeapon("previous");
    }

    if (event.code === "KeyE") {
        switchWeapon("next");
    }

});
