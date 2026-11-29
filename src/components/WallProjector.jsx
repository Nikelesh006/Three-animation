import React, { useRef, useMemo, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

/**
 * Procedural Soft Radial Texture for Light Spill & Silhouette Blob
 */
function createRadialGlowTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.65)');
  grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.18)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds custom 4-sided Frustum Beam Geometry (10 triangles)
 */
function createFrustumGeometry(nearPts, farPts) {
  const geom = new THREE.BufferGeometry();
  const positions = [];
  const normals = [];
  const beamTs = [];

  function addQuad(p0, p1, p2, p3, t0, t1, t2, t3) {
    const vA = new THREE.Vector3(...p0);
    const vB = new THREE.Vector3(...p1);
    const vC = new THREE.Vector3(...p2);

    const cb = new THREE.Vector3().subVectors(vC, vB);
    const ab = new THREE.Vector3().subVectors(vA, vB);
    const norm = cb.cross(ab).normalize();

    // Triangle 1: vA, vB, vC
    positions.push(...p0, ...p1, ...p2);
    normals.push(norm.x, norm.y, norm.z, norm.x, norm.y, norm.z, norm.x, norm.y, norm.z);
    beamTs.push(t0, t1, t2);

    // Triangle 2: vA, vC, vD
    positions.push(...p0, ...p2, ...p3);
    normals.push(norm.x, norm.y, norm.z, norm.x, norm.y, norm.z, norm.x, norm.y, norm.z);
    beamTs.push(t0, t2, t3);
  }

  // 1. Bottom: Near-BL, Near-BR, Far-BR, Far-BL
  addQuad(nearPts[0], nearPts[1], farPts[1], farPts[0], 0, 0, 1, 1);
  // 2. Top: Near-TL, Far-TL, Far-TR, Near-TR
  addQuad(nearPts[3], farPts[3], farPts[2], nearPts[2], 0, 1, 1, 0);
  // 3. Left (-Z): Near-BL, Far-BL, Far-TL, Near-TL
  addQuad(nearPts[0], farPts[0], farPts[3], nearPts[3], 0, 1, 1, 0);
  // 4. Right (+Z): Near-BR, Near-TR, Far-TR, Far-BR
  addQuad(nearPts[1], nearPts[2], farPts[2], farPts[1], 0, 0, 1, 1);
  // 5. Near Cap: Near-BL, Near-TL, Near-TR, Near-BR
  addQuad(nearPts[0], nearPts[3], nearPts[2], nearPts[1], 0, 0, 0, 0);

  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('aBeamT', new THREE.Float32BufferAttribute(beamTs, 1));

  return geom;
}

/**
 * Builds Keystone Trapezoid Plane Geometry
 * (Top edge wider by keystone * width)
 */
function createKeystonePlaneGeometry(wBot, wTop, height) {
  const geom = new THREE.BufferGeometry();
  const halfH = height / 2;
  const halfWBot = wBot / 2;
  const halfWTop = wTop / 2;

  // Local space on wall: X is horizontal (-Z in world), Y is vertical, Z is normal (+X in world)
  const positions = [
    -halfWBot, -halfH, 0, // 0: Bottom-Left
     halfWBot, -halfH, 0, // 1: Bottom-Right
     halfWTop,  halfH, 0, // 2: Top-Right

    -halfWBot, -halfH, 0, // 0: Bottom-Left
     halfWTop,  halfH, 0, // 2: Top-Right
    -halfWTop,  halfH, 0  // 3: Top-Left
  ];

  const uvs = [
    0, 0,
    1, 0,
    1, 1,

    0, 0,
    1, 1,
    0, 1
  ];

  const normals = [
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,

    0, 0, 1,
    0, 0, 1,
    0, 0, 1
  ];

  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geom;
}

/**
 * Builds 140 Dust Particles Geometry within Unit Frustum coordinates
 */
