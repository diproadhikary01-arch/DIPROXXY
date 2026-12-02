
/* =================================
   DIPROXXY WEAPON SYSTEM
   VERSION 0.4
================================= */

const WeaponSystem = (() => {

    const weapons = [
        {
            name: "PISTOL",
            damage: 1,
            fireRate: 350,
            speed: 9,
            magazine: 12,
            ammo: 12,
            pellets: 1,
            reloadTime: 1000
        },
        {
            name: "SHOTGUN",
            damage: 2,
            fireRate: 750,
            speed: 8,
            magazine: 5,
            ammo: 5,
            pellets: 5,
            reloadTime: 1500
        },
        {
            name: "ASSAULT RIFLE",
            damage: 1,
            fireRate: 120,
            speed: 12,
            magazine: 30,
            ammo: 30,
            pellets: 1,
            reloadTime: 1800
        },
        {
            name: "SNIPER",
            damage: 3,
            fireRate: 1000,
            speed: 17,
            magazine: 5,
            ammo: 5,
            pellets: 1,
            reloadTime: 2000
        }
    ];

    let currentIndex = 0;
    let lastShot = 0;
    let reloading = false;
    let reloadTimer = null;

    function current() {
        return weapons[currentIndex];
    }

    function showWeapon() {
        const weapon = current();

        const name = document.getElementById("weaponName");
        const ammo = document.getElementById("ammo");

        if (name) name.textContent = weapon.name;
        if (ammo) ammo.textContent = weapon.ammo;
    }

    function next() {
        currentIndex = (currentIndex + 1) % weapons.length;
        showWeapon();
    }

    function previous() {
        currentIndex =
            (currentIndex - 1 + weapons.length) % weapons.length;

        showWeapon();
    }

    function shoot(x, y, direction) {
        const weapon = current();
        const now = Date.now();

        if (reloading || weapon.ammo <= 0) return null;
        if (now - lastShot < weapon.fireRate) return null;

        lastShot = now;
        weapon.ammo--;

        const shots = [];

        for (let i = 0; i < weapon.pellets; i++) {
            const spread =
                (i - (weapon.pellets - 1) / 2) * 0.13;

            shots.push({
                x,
                y,
                vx: Math.cos(spread) * weapon.speed * direction,
                vy: Math.sin(spread) * weapon.speed,
                damage: weapon.damage,
                life: 100,
                owner: "player",
                color: weapon.name === "SNIPER"
                    ? "#ff5555"
                    : "#ffe66b"
            });
        }

        showWeapon();
        return shots;
    }

    function reload() {
        const weapon = current();

        if (reloading || weapon.ammo === weapon.magazine) return;

        reloading = true;

        clearTimeout(reloadTimer);

        reloadTimer = setTimeout(() => {
            weapon.ammo = weapon.magazine;
            reloading = false;
            showWeapon();
        }, weapon.reloadTime);
    }

    function reset() {
        clearTimeout(reloadTimer);

        weapons.forEach(weapon => {
            weapon.ammo = weapon.magazine;
        });

        currentIndex = 0;
        lastShot = 0;
        reloading = false;

        showWeapon();
    }

    function getAll() {
        return weapons;
    }

    return {
        current,
        next,
        previous,
        shoot,
        reload,
        reset,
        getAll,
        getReloading: () => reloading
    };

})();

/* GLOBAL HELPERS */

function showWeapon() {
    WeaponSystem.current();

    const weapon = WeaponSystem.current();

    const name = document.getElementById("weaponName");
    const ammo = document.getElementById("ammo");

    if (name) name.textContent = weapon.name;
    if (ammo) ammo.textContent = weapon.ammo;
}

function switchWeapon(direction) {
    if (typeof running !== "undefined" && !running) return;

    if (direction > 0) {
        WeaponSystem.next();
    } else {
        WeaponSystem.previous();
    }
}

function reloadWeapon() {
    if (typeof running !== "undefined" && !running) return;

    WeaponSystem.reload();
}

/* BUTTON EVENTS */

document.addEventListener("DOMContentLoaded", () => {

    const previousButton = document.getElementById("previousWeapon");
    const nextButton = document.getElementById("nextWeapon");

    if (previousButton) {
        previousButton.addEventListener("click", () => {
            switchWeapon(-1);
        });
    }

    if (nextButton) {
        nextButton.addEventListener("click", () => {
            switchWeapon(1);
        });
    }

});

/* KEYBOARD */

window.addEventListener("keydown", e => {
    if (e.code === "KeyQ") switchWeapon(-1);
    if (e.code === "KeyE") switchWeapon(1);
    if (e.code === "KeyR") reloadWeapon();
});
