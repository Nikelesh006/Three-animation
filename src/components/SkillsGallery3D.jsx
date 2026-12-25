import { useState, useEffect, useRef, useMemo, useCallback, Suspense, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import dhoniCutoutUrl from '../assets/dhoni-cutout.png';
import p01 from '../assets/gallery/web/photo-01.webp';
import p02 from '../assets/gallery/web/photo-02.webp';
import p03 from '../assets/gallery/web/photo-03.webp';
import p04 from '../assets/gallery/web/photo-04.webp';
import p05 from '../assets/gallery/web/photo-05.webp';
import p06 from '../assets/gallery/web/photo-06.webp';
import p07 from '../assets/gallery/web/photo-07.webp';
import p08 from '../assets/gallery/web/photo-08.webp';
import p09 from '../assets/gallery/web/photo-09.webp';
import FramedGalleryPhotos, { placeInZone, PHOTO_ASPECTS, getFrameMetrics } from './FramedGalleryPhotos';
import { SKILL_CATEGORIES } from '../constants/skillsData';
import {
  IccWorldCupTrophy,
  IplTrophy,
  T20WorldCupTrophy,
  ChampionsTrophy,
  TrophyStation,
  TrophyGlassCase,
  createRadialLightTexture
} from './ThreeTrophies';
import { X, ArrowLeft, Trophy, Award, Medal } from 'lucide-react';

/**
 * ============================================================================
 * TWO-LEVEL LOFT ARCHITECTURE CONSTANTS (Meters)
 * ============================================================================
 */
// 1. Main Hall Dimensions (21m W x 14m D x 6.5m H)
export const ROOM_WIDTH = 21;       // X: -10.5 to +10.5 (West to East)
export const ROOM_DEPTH = 14;       // Z: -7.0 to +7.0 (North to South)
export const ROOM_HEIGHT = 6.5;     // Y: 0 to 6.5 (Floor to Eaves / Wall Top)
export const ROOF_RIDGE_HEIGHT = 4.2; // Triangle gable rise above eaves (peak at Y = 10.7m)
export const WALL_CLEARANCE = 0.4;  // 0.4m clearance from outer walls

// 2. Mezzanine Dimensions (Upper Floor)
export const MEZZANINE_WIDTH = 21;     // X: -10.5 to +10.5 (Spans full width)
export const MEZZANINE_DEPTH = 4.5;    // Z: -7.0 to -2.5 (along North wall)
export const MEZZANINE_HEIGHT = 3.0;   // Top surface Y = 3.0m
export const MEZZANINE_THICKNESS = 0.25; // Slab thickness 0.25m (ceiling under it is 2.8m, clear at eye height 1.65m)
export const MEZZANINE_RAIL_H = 1.1;   // Railing height = 1.1m (Y = 3.0 to 4.1)
export const MEZZANINE_Z_FRONT = -2.5; // Front edge of mezzanine slab
export const MEZZANINE_Z_BACK = -7.0;  // Back edge against North wall

// 3. Staircase Dimensions (East Wall - Single Straight Flight, All White)
export const STAIR_WIDTH = 1.4;        // Width across X: 9.05 to 10.45
export const STAIR_RUN = 7.14;         // Run along Z: +4.64 (bottom) to -2.5 (top landing)
export const STAIR_RISE = 3.0;         // Rise Y: 0 to 3.0m
export const STAIR_STEPS_COUNT = 17;   // 17 steps (0.176m rise, 0.42m run)
export const STAIR_X_MIN = 9.05;       // Open side stringer
export const STAIR_X_MAX = 10.45;      // Wall side stringer
export const STAIR_Z_START = 4.64;     // Foot of stairs on ground floor
export const STAIR_Z_END = -2.5;       // Top landing onto mezzanine

// 4. The ONLY Column / Pillar (Shifted 0.45m East along mezzanine front edge to achieve 0 blocked sightlines)
export const PILLAR_X = 0.45;          // Shifted 0.45m from center (clears all 100 sightlines across all 5 viewpoints)
export const PILLAR_Z = -2.5;          // At mezzanine front edge
export const PILLAR_SIZE = 0.4;

// 5. Central Plinth Location (Ground Floor World Cup Centerpiece)
export const PLINTH_X = 0.0;
export const PLINTH_Z = 1.6;

// 6. Accent Wall Configuration ('navy' #10223d, or 'yellow' #f5c518)
export const ACCENT_WALL = 'navy';

// 6b. Temporary toggles to show/hide gallery images, wall content, and floor objects
export const SHOW_IMAGES = false;
export const SHOW_WALL_CONTENT = false;
export const SHOW_ROOM_OBJECTS = false;

// 7. Player & Movement Constants
export const EYE_HEIGHT_OFFSET = 1.65; // Eye height above floor level (1.65m)
export const WALK_SPEED = 2.6;         // Normal walking speed on flat (2.6 m/s)
export const STAIR_SPEED = 1.5;        // Speed on stairs (1.5 m/s)
export const SPAWN_POS = [0, EYE_HEIGHT_OFFSET, 5.0]; // Near South entrance facing North

// 8. Preview Camera Constants
export const PREVIEW_CAM_POS = [-7.2, EYE_HEIGHT_OFFSET, 5.0];
export const PREVIEW_CAM_TARGET = [2.4, 2.4, -2.5];
export const PREVIEW_DRIFT_AMP = 0.16;
export const PREVIEW_DRIFT_PERIOD = 20;
export const PREVIEW_PARALLAX_MAX_DEG = 1.8;

// 9. MS Dhoni Cutout Standee Constants (Raised figureHeight 1.25m, pedestalHeight 1.0m, stone body, gold edge)
export const TRIMMED_WIDTH = 653;
export const TRIMMED_HEIGHT = 964;

export const STANDEE = {
  enabled: true,
  image: dhoniCutoutUrl,
  figureHeight: 1.25,     // Raised to 1.25m (centerpiece of entrance zone)
  figureWidth: 1.25 * (TRIMMED_WIDTH / TRIMMED_HEIGHT), // 0.8466m
  pedestalHeight: 1.0,    // 1.0m height
  pedestalWidth: 0.85,
  pedestalDepth: 0.6,
  position: { x: -2.6, z: 1.8 },
  facing: 'player',       // Slow yaw-only follow toward visitor
  maxTurnDeg: 55,
  showPlaque: true,       // Name plaque "MS Dhoni" in step 6 style
  plaqueText: 'MS Dhoni',
};

// 10. Museum Zones (Ordered chronologically for visitor walking clockwise from South entrance)
export const ZONES = [
  {
    id: 'zone-1',
    title: '2007 T20 WORLD CUP',
    era: '2007 · INAUGURAL CHAMPIONS',
    wallPos: [-10.45, 2.7, -3.2],
    wallRot: [0, Math.PI / 2, 0]
  },
  {
    id: 'zone-2',
    title: '2011 WORLD CUP',
    era: '2011 · CHAMPIONS OF THE WORLD',
    wallPos: [-10.45, 2.7, 3.2],
    wallRot: [0, Math.PI / 2, 0]
  },
  {
    id: 'zone-3',
    title: '2013 CHAMPIONS TROPHY',
    era: '2013 · THE TRIPLE CROWN',
    wallPos: [-2.0, 2.5, -6.95],
    wallRot: [0, 0, 0]
  },
  {
    id: 'zone-4',
    title: 'CSK YEARS',
    era: '2010–2023 · 5× IPL TITLES',
    wallPos: [-3.0, 2.7, 6.95],
    wallRot: [0, Math.PI, 0]
  },
  {
    id: 'zone-5',
    title: 'CAREER MILESTONES',
    era: '17,266 RUNS · 829 DISMISSALS',
    wallPos: [-2.0, 5.7, -6.95],
    wallRot: [0, 0, 0]
  }
];

// 11. 9 Art Gallery Wall Photographs Data
export const PHOTOS = [
  { id: 1, src: p01, height: 1.9,  zone: 'upperNorthWest', title: 'World Cup Glory', year: '2011 · Mumbai' },
  { id: 2, src: p02, height: 2.4,  zone: 'south',          title: 'T20 Triumph', year: '2007 · Johannesburg' }, // hero piece
  { id: 3, src: p03, height: 1.5,  zone: 'northUnder',     title: 'Yellow Pride', year: '2023 · Ahmedabad' },
  { id: 4, src: p04, height: 1.7,  zone: 'northUnder',     title: 'Lightning Reflexes', year: 'Wicketkeeping Mastery' },
  { id: 5, src: p05, height: 1.8,  zone: 'northUnder',     title: 'Captain Cool', year: 'Iconic Salute' },
  { id: 6, src: p06, height: 1.7,  zone: 'upperWestEnd',   title: 'Brothers in Arms', year: 'Boundary Hug' },
  { id: 7, src: p07, height: 1.35, zone: 'south',          title: 'Immortal Six', year: 'Signed Collector Archive' },
  { id: 8, src: p08, height: 2.0,  zone: 'south',          title: 'CSK Champions', year: 'Trophy Celebration' },
  { id: 9, src: p09, height: 1.05, zone: 'northUnder',     title: 'Team India Euphoria', year: 'Final Moment' },
];

/**
 * ============================================================================
 * WALKING WITH TWO LEVELS: groundHeightAt & checkCollision
 * ============================================================================
 */
export function groundHeightAt(x, z, currentY = 0) {
  const minX = -ROOM_WIDTH / 2 + WALL_CLEARANCE;
  const maxX = ROOM_WIDTH / 2 - WALL_CLEARANCE;
  const minZ = -ROOM_DEPTH / 2 + WALL_CLEARANCE;
  const maxZ = ROOM_DEPTH / 2 - WALL_CLEARANCE;

  if (x < minX || x > maxX || z < minZ || z > maxZ) {
    return null;
  }

  // Stairway flight ramp
  if (x >= STAIR_X_MIN - 0.1 && x <= STAIR_X_MAX + 0.1 && z >= STAIR_Z_END && z <= STAIR_Z_START) {
    const t = (STAIR_Z_START - z) / STAIR_RUN;
    return THREE.MathUtils.clamp(t * STAIR_RISE, 0, STAIR_RISE);
  }

  // Mezzanine slab
  if (z <= MEZZANINE_Z_FRONT) {
    if (currentY >= 1.8) {
      return MEZZANINE_HEIGHT;
    }
    return 0.0;
  }

  return 0.0;
}

export function checkCollision(x, z, currentY) {
  const gh = groundHeightAt(x, z, currentY);
  if (gh === null) return true;

  const isUpper = currentY >= 1.8;

  if (isUpper) {
    // Mezzanine railing
    if (z > MEZZANINE_Z_FRONT - WALL_CLEARANCE && (x < STAIR_X_MIN - 0.2 || x > STAIR_X_MAX + 0.2)) {
      return true;
    }
  } else {
    // 1. Cannot walk through stair stringer
    if (x >= STAIR_X_MIN - WALL_CLEARANCE && x <= STAIR_X_MIN + 0.15 && z >= STAIR_Z_END && z <= STAIR_Z_START - 0.2) {
      return true;
    }

    // 2. The ONE pillar (0.4m x 0.4m at X = 2.2, Z = -2.5) with 0.4m clearance
    if (
      Math.abs(x - PILLAR_X) < PILLAR_SIZE / 2 + WALL_CLEARANCE &&
      Math.abs(z - PILLAR_Z) < PILLAR_SIZE / 2 + WALL_CLEARANCE
    ) {
      return true;
    }

    // 3. Central World Cup trophy plinth at [0, 1.6]
    if (SHOW_ROOM_OBJECTS && Math.hypot(x - PLINTH_X, z - PLINTH_Z) < 0.57 + WALL_CLEARANCE) {
      return true;
    }

    // 4. Standee Pedestal AABB blocker at [-2.6, 1.8]
    if (
      SHOW_IMAGES &&
      STANDEE.enabled &&
      Math.abs(x - STANDEE.position.x) < (STANDEE.pedestalWidth / 2 + WALL_CLEARANCE) &&
      Math.abs(z - STANDEE.position.z) < (STANDEE.pedestalDepth / 2 + WALL_CLEARANCE)
    ) {
      return true;
    }

    // 5. Left and Right trophy pedestals at [-4.6, 1.6] and [3.6, 1.6]
    if (SHOW_ROOM_OBJECTS && Math.hypot(x - (-4.6), z - 1.6) < 0.42 + WALL_CLEARANCE) return true;
    if (SHOW_ROOM_OBJECTS && Math.hypot(x - 3.6, z - 1.6) < 0.42 + WALL_CLEARANCE) return true;

    // 6. Center Hall Wooden Bench at [2.4, 3.6] (2.2m W x 0.55m D)
    if (
      SHOW_ROOM_OBJECTS &&
      Math.abs(x - 2.4) < 1.1 + WALL_CLEARANCE &&
      Math.abs(z - 3.6) < 0.28 + WALL_CLEARANCE
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Procedural Noise Concrete Floor Generator (512x512 tiled)
 */
function ConcreteFloor({ onWallClick }) {
  const noiseTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.createImageData(size, size);
    const d = imgData.data;

    const grid = new Float32Array(32 * 32);
    for (let i = 0; i < grid.length; i++) grid[i] = Math.random();

    for (let y = 0; y < size; y++) {
      const gy = (y / size) * 31;
      const y0 = Math.floor(gy);
      const y1 = (y0 + 1) % 32;
      const fy = gy - y0;
      const sy = fy * fy * (3 - 2 * fy);

      for (let x = 0; x < size; x++) {
        const gx = (x / size) * 31;
        const x0 = Math.floor(gx);
        const x1 = (x0 + 1) % 32;
        const fx = gx - x0;
        const sx = fx * fx * (3 - 2 * fx);

        const v00 = grid[y0 * 32 + x0];
        const v10 = grid[y0 * 32 + x1];
        const v01 = grid[y1 * 32 + x0];
        const v11 = grid[y1 * 32 + x1];

        const v = (v00 * (1 - sx) + v10 * sx) * (1 - sy) + (v01 * (1 - sx) + v11 * sx) * sy;
        const val = Math.floor(217 + (v - 0.5) * 20);
        const idx = (y * size + x) * 4;
        d[idx] = val;
        d[idx + 1] = Math.floor(val * 0.99);
        d[idx + 2] = Math.floor(val * 0.96);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      if (noiseTex) noiseTex.dispose();
    };
  }, [noiseTex]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow onClick={onWallClick}>
      <planeGeometry args={[ROOM_WIDTH, ROOM_DEPTH]} />
      <meshStandardMaterial
        color="#d9d7d1"
        roughness={0.35}
        metalness={0.0}
        map={noiseTex || undefined}
        envMapIntensity={0.6}
      />
    </mesh>
  );
}

/**
 * RoomEnvironment generated once via PMREMGenerator
 */
function GalleryEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    pmremGenerator.compileEquirectangularShader();
    const room = new RoomEnvironment();
    const envTexture = pmremGenerator.fromScene(room, 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.5;

    room.dispose();
    pmremGenerator.dispose();

    return () => {
      scene.environment = null;
      envTexture.dispose();
    };
  }, [gl, scene]);

  return null;
}

/**
 * Single structural steel bar connecting 2D points (x1, y1) -> (x2, y2) in truss XY plane
 */
function TrussBar({ x1, y1, x2, y2, thickness = 0.08, depth = 0.08, color = '#ebedf0' }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  return (
    <mesh position={[mx, my, 0]} rotation={[0, 0, angle]} castShadow receiveShadow>
      <boxGeometry args={[len, thickness, depth]} />
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.1} />
    </mesh>
  );
}

