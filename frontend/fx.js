import * as T from "/three/three.module.js";
import { build } from "./models.js";

// buttons cursor ki taraf khinchte hain
export function magnetic() {
    document.addEventListener("pointermove", (e) => {
        for (const b of document.querySelectorAll("button")) {
            const r = b.getBoundingClientRect();
            const x = e.clientX - r.left - r.width / 2;
            const y = e.clientY - r.top - r.height / 2;
            const near = Math.abs(x) < r.width / 2 + 30 && Math.abs(y) < r.height / 2 + 30;
            b.style.translate = near ? `${x * 0.25}px ${y * 0.3}px` : "";
        }
    });
}

// ingredient urr kar basket mein jata hai
export function fly(src, from, to) {
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const img = document.body.appendChild(new Image());
    img.src = src;
    img.className = "flying";
    img.style.left = `${a.left}px`;
    img.style.top = `${a.top}px`;
    const x = b.left + 40 - a.left;
    const y = b.top - a.top;
    img.animate([
        { transform: "none" },
        { transform: `translate(${x / 2}px, ${y / 2 - 120}px) rotate(180deg) scale(1.2)` },
        { transform: `translate(${x}px, ${y}px) rotate(360deg) scale(0.3)` },
    ], { duration: 700, easing: "ease-in" }).onfinish = () => img.remove();
}

export function tilt(card) {
    card.onpointermove = (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    };
    card.onpointerleave = () => (card.style.transform = "");
}

function findFoodRoot(obj) {
    let cur = obj;
    while (cur) {
        if (cur.userData && typeof cur.userData.jump === "number") return cur;
        cur = cur.parent;
    }
    return null;
}

let started = false;

// landing page ka 3D dinner table
export function startTable(canvas) {
    if (!canvas || started) return;
    started = true;

    const renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.shadowMap.enabled = true;

    const scene = new T.Scene();
    scene.background = new T.Color("#2b1a12");

    const camera = new T.PerspectiveCamera(42, 1, 0.1, 100);
    const sun = new T.DirectionalLight("#ffe2b0", 2.5);
    sun.position.set(4, 10, 5);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
    scene.add(sun, new T.AmbientLight("#ffd9b0", 1.1));

    const add = (shape, color, x, y, z) => {
        const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ color, flatShading: true }));
        mesh.position.set(x, y, z);
        mesh.receiveShadow = true;
        scene.add(mesh);
        return mesh;
    };

    // lakri ke takhte aur neela kapra
    for (let i = -4; i <= 4; i++) {
        add(new T.BoxGeometry(1.95, 0.5, 12), i % 2 ? "#7a4a2b" : "#8a5733", i * 2, -0.3, 0);
    }
    add(new T.BoxGeometry(9, 0.1, 6), "#1d5fbf", 0, 0, 0);

    const spots = [
        ["chicken", -2.6, -1],
        ["bread", 0, -1.6],
        ["cheese", 2.7, -1],
        ["tomato", -3, 1.4],
        ["egg", -1, 0.6],
        ["carrot", 1.2, 0.8],
        ["milk", 3.2, 1.3],
        ["banana", 0, 2.2],
    ];

    const foods = spots.map(([name, x, z]) => {
        add(new T.CylinderGeometry(0.95, 0.75, 0.15, 10), "#f5efe4", x, 0.12, z);
        const food = build(name);
        food.scale.setScalar(0.6);
        food.position.set(x, 0.9, z);
        food.userData.jump = 0;
        scene.add(food);
        return food;
    });

    const mouse = new T.Vector2();
    const ray = new T.Raycaster();

    const updateMouse = (e) => {
        const rect = canvas.getBoundingClientRect();
        const w = rect.width || window.innerWidth;
        const h = rect.height || window.innerHeight;
        mouse.set(((e.clientX - rect.left) / w) * 2 - 1, 1 - ((e.clientY - rect.top) / h) * 2);
    };

    canvas.onpointermove = updateMouse;
    canvas.onpointerdown = (e) => {
        updateMouse(e);
        ray.setFromCamera(mouse, camera);
        const hit = ray.intersectObjects(foods, true)[0];
        const targetFood = hit && findFoodRoot(hit.object);
        if (targetFood) targetFood.userData.jump = 1;
    };

    renderer.setAnimationLoop((time) => {
        if (canvas.hidden) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== w || canvas.height !== h) {
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }
        const wide = w > 800;
        camera.position.set((wide ? 2.5 : 0) + mouse.x * 1.5, 8 + mouse.y, wide ? 10 : 16);
        camera.lookAt(wide ? 2.5 : 0, 0, 0);
        foods.forEach((food, i) => {
            const jump = food.userData.jump;
            food.rotation.y = time / 1500 + i + jump * 12;
            food.position.y = 0.9 + Math.sin(time / 600 + i) * 0.08 + Math.sin(jump * Math.PI) * 1.8;
            food.userData.jump = Math.max(0, jump - 0.02);
        });
        renderer.render(scene, camera);
    });
}