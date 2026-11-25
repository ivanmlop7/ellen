/**
 * Ellen VTuber viewport — three.js + @pixiv/three-vrm
 * Model: models/ellen-vibe.vrm (CC0 β base + Lab material restyle).
 * NOT ZZZ / Ellen Joe IP — see models/LICENSE.md.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";

const MODEL_URL = new URL("./models/ellen-vibe.vrm", import.meta.url).href;

/** Tint MToon / standard materials toward cool streetwear (no teal/shark palette). */
function applyEllenVibeRestyle(vrm) {
  vrm.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      const label = `${obj.name || ""} ${mat.name || ""}`.toLowerCase();
      const setCol = (hex) => {
        if (mat.color?.setHex) mat.color.setHex(hex);
        if (mat.uniforms?.litFactor?.value?.setHex) {
          mat.uniforms.litFactor.value.setHex(hex);
        }
        if (mat.uniforms?.shadeColorFactor?.value?.setHex) {
          mat.uniforms.shadeColorFactor.value.setHex(hex);
        }
        mat.needsUpdate = true;
      };

      if (/hair/.test(label)) {
        // Near-black cool charcoal — keep dark hair, kill navy-teal cast
        setCol(0x121018);
        continue;
      }
      if (/accessoryneck|neck/.test(label)) {
        // Kill school teal/blue bow → graphite (streetwear cord)
        setCol(0x2e2a33);
        continue;
      }
      if (/tops/.test(label)) {
        // Cool grey hoodie/tee read (multiply over white shirt map)
        setCol(0x8e8894);
        continue;
      }
      if (/bottoms/.test(label)) {
        setCol(0x141218);
        continue;
      }
      if (/shoes/.test(label)) {
        setCol(0x1f1c24);
        continue;
      }
      if (/eye(?!extra)/.test(label) && /iris|eye_00|eye00|_eye_/.test(label)) {
        // Slightly cooler, less amber “alert” eyes → sleepy grey-brown
        setCol(0xc8c2b8);
      }
    }
  });
}

export function createVrmAvatar(container) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  camera.position.set(0, 1.4, 1.3);

  // Neutral cool key — avoid mint/teal stage lighting
  const light = new THREE.DirectionalLight(0xfff2e8, 1.05);
  light.position.set(0.55, 1.35, 1.15);
  scene.add(light);
  scene.add(new THREE.AmbientLight(0xd8d2dc, 0.5));
  scene.add(new THREE.HemisphereLight(0xe8e4ef, 0x1a1820, 0.4));

  let vrm = null;
  let mode = "idle";
  let mouthTarget = 0;
  let mouthCurrent = 0;
  let speaking = false;
  let disposed = false;
  let blinkUntil = 0;
  let nextBlink = performance.now() + 2400;
  const clock = new THREE.Clock();

  function resize() {
    const w = container.clientWidth || 480;
    const h = container.clientHeight || 560;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));

  const ready = new Promise((resolve, reject) => {
    loader.load(
      MODEL_URL,
      (gltf) => {
        const loaded = gltf.userData.vrm;
        if (!loaded) {
          reject(new Error("VRM no encontrado en gltf.userData.vrm"));
          return;
        }
        VRMUtils.removeUnnecessaryVertices(gltf.scene);
        VRMUtils.combineSkeletons(gltf.scene);
        VRMUtils.rotateVRM0(loaded);
        loaded.scene.traverse((obj) => {
          obj.frustumCulled = false;
        });
        applyEllenVibeRestyle(loaded);
        loaded.scene.position.set(0, -0.02, 0);
        try {
          const left = loaded.humanoid?.getNormalizedBoneNode("leftUpperArm");
          const right = loaded.humanoid?.getNormalizedBoneNode("rightUpperArm");
          if (left) left.rotation.z = 1.05;
          if (right) right.rotation.z = -1.05;
        } catch {
          /* ignore */
        }
        // Soft sleepy default
        try {
          loaded.expressionManager?.setValue("relaxed", 0.28);
        } catch {
          /* ignore */
        }
        scene.add(loaded.scene);
        vrm = loaded;
        resolve(loaded);
      },
      undefined,
      reject,
    );
  });

  function setExpression(name, value) {
    if (!vrm?.expressionManager) return;
    try {
      vrm.expressionManager.setValue(name, value);
    } catch {
      /* missing expression */
    }
  }

  function setMode(next) {
    mode = next;
    speaking = next === "talking";
    if (!speaking) mouthTarget = 0;
  }

  function setMouthOpen(amount) {
    mouthTarget = Math.max(0, Math.min(1, amount));
  }

  function pulseTalk() {
    const t = performance.now() / 1000;
    const open = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 14.5));
    const narrow = 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 9.2 + 1.2));
    mouthTarget = open;
    setExpression("aa", open);
    setExpression("oh", narrow * 0.6);
    setExpression("ee", (1 - open) * 0.25);
  }

  function animate() {
    if (disposed) return;
    requestAnimationFrame(animate);
    const delta = clock.getDelta();
    const now = performance.now();

    if (vrm) {
      const breath = Math.sin(now / 1600) * 0.01;
      const sway = Math.sin(now / 2600) * 0.015;
      if (vrm.humanoid) {
        const head = vrm.humanoid.getNormalizedBoneNode("head");
        const chest = vrm.humanoid.getNormalizedBoneNode("chest");
        if (head) {
          // Slight downward tilt = sleepy/cool
          head.rotation.x =
            breath * 0.35 - 0.03 + (mode === "listening" ? -0.02 : 0);
          head.rotation.y = sway;
        }
        if (chest) chest.rotation.x = breath;
      }

      if (now >= nextBlink && now > blinkUntil) {
        blinkUntil = now + 150;
        nextBlink = now + 2800 + Math.random() * 3500;
      }
      const blinking = now < blinkUntil ? 1 : 0;
      setExpression("blink", blinking);
      setExpression("blinkLeft", blinking);
      setExpression("blinkRight", blinking);

      if (speaking) pulseTalk();
      else {
        mouthCurrent += (mouthTarget - mouthCurrent) * Math.min(1, delta * 12);
        setExpression("aa", mouthCurrent);
        setExpression("oh", mouthCurrent * 0.2);
        setExpression("ee", 0);
      }

      // Keep a touch of relaxed unless thinking harder
      if (mode === "thinking") setExpression("relaxed", 0.45);
      else if (!speaking) setExpression("relaxed", 0.28);
      else setExpression("relaxed", 0.12);

      vrm.update(delta);
    }

    renderer.render(scene, camera);
  }
  animate();

  return {
    ready,
    setMode,
    setMouthOpen,
    dispose() {
      disposed = true;
      ro.disconnect();
      if (vrm) {
        scene.remove(vrm.scene);
        VRMUtils.deepDispose(vrm.scene);
        vrm = null;
      }
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
