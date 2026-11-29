import { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';

/**
 * Procedural Soft Radial Light Pool Texture for Floor & Wall (Warm white, additive, 18% opacity)
 */
export function createRadialLightTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255, 248, 230, 0.95)');
  grad.addColorStop(0.4, 'rgba(255, 248, 230, 0.45)');
  grad.addColorStop(0.8, 'rgba(255, 248, 230, 0.12)');
  grad.addColorStop(1, 'rgba(255, 248, 230, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Reusable Glass Museum Showcase Box over Trophies
 * Specs:
 * - MeshStandardMaterial (color #ffffff, transparent, opacity 0.1, roughness 0.05, metalness 0, depthWrite false, envMapIntensity 1.0, side FrontSide)
 * - Thin gold-edged corners (#b8923a, metalness 0.9, roughness 0.3)
 * - raycast={() => null} so it never blocks hover or click raycasts
 */
export function TrophyGlassCase({
  width = 0.62,
  height = 1.15,
  depth = 0.62,
  position = [0, 0.575, 0],
  hide = false
}) {
  if (hide) return null;

  const groupRef = useRef();
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.traverse((child) => {
        child.layers.set(1);
      });
    }
  }, []);

  const strutThickness = 0.008;

  return (
    <group ref={groupRef} position={position} raycast={() => null}>
      {/* 1. Main Glass Showcase Box */}
      <mesh raycast={() => null}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.1}
          roughness={0.05}
          metalness={0.0}
          depthWrite={false}
          envMapIntensity={1.0}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* 2. Thin Brushed Gold Corner Struts (4 Vertical Pillars) */}
      {[
        [-width / 2, -depth / 2],
        [width / 2, -depth / 2],
        [-width / 2, depth / 2],
        [width / 2, depth / 2]
      ].map(([cx, cz], idx) => (
        <mesh key={`vert-${idx}`} position={[cx, 0, cz]} raycast={() => null}>
          <boxGeometry args={[strutThickness, height, strutThickness]} />
          <meshStandardMaterial color="#b8923a" metalness={0.9} roughness={0.3} envMapIntensity={1.2} />
        </mesh>
      ))}

      {/* 3. Top Rim Gold Struts */}
      <mesh position={[0, height / 2, -depth / 2]} raycast={() => null}>
        <boxGeometry args={[width, strutThickness, strutThickness]} />
        <meshStandardMaterial color="#b8923a" metalness={0.9} roughness={0.3} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[0, height / 2, depth / 2]} raycast={() => null}>
        <boxGeometry args={[width, strutThickness, strutThickness]} />
        <meshStandardMaterial color="#b8923a" metalness={0.9} roughness={0.3} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[-width / 2, height / 2, 0]} raycast={() => null}>
        <boxGeometry args={[strutThickness, strutThickness, depth]} />
        <meshStandardMaterial color="#b8923a" metalness={0.9} roughness={0.3} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[width / 2, height / 2, 0]} raycast={() => null}>
        <boxGeometry args={[strutThickness, strutThickness, depth]} />
        <meshStandardMaterial color="#b8923a" metalness={0.9} roughness={0.3} envMapIntensity={1.2} />
      </mesh>
    </group>
  );
}

/**
 * 1. ICC Cricket World Cup Trophy (2011)
 * Authentic design:
 * - Octagonal dark hardwood base with bevelled gold inscription band
 * - Three curved silver/platinum columns (batting, bowling, fielding) tapering up and inward
 * - Golden globe (cricket ball with angled seam ring) supported at crown
 * Materials: Gold metalness 1.0, roughness 0.22; Silver metalness 1.0, roughness 0.18; Dark metalness 0.6, roughness 0.35
 */
