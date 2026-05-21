import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { ChevronDown } from 'lucide-react';
import './styles.css';

const PLANETS = [
  {
    name: 'Mercury',
    description: 'A scorched, cratered world racing closest to the Sun, with days longer than its years.',
    radius: 1.12,
    colorA: '#6d6a63',
    colorB: '#b8b0a1',
    roughness: 0.92,
    terrain: 0.66,
    distance: 0,
    orbitY: -0.2,
  },
  {
    name: 'Venus',
    description: 'Wrapped in reflective sulfuric clouds, Venus hides a surface hot enough to soften lead.',
    radius: 1.55,
    colorA: '#b9874a',
    colorB: '#f2d39a',
    roughness: 0.78,
    terrain: 0.52,
    distance: 14,
    orbitY: 1.2,
    atmosphere: '#eec57d',
  },
  {
    name: 'Earth',
    description: 'Blue oceans, living weather, and a thin glowing atmosphere make Earth singular in the known cosmos.',
    radius: 1.62,
    colorA: '#1d4f86',
    colorB: '#4aa06d',
    roughness: 0.68,
    terrain: 0.78,
    distance: 29,
    orbitY: -0.6,
    atmosphere: '#5ab8ff',
    clouds: true,
  },
  {
    name: 'Mars',
    description: 'Iron-rich dust paints Mars red, while ancient valleys hint at a wetter planetary memory.',
    radius: 1.32,
    colorA: '#83351f',
    colorB: '#d18455',
    roughness: 0.88,
    terrain: 0.72,
    distance: 44,
    orbitY: 0.7,
  },
  {
    name: 'Jupiter',
    description: 'The largest planet is a storm-banded giant, with atmospheric rivers wider than Earth.',
    radius: 3.25,
    colorA: '#9f7249',
    colorB: '#e5c38d',
    roughness: 0.62,
    terrain: 0.34,
    distance: 62,
    orbitY: -0.8,
    bands: true,
  },
  {
    name: 'Saturn',
    description: 'A pale gas giant encircled by icy rings, Saturn turns sunlight into a quiet celestial architecture.',
    radius: 2.82,
    colorA: '#b8995f',
    colorB: '#f0dba6',
    roughness: 0.58,
    terrain: 0.3,
    distance: 83,
    orbitY: 1.0,
    rings: true,
    bands: true,
  },
  {
    name: 'Uranus',
    description: 'An ice giant tipped almost sideways, Uranus glows with methane-blue calm in the outer dark.',
    radius: 2.12,
    colorA: '#74c0c8',
    colorB: '#c8f0ef',
    roughness: 0.7,
    terrain: 0.18,
    distance: 103,
    orbitY: -1.2,
    atmosphere: '#9defff',
  },
  {
    name: 'Neptune',
    description: 'Farther still, Neptune carries supersonic winds and deep cobalt weather around the Sun.',
    radius: 2.08,
    colorA: '#123f98',
    colorB: '#4c83ff',
    roughness: 0.72,
    terrain: 0.22,
    distance: 123,
    orbitY: 0.6,
    atmosphere: '#4f83ff',
  },
  {
    name: 'Pluto',
    description: 'A distant dwarf world of nitrogen ice and shadowed plains, marking the edge of familiar maps.',
    radius: 0.9,
    colorA: '#7a644f',
    colorB: '#d9c1a7',
    roughness: 0.95,
    terrain: 0.72,
    distance: 139,
    orbitY: -0.3,
    finale: 'Beyond the Known Worlds',
  },
];

