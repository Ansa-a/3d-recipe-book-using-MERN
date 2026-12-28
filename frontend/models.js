// low-poly 3D ingredients, Three.js ke simple shapes se
import * as T from "/three/three.module.js";

const ball = () => new T.IcosahedronGeometry(1, 1);
const box = () => new T.BoxGeometry(1, 1, 1);
const tube = (top = 1, bottom = 1) => new T.CylinderGeometry(top, bottom, 1, 8);

// [shape, color, position, scale, rotationZ]
const models = {
    egg: [[ball(), "#f6e3c5", [0, 0, 0], [0.8, 1.1, 0.8]]],
    onion: [[ball(), "#a8477a", [0, 0, 0], [1, 0.9, 1]], [tube(0.1, 0.4), "#c9a15b", [0, 1, 0], [1, 0.6, 1]]],
    tomato: [[ball(), "#e0432f", [0, 0, 0], [1.1, 0.9, 1.1]], [tube(0.1, 0.5), "#4d7c32", [0, 0.95, 0], [1, 0.3, 1]]],
    rice: [[tube(1, 0.6), "#3f6f8f", [0, -0.4, 0], [1.1, 0.8, 1.1]], [ball(), "#fffaf0", [0, 0, 0], [1, 0.55, 1]]],
    bread: [[box(), "#d99a4e", [0, -0.1, 0], [1.8, 1.4, 0.6]], [tube(), "#c47f35", [0, 0.6, 0], [0.9, 1.75, 0.3], Math.PI / 2]],
    milk: [[box(), "#f4f4f4", [0, -0.2, 0], [1, 1.6, 1]], [box(), "#3b82c4", [0, 0.8, 0], [1, 0.4, 0.6]]],
    potato: [[ball(), "#b98a52", [0, 0, 0], [1.2, 0.85, 0.9], 0.4]],
    flour: [[tube(0.7, 0.9), "#e8d7b8", [0, -0.1, 0], [1, 1.7, 1]], [tube(), "#b23c12", [0, 0, 0], [0.85, 0.5, 0.85]]],
    banana: [-1, 0, 1].map((i) => [tube(0.8, 0.8), "#f2c230", [i * 0.8, i * i * 0.35, 0], [0.45, 1, 0.45], Math.PI / 2 + i * 0.45]),
    sugar: [[box(), "#ffffff", [-0.45, -0.4, 0], [0.8, 0.8, 0.8]], [box(), "#f1f5f9", [0.45, -0.4, 0], [0.8, 0.8, 0.8]], [box(), "#ffffff", [0, 0.4, 0], [0.8, 0.8, 0.8], 0.3]],
    pasta: [-2, -1, 0, 1, 2].map((i) => [tube(), "#eab844", [i * 0.22, 0, 0], [0.09, 2.3, 0.09], i * 0.08]),
    garlic: [[ball(), "#efe6da", [0, -0.2, 0], [1, 0.85, 1]], [tube(0.05, 0.4), "#d8c6b0", [0, 0.75, 0], [1, 0.8, 1]]],
    cheese: [[new T.CylinderGeometry(1.2, 1.2, 0.9, 3), "#f5b52e", [0, 0, 0], [1, 1, 1]]],
    chicken: [[ball(), "#c8752f", [-0.3, -0.2, 0], [1.1, 0.8, 0.8], 0.5], [tube(), "#f3ead9", [0.8, 0.45, 0], [0.18, 1.2, 0.18], -1]],
    carrot: [[tube(0.5, 0.05), "#ea7a1f", [0, -0.2, 0], [1, 2, 1]], [ball(), "#4d7c32", [0, 0.95, 0], [0.35, 0.3, 0.35]]],
    "green chilli": [[tube(0.35, 0.03), "#3f8f2f", [0, -0.1, 0], [1, 2.2, 1], 0.7], [tube(), "#2f6b22", [-0.82, 0.88, 0], [0.12, 0.5, 0.12], 0.7]],
};

export const names = Object.keys(models);

// ek ingredient ka 3D group banao
export function build(name) {
    const group = new T.Group();
    for (const [shape, color, position, scale, turn = 0] of models[name]) {
        const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ color, flatShading: true, roughness: 0.55 }));
        mesh.position.set(...position);
        mesh.scale.set(...scale);
        mesh.rotation.z = turn;
        mesh.castShadow = true;
        group.add(mesh);
    }
    return group;
}

// har model ki ek picture banao (sirf ek WebGL renderer)
export function renderImages() {
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(240, 200);
    const camera = new T.PerspectiveCamera(35, 1.2, 0.1, 100);
    camera.position.set(0, 2.2, 5.5);
    camera.lookAt(0, 0, 0);
    const images = {};
    for (const name of names) {
        const scene = new T.Scene();
        const light = new T.DirectionalLight("#ffffff", 2);
        light.position.set(3, 5, 4);
        scene.add(light, new T.AmbientLight("#ffffff", 1.2));
        scene.add(build(name));
        renderer.render(scene, camera);
        images[name] = renderer.domElement.toDataURL();
    }
    renderer.dispose();
    return images;
}