function createDustGeometry(count = 140) {
  const geom = new THREE.BufferGeometry();
  const seeds = new Float32Array(count);
  const speeds = new Float32Array(count);
  const frustumCoords = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    seeds[i] = Math.random();
    speeds[i] = 0.7 + Math.random() * 0.6;
    frustumCoords[i * 3 + 0] = Math.random();     // u across width
    frustumCoords[i * 3 + 1] = Math.random();     // v across height
    frustumCoords[i * 3 + 2] = Math.random();     // t along length
  }

  geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geom.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geom.setAttribute('aFrustumCoord', new THREE.BufferAttribute(frustumCoords, 3));
  // Position buffer placeholder for Three.js
  geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  return geom;
}

/**
 * Main WallProjector Component
 */
export default function WallProjector({
  config,
  roomWidth = 21,
  accentWallColor = 'navy',
  isQualityReduced = false,
  isReducedMotion = false,
  isPreviewMode = false,
  onInspectImage,
  onHoverStateChange,
  togglePowerRef,
  nextSlideRef,
  onPowerStateChange
}) {
  const { gl } = useThree();

  // Active power state
  const [isOn, setIsOn] = useState(true);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  // Runtime anim refs
  const timeRef = useRef(0);
  const powerStartTimeRef = useRef(config.autoStart ? 0 : -999);
  const isPowerCyclingRef = useRef(false);
  const powerCycleStartRef = useRef(0);
  const targetPowerStateRef = useRef(true);

  // Shaders and uniform refs
  const beamMatRef = useRef();
  const dustMatRef = useRef();
  const imageMatRef = useRef();
  const lensDiscMatRef = useRef();
  const ledMeshRef = useRef();
  const blobQuadRef = useRef();
  const imageMeshRef = useRef();

  // Silhouette blob state
  const blobOpacityRef = useRef(0);

  // Texture Loader for Image & Slides
  const [texture, setTexture] = useState(null);
  const [aspectRatio, setAspectRatio] = useState(653 / 964); // default cutout aspect

  const activeImageUrl = useMemo(() => {
    if (config.mode === 'slideshow' && config.slides && config.slides.length > 0) {
      return config.slides[currentSlideIndex % config.slides.length];
    }
    return config.image;
  }, [config.mode, config.slides, currentSlideIndex, config.image]);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      activeImageUrl,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        const maxAniso = gl?.capabilities ? gl.capabilities.getMaxAnisotropy() : 8;
        tex.anisotropy = Math.min(8, isQualityReduced ? 2 : maxAniso);

        if (tex.image && tex.image.width && tex.image.height) {
          setAspectRatio(tex.image.width / tex.image.height);
        }
        setTexture(tex);
      },
      undefined,
      (err) => {
        console.warn('Failed to load projector image:', err);
      }
    );

    return () => {
      active = false;
      if (texture) texture.dispose();
    };
  }, [activeImageUrl, gl, isQualityReduced]);

  // Procedural Glow Texture
  const glowTexture = useMemo(() => createRadialGlowTexture(), []);

  useEffect(() => {
    return () => {
      if (glowTexture) glowTexture.dispose();
    };
  }, [glowTexture]);

  // Computed Dimensions & Coordinates from room constants
  const wallX = -roomWidth / 2; // -10.5m
  const imageX = wallX + 0.01;  // -10.49m (1 cm in front of wall)
  const imageY = config.centerHeight; // 2.3m
  const imageZ = 0.0;           // Centered on accent wall

  const imgH = config.imageHeight; // 2.8m
  const calculatedW = imgH * aspectRatio;
  const imgW = Math.min(3.4, calculatedW); // Capped at 3.4m wide

  const keystone = config.keystone || 0.06;
  const wTop = imgW * (1.0 + keystone);
  const wBot = imgW * (1.0 - keystone);

  const lensX = wallX + config.throwDistance; // -10.5 + 4.6 = -5.9m
  const lensY = config.mountHeight;           // 5.3m
  const lensZ = imageZ + (config.mountOffsetX || 0); // 0.0m

  // Projector Body Center & Tilt
  const pitchAngle = Math.atan2(lensY - imageY, lensX - imageX); // ~0.578 rad (33 deg downward tilt)
  const bodyCenter = [lensX + 0.15 * Math.cos(pitchAngle), lensY + 0.15 * Math.sin(pitchAngle), lensZ];

  // 4 Far Corners on the Wall
  const farPts = useMemo(() => [
    [imageX, imageY - imgH / 2, imageZ - wBot / 2], // 0: BL
    [imageX, imageY - imgH / 2, imageZ + wBot / 2], // 1: BR
    [imageX, imageY + imgH / 2, imageZ + wTop / 2], // 2: TR
    [imageX, imageY + imgH / 2, imageZ - wTop / 2]  // 3: TL
  ], [imageX, imageY, imageZ, imgH, wBot, wTop]);

  // 4 Near Corners at the Lens Aperture
  const nearPts = useMemo(() => {
    const dir = new THREE.Vector3(imageX - lensX, imageY - lensY, 0).normalize();
    const up = new THREE.Vector3(-dir.y, dir.x, 0); // perpendicular in XY
    const right = new THREE.Vector3(0, 0, 1);
    const wNear = 0.04;
    const hNear = 0.025;

    const pLens = new THREE.Vector3(lensX, lensY, lensZ);
    const bl = pLens.clone().addScaledVector(up, -hNear).addScaledVector(right, -wNear);
    const br = pLens.clone().addScaledVector(up, -hNear).addScaledVector(right, wNear);
    const tr = pLens.clone().addScaledVector(up, hNear).addScaledVector(right, wNear);
    const tl = pLens.clone().addScaledVector(up, hNear).addScaledVector(right, -wNear);

    return [
      [bl.x, bl.y, bl.z],
      [br.x, br.y, br.z],
      [tr.x, tr.y, tr.z],
      [tl.x, tl.y, tl.z]
    ];
  }, [lensX, lensY, lensZ, imageX, imageY]);

  // Custom Geometries
  const frustumGeom = useMemo(() => createFrustumGeometry(nearPts, farPts), [nearPts, farPts]);
  const keystonePlaneGeom = useMemo(() => createKeystonePlaneGeometry(wBot, wTop, imgH), [wBot, wTop, imgH]);
  const dustGeom = useMemo(() => createDustGeometry(config.dust || 140), [config.dust]);

  useEffect(() => {
    return () => {
      frustumGeom.dispose();
      keystonePlaneGeom.dispose();
      dustGeom.dispose();
    };
  }, [frustumGeom, keystonePlaneGeom, dustGeom]);

  // Beam Shader Material
  const beamMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uBeamOpacity: { value: config.beamOpacity || 0.12 },
        uColorNear: { value: new THREE.Color('#e8f0ff') },
        uColorFar: { value: new THREE.Color('#ffd36b') },
        uIsReducedQuality: { value: false }
      },
      vertexShader: `
        attribute float aBeamT;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vWorldPos;
        varying float vBeamT;

        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          vBeamT = aBeamT;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        uniform float uBeamOpacity;
        uniform vec3 uColorNear;
        uniform vec3 uColorFar;
        uniform bool uIsReducedQuality;

        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vWorldPos;
        varying float vBeamT;

        // Simple 3D hash-based value noise
        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }

        void main() {
          if (uIntensity <= 0.001) discard;

          // View-dependent fresnel term for soft boundary edges
          float fresnel = abs(dot(normalize(vNormal), normalize(vViewDir)));
          float edgeFade = smoothstep(0.0, 0.40, fresnel);

          // Alpha strongest at lens (1.0), fading to ~25% at wall
          float distFade = mix(1.0, 0.25, vBeamT);

          // Slow scrolling haze noise (~0.04 amplitude)
          float haze = 1.0;
          if (!uIsReducedQuality) {
            float n = noise(vWorldPos * 1.6 + vec3(0.0, -uTime * 0.16, uTime * 0.10));
            haze += 0.08 * (n - 0.5);
          }

          // Cool white near lens slightly tinted by warm yellow near wall
          vec3 col = mix(uColorNear, uColorFar, vBeamT * 0.32);

          float alpha = uBeamOpacity * uIntensity * distFade * edgeFade * haze;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }, [config.beamOpacity]);

  // Dust Shader Material
  const dustMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uNearBL: { value: new THREE.Vector3(...nearPts[0]) },
        uNearBR: { value: new THREE.Vector3(...nearPts[1]) },
        uNearTR: { value: new THREE.Vector3(...nearPts[2]) },
        uNearTL: { value: new THREE.Vector3(...nearPts[3]) },
        uFarBL: { value: new THREE.Vector3(...farPts[0]) },
        uFarBR: { value: new THREE.Vector3(...farPts[1]) },
        uFarTR: { value: new THREE.Vector3(...farPts[2]) },
        uFarTL: { value: new THREE.Vector3(...farPts[3]) }
      },
      vertexShader: `
        attribute float aSeed;
        attribute float aSpeed;
        attribute vec3 aFrustumCoord;

        uniform float uTime;
        uniform vec3 uNearBL;
        uniform vec3 uNearBR;
        uniform vec3 uNearTR;
        uniform vec3 uNearTL;
        uniform vec3 uFarBL;
        uniform vec3 uFarBR;
        uniform vec3 uFarTR;
        uniform vec3 uFarTL;

        varying float vSeed;
        varying float vT;

        void main() {
          vSeed = aSeed;

          // Compute wrapped t along length with continuous time motion
          float t = fract(aFrustumCoord.z + uTime * 0.035 * aSpeed);
          vT = t;

          // Cross-sectional lerp at near and far
          vec3 pNear = mix(
            mix(uNearBL, uNearBR, aFrustumCoord.x),
            mix(uNearTL, uNearTR, aFrustumCoord.x),
            aFrustumCoord.y
          );

          vec3 pFar = mix(
            mix(uFarBL, uFarBR, aFrustumCoord.x),
            mix(uFarTL, uFarTR, aFrustumCoord.x),
            aFrustumCoord.y
          );

          // Interpolated point inside frustum
          vec3 pos = mix(pNear, pFar, t);

          // Slow sine drift across cross section
          pos.z += sin(uTime * 0.6 + aSeed * 6.28) * 0.04 * t;
          pos.y += cos(uTime * 0.5 + aSeed * 3.14) * 0.03 * t;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPos;

          // Size attenuation (2-4px)
          gl_PointSize = mix(2.2, 4.2, aSeed) * (260.0 / -mvPos.z);
        }
      `,
      fragmentShader: `
        uniform float uIntensity;
        varying float vSeed;
        varying float vT;

        void main() {
          if (uIntensity <= 0.001) discard;

          // Soft circular mote
          vec2 coord = gl_PointCoord - vec2(0.5);
          float r = length(coord);
          if (r > 0.5) discard;
          float circle = smoothstep(0.5, 0.1, r);

          // Twinkle alpha (0.2 - 0.7)
          float twinkle = mix(0.2, 0.7, 0.5 + 0.5 * sin(uTime * 3.2 + vSeed * 6.28));

          // Fade at both ends of the beam
          float endFade = smoothstep(0.0, 0.12, vT) * smoothstep(1.0, 0.88, vT);

          gl_FragColor = vec4(vec3(0.96, 0.98, 1.0), circle * twinkle * endFade * uIntensity * 0.85);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }, [nearPts, farPts]);

  // Projected Poster Shader Material
  const posterMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: null },
        uBrightness: { value: config.brightness || 1.0 },
        uIntensity: { value: 0 },
        uTime: { value: 0 },
        uEdgeFeather: { value: 0.04 },
        uFlash: { value: 1.0 },
        uShimmer: { value: 1.0 },
        uScale: { value: 1.0 }
      },
      vertexShader: `
        uniform float uScale;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.xy *= uScale; // Focus-pull slight scale expansion on power-on
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        uniform float uBrightness;
        uniform float uIntensity;
        uniform float uTime;
        uniform float uEdgeFeather;
        uniform float uFlash;
        uniform float uShimmer;

        varying vec2 vUv;

        void main() {
          if (uIntensity <= 0.001) discard;

          // Faint chromatic offset (0.5 px) at edges
          vec2 chromOffset = (vUv - vec2(0.5)) * 0.0035;
          float r = texture2D(uTexture, vUv + chromOffset).r;
          vec4 gCol = texture2D(uTexture, vUv);
          float g = gCol.g;
          float b = texture2D(uTexture, vUv - chromOffset).b;
          float a = gCol.a;
          vec3 texColor = vec3(r, g, b);

          // Hotspot: 1.08 at center falling to 0.82 at corners
          float distCenter = length(vUv - vec2(0.5));
          float hotspot = mix(1.08, 0.82, smoothstep(0.0, 0.707, distCenter));

          // Soft feathered alpha edges (~4%)
          float edgeX = smoothstep(0.0, uEdgeFeather, vUv.x) * smoothstep(1.0, 1.0 - uEdgeFeather, vUv.x);
          float edgeY = smoothstep(0.0, uEdgeFeather, vUv.y) * smoothstep(1.0, 1.0 - uEdgeFeather, vUv.y);
          float edgeFeatherMask = edgeX * edgeY;

          // Light film grain
          float grain = (fract(sin(dot(gl_FragCoord.xy + fract(uTime * 0.4) * 80.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.035;

          // Figure is lit respecting alpha; faint 3% rectangle hints projection area
          float rectGlow = 0.03 * edgeFeatherMask;
          float figureAlpha = a * edgeFeatherMask;
          float finalAlpha = max(figureAlpha, rectGlow) * uIntensity;

          vec3 figureCol = texColor * hotspot * uBrightness * uFlash * uShimmer * (1.0 + grain);
          vec3 rectCol = vec3(0.85, 0.92, 1.0) * 0.22;
          vec3 finalCol = mix(rectCol, figureCol, figureAlpha);

          gl_FragColor = vec4(finalCol, finalAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
  }, [config.brightness]);

  useEffect(() => {
    if (posterMaterial && texture) {
      posterMaterial.uniforms.uTexture.value = texture;
    }
  }, [posterMaterial, texture]);

  useEffect(() => {
    return () => {
      beamMaterial.dispose();
      dustMaterial.dispose();
      posterMaterial.dispose();
    };
  }, [beamMaterial, dustMaterial, posterMaterial]);

  // Slideshow Auto-Advance (Pauses when visitor is within 3m of the image)
  const isNearImageRef = useRef(false);
  const slideTimerRef = useRef(0);

  const nextSlide = useCallback(() => {
    if (config.mode === 'slideshow' && config.slides && config.slides.length > 1) {
      setCurrentSlideIndex((prev) => (prev + 1) % config.slides.length);
    }
  }, [config.mode, config.slides]);

  // Toggle Projector Power Function
  const togglePower = useCallback(() => {
    isPowerCyclingRef.current = true;
    powerCycleStartRef.current = performance.now();
    const nextState = !isOn;
    targetPowerStateRef.current = nextState;
    onPowerStateChange?.(nextState);
  }, [isOn, onPowerStateChange]);

  useEffect(() => {
    if (togglePowerRef) togglePowerRef.current = togglePower;
  }, [togglePower, togglePowerRef]);

  useEffect(() => {
    if (nextSlideRef) nextSlideRef.current = nextSlide;
  }, [nextSlide, nextSlideRef]);

  useEffect(() => {
    onPowerStateChange?.(isOn);
  }, [isOn, onPowerStateChange]);

  // Handle Image Inspect Click
  const handleImageClick = useCallback((e) => {
    e.stopPropagation();
    if (config.mode === 'slideshow') {
      setCurrentSlideIndex((prev) => (prev + 1) % config.slides.length);
    } else {
      onInspectImage?.({
        id: 'projector-poster',
        title: 'MS Dhoni Poster Projection',
        floor: 0,
        inspectCam: [imageX + 3.0, imageY, imageZ],
        inspectTarget: [imageX, imageY, imageZ]
      });
    }
  }, [config.mode, config.slides, onInspectImage, imageX, imageY, imageZ]);

  // Unified Frame Loop: Power-On Sequence, Shimmer, Breathing, Silhouette Decal
  useFrame((state, delta) => {
    timeRef.current += delta;
    const now = performance.now();

    // 1. Calculate Intensity & Power Sequence
    let currentIntensity = 1.0;
    let flash = 1.0;
    let focusScale = 1.0;
    let edgeFeather = 0.04;
    let ledOn = isOn;

    if (isPowerCyclingRef.current) {
      const elapsed = (now - powerCycleStartRef.current) / 500;
      if (elapsed >= 1.0) {
        isPowerCyclingRef.current = false;
        setIsOn(targetPowerStateRef.current);
        currentIntensity = targetPowerStateRef.current ? 1.0 : 0.0;
      } else {
        // Power-cycle fade
        const t = targetPowerStateRef.current ? elapsed : 1.0 - elapsed;
        currentIntensity = THREE.MathUtils.clamp(t, 0, 1);
        ledOn = Math.sin(elapsed * Math.PI * 6) > 0;
      }
    } else if (config.autoStart && powerStartTimeRef.current === 0) {
      // 1.2s delay before starting 1.6s power-on sequence
      if (timeRef.current < 1.2) {
        currentIntensity = 0.0;
        ledOn = false;
      } else if (timeRef.current < 2.8) {
        const tau = timeRef.current - 1.2; // 0 to 1.6s
        if (isReducedMotion) {
          currentIntensity = THREE.MathUtils.clamp(tau / 0.4, 0, 1);
        } else {
          // Status LED blinks
          ledOn = tau < 0.3 || (tau > 0.45 && tau < 0.7) || tau > 0.85;

          // Beam Intensity with 2 flickers (0.8, 0.4, 1.0) in first 0.5s
          if (tau < 0.15) {
            currentIntensity = (tau / 0.15) * 0.8;
          } else if (tau < 0.30) {
            currentIntensity = 0.8 - ((tau - 0.15) / 0.15) * 0.4; // drops to 0.4
          } else if (tau < 0.50) {
            currentIntensity = 0.4 + ((tau - 0.30) / 0.20) * 0.6; // climbs to 1.0
          } else {
            currentIntensity = 1.0;
          }

          // White flash 2.0 to 1.0
          if (tau >= 0.2) {
            const flashT = THREE.MathUtils.clamp((tau - 0.2) / 1.4, 0, 1);
            flash = THREE.MathUtils.lerp(2.0, 1.0, flashT);
            focusScale = THREE.MathUtils.lerp(1.04, 1.0, flashT);
            edgeFeather = THREE.MathUtils.lerp(0.12, 0.04, flashT);
          }
        }
      } else {
        powerStartTimeRef.current = 1; // Completed
      }
    } else if (!isOn) {
      currentIntensity = 0.0;
      ledOn = false;
    }

    // 2. Idle Shimmer and Breathing
    let shimmer = 1.0;
    let beamBreathing = 1.0;
    if (isOn && currentIntensity > 0.9 && !isReducedMotion) {
      shimmer = 1.0 + 0.015 * Math.sin(timeRef.current * Math.PI * 2 * 6.0);
      beamBreathing = 1.0 + 0.06 * Math.sin((timeRef.current * Math.PI * 2) / 4.0);
    }

    // 3. Update Uniforms
    if (beamMatRef.current) {
      beamMatRef.current.uniforms.uTime.value = timeRef.current;
      beamMatRef.current.uniforms.uIntensity.value = currentIntensity * beamBreathing;
      beamMatRef.current.uniforms.uIsReducedQuality.value = isQualityReduced;
    }

    if (dustMatRef.current) {
      dustMatRef.current.uniforms.uTime.value = isReducedMotion ? 0 : timeRef.current;
      dustMatRef.current.uniforms.uIntensity.value = isQualityReduced ? 0 : currentIntensity;
    }

    if (imageMatRef.current) {
      imageMatRef.current.uniforms.uTime.value = timeRef.current;
      imageMatRef.current.uniforms.uIntensity.value = currentIntensity;
      imageMatRef.current.uniforms.uFlash.value = flash;
      imageMatRef.current.uniforms.uShimmer.value = shimmer;
      imageMatRef.current.uniforms.uScale.value = focusScale;
      imageMatRef.current.uniforms.uEdgeFeather.value = edgeFeather;
    }

    if (lensDiscMatRef.current) {
      lensDiscMatRef.current.emissiveIntensity = currentIntensity * 1.6;
    }

    if (ledMeshRef.current) {
      ledMeshRef.current.material.emissiveIntensity = ledOn ? 1.5 : 0.0;
    }

    // 4. Point-in-Frustum Test & Silhouette Decal Quad
    const cam = state.camera.position;
    let inBeam = false;
    let shadowY = imageY;
    let shadowZ = imageZ;
    let shadowSize = 0.65;

    if (!isPreviewMode && !isQualityReduced && isOn && currentIntensity > 0.5) {
      // Check X bounds between lens and wall
      if (cam.x < lensX && cam.x > wallX) {
        const t = (cam.x - lensX) / (wallX - lensX); // 0 to 1
        const beamCenterY = THREE.MathUtils.lerp(lensY, imageY, t);
        const beamCenterZ = THREE.MathUtils.lerp(lensZ, imageZ, t);
        const beamH = THREE.MathUtils.lerp(0.06, imgH, t);
        const beamW = THREE.MathUtils.lerp(0.08, imgW, t);

        if (Math.abs(cam.y - beamCenterY) <= beamH / 2 && Math.abs(cam.z - beamCenterZ) <= beamW / 2) {
          inBeam = true;
          // Project ray through lens & camera to wall plane
          const s = (wallX - lensX) / (cam.x - lensX);
          shadowY = lensY + (cam.y - lensY) * s;
          shadowZ = lensZ + (cam.z - lensZ) * s;
          shadowSize = THREE.MathUtils.lerp(1.25, 0.45, t);
        }
      }
    }

    // Smooth 200ms fade for silhouette blob
    const targetBlobOpacity = inBeam ? 0.35 : 0.0;
    blobOpacityRef.current = THREE.MathUtils.lerp(blobOpacityRef.current, targetBlobOpacity, delta / 0.20);

    if (blobQuadRef.current) {
      blobQuadRef.current.position.set(imageX + 0.002, shadowY, shadowZ);
      blobQuadRef.current.scale.set(shadowSize, shadowSize, 1);
      blobQuadRef.current.material.opacity = blobOpacityRef.current * currentIntensity;
    }

    // 5. Slideshow auto-advance (pauses when visitor is within 3.0m of the projected image)
    if (config.mode === 'slideshow' && config.slides && config.slides.length > 1 && isOn && currentIntensity > 0.5) {
      const distToImage = cam.distanceTo(new THREE.Vector3(imageX, imageY, imageZ));
      isNearImageRef.current = distToImage < 3.0;
      if (!isNearImageRef.current) {
        slideTimerRef.current += delta;
        if (slideTimerRef.current >= 6.0) {
          slideTimerRef.current = 0;
          nextSlide();
        }
      }
    }
  });

  if (!config.enabled) return null;

  return (
    <group name="WallProjector">
      {/* ================================================================== */}
      {/* 1. PROJECTOR CEILING MOUNT & CHASSIS OBJECT                         */}
      {/* ================================================================== */}
      <group position={bodyCenter}>
        {/* Rod Mount from Beam (Y=5.86) to Projector Body Top */}
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.55, 16]} />
          <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.6} />
        </mesh>

        {/* Rotated Projector Body pointed downward towards the accent wall */}
        <group
          rotation={[0, 0, pitchAngle]}
          onClick={(e) => {
            e.stopPropagation();
            togglePower();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverStateChange?.('projector', true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHoverStateChange?.('projector', false);
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Main Rounded Matte Body (0.34 x 0.12 x 0.26 m, #f2f2ef) */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.12, 0.34]} />
            <meshStandardMaterial color="#f2f2ef" roughness={0.8} metalness={0.05} />
          </mesh>

          {/* Dark Lens Housing at the Front (-X face facing wall) */}
          <mesh position={[-0.14, 0.0, 0.0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.058, 0.04, 32]} />
            <meshStandardMaterial color="#1a1a1d" roughness={0.3} metalness={0.7} />
          </mesh>

          {/* Glass Convex Lens Disc Glowing with Beam Intensity */}
          <mesh position={[-0.162, 0.0, 0.0]} rotation={[0, -Math.PI / 2, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.008, 32]} />
            <meshStandardMaterial
              ref={lensDiscMatRef}
              color="#ffffff"
              emissive="#e8f0ff"
              emissiveIntensity={1.5}
              roughness={0.05}
              metalness={0.2}
            />
          </mesh>

          {/* Status LED on Projector Side */}
          <mesh ref={ledMeshRef} position={[0.0, 0.03, 0.172]}>
            <sphereGeometry args={[0.006, 16, 16]} />
            <meshStandardMaterial
              color="#22c55e"
              emissive="#22c55e"
              emissiveIntensity={1.5}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* ================================================================== */}
      {/* 2. THE FRUSTUM LIGHT BEAM (Raycast ignored)                        */}
      {/* ================================================================== */}
      <mesh
        geometry={frustumGeom}
        material={beamMaterial}
        ref={(m) => {
          if (m) {
            beamMatRef.current = m.material;
            m.layers.set(1);
          }
        }}
        raycast={() => null}
      />

      {/* ================================================================== */}
      {/* 3. DUST PARTICLES IN THE BEAM VOLUME (Raycast ignored)             */}
      {/* ================================================================== */}
      {!isQualityReduced && (
        <points
          geometry={dustGeom}
          material={dustMaterial}
          ref={(p) => {
            if (p) {
              dustMatRef.current = p.material;
              p.layers.set(1);
            }
          }}
          raycast={() => null}
        />
      )}

      {/* ================================================================== */}
      {/* 4. WALL BACKING & LIGHT SPILL GLOW                                 */}
      {/* ================================================================== */}
      {/* Optional dark panel if accent wall is not navy */}
      {accentWallColor !== 'navy' && (
        <mesh position={[wallX + 0.008, imageY, imageZ]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[3.8, 3.2, 0.02]} />
          <meshStandardMaterial color="#10223d" roughness={0.7} metalness={0.05} />
        </mesh>
      )}

      {/* Soft Light Spill Decal on the Wall behind the image */}
      {glowTexture && (
        <mesh position={[wallX + 0.009, imageY, imageZ]} rotation={[0, Math.PI / 2, 0]} raycast={() => null}>
          <planeGeometry args={[imgW * 1.8, imgH * 1.4]} />
          <meshBasicMaterial
            map={glowTexture}
            color="#ffd36b"
            transparent
            opacity={0.10}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* ================================================================== */}
      {/* 5. PROJECTED POSTER IMAGE (Keystone Trapezoid)                     */}
      {/* ================================================================== */}
      <group position={[imageX, imageY, imageZ]} rotation={[0, Math.PI / 2, 0]}>
        <mesh
          ref={imageMeshRef}
          geometry={keystonePlaneGeom}
          material={posterMaterial}
          onClick={handleImageClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverStateChange?.('image', true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHoverStateChange?.('image', false);
            document.body.style.cursor = 'auto';
          }}
        />

        {/* Silhouette shadow blob decal quad on the projected image */}
        {glowTexture && (
          <mesh
            ref={blobQuadRef}
            position={[0, 0, 0.002]}
            raycast={() => null}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={glowTexture}
              color="#000000"
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}