/**
 * White Open-Web Triangular Gallery Trusses (Howe truss with crisp diagonals & king post)
 */
function RoofBeams() {
  const beamZPositions = useMemo(() => [-4.0, 0.0, 4.0], []);
  const halfW = ROOM_WIDTH / 2;
  const y0 = 6.32;
  const yPeak = ROOM_HEIGHT + ROOF_RIDGE_HEIGHT - 0.14;
  const ridgeH = yPeak - y0;
  const topY = (x) => y0 + ridgeH * (1 - Math.abs(x) / halfW);

  // 3 equal bays on each side of the center king post
  const bayWidth = halfW / 3; // 3.5m
  const trussColor = '#ebedf0';

  return (
    <group>
      {/* Continuous White Ridge Beam along apex (X = 0, North to South) */}
      <mesh position={[0, yPeak, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.14, ROOM_DEPTH]} />
        <meshStandardMaterial color={trussColor} roughness={0.45} metalness={0.1} />
      </mesh>

      {beamZPositions.map((bz, idx) => (
        <group key={idx} position={[0, 0, bz]}>
          {/* Bottom horizontal chord */}
          <TrussBar x1={-halfW} y1={y0} x2={halfW} y2={y0} thickness={0.11} depth={0.11} color={trussColor} />

          {/* West & East sloped top chords (rafters) */}
          <TrussBar x1={-halfW} y1={y0} x2={0} y2={yPeak} thickness={0.11} depth={0.11} color={trussColor} />
          <TrussBar x1={halfW} y1={y0} x2={0} y2={yPeak} thickness={0.11} depth={0.11} color={trussColor} />

          {/* Center King Post */}
          <TrussBar x1={0} y1={y0} x2={0} y2={yPeak} thickness={0.08} depth={0.08} color={trussColor} />

          {/* Symmetric vertical posts & diagonal web members */}
          {[-1, 1].map((side) => {
            const x1 = side * bayWidth;       // ±3.5
            const x2 = side * bayWidth * 2;   // ±7.0
            const x3 = side * halfW;          // ±10.5
            return (
              <group key={side}>
                {/* Vertical web posts */}
                <TrussBar x1={x1} y1={y0} x2={x1} y2={topY(x1)} thickness={0.07} depth={0.07} color={trussColor} />
                <TrussBar x1={x2} y1={y0} x2={x2} y2={topY(x2)} thickness={0.07} depth={0.07} color={trussColor} />

                {/* Diagonal web struts forming crisp triangles */}
                <TrussBar x1={0} y1={yPeak} x2={x1} y2={y0} thickness={0.07} depth={0.07} color={trussColor} />
                <TrussBar x1={x1} y1={topY(x1)} x2={x2} y2={y0} thickness={0.07} depth={0.07} color={trussColor} />
                <TrussBar x1={x2} y1={topY(x2)} x2={x3} y2={y0} thickness={0.07} depth={0.07} color={trussColor} />

                {/* Subtle wall mounting bracket plate */}
                <mesh position={[side * (halfW - 0.03), y0 - 0.06, 0]}>
                  <boxGeometry args={[0.06, 0.28, 0.22]} />
                  <meshStandardMaterial color="#e2e5e9" roughness={0.5} metalness={0.15} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
}

/**
 * Industrial Glowing Skylight Panel embedded into sloped roof ceiling
 */
function SkylightGrid({ width, length, cols = 2, rows = 6 }) {
  const cellW = width / cols;
  const cellL = length / rows;

  return (
    <group>
      {/* Bright glowing skylight daylight pane */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={1.15}
          roughness={0.15}
        />
      </mesh>
      {/* Crisp white outer frame */}
      <mesh position={[0, -length / 2, 0.015]}>
        <boxGeometry args={[width + 0.14, 0.09, 0.05]} />
        <meshStandardMaterial color="#e8eaed" roughness={0.5} />
      </mesh>
      <mesh position={[0, length / 2, 0.015]}>
        <boxGeometry args={[width + 0.14, 0.09, 0.05]} />
        <meshStandardMaterial color="#e8eaed" roughness={0.5} />
      </mesh>
      <mesh position={[-width / 2, 0, 0.015]}>
        <boxGeometry args={[0.09, length + 0.14, 0.05]} />
        <meshStandardMaterial color="#e8eaed" roughness={0.5} />
      </mesh>
      <mesh position={[width / 2, 0, 0.015]}>
        <boxGeometry args={[0.09, length + 0.14, 0.05]} />
        <meshStandardMaterial color="#e8eaed" roughness={0.5} />
      </mesh>
      {/* Longitudinal grid mullions */}
      {Array.from({ length: cols - 1 }).map((_, i) => (
        <mesh key={`cm-${i}`} position={[-width / 2 + (i + 1) * cellW, 0, 0.02]}>
          <boxGeometry args={[0.05, length, 0.035]} />
          <meshStandardMaterial color="#e8eaed" roughness={0.5} />
        </mesh>
      ))}
      {/* Cross grid mullions */}
      {Array.from({ length: rows - 1 }).map((_, i) => (
        <mesh key={`rm-${i}`} position={[0, -length / 2 + (i + 1) * cellL, 0.02]}>
          <boxGeometry args={[width, 0.05, 0.035]} />
          <meshStandardMaterial color="#e8eaed" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Recommended Walking Path Ribbon on Floor (3cm wide gold line flush with floor)
 */
function RecommendedFloorPath() {
  const waypoints = useMemo(
    () => [
      [0, 5.2],
      [-2.6, 2.6],
      [-6.0, 2.2],
      [-6.0, -1.2],
      [-1.0, -1.2],
      [3.5, 1.2],
      [8.8, 4.4]
    ],
    []
  );

  const segments = useMemo(() => {
    const list = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      const p1 = waypoints[i];
      const p2 = waypoints[i + 1];
      const dx = p2[0] - p1[0];
      const dz = p2[1] - p1[1];
      const length = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);
      const midX = (p1[0] + p2[0]) / 2;
      const midZ = (p1[1] + p2[1]) / 2;
      list.push({ midX, midZ, length, angle });
    }
    return list;
  }, [waypoints]);

  return (
    <group position={[0, 0.003, 0]} raycast={() => null}>
      {segments.map((seg, idx) => (
        <mesh
          key={idx}
          position={[seg.midX, 0, seg.midZ]}
          rotation={[-Math.PI / 2, 0, -seg.angle]}
        >
          <planeGeometry args={[0.03, seg.length]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} envMapIntensity={1.2} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Instanced Staircase Steps & Open-Side Railing along East Wall
 */
function Staircase() {
  const stepsMeshRef = useRef();
  const edgeLinesMeshRef = useRef();
  const balustersMeshRef = useRef();

  useLayoutEffect(() => {
    if (!stepsMeshRef.current || !edgeLinesMeshRef.current) return;
    const tempMatrix = new THREE.Matrix4();
    const tempPos = new THREE.Vector3();
    const tempRot = new THREE.Euler(0, 0, 0);
    const tempScale = new THREE.Vector3(1, 1, 1);

    for (let i = 0; i < STAIR_STEPS_COUNT; i++) {
      const z = STAIR_Z_START - (i + 0.5) * (STAIR_RUN / STAIR_STEPS_COUNT);
      const y = (i + 1) * (STAIR_RISE / STAIR_STEPS_COUNT);
      const x = (STAIR_X_MIN + STAIR_X_MAX) / 2;

      tempPos.set(x, y - 0.02, z);
      tempMatrix.compose(tempPos, new THREE.Quaternion().setFromEuler(tempRot), tempScale);
      stepsMeshRef.current.setMatrixAt(i, tempMatrix);

      tempPos.set(x, y - 0.019, z + 0.44 / 2 - 0.008);
      tempMatrix.compose(tempPos, new THREE.Quaternion().setFromEuler(tempRot), tempScale);
      edgeLinesMeshRef.current.setMatrixAt(i, tempMatrix);
    }
    stepsMeshRef.current.instanceMatrix.needsUpdate = true;
    edgeLinesMeshRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useLayoutEffect(() => {
    if (!balustersMeshRef.current) return;
    const tempMatrix = new THREE.Matrix4();
    const tempPos = new THREE.Vector3();
    const tempRot = new THREE.Euler(0, 0, 0);
    const tempScale = new THREE.Vector3(1, 1, 1);
    const count = 26;

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const z = THREE.MathUtils.lerp(STAIR_Z_START, STAIR_Z_END, t);
      const baseY = THREE.MathUtils.lerp(0, STAIR_RISE, t);
      const y = baseY + 0.5;

      tempPos.set(STAIR_X_MIN, y, z);
      tempMatrix.compose(tempPos, new THREE.Quaternion().setFromEuler(tempRot), tempScale);
      balustersMeshRef.current.setMatrixAt(i, tempMatrix);
    }
    balustersMeshRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  const slopeAngle = useMemo(() => Math.atan2(STAIR_RISE, STAIR_RUN), []);
  const stringerLength = useMemo(() => Math.hypot(STAIR_RISE, STAIR_RUN), []);

  return (
    <group>
      <instancedMesh
        ref={stepsMeshRef}
        args={[null, null, STAIR_STEPS_COUNT]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[STAIR_WIDTH, 0.04, 0.44]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} metalness={0.0} />
      </instancedMesh>

      <instancedMesh
        ref={edgeLinesMeshRef}
        args={[null, null, STAIR_STEPS_COUNT]}
      >
        <boxGeometry args={[STAIR_WIDTH, 0.042, 0.016]} />
        <meshStandardMaterial color="#dcdcd8" roughness={0.85} metalness={0.0} />
      </instancedMesh>

      <mesh
        position={[STAIR_X_MAX, STAIR_RISE / 2, (STAIR_Z_START + STAIR_Z_END) / 2]}
        rotation={[slopeAngle, 0, 0]}
        castShadow
      >
        <boxGeometry args={[0.05, 0.22, stringerLength]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.85} metalness={0.0} />
      </mesh>

      <mesh
        position={[STAIR_X_MIN, STAIR_RISE / 2, (STAIR_Z_START + STAIR_Z_END) / 2]}
        rotation={[slopeAngle, 0, 0]}
        castShadow
      >
        <boxGeometry args={[0.05, 0.22, stringerLength]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.85} metalness={0.0} />
      </mesh>

      <mesh
        position={[STAIR_X_MIN, STAIR_RISE / 2 + 1.05, (STAIR_Z_START + STAIR_Z_END) / 2]}
        rotation={[slopeAngle, 0, 0]}
      >
        <boxGeometry args={[0.04, 0.04, stringerLength + 0.15]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.85} metalness={0.0} />
      </mesh>

      <instancedMesh ref={balustersMeshRef} args={[null, null, 26]}>
        <cylinderGeometry args={[0.012, 0.012, 1.0, 8]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.85} metalness={0.0} />
      </instancedMesh>
    </group>
  );
}

/**
 * Mezzanine Front Railing
 */
function MezzanineRailing() {
  const balustersRef = useRef();
  const railStart = -ROOM_WIDTH / 2 + 0.2;
  const railEnd = STAIR_X_MIN - 0.15;
  const railLength = railEnd - railStart;
  const railCenterX = (railStart + railEnd) / 2;
  const count = 48;

  useLayoutEffect(() => {
    if (!balustersRef.current) return;
    const tempMatrix = new THREE.Matrix4();
    const tempPos = new THREE.Vector3();
    const tempRot = new THREE.Euler(0, 0, 0);
    const tempScale = new THREE.Vector3(1, 1, 1);

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = THREE.MathUtils.lerp(railStart + 0.1, railEnd - 0.1, t);
      tempPos.set(x, MEZZANINE_HEIGHT + 0.55, MEZZANINE_Z_FRONT);
      tempMatrix.compose(tempPos, new THREE.Quaternion().setFromEuler(tempRot), tempScale);
      balustersRef.current.setMatrixAt(i, tempMatrix);
    }
    balustersRef.current.instanceMatrix.needsUpdate = true;
  }, [railStart, railEnd]);

  return (
    <group>
      <mesh position={[railCenterX, MEZZANINE_HEIGHT + MEZZANINE_RAIL_H - 0.02, MEZZANINE_Z_FRONT]}>
        <boxGeometry args={[railLength, 0.04, 0.04]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.85} metalness={0.0} />
      </mesh>

      <mesh position={[railCenterX, MEZZANINE_HEIGHT + 0.05, MEZZANINE_Z_FRONT]}>
        <boxGeometry args={[railLength, 0.04, 0.04]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.85} metalness={0.0} />
      </mesh>

      <instancedMesh ref={balustersRef} args={[null, null, count]}>
        <cylinderGeometry args={[0.01, 0.01, 1.0, 8]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.85} metalness={0.0} />
      </instancedMesh>

      {[-10.3, -6.8, -3.4, 0.0, 3.4, 6.8, 8.85].map((px) => (
        <mesh key={px} position={[px, MEZZANINE_HEIGHT + 0.55, MEZZANINE_Z_FRONT]}>
          <boxGeometry args={[0.05, 1.1, 0.05]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.85} metalness={0.0} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Window Grid
 */
function WindowGrid({ width, height, cols = 6, rows = 4 }) {
  const cellW = width / cols;
  const cellH = height / rows;

  return (
    <group>
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#ffffff"
          emissiveIntensity={0.8}
          roughness={0.1}
        />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[width + 0.1, height + 0.1, 0.04]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.5} />
      </mesh>
      {Array.from({ length: cols - 1 }).map((_, i) => (
        <mesh key={`vm-${i}`} position={[-width / 2 + (i + 1) * cellW, 0, 0.025]}>
          <boxGeometry args={[0.035, height, 0.03]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
        </mesh>
      ))}
      {Array.from({ length: rows - 1 }).map((_, i) => (
        <mesh key={`hm-${i}`} position={[0, -height / 2 + (i + 1) * cellH, 0.025]}>
          <boxGeometry args={[width, 0.035, 0.03]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Two-Level Loft Room Architecture (Polished Concrete Floor, 12cm Baseboards, ONE Accent Wall, Bench)
 */
function LoftArchitecture({ onWallClick }) {
  const halfW = ROOM_WIDTH / 2;
  const slopeLen = Math.hypot(halfW, ROOF_RIDGE_HEIGHT);
  const slopeAngle = Math.atan2(ROOF_RIDGE_HEIGHT, halfW);
  const roofCenterY = ROOM_HEIGHT + ROOF_RIDGE_HEIGHT / 2;

  const gableGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-halfW, 0);
    shape.lineTo(halfW, 0);
    shape.lineTo(0, ROOF_RIDGE_HEIGHT);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, [halfW]);

  useEffect(() => {
    return () => {
      gableGeo.dispose();
    };
  }, [gableGeo]);

  return (
    <group>
      {/* 1. Ground Floor: Polished concrete (#d9d7d1, roughness 0.35, tiled procedural noise) */}
      <ConcreteFloor onWallClick={onWallClick} />

      {/* 2. Triangular Gable Roof with Glowing Industrial Skylights (ridge peak at Y = 10.7m) */}
      <group position={[-halfW / 2, roofCenterY, 0]} rotation={[0, 0, slopeAngle]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[slopeLen, ROOM_DEPTH]} />
          <meshStandardMaterial color="#f5f6f7" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        {/* West Slope Skylights: 2 rows (upper near ridge, lower near eaves) × 2 bays along Z */}
        {[-3.4, 3.4].map((sz) => (
          <group key={`ws-bay-${sz}`}>
            <group position={[2.25, -0.025, sz]} rotation={[Math.PI / 2, 0, 0]}>
              <SkylightGrid width={2.15} length={5.2} cols={2} rows={5} />
            </group>
            <group position={[-2.25, -0.025, sz]} rotation={[Math.PI / 2, 0, 0]}>
              <SkylightGrid width={2.15} length={5.2} cols={2} rows={5} />
            </group>
          </group>
        ))}
      </group>
      <group position={[halfW / 2, roofCenterY, 0]} rotation={[0, 0, -slopeAngle]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[slopeLen, ROOM_DEPTH]} />
          <meshStandardMaterial color="#f5f6f7" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        {/* East Slope Skylights: 2 rows (upper near ridge, lower near eaves) × 2 bays along Z */}
        {[-3.4, 3.4].map((sz) => (
          <group key={`es-bay-${sz}`}>
            <group position={[-2.25, -0.025, sz]} rotation={[Math.PI / 2, 0, 0]}>
              <SkylightGrid width={2.15} length={5.2} cols={2} rows={5} />
            </group>
            <group position={[2.25, -0.025, sz]} rotation={[Math.PI / 2, 0, 0]}>
              <SkylightGrid width={2.15} length={5.2} cols={2} rows={5} />
            </group>
          </group>
        ))}
      </group>

      {/* Triangular Gable End Walls (North & South, closing Y = 6.5m to 10.7m) */}
      <mesh geometry={gableGeo} position={[0, ROOM_HEIGHT, -ROOM_DEPTH / 2]} rotation={[0, 0, 0]} receiveShadow onClick={onWallClick}>
        <meshStandardMaterial color="#f7f7f5" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={gableGeo} position={[0, ROOM_HEIGHT, ROOM_DEPTH / 2]} rotation={[0, Math.PI, 0]} receiveShadow onClick={onWallClick}>
        <meshStandardMaterial color="#f7f7f5" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* 3. North / Back Wall (Z = -7.0): White (#f7f7f5) */}
      <mesh position={[0, ROOM_HEIGHT / 2, -ROOM_DEPTH / 2]} rotation={[0, 0, 0]} receiveShadow onClick={onWallClick}>
        <planeGeometry args={[ROOM_WIDTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color="#f7f7f5" roughness={0.85} />
      </mesh>

      {/* 4. South / Front Wall (Z = +7.0): White (#f7f7f5) */}
      <mesh position={[0, ROOM_HEIGHT / 2, ROOM_DEPTH / 2]} rotation={[0, Math.PI, 0]} receiveShadow onClick={onWallClick}>
        <planeGeometry args={[ROOM_WIDTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color="#f7f7f5" roughness={0.85} />
      </mesh>

      {/* 5. West Wall (X = -10.5): White (#f7f7f5) */}
      <mesh position={[-ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow onClick={onWallClick}>
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color="#f7f7f5" roughness={0.85} />
      </mesh>

      {/* 6. East Wall (X = +10.5): White (#f7f7f5) */}
      <mesh position={[ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow onClick={onWallClick}>
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color="#f7f7f5" roughness={0.85} />
      </mesh>

      {/* 7. ONE ACCENT WALL: 8m wide floor-to-ceiling on West wall behind main 2011 cluster */}
      {SHOW_WALL_CONTENT && (
        <mesh
          position={[-ROOM_WIDTH / 2 + 0.015, ROOM_HEIGHT / 2, 0]}
          rotation={[0, Math.PI / 2, 0]}
          receiveShadow
        >
          <planeGeometry args={[8.0, ROOM_HEIGHT]} />
          <meshStandardMaterial
            color={ACCENT_WALL === 'yellow' ? '#f5c518' : '#10223d'}
            roughness={0.7}
            metalness={0.05}
          />
        </mesh>
      )}

      {/* 8. 12 cm Tall Baseboards (#b8b8b2) along every wall base */}
      {/* North Baseboard */}
      <mesh position={[0, 0.06, -ROOM_DEPTH / 2 + 0.02]}>
        <boxGeometry args={[ROOM_WIDTH, 0.12, 0.02]} />
        <meshStandardMaterial color="#b8b8b2" roughness={0.5} />
      </mesh>
      {/* South Baseboard */}
      <mesh position={[0, 0.06, ROOM_DEPTH / 2 - 0.02]}>
        <boxGeometry args={[ROOM_WIDTH, 0.12, 0.02]} />
        <meshStandardMaterial color="#b8b8b2" roughness={0.5} />
      </mesh>
      {/* West Baseboard */}
      <mesh position={[-ROOM_WIDTH / 2 + 0.02, 0.06, 0]}>
        <boxGeometry args={[0.02, 0.12, ROOM_DEPTH]} />
        <meshStandardMaterial color="#b8b8b2" roughness={0.5} />
      </mesh>
      {/* East Baseboard */}
      <mesh position={[ROOM_WIDTH / 2 - 0.02, 0.06, 0]}>
        <boxGeometry args={[0.02, 0.12, ROOM_DEPTH]} />
        <meshStandardMaterial color="#b8b8b2" roughness={0.5} />
      </mesh>
      {/* Mezzanine Upper Wall Baseboards */}
      <mesh position={[0, MEZZANINE_HEIGHT + 0.06, -ROOM_DEPTH / 2 + 0.02]}>
        <boxGeometry args={[MEZZANINE_WIDTH, 0.12, 0.02]} />
        <meshStandardMaterial color="#b8b8b2" roughness={0.5} />
      </mesh>
      <mesh position={[-ROOM_WIDTH / 2 + 0.02, MEZZANINE_HEIGHT + 0.06, (MEZZANINE_Z_FRONT + MEZZANINE_Z_BACK) / 2]}>
        <boxGeometry args={[0.02, 0.12, MEZZANINE_DEPTH]} />
        <meshStandardMaterial color="#b8b8b2" roughness={0.5} />
      </mesh>

      {/* 9. MEZZANINE SLAB */}
      <group position={[0, MEZZANINE_HEIGHT - MEZZANINE_THICKNESS / 2, (MEZZANINE_Z_FRONT + MEZZANINE_Z_BACK) / 2]}>
        <mesh castShadow receiveShadow onClick={onWallClick}>
          <boxGeometry args={[MEZZANINE_WIDTH, MEZZANINE_THICKNESS, MEZZANINE_DEPTH]} />
          <meshStandardMaterial color="#d9d7d1" roughness={0.4} metalness={0.0} />
        </mesh>
      </group>

      {/* Mezzanine Front Fascia Beam */}
      <mesh position={[0, MEZZANINE_HEIGHT - 0.2, MEZZANINE_Z_FRONT + 0.025]}>
        <boxGeometry args={[MEZZANINE_WIDTH, 0.4, 0.05]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} metalness={0.0} />
      </mesh>

      {/* 10. THE ONLY PILLAR: Shifted to X = 2.2m along mezzanine front edge to open central entrance view */}
      <mesh
        position={[PILLAR_X, (MEZZANINE_HEIGHT - MEZZANINE_THICKNESS) / 2, PILLAR_Z]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[PILLAR_SIZE, MEZZANINE_HEIGHT - MEZZANINE_THICKNESS, PILLAR_SIZE]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} metalness={0.0} />
      </mesh>

      {/* 11. Mezzanine Front Railing */}
      <MezzanineRailing />

      {/* 12. Open Staircase along East Wall */}
      <Staircase />

      {/* 13. Roof Beams (3 Thick Boxes, #cfd2d8) */}
      <RoofBeams />

      {/* 14. Windows */}
      <group position={[10.46, 4.2, 0.5]} rotation={[0, -Math.PI / 2, 0]}>
        <WindowGrid width={4.5} height={2.4} cols={6} rows={4} />
      </group>
      <group position={[0.0, 5.0, -6.96]} rotation={[0, 0, 0]}>
        <WindowGrid width={6.0} height={1.8} cols={6} rows={4} />
      </group>

      {/* 15. Minimalist Museum Bench in Middle of Hall (Oak #e0cfb4, white legs) */}
      {SHOW_ROOM_OBJECTS && (
        <group position={[2.4, 0, 3.6]}>
          <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 0.06, 0.55]} />
            <meshStandardMaterial color="#e0cfb4" roughness={0.65} metalness={0.05} />
          </mesh>
          <mesh position={[-0.95, 0.21, 0]} castShadow>
            <boxGeometry args={[0.08, 0.42, 0.48]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
          <mesh position={[0.95, 0.21, 0]} castShadow>
            <boxGeometry args={[0.08, 0.42, 0.48]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* 16. Recommended Guided Tour Gold Path on Floor */}
      {SHOW_ROOM_OBJECTS && <RecommendedFloorPath />}

      {/* 17. Zone Headings on Walls (Title 14 cm, Era 6 cm, left-aligned, near-black or white on accent wall) */}
      {SHOW_WALL_CONTENT && ZONES.map((zone) => {
        const isOnAccentWall = ACCENT_WALL === 'navy' && zone.wallPos[0] < -10;
        return (
          <group key={zone.id} position={zone.wallPos} rotation={zone.wallRot}>
            <Text
              position={[0, 0.12, 0.02]}
              fontSize={0.14}
              color={isOnAccentWall ? '#ffffff' : '#111111'}
              anchorX="left"
              anchorY="middle"
              font={undefined}
              fontWeight="bold"
              maxWidth={3.6}
              textAlign="left"
            >
              {zone.title}
            </Text>
            <Text
              position={[0, -0.06, 0.02]}
              fontSize={0.06}
              color={isOnAccentWall ? '#cbd5e1' : '#4b5563'}
              anchorX="left"
              anchorY="middle"
              font={undefined}
              maxWidth={3.6}
              textAlign="left"
            >
              {zone.era}
            </Text>
          </group>
        );
      })}
    </group>
  );
}

/**
 * StandeeFigure: Life-size flat cutout of MS Dhoni on upgraded stone plinth
 */
function StandeeFigure({
  onSelect,
  isAiming = false,
  isReducedMotion = false,
  hideLightPool = false
}) {
  const { gl } = useThree();
  const pivotRef = useRef();
  const figureGroupRef = useRef();
  const spotTargetRef = useRef();
  const [isHovered, setIsHovered] = useState(false);
  const currentRotation = useRef(0);
  const currentLift = useRef(0);

  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(STANDEE.image);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (gl?.capabilities) {
      tex.anisotropy = gl.capabilities.getMaxAnisotropy();
    }
    return tex;
  }, [gl]);

  const figureGeo = useMemo(
    () => new THREE.PlaneGeometry(STANDEE.figureWidth, STANDEE.figureHeight),
    []
  );

  const frontMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        toneMapped: false
      }),
    [texture]
  );

  const backMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        color: '#cfcfcf',
        transparent: true,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        toneMapped: false
      }),
    [texture]
  );

  const lightTexture = useMemo(() => createRadialLightTexture(), []);

  useEffect(() => {
    return () => {
      if (texture) texture.dispose();
      if (figureGeo) figureGeo.dispose();
      if (frontMat) frontMat.dispose();
      if (backMat) backMat.dispose();
      if (lightTexture) lightTexture.dispose();
    };
  }, [texture, figureGeo, frontMat, backMat, lightTexture]);

  const baseAngle = useMemo(() => {
    return Math.atan2(
      SPAWN_POS[0] - STANDEE.position.x,
      SPAWN_POS[2] - STANDEE.position.z
    );
  }, []);

  useEffect(() => {
    currentRotation.current = baseAngle;
    if (pivotRef.current) pivotRef.current.rotation.y = baseAngle;
  }, [baseAngle]);

  useFrame((state) => {
    if (STANDEE.facing === 'player') {
      const cam = state.camera.position;
      const dx = cam.x - STANDEE.position.x;
      const dz = cam.z - STANDEE.position.z;
      const camAngle = Math.atan2(dx, dz);
      let diff = camAngle - baseAngle;
      diff = THREE.MathUtils.euclideanModulo(diff + Math.PI, Math.PI * 2) - Math.PI;

      const maxTurnRad = THREE.MathUtils.degToRad(STANDEE.maxTurnDeg);
      const clampedDiff = THREE.MathUtils.clamp(diff, -maxTurnRad, maxTurnRad);
      const targetRotation = baseAngle + clampedDiff;

      currentRotation.current = THREE.MathUtils.lerp(
        currentRotation.current,
        targetRotation,
        0.06
      );
    } else {
      currentRotation.current = baseAngle;
    }

    if (pivotRef.current) {
      pivotRef.current.rotation.y = currentRotation.current;
    }

    if (figureGroupRef.current) {
      if (!isReducedMotion) {
        const time = state.clock.getElapsedTime();
        const breath = 1.0 + 0.003 * (1 + Math.sin((time * Math.PI * 2) / 4));
        const sway = Math.sin((time * Math.PI * 2) / 3.5) * THREE.MathUtils.degToRad(0.4);

        figureGroupRef.current.scale.y = breath;
        figureGroupRef.current.rotation.z = sway;
      } else {
        figureGroupRef.current.scale.y = 1.0;
        figureGroupRef.current.rotation.z = 0;
      }

      const targetLift = isHovered || isAiming ? 0.01 : 0.0;
      currentLift.current = THREE.MathUtils.lerp(currentLift.current, targetLift, 0.15);
      figureGroupRef.current.position.y = currentLift.current;
    }
  });

  if (!STANDEE.enabled) return null;

  const plinthHeight = 0.04; // 4 cm darker base plinth
  const plinthWidth = STANDEE.pedestalWidth + 0.06;
  const plinthDepth = STANDEE.pedestalDepth + 0.06;
  const bodyHeight = STANDEE.pedestalHeight - plinthHeight - 0.02; // 0.94m

  return (
    <group position={[STANDEE.position.x, 0, STANDEE.position.z]}>
      {/* 1. Fake Light Pool on Floor */}
      {!hideLightPool && lightTexture && (
        <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.8, 1.8]} />
          <meshBasicMaterial
            map={lightTexture}
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* 2. 4 cm Darker Base Plinth (#cfcdc7) */}
      <mesh position={[0, plinthHeight / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[plinthWidth, plinthHeight, plinthDepth]} />
        <meshStandardMaterial color="#cfcdc7" roughness={0.7} metalness={0.0} />
      </mesh>

      {/* 3. Main Stone Pedestal Body (#ecebe7, H = 0.94m) */}
      <mesh position={[0, plinthHeight + bodyHeight / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[STANDEE.pedestalWidth, bodyHeight, STANDEE.pedestalDepth]} />
        <meshStandardMaterial color="#ecebe7" roughness={0.7} metalness={0.0} />
      </mesh>

      {/* 4. 2 cm Brushed-Gold Edge Strip on Top (#b8923a, metalness 0.9, roughness 0.3) */}
      <mesh position={[0, STANDEE.pedestalHeight - 0.01, 0]}>
        <boxGeometry args={[STANDEE.pedestalWidth + 0.02, 0.02, STANDEE.pedestalDepth + 0.02]} />
        <meshStandardMaterial color="#b8923a" metalness={0.9} roughness={0.3} envMapIntensity={1.2} />
      </mesh>

      {/* 5. Front Plaque: Light brushed-gold plate with dark text at least 6 cm tall */}
      {STANDEE.showPlaque && (
        <group position={[0, 0.52, STANDEE.pedestalDepth / 2 + 0.005]}>
          <mesh>
            <planeGeometry args={[0.48, 0.16]} />
            <meshStandardMaterial color="#e6c875" metalness={0.85} roughness={0.25} envMapIntensity={1.2} />
          </mesh>
          <Text
            position={[0, 0, 0.002]}
            fontSize={0.065}
            color="#1c1917"
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
          >
            {STANDEE.plaqueText}
          </Text>
        </group>
      )}

      {/* 6. Rotating Figure Pivot Group */}
      <group ref={pivotRef}>
        <group
          ref={figureGroupRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setIsHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setIsHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Plane bottom sits at pedestal top (Y = 1.0m), center Y = 1.0 + 1.25/2 = 1.625m */}
          <mesh
            geometry={figureGeo}
            material={frontMat}
            position={[0, 1.0 + STANDEE.figureHeight / 2, 0.0075]}
            castShadow
          />
          <mesh
            geometry={figureGeo}
            material={backMat}
            position={[0, 1.0 + STANDEE.figureHeight / 2, -0.0075]}
          />
        </group>
      </group>

      {/* 7. REAL SPOTLIGHT 1: Warm Spotlight pointing at Standee figure (no shadows) */}
      <mesh ref={spotTargetRef} position={[0, 1.625, 0]} visible={false} />
      <spotLight
        position={[0.4, 5.0, 1.2]}
        target={spotTargetRef.current}
        angle={0.45}
        penumbra={0.8}
        intensity={1.4}
        color="#fffbeb"
        castShadow={false}
      />
    </group>
  );
}

/**
 * Centerpiece: Upgraded Light Stone Pedestal with Gold Edge & Glass Case over World Cup Trophy
 */
function Centerpiece({ onInspectCenter, hideGlassCase = false, hideLightPool = false }) {
  const spotTargetRef = useRef();
  const lightTexture = useMemo(() => createRadialLightTexture(), []);

  useEffect(() => {
    return () => {
      if (lightTexture) lightTexture.dispose();
    };
  }, [lightTexture]);

  return (
    <group position={[PLINTH_X, 0, PLINTH_Z]}>
      {/* 1. Fake Light Pool on Floor */}
      {!hideLightPool && lightTexture && (
        <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.0, 2.0]} />
          <meshBasicMaterial
            map={lightTexture}
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* 2. 4 cm Darker Base Plinth (#cfcdc7) */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.62, 0.04, 36]} />
        <meshStandardMaterial color="#cfcdc7" roughness={0.7} metalness={0.0} />
      </mesh>

      {/* 3. Light Stone Plinth Cylinder (#ecebe7, body height 0.60m) */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.58, 0.60, 36]} />
        <meshStandardMaterial color="#ecebe7" roughness={0.7} metalness={0.0} />
      </mesh>

      {/* 4. 2 cm Brushed-Gold Edge Strip on Top (#b8923a, metalness 0.9, roughness 0.3) */}
      <mesh position={[0, 0.65, 0]}>
        <cylinderGeometry args={[0.57, 0.57, 0.02, 36]} />
        <meshStandardMaterial color="#b8923a" metalness={0.9} roughness={0.3} envMapIntensity={1.2} />
      </mesh>

      {/* 5. Plinth Mount Turntable Disc */}
      <mesh position={[0, 0.665, 0]} receiveShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.01, 36]} />
        <meshStandardMaterial color="#ecebe7" roughness={0.5} metalness={0.1} />
      </mesh>

      {/* 6. Front Dedication Plaque (Light brushed-gold plate with dark text >= 6cm tall) */}
      <group position={[0, 0.35, 0.58]} rotation={[-0.10, 0, 0]}>
        <mesh>
          <planeGeometry args={[0.54, 0.24]} />
          <meshStandardMaterial color="#e6c875" metalness={0.85} roughness={0.25} envMapIntensity={1.2} />
        </mesh>
        <Text
          position={[0, 0.035, 0.002]}
          fontSize={0.06}
          color="#1c1917"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          maxWidth={0.50}
          textAlign="center"
        >
          2011 ICC WORLD CUP
        </Text>
        <Text
          position={[0, -0.045, 0.002]}
          fontSize={0.038}
          color="#332c1e"
          anchorX="center"
          anchorY="middle"
          maxWidth={0.50}
          textAlign="center"
        >
          CHAMPIONS · TEAM INDIA
        </Text>
      </group>

      {/* 7. Procedural 3D ICC Cricket World Cup Trophy atop turntable */}
      <group position={[0, 0.68, 0]}>
        <IccWorldCupTrophy scale={1.12} rotationSpeed={0.35} />
      </group>

      {/* 8. Glass Showcase Box with Thin Gold Corners */}
      <TrophyGlassCase
        width={0.76}
        height={1.22}
        depth={0.76}
        position={[0, 0.67 + 1.22 / 2, 0]}
        hide={hideGlassCase}
      />

      {/* 9. REAL SPOTLIGHT 2: Focused Warm Spotlight on World Cup Trophy (no shadows) */}
      <mesh ref={spotTargetRef} position={[0, 1.25, 0]} visible={false} />
      <spotLight
        position={[0, 4.8, 1.6]}
        target={spotTargetRef.current}
        angle={0.42}
        penumbra={0.75}
        intensity={1.6}
        color="#fff08a"
        castShadow={false}
      />
    </group>
  );
}

/**
 * Individual Framed Exhibit Board: Photo + Plaque Beneath (Title 8cm, Subtitle 5cm, small text removed)
 */
function ExhibitPanel({ category, onSelect, isHovered, onHover, onUnhover, isQualityReduced = false }) {
  const panelRef = useRef();
  const lightTexture = useMemo(() => createRadialLightTexture(), []);

  const photoTexture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(category.image || '/ms_dhoni.jpg');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, [category.image]);

  useEffect(() => {
    return () => {
      if (photoTexture) photoTexture.dispose();
      if (lightTexture) lightTexture.dispose();
    };
  }, [photoTexture, lightTexture]);

  useFrame(() => {
    if (!panelRef.current) return;
    const targetLift = isHovered ? 0.04 : 0;
    panelRef.current.position.y = THREE.MathUtils.lerp(
      panelRef.current.position.y,
      targetLift,
      0.15
    );
  });

  return (
    <group position={category.position} rotation={category.rotation}>
      {/* Fake Light Pool on Wall behind panel */}
      {!isQualityReduced && lightTexture && (
        <mesh position={[0, 0, 0.001]}>
          <planeGeometry args={[2.2, 2.4]} />
          <meshBasicMaterial
            map={lightTexture}
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      <group
        ref={panelRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(category);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(category.id);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onUnhover(category.id);
        }}
      >
        {/* Outer Frame (1.28m x 1.62m, slim black 3.5cm) */}
        <mesh castShadow receiveShadow position={[0, 0.12, 0.015]}>
          <boxGeometry args={[1.28, 1.62, 0.035]} />
          <meshStandardMaterial
            color="#111111"
            roughness={0.6}
            metalness={0.1}
            emissive={isHovered ? category.color : '#000000'}
            emissiveIntensity={isHovered ? 0.2 : 0}
          />
        </mesh>

        {/* White Matting */}
        <mesh position={[0, 0.12, 0.034]}>
          <planeGeometry args={[1.20, 1.54]} />
          <meshStandardMaterial color="#fcfcfc" roughness={0.85} metalness={0.0} />
        </mesh>

        {/* Photograph Canvas (1.08m x 1.42m) */}
        <mesh position={[0, 0.12, 0.036]}>
          <planeGeometry args={[1.08, 1.42]} />
          <meshBasicMaterial map={photoTexture} toneMapped={false} />
        </mesh>

        {/* Plaque Beneath Frame: White card, 1px light border, Title at 8 cm, Subtitle at 5 cm */}
        <group position={[0, -0.82, 0.02]}>
          <mesh position={[0, 0, 0]}>
            <planeGeometry args={[1.24, 0.26]} />
            <meshStandardMaterial color="#ffffff" roughness={0.85} metalness={0.0} />
          </mesh>
          <mesh position={[0, 0, -0.001]}>
            <planeGeometry args={[1.246, 0.266]} />
            <meshBasicMaterial color="#e5e7eb" />
          </mesh>
          <Text
            position={[0, 0.045, 0.002]}
            fontSize={0.08}
            color="#111111"
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
            maxWidth={1.16}
            textAlign="center"
          >
            {category.title}
          </Text>
          <Text
            position={[0, -0.05, 0.002]}
            fontSize={0.05}
            color="#4b5563"
            anchorX="center"
            anchorY="middle"
            maxWidth={1.16}
            textAlign="center"
          >
            {category.tags?.[0] || 'Tournament Archive'}
          </Text>
        </group>
      </group>
    </group>
  );
}

/**
 * Controller: Handles Preview Parallax, Multi-Waypoint Spline Fly-To, Walk Physics & Dev Audit
 */
function LoftController({
  mode,
  setMode,
  selectedCategory,
  setSelectedCategory,
  onExit,
  onFloorChange,
  onSelectStandee,
  isAimingStandee,
  setIsAimingStandee,
  onSelectPhoto,
  aimedPhotoId,
  setAimedPhotoId,
  photosWithLayout,
  setShowInspectPrompt,
  onSelectPanel
}) {
  const { camera, gl } = useThree();
  const isPointerLocked = useRef(false);
  const isDragging = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });

  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const isAimingStandeeRef = useRef(false);
  const aimedPhotoIdRef = useRef(null);
  const aimedCategoryIdRef = useRef(null);

  const keysPressed = useRef({
    w: false,
    a: false,
    s: false,
    d: false,
    arrowup: false,
    arrowleft: false,
    arrowdown: false,
    arrowright: false
  });
  const velocity = useRef(new THREE.Vector3());
  const flyPathRef = useRef(null);

  useEffect(() => {
    if (mode === 'walk') {
      euler.current.setFromQuaternion(camera.quaternion, 'YXZ');
    }
  }, [mode, camera]);

  // Dev-only Line of Sight Audit Script
  useEffect(() => {
    const runAudit = () => {
      const viewpoints = [
        { name: 'V1: South Entrance', pos: [0, 1.65, 5.0] },
        { name: 'V2: South-West Path', pos: [-4.0, 1.65, 3.5] },
        { name: 'V3: Center Hall', pos: [0, 1.65, 0.5] },
        { name: 'V4: Under-Mezzanine Approach', pos: [-3.0, 1.65, -1.5] },
        { name: 'V5: Foot of Stairs', pos: [7.5, 1.65, 3.5] }
      ];

      const exhibits = [
        { name: '2011 World Cup Centerpiece', pos: [PLINTH_X, 1.3, PLINTH_Z] },
        { name: 'MS Dhoni Standee', pos: [STANDEE.position.x, 1.625, STANDEE.position.z] },
        { name: '2007 T20 World Cup Trophy', pos: [-4.6, 1.3, 1.6] },
        { name: '2013 Champions Trophy', pos: [3.6, 1.3, 1.6] },
        { name: '5× IPL Trophy (Mezzanine)', pos: [0, 4.3, -4.6] },
        ...(photosWithLayout || []).map((p) => ({ name: `Photo #${p.id} (${p.zone})`, pos: p.position })),
        ...SKILL_CATEGORIES.map((c) => ({ name: `Panel: ${c.title}`, pos: c.position }))
      ];

      const runSingleAudit = (pillarX) => {
        const pillarBox = new THREE.Box3(
          new THREE.Vector3(pillarX - 0.2, 0, PILLAR_Z - 0.2),
          new THREE.Vector3(pillarX + 0.2, MEZZANINE_HEIGHT, PILLAR_Z + 0.2)
        );
        const results = [];
        viewpoints.forEach((vp) => {
          const vpVec = new THREE.Vector3(...vp.pos);
          exhibits.forEach((ex) => {
            const exVec = new THREE.Vector3(...ex.pos);
            const dir = exVec.clone().sub(vpVec);
            const dist = dir.length();
            dir.normalize();
            const ray = new THREE.Ray(vpVec, dir);
            const hit = ray.intersectBox(pillarBox, new THREE.Vector3());
            const isBlockedByPillar = hit && vpVec.distanceTo(hit) < dist - 0.1;
            results.push({
              viewpoint: vp.name,
              exhibit: ex.name,
              blocked: Boolean(isBlockedByPillar),
              blocker: isBlockedByPillar ? 'Pillar' : 'None'
            });
          });
        });
        return {
          total: results.length,
          blocked: results.filter((r) => r.blocked).length,
          blockedItems: results.filter((r) => r.blocked),
          details: results
        };
      };

      const auditBefore = runSingleAudit(0.0);
      const auditAfter = runSingleAudit(PILLAR_X);

      console.log(`[Gallery Line-of-Sight Audit] Tested ${auditAfter.total} sightlines across 5 standing positions.`);
      console.log(`[Gallery Line-of-Sight Audit] Before fix (Pillar at X = 0.0m): ${auditBefore.blocked} blocked sightlines.`);
      auditBefore.blockedItems.forEach((b) => console.log(`  - Blocked: ${b.viewpoint} -> ${b.exhibit}`));
      console.log(`[Gallery Line-of-Sight Audit] After fix (Pillar shifted to X = ${PILLAR_X}m): ${auditAfter.blocked} blocked sightlines.`);

      window.__loftAuditResults = {
        before: auditBefore,
        after: auditAfter,
        pillarX: PILLAR_X
      };
      return window.__loftAuditResults;
    };

    window.__runLoftAudit = runAudit;
    if (typeof window !== 'undefined' && window.location?.search?.includes('audit')) {
      runAudit();
    }
  }, [photosWithLayout]);

  // Key listeners
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      if (keysPressed.current[key] !== undefined) {
        keysPressed.current[key] = true;
      }
      if (e.key === 'Escape') {
        if (selectedCategory) {
          setSelectedCategory(null);
          setMode('walk');
        } else if (mode === 'walk') {
          if (document.pointerLockElement) {
            document.exitPointerLock?.();
          }
          onExit?.();
        }
      }
      if (e.key === 'e' || e.key === 'E') {
        if (mode === 'walk') {
          if (isAimingStandeeRef.current) {
            onSelectStandee?.();
          } else if (aimedPhotoIdRef.current !== null) {
            const p = photosWithLayout?.find((item) => item.id === aimedPhotoIdRef.current);
            if (p) onSelectPhoto?.(p);
          } else if (aimedCategoryIdRef.current !== null) {
            const cat = SKILL_CATEGORIES.find((item) => item.id === aimedCategoryIdRef.current);
            if (cat) onSelectPanel?.(cat);
          }
        }
      }
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (keysPressed.current[key] !== undefined) {
        keysPressed.current[key] = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [mode, selectedCategory, setMode, setSelectedCategory, onExit, onSelectStandee, onSelectPhoto, onSelectPanel, photosWithLayout]);

  // Mouse & Touch Look Listeners
  useEffect(() => {
    const dom = gl?.domElement;
    if (!dom) return;

    const onPointerLockChange = () => {
      isPointerLocked.current = document.pointerLockElement === dom;
    };

    const onMouseMove = (e) => {
      if (mode !== 'walk') return;

      if (document.pointerLockElement === dom) {
        const movementX = e.movementX || e.mozMovementX || e.webkitMovementX || 0;
        const movementY = e.movementY || e.mozMovementY || e.webkitMovementY || 0;

        euler.current.y -= movementX * 0.0022;
        euler.current.x -= movementY * 0.0022;
        euler.current.x = Math.max(-1.45, Math.min(1.45, euler.current.x));
        camera.quaternion.setFromEuler(euler.current);
      } else if (isDragging.current) {
        const deltaX = e.clientX - lastMousePos.current.x;
        const deltaY = e.clientY - lastMousePos.current.y;
        lastMousePos.current = { x: e.clientX, y: e.clientY };

        euler.current.y -= deltaX * 0.003;
        euler.current.x -= deltaY * 0.003;
        euler.current.x = Math.max(-1.45, Math.min(1.45, euler.current.x));
        camera.quaternion.setFromEuler(euler.current);
      }
    };

    const onMouseDown = (e) => {
      if (mode !== 'walk') return;
      if (isAimingStandeeRef.current) {
        onSelectStandee?.();
        return;
      }
      if (aimedPhotoIdRef.current !== null) {
        const p = photosWithLayout?.find((item) => item.id === aimedPhotoIdRef.current);
        if (p) {
          onSelectPhoto?.(p);
          return;
        }
      }
      isDragging.current = true;
      lastMousePos.current = { x: e.clientX, y: e.clientY };

      if (document.pointerLockElement !== dom) {
        try {
          dom.requestPointerLock?.();
        } catch (err) {}
      }
    };

    const onMouseUp = () => {
      isDragging.current = false;
    };

    let prevTouch = { x: 0, y: 0 };
    const onTouchStart = (e) => {
      if (e.touches.length === 0) return;
      prevTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const onTouchMove = (e) => {
      if (mode !== 'walk' || e.touches.length === 0) return;
      const deltaX = e.touches[0].clientX - prevTouch.x;
      const deltaY = e.touches[0].clientY - prevTouch.y;
      prevTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };

      euler.current.y -= deltaX * 0.004;
      euler.current.x -= deltaY * 0.004;
      euler.current.x = Math.max(-1.45, Math.min(1.45, euler.current.x));
      camera.quaternion.setFromEuler(euler.current);
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });

    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
    };
  }, [mode, gl, camera, onSelectStandee, onSelectPhoto, photosWithLayout]);

  // Handle panel fly-to setup when selectedCategory changes
  useEffect(() => {
    if (!selectedCategory) {
      flyPathRef.current = null;
      return;
    }

    const startPos = camera.position.clone();
    const targetPos = new THREE.Vector3(...selectedCategory.inspectCam);
    const targetLook = new THREE.Vector3(...selectedCategory.inspectTarget);

    const isCurrentlyGround = startPos.y < 2.5;
    const isTargetUpper = selectedCategory.floor === 1;

    if (isCurrentlyGround && isTargetUpper) {
      const waypoints = [
        startPos,
        new THREE.Vector3(9.75, 1.65, 5.2),
        new THREE.Vector3(9.75, 1.65, 4.4),
        new THREE.Vector3(9.75, 3.15, 1.07),
        new THREE.Vector3(9.75, 4.65, -2.4),
        new THREE.Vector3(7.5, 4.65, -3.8),
        targetPos
      ];
      flyPathRef.current = {
        curve: new THREE.CatmullRomCurve3(waypoints, false, 'centripetal'),
        targetLook,
        duration: 1800,
        startTime: performance.now(),
        returnPos: startPos
      };
    } else {
      const waypoints = [startPos, targetPos];
      flyPathRef.current = {
        curve: new THREE.CatmullRomCurve3(waypoints),
        targetLook,
        duration: 900,
        startTime: performance.now(),
        returnPos: startPos
      };
    }
  }, [selectedCategory, camera]);

  useFrame((state, delta) => {
    // 1. INSPECT MODE
    if (mode === 'inspect' && flyPathRef.current) {
      const elapsed = performance.now() - flyPathRef.current.startTime;
      const progress = THREE.MathUtils.clamp(elapsed / flyPathRef.current.duration, 0, 1);
      const ease = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      const currentPos = flyPathRef.current.curve.getPoint(ease);
      camera.position.copy(currentPos);

      const currentDir = new THREE.Vector3();
      camera.getWorldDirection(currentDir);
      const desiredDir = flyPathRef.current.targetLook.clone().sub(camera.position).normalize();
      const nextDir = currentDir.lerp(desiredDir, 0.12);
      camera.lookAt(camera.position.clone().add(nextDir));

      euler.current.setFromQuaternion(camera.quaternion, 'YXZ');
      onFloorChange?.(camera.position.y >= 2.5 ? 1 : 0);
      return;
    }

    // 2. PREVIEW MODE
    if (mode === 'preview') {
      const time = state.clock.getElapsedTime();
      const drift = Math.sin((time / PREVIEW_DRIFT_PERIOD) * Math.PI * 2) * PREVIEW_DRIFT_AMP;

      const targetX = PREVIEW_CAM_POS[0] + drift;
      const targetY = PREVIEW_CAM_POS[1];
      const targetZ = PREVIEW_CAM_POS[2];
      camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.05);

      const maxRad = (PREVIEW_PARALLAX_MAX_DEG * Math.PI) / 180;
      const lookX = PREVIEW_CAM_TARGET[0] + (state.pointer?.x || 0) * maxRad * 6.0;
      const lookY = PREVIEW_CAM_TARGET[1] - (state.pointer?.y || 0) * maxRad * 3.5;
      const lookZ = PREVIEW_CAM_TARGET[2];

      const currentLook = new THREE.Vector3();
      camera.getWorldDirection(currentLook);
      const desiredLook = new THREE.Vector3(lookX, lookY, lookZ).sub(camera.position).normalize();
      const nextLook = currentLook.lerp(desiredLook, 0.08);
      camera.lookAt(camera.position.clone().add(nextLook));
      return;
    }

    // 3. WALK MODE
    if (mode === 'walk') {
      const yaw = euler.current.y;
      const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

      const onStairs =
        camera.position.x >= STAIR_X_MIN - 0.2 &&
        camera.position.x <= STAIR_X_MAX + 0.2 &&
        camera.position.z >= STAIR_Z_END &&
        camera.position.z <= STAIR_Z_START;

      const currentSpeed = onStairs ? STAIR_SPEED : WALK_SPEED;
      const damping = 8.0;

      velocity.current.x -= velocity.current.x * damping * delta;
      velocity.current.z -= velocity.current.z * damping * delta;

      const moveForward = keysPressed.current.w || keysPressed.current.arrowup;
      const moveBackward = keysPressed.current.s || keysPressed.current.arrowdown;
      const moveLeft = keysPressed.current.a || keysPressed.current.arrowleft;
      const moveRight = keysPressed.current.d || keysPressed.current.arrowright;

      const moveDir = new THREE.Vector3();
      if (moveForward) moveDir.add(forward);
      if (moveBackward) moveDir.sub(forward);
      if (moveRight) moveDir.add(right);
      if (moveLeft) moveDir.sub(right);

      if (moveDir.lengthSq() > 0) {
        moveDir.normalize();
        velocity.current.x += moveDir.x * currentSpeed * delta * damping;
        velocity.current.z += moveDir.z * currentSpeed * delta * damping;
      }

      const deltaX = velocity.current.x * delta;
      const deltaZ = velocity.current.z * delta;

      const candidateX = camera.position.x + deltaX;
      const candidateZ = camera.position.z + deltaZ;

      if (!checkCollision(candidateX, candidateZ, camera.position.y)) {
        camera.position.x = candidateX;
        camera.position.z = candidateZ;
      } else if (!checkCollision(candidateX, camera.position.z, camera.position.y)) {
        camera.position.x = candidateX;
      } else if (!checkCollision(camera.position.x, candidateZ, camera.position.y)) {
        camera.position.z = candidateZ;
      }

      const groundY = groundHeightAt(camera.position.x, camera.position.z, camera.position.y) ?? 0;
      const targetEyeY = groundY + EYE_HEIGHT_OFFSET;
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetEyeY, 0.2);

      onFloorChange?.(camera.position.y >= 2.5 ? 1 : 0);

      // Aim check towards Standee
      let canInspectDistance = false;
      if (SHOW_IMAGES && STANDEE.enabled) {
        const standeePos = new THREE.Vector3(STANDEE.position.x, 1.625, STANDEE.position.z);
        const camPos = camera.position.clone();
        const toStandee = standeePos.clone().sub(camPos);
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);

        const distAlongRay = toStandee.dot(camDir);
        let aimed = false;
        if (distAlongRay > 0 && distAlongRay <= 8.0) {
          const closestPoint = camPos.clone().add(camDir.clone().multiplyScalar(distAlongRay));
          const perpDist = closestPoint.distanceTo(standeePos);
          if (perpDist <= 0.55) {
            aimed = true;
            if (distAlongRay <= 4.0) canInspectDistance = true;
          }
        }
        if (isAimingStandeeRef.current !== aimed) {
          isAimingStandeeRef.current = aimed;
          setIsAimingStandee?.(aimed);
        }
      }

      // Aim check towards Framed Photos
      if (SHOW_IMAGES && photosWithLayout && photosWithLayout.length > 0) {
        const camPos = camera.position.clone();
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);

        let newlyAimedId = null;
        for (const photo of photosWithLayout) {
          const photoPos = new THREE.Vector3(...photo.position);
          const toPhoto = photoPos.clone().sub(camPos);
          const distAlongRay = toPhoto.dot(camDir);

          if (distAlongRay > 0 && distAlongRay <= 8.0) {
            const pointOnRay = camPos.clone().add(camDir.clone().multiplyScalar(distAlongRay));
            const perpDist = pointOnRay.distanceTo(photoPos);
            const hitRadius = Math.max(photo.totalW, photo.totalH) * 0.45;
            if (perpDist <= hitRadius) {
              newlyAimedId = photo.id;
              if (distAlongRay <= 4.0) canInspectDistance = true;
              break;
            }
          }
        }

        if (aimedPhotoIdRef.current !== newlyAimedId) {
          aimedPhotoIdRef.current = newlyAimedId;
          setAimedPhotoId?.(newlyAimedId);
        }
      }

      // Aim check towards Exhibit Panels / Trophies
      let newlyAimedCategory = null;
      if (SHOW_IMAGES) {
        for (const cat of SKILL_CATEGORIES) {
          const catPos = new THREE.Vector3(...cat.position);
          const toCat = catPos.clone().sub(camera.position);
          const camDir = new THREE.Vector3();
          camera.getWorldDirection(camDir);
          const distAlongRay = toCat.dot(camDir);
          if (distAlongRay > 0 && distAlongRay <= 8.0) {
            const pointOnRay = camera.position.clone().add(camDir.clone().multiplyScalar(distAlongRay));
            const perpDist = pointOnRay.distanceTo(catPos);
            if (perpDist <= 0.85) {
              newlyAimedCategory = cat.id;
              if (distAlongRay <= 4.0) canInspectDistance = true;
              break;
            }
          }
        }
      }
      aimedCategoryIdRef.current = newlyAimedCategory;

      setShowInspectPrompt?.(canInspectDistance);
    }
  });

  return null;
}

/**
 * ============================================================================
 * MAIN EXPORT: SkillsGallery3D Component
 * ============================================================================
 */
export default function SkillsGallery3D({
  isExpanded = false,
  onEnter,
  onExit,
  isVisible = true,
  isTablet = false
}) {
  const [mode, setMode] = useState('preview');
  const [isEnteringOrEntered, setIsEnteringOrEntered] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [hoveredPanelId, setHoveredPanelId] = useState(null);
  const [currentFloor, setCurrentFloor] = useState(0);
  const [isAimingStandee, setIsAimingStandee] = useState(false);
  const [aimedPhotoId, setAimedPhotoId] = useState(null);
  const [showInspectPrompt, setShowInspectPrompt] = useState(false);

  const photosWithLayout = useMemo(() => {
    const zones = ['south', 'northUnder', 'upperNorthWest', 'upperWestEnd'];
    const allPlaced = [];
    zones.forEach((zone) => {
      const zonePhotos = PHOTOS.filter((p) => p.zone === zone);
      const placed = placeInZone(zone, zonePhotos);
      allPlaced.push(...placed);
    });
    return allPlaced;
  }, []);

  const handleSelectPhoto = useCallback((photo) => {
    setSelectedCategory({
      id: `photo-${photo.id}`,
      isPhoto: true,
      title: photo.title || (photo.caption ? `Artwork #${photo.id}` : ''),
      description: photo.caption || photo.year || '',
      floor: photo.floor,
      inspectCam: photo.inspectCam,
      inspectTarget: photo.inspectTarget,
      caption: photo.caption
    });
    setMode('inspect');
  }, []);

  const isReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  const handleSelectStandee = useCallback(() => {
    setSelectedCategory({
      id: 'standee',
      isStandee: true,
      title: 'MS Dhoni Standee',
      floor: 0,
      inspectCam: [-1.34, 1.65, 3.35],
      inspectTarget: [-2.6, 1.35, 1.8]
    });
    setMode('inspect');
  }, []);

  const containerRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isExpanded && (mode === 'walk' || isEnteringOrEntered)) {
      setMode('preview');
      setIsEnteringOrEntered(false);
      setSelectedCategory(null);
    }
  }, [isExpanded, mode, isEnteringOrEntered]);

  useEffect(() => {
    if (selectedCategory && closeButtonRef.current) {
      closeButtonRef.current.focus();
    }
  }, [selectedCategory]);

  // Performance auto-tuning safeguard
  const [dpr, setDpr] = useState([1, 1.5]);
  const [enableShadows, setEnableShadows] = useState(true);

  const isTouchDevice =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(pointer: coarse)')?.matches;

  useEffect(() => {
    let slowFramesCount = 0;
    let lastTime = performance.now();
    let frameId;

    const checkFPS = (now) => {
      const delta = now - lastTime;
      lastTime = now;

      if (delta > 20) {
        slowFramesCount++;
        if (slowFramesCount > 100) {
          setDpr([1, 1]);
          setEnableShadows(false);
          return;
        }
      } else {
        slowFramesCount = Math.max(0, slowFramesCount - 1);
      }
      frameId = requestAnimationFrame(checkFPS);
    };

    if (isVisible) {
      frameId = requestAnimationFrame(checkFPS);
    }
    return () => cancelAnimationFrame(frameId);
  }, [isVisible]);

  // Rolling Frame Time & FPS Performance Monitor
  useEffect(() => {
    let frameTimes = [];
    let lastT = performance.now();
    let frameId;
    const measure = (now) => {
      const dt = now - lastT;
      lastT = now;
      if (dt > 0 && dt < 200) {
        frameTimes.push(dt);
        if (frameTimes.length > 120) frameTimes.shift();
        const avgDt = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
        window.__loftPerformance = {
          fps: Math.round(1000 / avgDt),
          frameTimeMs: Math.round(avgDt * 100) / 100
        };
      }
      frameId = requestAnimationFrame(measure);
    };
    frameId = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const handleHover = useCallback((id) => {
    setHoveredPanelId(id);
    document.body.style.cursor = 'pointer';
  }, []);

  const handleUnhover = useCallback(() => {
    setHoveredPanelId(null);
    document.body.style.cursor = 'auto';
  }, []);

  const handleSelectPanel = useCallback((category) => {
    setSelectedCategory(category);
    setMode('inspect');
  }, []);

  const handleCloseInspect = useCallback(() => {
    setSelectedCategory(null);
    setMode('walk');
  }, []);

  const handleEnterGallery = () => {
    setIsEnteringOrEntered(true);
    setMode('walk');
    onEnter?.();

    try {
      const canvas = containerRef.current?.querySelector('canvas');
      if (canvas?.requestPointerLock) {
        canvas.requestPointerLock();
      }
    } catch (e) {}

    try {
      const sectionEl = document.getElementById('skills');
      if (sectionEl?.requestFullscreen) {
        sectionEl.requestFullscreen().catch(() => {});
      } else if (sectionEl?.webkitRequestFullscreen) {
        sectionEl.webkitRequestFullscreen().catch?.(() => {});
      }
    } catch (e) {}
  };

  const handleExitGallery = () => {
    setMode('preview');
    setIsEnteringOrEntered(false);
    setSelectedCategory(null);
    onExit?.();

    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      if (document.fullscreenElement) {
        document.exitFullscreen().catch?.(() => {});
      }
    } catch (e) {}
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && mode === 'walk') {
        handleExitGallery();
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [mode]);

  const zoneNamesList = useMemo(() => ZONES.map((z) => z.title).join(', '), []);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={`Interactive 3D Virtual Museum Gallery displaying MS Dhoni career eras and trophies across two floors. Featured Zones: ${zoneNamesList}.`}
      className="absolute inset-0 w-full h-full overflow-hidden m-0 p-0 select-none bg-[#f7f7f5]"
    >
      {/* 1. THREE.JS HIGH-KEY LOFT CANVAS */}
      <Canvas
        shadows={enableShadows}
        dpr={dpr}
        frameloop={isVisible ? 'always' : 'never'}
        camera={{
          fov: 56,
          position: PREVIEW_CAM_POS,
          near: 0.1,
          far: 45
        }}
        className="w-full h-full touch-none pointer-events-auto cursor-crosshair"
        gl={{
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15, // Kept around 1.15 as requested
          powerPreference: 'high-performance'
        }}
      >
        <Suspense fallback={null}>
          <fog attach="fog" args={['#f7f7f5', 22, 50]} />

          {/* Environment Map reflections via RoomEnvironment & PMREMGenerator */}
          <GalleryEnvironment />

          {/* Lighting (Lowered ~15% for spotlit objects to stand out; total real lights capped at 6) */}
          {/* Light 1: Ambient Light */}
          <ambientLight intensity={0.93} />
          {/* Light 2: Hemisphere Light */}
          <hemisphereLight skyColor="#ffffff" groundColor="#d9d7d1" intensity={0.72} />
          {/* Light 3: Directional Sunlight with Shadows */}
          <directionalLight
            position={[9, 8, 5]}
            intensity={1.10}
            castShadow={enableShadows}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-bias={-0.0001}
            shadow-camera-near={1}
            shadow-camera-far={32}
            shadow-camera-left={-11.5}
            shadow-camera-right={11.5}
            shadow-camera-top={8.5}
            shadow-camera-bottom={-8.5}
          />

          {/* REAL SPOTLIGHT 3: South Wall Hero Piece (Photo 2 - T20 Triumph, no shadows) */}
          <spotLight
            position={[-4.5, 4.5, 4.5]}
            target-position={[-4.5, 1.6, 6.99]}
            angle={0.4}
            penumbra={0.7}
            intensity={1.2}
            color="#fff8e7"
            castShadow={false}
          />

          {/* Architecture (Concrete floor, 12cm baseboards, ONE accent wall, bench, ceiling beams) */}
          <LoftArchitecture
            onWallClick={() => {
              if (selectedCategory) handleCloseInspect();
            }}
          />

          {/* Centerpiece Plinth [0, 0, 1.6]: Rotating 2011 Trophy inside Glass Case + REAL SPOTLIGHT 2 */}
          {SHOW_ROOM_OBJECTS && (
            <Centerpiece
              onInspectCenter={() => {}}
              hideGlassCase={dpr[1] === 1}
              hideLightPool={dpr[1] === 1}
            />
          )}

          {/* Left Trophy Station [-4.6, 0, 1.6]: 2007 ICC T20 World Cup Trophy */}
          {SHOW_ROOM_OBJECTS && (
            <TrophyStation
              position={[-4.6, 0, 1.6]}
              rotation={[0, 0.15, 0]}
              title="2007 ICC T20 WORLD CUP"
              subtitle="INAUGURAL CHAMPIONS · SOUTH AFRICA"
              hideGlassCase={dpr[1] === 1}
              hideLightPool={dpr[1] === 1}
            >
              <T20WorldCupTrophy scale={0.95} rotationSpeed={0.3} />
            </TrophyStation>
          )}

          {/* Right Trophy Station [3.6, 0, 1.6]: 2013 ICC Champions Trophy */}
          {SHOW_ROOM_OBJECTS && (
            <TrophyStation
              position={[3.6, 0, 1.6]}
              rotation={[0, -0.15, 0]}
              title="2013 CHAMPIONS TROPHY"
              subtitle="TRIPLE CROWN WINNERS · ENGLAND"
              hideGlassCase={dpr[1] === 1}
              hideLightPool={dpr[1] === 1}
            >
              <ChampionsTrophy scale={0.95} rotationSpeed={0.3} />
            </TrophyStation>
          )}

          {/* MS Dhoni Cutout Standee [-2.6, 0, 1.8] + REAL SPOTLIGHT 1 */}
          {SHOW_IMAGES && STANDEE.enabled && (
            <StandeeFigure
              onSelect={handleSelectStandee}
              isAiming={isAimingStandee}
              isReducedMotion={isReducedMotion}
              hideLightPool={dpr[1] === 1}
            />
          )}

          {/* Mezzanine Center Trophy Station [0, 3.0, -4.6]: 5x IPL Championship Trophy */}
          {SHOW_ROOM_OBJECTS && (
            <TrophyStation
              position={[0, 3.0, -4.6]}
              rotation={[0, 0, 0]}
              title="5× IPL CHAMPIONSHIPS"
              subtitle="CHENNAI SUPER KINGS DYNASTY"
              hideGlassCase={dpr[1] === 1}
              hideLightPool={dpr[1] === 1}
            >
              <IplTrophy scale={1.05} rotationSpeed={0.3} />
            </TrophyStation>
          )}

          {/* 6 Redesigned Exhibit Boards: Framed Photo + Plaque Beneath (Title 8cm, Subtitle 5cm) */}
          {SHOW_IMAGES && SKILL_CATEGORIES.map((category) => (
            <ExhibitPanel
              key={category.id}
              category={category}
              onSelect={handleSelectPanel}
              isHovered={hoveredPanelId === category.id}
              onHover={handleHover}
              onUnhover={handleUnhover}
              isQualityReduced={dpr[1] === 1}
            />
          ))}

          {/* 9 Framed Art Photographs on Walls (Shared 1.6m Eyeline, Plaque Beneath, Fake Light Pool) */}
          {SHOW_IMAGES && (
            <FramedGalleryPhotos
              photos={PHOTOS}
              onSelectPhoto={handleSelectPhoto}
              aimedPhotoId={aimedPhotoId}
              isQualityReduced={dpr[1] === 1}
            />
          )}

          {/* Controller for Movement, Look, Stair Navigation & Spline Fly-To */}
          <LoftController
            mode={mode}
            setMode={setMode}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            onExit={handleExitGallery}
            onFloorChange={setCurrentFloor}
            onSelectStandee={handleSelectStandee}
            isAimingStandee={isAimingStandee}
            setIsAimingStandee={setIsAimingStandee}
            onSelectPhoto={handleSelectPhoto}
            aimedPhotoId={aimedPhotoId}
            setAimedPhotoId={setAimedPhotoId}
            photosWithLayout={photosWithLayout}
            setShowInspectPrompt={setShowInspectPrompt}
            onSelectPanel={handleSelectPanel}
          />
        </Suspense>
      </Canvas>

      {/* 2. OVERLAY: SOLID BLACK ENTRY BAR (Preview state) */}
      <div
        className={`absolute z-20 pointer-events-none transition-all duration-250 ease-out ${
          isEnteringOrEntered || mode === 'walk' || mode === 'inspect'
            ? 'opacity-0 scale-95 pointer-events-none'
            : 'opacity-100 scale-100'
        } ${
          isTablet
            ? 'top-[60%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-[480px]'
            : 'top-[62%] -translate-y-1/2 left-0 max-w-[66%] w-auto'
        }`}
      >
        <button
          type="button"
          onClick={handleEnterGallery}
          className="pointer-events-auto block w-full text-left bg-black text-white hover:bg-white hover:text-black hover:border-black border border-black rounded-none py-[28px] px-[40px] shadow-2xl transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2"
          style={{ fontSize: 'clamp(22px, 2.6vw, 52px)', fontWeight: 400 }}
          aria-label="Enter interactive two-level 3D loft gallery"
        >
          <span className="tracking-tight leading-tight block">
            {isTouchDevice ? 'Tap to enter the gallery' : 'Click to enter the gallery'}
          </span>
        </button>
      </div>

      {/* 3. OVERLAY: NAVIGATION HINTS UNDER ENTRY BAR (Preview state) */}
      <div
        className={`absolute z-20 pointer-events-none transition-opacity duration-250 ease-out ${
          isEnteringOrEntered || mode === 'walk' || mode === 'inspect'
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100'
        } ${
          isTablet
            ? 'top-[84%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%]'
            : 'top-[84%] -translate-y-1/2 left-0 pl-[40px] max-w-[85%]'
        }`}
      >
        {!isTouchDevice ? (
          <div
            className="flex items-center gap-6 sm:gap-8 text-neutral-900 font-mono"
            style={{ fontSize: 'clamp(11px, 0.85vw, 14px)' }}
          >
            <div className="flex items-center gap-2.5">
              <span className="leading-snug font-medium">
                WASD or Arrow Keys to move · Mouse to look around
              </span>
            </div>
          </div>
        ) : (
          <div
            className="flex items-center gap-3 text-neutral-900 font-mono"
            style={{ fontSize: 'clamp(11px, 0.85vw, 14px)' }}
          >
            <span className="leading-snug font-medium">
              Drag to look around · Tap an exhibit to visit it
            </span>
          </div>
        )}
      </div>

      {/* 4. OVERLAY: WALK MODE ACTIVE STATUS PILL WITH DYNAMIC FLOOR LEVEL INDICATOR */}
      {mode === 'walk' && (
        <>
          <div
            className="absolute left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-full bg-neutral-950/85 backdrop-blur-md border border-white/15 text-white text-xs sm:text-sm font-mono shadow-2xl pointer-events-auto animate-in fade-in duration-200"
            style={{ top: 'calc(clamp(60px, 7.5vh, 80px) + 2vh)' }}
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold tracking-wider text-emerald-300">
                {currentFloor === 1 ? 'UPPER FLOOR' : 'GROUND FLOOR'}
              </span>
            </div>
            <span className="text-neutral-500">|</span>
            <span className="text-neutral-300 hidden sm:inline">WASD Move · Drag/Mouse Look</span>
            <button
              type="button"
              onClick={handleExitGallery}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>ESC to leave</span>
            </button>
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full border border-white/80 bg-white/40 pointer-events-none z-20 shadow-xs" />
        </>
      )}

      {/* 5. OVERLAY: BOTTOM CENTER INSPECT PROMPT PILL (150ms fade-in when within 4m of inspectable item) */}
      {(mode === 'walk' ? showInspectPrompt : (hoveredPanelId !== null || aimedPhotoId !== null || isAimingStandee)) && (
        <div
          className="fixed bottom-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none transition-opacity duration-150 ease-out flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-950/85 backdrop-blur-md border border-white/20 text-white font-mono text-xs sm:text-sm shadow-2xl animate-in fade-in duration-150"
        >
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span className="font-semibold text-amber-300">
            {mode === 'preview' ? 'Click to inspect' : 'E to inspect'}
          </span>
        </div>
      )}

      {/* Click anywhere on screen to return to walk mode when viewing standee or captionless photo */}
      {mode === 'inspect' && (selectedCategory?.isStandee || (selectedCategory?.isPhoto && (!selectedCategory?.caption || !selectedCategory?.caption.trim()))) && (
        <div
          className="absolute inset-0 z-10 cursor-pointer pointer-events-auto"
          onClick={handleCloseInspect}
          aria-label="Click to return to walk mode"
        />
      )}

      {/* 6. OVERLAY: INSPECT MODE DETAIL SIDE CARD */}
      {selectedCategory && !selectedCategory.isStandee && (!selectedCategory.isPhoto || (selectedCategory.caption && selectedCategory.caption.trim().length > 0)) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedCategory.title} Tournament Archive`}
          className="absolute right-4 z-30 w-[min(380px,calc(100vw-32px))] bg-neutral-950/95 backdrop-blur-xl border border-white/15 rounded-2xl p-6 flex flex-col justify-between shadow-2xl text-white animate-in slide-in-from-right duration-300 pointer-events-auto"
          style={{
            top: 'calc(clamp(60px, 7.5vh, 80px) + 2vh)',
            bottom: 'clamp(16px, 3vh, 32px)'
          }}
        >
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: selectedCategory.color || '#f59e0b' }}
                />
                <span className="font-mono text-xs uppercase tracking-wider text-neutral-400">
                  Exhibit // {selectedCategory.id} ({selectedCategory.floor === 1 ? 'Upper Floor' : 'Ground Floor'})
                </span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={handleCloseInspect}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Close tournament archive"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4">
              <h4 className="text-2xl font-black tracking-tight text-white">
                {selectedCategory.title}
              </h4>
              <p className="text-xs sm:text-sm text-neutral-400 mt-1 leading-relaxed">
                {selectedCategory.description}
              </p>
            </div>

            {selectedCategory.highlights && selectedCategory.highlights.length > 0 && (
              <div className="mt-5 flex flex-col gap-2.5 font-mono overflow-y-auto max-h-[46vh] pr-1">
                {selectedCategory.highlights.map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-col gap-1 p-2.5 rounded-xl bg-white/5 border border-white/10"
                  >
                    <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">
                      {item.label}
                    </span>
                    <span className="text-xs sm:text-sm font-sans font-medium text-white leading-snug">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between">
            <button
              type="button"
              onClick={handleCloseInspect}
              className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white transition-colors font-mono cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to room (ESC)</span>
            </button>
            <div className="flex items-center gap-1.5 text-[11px] text-amber-400 font-mono">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>ICC Legend & Champion</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