export function IccWorldCupTrophy({ scale = 1, rotationSpeed = 0.35 }) {
  const trophyRef = useRef();

  const columnGeometries = useMemo(() => {
    const geometries = [];
    const count = 3;
    const baseRadius = 0.16;
    const bulgeRadius = 0.22;
    const topRadius = 0.11;

    for (let i = 0; i < count; i++) {
      const angle = (i * 2 * Math.PI) / count;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      const p0 = new THREE.Vector3(baseRadius * cos, 0.08, baseRadius * sin);
      const p1 = new THREE.Vector3(bulgeRadius * cos, 0.38, bulgeRadius * sin);
      const p2 = new THREE.Vector3(bulgeRadius * 0.9 * cos, 0.65, bulgeRadius * 0.9 * sin);
      const p3 = new THREE.Vector3(topRadius * cos, 0.88, topRadius * sin);

      const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3], false, 'centripetal');
      geometries.push(new THREE.TubeGeometry(curve, 32, 0.024, 12, false));
    }
    return geometries;
  }, []);

  useFrame((_, delta) => {
    if (trophyRef.current && rotationSpeed > 0) {
      trophyRef.current.rotation.y += delta * rotationSpeed;
    }
  });

  return (
    <group ref={trophyRef} scale={scale}>
      {/* Octagonal Stepped Hardwood Base */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.3, 0.08, 8]} />
        <meshStandardMaterial color="#1c1917" roughness={0.35} metalness={0.6} envMapIntensity={1.2} />
      </mesh>

      {/* Gold Inscription Ring on Base */}
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.035, 32]} />
        <meshStandardMaterial
          color="#f59e0b"
          metalness={1.0}
          roughness={0.22}
          envMapIntensity={1.2}
        />
      </mesh>

      {/* Upper Pedestal Cap */}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.21, 0.24, 0.03, 32]} />
        <meshStandardMaterial color="#1c1917" roughness={0.35} metalness={0.6} envMapIntensity={1.2} />
      </mesh>

      {/* 3 Curved Silver Columns */}
      {columnGeometries.map((geom, idx) => (
        <mesh key={idx} geometry={geom} castShadow receiveShadow>
          <meshStandardMaterial
            color="#f1f5f9"
            metalness={1.0}
            roughness={0.18}
            envMapIntensity={1.2}
          />
        </mesh>
      ))}

      {/* Column Collar Under Sphere */}
      <mesh position={[0, 0.89, 0]}>
        <cylinderGeometry args={[0.13, 0.1, 0.025, 32]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>

      {/* Golden Globe (Cricket Ball) at Crown */}
      <group position={[0, 1.05, 0]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.18, 48, 48]} />
          <meshStandardMaterial
            color="#f59e0b"
            metalness={1.0}
            roughness={0.22}
            envMapIntensity={1.2}
          />
        </mesh>

        {/* Cricket Ball Seam Ring */}
        <mesh rotation={[Math.PI / 4, Math.PI / 5, 0]}>
          <torusGeometry args={[0.182, 0.009, 16, 64]} />
          <meshStandardMaterial color="#fef08a" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 2. IPL Championship Trophy (5× Titles - CSK)
 * Rich 24k polished gold urn / flared chalice
 * Materials: Gold metalness 1.0, roughness 0.22; Dark metalness 0.6, roughness 0.35
 */