function seededNoise(x, y, seed) {
  const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

function makePlanetTexture(planet, size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const seed = planet.name.length * 9.73;
  const base = ctx.createLinearGradient(0, 0, size, size);
  base.addColorStop(0, planet.colorA);
  base.addColorStop(0.55, planet.colorB);
  base.addColorStop(1, planet.colorA);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  if (planet.bands) {
    for (let y = 0; y < size; y += 1) {
      const band = Math.sin(y * 0.035 + seed) * 0.5 + Math.sin(y * 0.011) * 0.5;
      ctx.fillStyle = `rgba(${band > 0 ? 255 : 55}, ${band > 0 ? 238 : 34}, ${band > 0 ? 205 : 22}, ${0.08 + Math.abs(band) * 0.11})`;
      ctx.fillRect(0, y, size, 1);
    }
    if (planet.name === 'Jupiter') {
      ctx.fillStyle = 'rgba(125, 45, 30, 0.62)';
      ctx.beginPath();
      ctx.ellipse(size * 0.68, size * 0.54, size * 0.09, size * 0.035, -0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 7200; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const n = seededNoise(x * 0.02, y * 0.02, seed);
      const r = Math.max(1, n * planet.terrain * 9);
      ctx.fillStyle = n > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (planet.name === 'Earth') {
    ctx.fillStyle = 'rgba(20, 78, 50, 0.72)';
    for (let i = 0; i < 34; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.beginPath();
      ctx.ellipse(x, y, 35 + Math.random() * 90, 14 + Math.random() * 42, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeCloudTexture(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 220; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 30 + Math.random() * 150;
    const h = 7 + Math.random() * 34;
    ctx.fillStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.18})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function SceneCanvas({ progress, activeIndex }) {
  const mountRef = useRef(null);
  const sceneState = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#02030a', 0.012);

    const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / mount.clientHeight, 0.1, 260);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    mount.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight('#9db6ff', 0.2);
    const sun = new THREE.DirectionalLight('#ffe5bc', 4.6);
    sun.position.set(-16, 10, 8);
    const rim = new THREE.PointLight('#74a4ff', 11, 68);
    rim.position.set(8, 6, -15);
    scene.add(ambient, sun, rim);

    const planetGroup = new THREE.Group();
    scene.add(planetGroup);

    const planetMeshes = PLANETS.map((planet, index) => {
      const group = new THREE.Group();
      group.position.set((index % 2 === 0 ? -1.2 : 1.2) * (2.2 + index * 0.05), planet.orbitY, -planet.distance);

      const geometry = new THREE.SphereGeometry(planet.radius, 96, 96);
      const material = new THREE.MeshStandardMaterial({
        map: makePlanetTexture(planet),
        roughness: planet.roughness,
        metalness: 0.02,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.z = index % 2 ? -0.08 : 0.11;
      group.add(mesh);

      if (planet.atmosphere) {
        const atmosphere = new THREE.Mesh(
          new THREE.SphereGeometry(planet.radius * 1.045, 96, 96),
          new THREE.MeshBasicMaterial({
            color: planet.atmosphere,
            transparent: true,
            opacity: 0.13,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
          }),
        );
        group.add(atmosphere);
      }

      if (planet.clouds) {
        const clouds = new THREE.Mesh(
          new THREE.SphereGeometry(planet.radius * 1.018, 96, 96),
          new THREE.MeshStandardMaterial({
            map: makeCloudTexture(),
            transparent: true,
            opacity: 0.55,
            roughness: 1,
          }),
        );
        clouds.name = 'clouds';
        group.add(clouds);
      }

      if (planet.rings) {
        const ringGeo = new THREE.RingGeometry(planet.radius * 1.42, planet.radius * 2.35, 192);
        const ringTex = makeRingTexture();
        const ring = new THREE.Mesh(
          ringGeo,
          new THREE.MeshStandardMaterial({
            map: ringTex,
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide,
            roughness: 0.88,
          }),
        );
        ring.rotation.x = Math.PI * 0.56;
        ring.rotation.y = -0.2;
        group.add(ring);
      }

      planetGroup.add(group);
      return { planet, group, mesh };
    });

    const stars = makeStars();
    scene.add(stars);
    const brightStars = makeBrightStars();
    scene.add(brightStars);
    const dust = makeDust();
    scene.add(dust);

    sceneState.current = { scene, camera, renderer, planetMeshes, stars, brightStars, dust, frame: 0, targetProgress: 0, currentProgress: 0 };

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', resize);

    const animate = () => {
      const state = sceneState.current;
      state.frame = requestAnimationFrame(animate);
      state.currentProgress += (state.targetProgress - state.currentProgress) * 0.065;
      updateCamera(state, state.currentProgress);
      const scaledJourney = state.currentProgress * (PLANETS.length - 1);
      const t = performance.now() * 0.001;
      state.planetMeshes.forEach(({ mesh, group }, index) => {
        const focusDistance = Math.abs(index - scaledJourney);
        const fade = THREE.MathUtils.clamp(1.15 - focusDistance * 0.72, 0, 1);
        group.visible = fade > 0.03;
        setGroupOpacity(group, fade);
        mesh.rotation.y += 0.0018 + index * 0.00012;
        const clouds = group.getObjectByName('clouds');
        if (clouds) clouds.rotation.y += 0.0022;
        group.rotation.y = Math.sin(t * 0.25 + index) * 0.045;
      });
      state.stars.rotation.y += 0.00003;
      state.brightStars.rotation.y -= 0.000018;
      state.dust.rotation.y -= 0.00002;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(sceneState.current?.frame);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    if (sceneState.current) sceneState.current.targetProgress = progress;
  }, [progress]);

  useEffect(() => {
    if (!sceneState.current) return;
    sceneState.current.planetMeshes.forEach(({ group }, index) => {
      group.userData.focus = index === activeIndex ? 1 : 0;
    });
  }, [activeIndex]);

  return <div className="scene-canvas" ref={mountRef} aria-hidden="true" />;
}

function setGroupOpacity(group, opacity) {
  group.traverse((child) => {
    if (!child.material) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => {
      if (material.userData.baseOpacity === undefined) {
        material.userData.baseOpacity = material.opacity;
      }
      const baseOpacity = material.userData.baseOpacity;
      material.transparent = opacity < 0.999 || baseOpacity < 1;
      material.opacity = baseOpacity * opacity;
    });
  });
}

function updateCamera(state, progress) {
  const maxIndex = PLANETS.length - 1;
  const scaled = progress * maxIndex;
  const index = Math.min(maxIndex - 1, Math.floor(scaled));
  const local = scaled - index;
  const eased = local * local * (3 - 2 * local);
  const current = PLANETS[index];
  const next = PLANETS[Math.min(maxIndex, index + 1)];
  const narrow = state.camera.aspect < 0.8;
  const zOffset = narrow ? 6.8 : 5;
  const sideOffset = narrow ? 0.75 : 2.5;
  const z = THREE.MathUtils.lerp(zOffset - current.distance, zOffset - next.distance, eased);
  const y = THREE.MathUtils.lerp(current.orbitY + 0.32, next.orbitY + 0.32, eased);
  const side = THREE.MathUtils.lerp(index % 2 === 0 ? -sideOffset : sideOffset, (index + 1) % 2 === 0 ? -sideOffset : sideOffset, eased);
  state.camera.position.set(side, y, z);
  const targetZ = THREE.MathUtils.lerp(-current.distance, -next.distance, eased);
  state.camera.lookAt(0, y * 0.35, targetZ - 2.4);
  state.dust.position.z = state.camera.position.z - 40;
  state.stars.position.z = state.camera.position.z - 30;
  state.brightStars.position.z = state.camera.position.z - 28;
  state.stars.position.x = Math.sin(progress * Math.PI * 2) * 7;
  state.stars.position.y = Math.cos(progress * Math.PI * 1.5) * 3;
  state.brightStars.position.x = Math.sin(progress * Math.PI * 2.4) * 11;
  state.brightStars.position.y = Math.cos(progress * Math.PI * 1.7) * 5;
  state.dust.position.x = Math.sin(progress * Math.PI * 3) * 13;
  state.dust.position.y = Math.cos(progress * Math.PI * 2) * 6;
  state.stars.rotation.z = progress * 0.22;
  state.brightStars.rotation.z = -progress * 0.34;
  state.dust.rotation.z = progress * 0.48;
}

function makeRingTexture(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 18;
  const ctx = canvas.getContext('2d');
  for (let x = 0; x < size; x += 1) {
    const n = Math.sin(x * 0.07) * 0.5 + Math.random() * 0.5;
    ctx.fillStyle = `rgba(${190 + n * 45}, ${174 + n * 35}, ${142 + n * 25}, ${0.2 + n * 0.55})`;
    ctx.fillRect(x, 0, 1, 18);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeStars() {
  const count = 6200;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const r = 42 + Math.random() * 115;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
    color.setHSL(0.56 + Math.random() * 0.11, 0.28 + Math.random() * 0.28, 0.76 + Math.random() * 0.22);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 0.55,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
}

function makeBrightStars() {
  const count = 260;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 84;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 46;
    positions[i * 3 + 2] = -18 - Math.random() * 118;
    color.setHSL(0.56 + Math.random() * 0.08, 0.22, 0.88 + Math.random() * 0.12);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 1.15,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: false,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
}

function makeDust() {
  const count = 1800;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 72;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 42;
    positions[i * 3 + 2] = -Math.random() * 150;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size: 0.07, color: '#9bb7ff', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
}

function PlanetNarrative({ activeIndex, progress }) {
  const planet = PLANETS[activeIndex];
  return (
    <main className="narrative">
      <div className="planet-copy" key={planet.name}>
        <p className="counter">{String(activeIndex + 1).padStart(2, '0')} / {String(PLANETS.length).padStart(2, '0')}</p>
        <h1>{planet.finale || planet.name}</h1>
        <p className="planet-name">{planet.finale ? planet.name : 'Solar system encounter'}</p>
        <p className="description">{planet.description}</p>
      </div>
      <div className="scroll-cue">
        <ChevronDown size={17} strokeWidth={1.6} />
        <span>Scroll to travel</span>
      </div>
      <JourneyRail activeIndex={activeIndex} progress={progress} />
    </main>
  );
}

function JourneyRail({ activeIndex, progress }) {
  return (
    <aside className="journey-rail" aria-label="Solar system journey progress">
      <div className="rail-line">
        <span style={{ height: `${progress * 100}%`, width: `${progress * 100}%` }} />
      </div>
      <div className="rail-planets">
        {PLANETS.map((planet, index) => (
          <button
            type="button"
            className={index === activeIndex ? 'active' : ''}
            key={planet.name}
            onClick={() => {
              const target = index * window.innerHeight * 1.75;
              window.scrollTo({ top: target, behavior: 'smooth' });
            }}
            aria-label={`Travel to ${planet.name}`}
          >
            <span className="dot" />
            <span className="rail-label">{planet.name}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}

function App() {
  const [scroll, setScroll] = useState(0);
  const totalHeight = useMemo(() => PLANETS.length * 175, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setScroll(max <= 0 ? 0 : window.scrollY / max);
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const activeIndex = Math.min(PLANETS.length - 1, Math.round(scroll * (PLANETS.length - 1)));

  return (
    <>
      <div className="fixed-experience">
        <SceneCanvas progress={scroll} activeIndex={activeIndex} />
        <div
          className="star-overlay"
          aria-hidden="true"
          style={{
            '--star-shift-x': `${scroll * -620}px`,
            '--star-shift-y': `${scroll * 360}px`,
            '--star-rotate': `${scroll * 5}deg`,
          }}
        />
        <div className="vignette" />
        <PlanetNarrative activeIndex={activeIndex} progress={scroll} />
      </div>
      <div className="scroll-space" style={{ height: `${totalHeight}vh` }} />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