export function IplTrophy({ scale = 1, rotationSpeed = 0.3 }) {
  const trophyRef = useRef();

  useFrame((_, delta) => {
    if (trophyRef.current && rotationSpeed > 0) {
      trophyRef.current.rotation.y += delta * rotationSpeed;
    }
  });

  return (
    <group ref={trophyRef} scale={scale}>
      {/* Stepped Round Mahogany Base */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.26, 0.1, 36]} />
        <meshStandardMaterial color="#1e1b18" roughness={0.35} metalness={0.6} envMapIntensity={1.2} />
      </mesh>

      {/* Base Golden Title Band */}
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.03, 36]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>

      {/* Lower Gold Pedestal Spindle */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.1, 0.18, 0.16, 32]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>

      {/* Mid Collar */}
      <mesh position={[0, 0.29, 0]}>
        <torusGeometry args={[0.11, 0.02, 16, 36]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>

      {/* Chalice Body (Flared Golden Urn) */}
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.25, 0.11, 0.44, 36]} />
        <meshStandardMaterial
          color="#f59e0b"
          metalness={1.0}
          roughness={0.22}
          envMapIntensity={1.2}
        />
      </mesh>

      {/* Flared Lip Rim */}
      <mesh position={[0, 0.74, 0]}>
        <torusGeometry args={[0.255, 0.02, 16, 48]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>

      {/* Chalice Domed Lid & Finial */}
      <mesh position={[0, 0.77, 0]}>
        <sphereGeometry args={[0.24, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.8]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[0, 0.94, 0]}>
        <sphereGeometry args={[0.045, 24, 24]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>

      {/* Left Handle */}
      <mesh position={[-0.26, 0.56, 0]} rotation={[0, 0, Math.PI / 6]}>
        <torusGeometry args={[0.14, 0.024, 16, 32, Math.PI * 1.2]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>

      {/* Right Handle */}
      <mesh position={[0.26, 0.56, 0]} rotation={[0, 0, -Math.PI / 6]}>
        <torusGeometry args={[0.14, 0.024, 16, 32, Math.PI * 1.2]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>

      {/* Front Crest Badge */}
      <mesh position={[0, 0.54, 0.24]}>
        <boxGeometry args={[0.08, 0.08, 0.02]} />
        <meshStandardMaterial color="#f59e0b" metalness={1.0} roughness={0.22} envMapIntensity={1.2} />
      </mesh>
    </group>
  );
}

/**
 * 3. ICC Men's T20 World Cup Trophy (2007)
 * Authentic design: 4 upright flared silver pylons and central golden cricket core
 * Materials: Silver metalness 1.0, roughness 0.18; Gold metalness 1.0, roughness 0.22; Dark metalness 0.6, roughness 0.35
 */
export function T20WorldCupTrophy({ scale = 1, rotationSpeed = 0.3 }) {
  const trophyRef = useRef();

  useFrame((_, delta) => {
    if (trophyRef.current && rotationSpeed > 0) {
      trophyRef.current.rotation.y += delta * rotationSpeed;
    }
  });

  return (
    <group ref={trophyRef} scale={scale}>
      {/* Heavy Base */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.25, 0.1, 8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.6} envMapIntensity={1.2} />
      </mesh>

      {/* Brushed Silver Rim */}
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.03, 32]} />
        <meshStandardMaterial color="#f1f5f9" metalness={1.0} roughness={0.18} envMapIntensity={1.2} />
      </mesh>

      {/* 4 Swept Silver Pylons */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, idx) => {
        const x = Math.cos(angle) * 0.11;
        const z = Math.sin(angle) * 0.11;
        return (
          <group key={idx} position={[x, 0.52, z]} rotation={[0, -angle, 0.07]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.04, 0.78, 0.05]} />
              <meshStandardMaterial color="#f1f5f9" metalness={1.0} roughness={0.18} envMapIntensity={1.2} />
            </mesh>
            <mesh position={[0, 0.38, 0]}>
              <cylinderGeometry args={[0.035, 0.02, 0.08, 16]} />
              <meshStandardMaterial color="#f1f5f9" metalness={1.0} roughness={0.18} envMapIntensity={1.2} />
            </mesh>
          </group>
        );
      })}

      {/* Central Golden Sphere */}
      <mesh position={[0, 0.52, 0]} castShadow>
        <sphereGeometry args={[0.13, 36, 36]} />
        <meshStandardMaterial
          color="#f59e0b"
          metalness={1.0}
          roughness={0.22}
          envMapIntensity={1.2}
        />
      </mesh>

      {/* Top Silver Crown Cap */}
      <mesh position={[0, 0.88, 0]}>
        <torusGeometry args={[0.13, 0.018, 16, 32]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#f1f5f9" metalness={1.0} roughness={0.18} envMapIntensity={1.2} />
      </mesh>
    </group>
  );
}

/**
 * 4. ICC Champions Trophy (2013)
 * Platinum/silver winged chalice with golden globe
 * Materials: Silver metalness 1.0, roughness 0.18; Gold metalness 1.0, roughness 0.22; Dark metalness 0.6, roughness 0.35
 */
export function ChampionsTrophy({ scale = 1, rotationSpeed = 0.3 }) {
  const trophyRef = useRef();

  useFrame((_, delta) => {
    if (trophyRef.current && rotationSpeed > 0) {
      trophyRef.current.rotation.y += delta * rotationSpeed;
    }
  });

  return (
    <group ref={trophyRef} scale={scale}>
      {/* Base */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.24, 0.1, 32]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.6} envMapIntensity={1.2} />
      </mesh>

      {/* Inscription Ring */}
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.03, 32]} />
        <meshStandardMaterial color="#f1f5f9" metalness={1.0} roughness={0.18} envMapIntensity={1.2} />
      </mesh>

      {/* Fluted Silver Stem */}
      <mesh position={[0, 0.32, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.07, 0.4, 32]} />
        <meshStandardMaterial color="#f1f5f9" metalness={1.0} roughness={0.18} envMapIntensity={1.2} />
      </mesh>

      {/* Sculpted Wing Ribbons */}
      {[-0.14, 0.14].map((xOffset, idx) => (
        <mesh key={idx} position={[xOffset, 0.52, 0]} rotation={[0, 0, idx === 0 ? 0.22 : -0.22]}>
          <boxGeometry args={[0.035, 0.45, 0.08]} />
          <meshStandardMaterial color="#f1f5f9" metalness={1.0} roughness={0.18} envMapIntensity={1.2} />
        </mesh>
      ))}

      {/* Silver Crown Bowl */}
      <mesh position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.2, 0.12, 0.26, 32]} />
        <meshStandardMaterial color="#f1f5f9" metalness={1.0} roughness={0.18} envMapIntensity={1.2} />
      </mesh>

      {/* Golden Globe Center */}
      <mesh position={[0, 0.74, 0]} castShadow>
        <sphereGeometry args={[0.11, 32, 32]} />
        <meshStandardMaterial
          color="#f59e0b"
          metalness={1.0}
          roughness={0.22}
          envMapIntensity={1.2}
        />
      </mesh>
    </group>
  );
}

/**
 * Trophy Pedestal Station:
 * Upgraded to:
 * - Body: Light stone plinth (#ecebe7, roughness 0.7, metalness 0)
 * - Base: 4 cm darker base plinth (#cfcdc7)
 * - Top: 2 cm brushed-gold edge strip (#b8923a, metalness 0.9, roughness 0.3)
 * - Front Plaque: light brushed-gold plate (#e6c875) with dark engraved text at least 6 cm tall
 * - Glass Case over trophy with thin gold corners
 * - Fake floor light pool (warm radial plane, additive blending, 18% opacity, depthWrite false)
 */
export function TrophyStation({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  title = 'ICC WORLD CUP 2011',
  subtitle = 'CHAMPIONS · TEAM INDIA',
  hideGlassCase = false,
  hideLightPool = false,
  children
}) {
  const lightTexture = useMemo(() => createRadialLightTexture(), []);

  useEffect(() => {
    return () => {
      if (lightTexture) lightTexture.dispose();
    };
  }, [lightTexture]);

  return (
    <group position={position} rotation={rotation}>
      {/* 1. Fake Light Pool on Floor Under Pedestal (Soft radial, warm white, additive, 18% opacity) */}
      {!hideLightPool && lightTexture && (
        <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.6, 1.6]} />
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
        <boxGeometry args={[0.78, 0.04, 0.78]} />
        <meshStandardMaterial color="#cfcdc7" roughness={0.7} metalness={0.0} />
      </mesh>

      {/* 3. Main Stone Pedestal Body (#ecebe7, H = 0.80m) */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.80, 0.72]} />
        <meshStandardMaterial color="#ecebe7" roughness={0.7} metalness={0.0} />
      </mesh>

      {/* 4. 2 cm Brushed-Gold Top Edge Strip (#b8923a, metalness 0.9, roughness 0.3) */}
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[0.74, 0.02, 0.74]} />
        <meshStandardMaterial color="#b8923a" metalness={0.9} roughness={0.3} envMapIntensity={1.2} />
      </mesh>

      {/* 5. Plinth Mount Disc on Top (Light stone with subtle gold rim) */}
      <mesh position={[0, 0.865, 0]} receiveShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.01, 36]} />
        <meshStandardMaterial color="#ecebe7" roughness={0.5} metalness={0.1} />
      </mesh>

      {/* 6. Front Museum Plaque: Light brushed-gold plate with dark text at least 6 cm tall */}
      <group position={[0, 0.48, 0.365]}>
        {/* Light brushed-gold plate */}
        <mesh>
          <planeGeometry args={[0.54, 0.24]} />
          <meshStandardMaterial
            color="#e6c875"
            metalness={0.85}
            roughness={0.25}
            envMapIntensity={1.2}
          />
        </mesh>
        {/* Dark Text (>= 6 cm tall) */}
        <Text
          position={[0, 0.035, 0.002]}
          fontSize={0.06}
          color="#1c1917"
          anchorX="center"
          anchorY="middle"
          maxWidth={0.50}
          textAlign="center"
          font={undefined}
        >
          {title}
        </Text>
        <Text
          position={[0, -0.045, 0.002]}
          fontSize={0.038}
          color="#332c1e"
          anchorX="center"
          anchorY="middle"
          maxWidth={0.50}
          textAlign="center"
          font={undefined}
        >
          {subtitle}
        </Text>
      </group>

      {/* 7. The 3D Trophy on Top of Pedestal */}
      <group position={[0, 0.87, 0]}>
        {children}
      </group>

      {/* 8. Glass Showcase Box with Thin Gold Corners */}
      <TrophyGlassCase
        width={0.64}
        height={1.12}
        depth={0.64}
        position={[0, 0.86 + 1.12 / 2, 0]}
        hide={hideGlassCase}
      />
    </group>
  );
}
