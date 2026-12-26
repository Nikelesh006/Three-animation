import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import {
  IccWorldCupTrophy,
  T20WorldCupTrophy,
  ChampionsTrophy,
  IplTrophy,
  TrophyGlassCase
} from './ThreeTrophies';

const GOLD_HEX = '#ffd166';
const GOLD_BRIGHT = '#ffe49e';
const DARK_STAGE = '#141416';

/**
 * Floating golden dust particles rising gently inside the centerpiece light beam
 */
function GoldenDust({ count = 70 }) {
  const pointsRef = useRef();

  const { geometry, speeds, phases } = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const sp = new Float32Array(count);
    const ph = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = 0.6 + Math.random() * 2.2;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3 + 0] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.9 + Math.random() * 5.2;
      pos[i * 3 + 2] = Math.sin(a) * r;
      sp[i] = 0.14 + Math.random() * 0.22;
      ph[i] = Math.random() * Math.PI * 2;
    }

    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geometry: geom, speeds: sp, phases: ph };
  }, [count]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((state, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const t = state.clock.getElapsedTime();
    const attr = pts.geometry.attributes.position;
    const arr = attr.array;

    for (let i = 0; i < count; i++) {
      let y = arr[i * 3 + 1] + speeds[i] * delta;
      if (y > 6.1) y = 0.9;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 0] += Math.sin(t * 0.6 + phases[i]) * 0.0008;
      arr[i * 3 + 2] += Math.cos(t * 0.5 + phases[i]) * 0.0008;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} raycast={() => null}>
      <pointsMaterial
        color={GOLD_BRIGHT}
        size={0.055}
        transparent
        opacity={0.72}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

/**
 * Single miniature trophy plinth atop the hero stage with glowing gold rim & glass case
 */
function StageTrophyPlinth({ position, plinthHeight, caseHeight, caseSize = 0.68, children }) {
  return (
    <group position={position}>
      {/* Plinth body */}
      <mesh position={[0, plinthHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[caseSize + 0.06, plinthHeight, caseSize + 0.06]} />
        <meshStandardMaterial color="#18181b" roughness={0.38} metalness={0.25} />
      </mesh>
      {/* Glowing gold top lip */}
      <mesh position={[0, plinthHeight + 0.01, 0]}>
        <boxGeometry args={[caseSize + 0.08, 0.022, caseSize + 0.08]} />
        <meshStandardMaterial
          color={GOLD_HEX}
          emissive={GOLD_HEX}
          emissiveIntensity={1.1}
          roughness={0.25}
          metalness={0.85}
        />
      </mesh>
      {/* Trophy mounted atop plinth */}
      <group position={[0, plinthHeight + 0.03, 0]}>{children}</group>
      {/* Protective glass display box */}
      <TrophyGlassCase
        width={caseSize}
        height={caseHeight}
        depth={caseSize}
        position={[0, plinthHeight + 0.02 + caseHeight / 2, 0]}
      />
    </group>
  );
}

/**
 * Dark museum wing panel with glowing gold border & editorial typography
 */
function LegendWingPanel({ position, rotation, side }) {
  const milestones = [
    '2004 — International Debut',
    '2007 — T20 World Cup Champions',
    '2011 — ODI World Cup Champions',
    '2013 — Champions Trophy',
    '5× — IPL CSK Dynasty'
  ];

  const traits = [
    'A Champion',
    'An Inspiration',
    'A Leader',
    'A Legend'
  ];

  return (
    <group position={position} rotation={rotation}>
      {/* Dark matte backing panel */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[3.4, 3.6, 0.08]} />
        <meshStandardMaterial color="#111215" roughness={0.62} metalness={0.18} />
      </mesh>

      {side === 'left' ? (
        <group position={[0, 0, 0.05]}>
          <Text
            position={[-1.4, 1.25, 0]}
            fontSize={0.22}
            color="#ffffff"
            anchorX="left"
            anchorY="middle"
            fontWeight="bold"
          >
            A Journey of a Legend
          </Text>

          {/* Glowing vertical gold timeline line */}
          <mesh position={[-1.3, -0.05, -0.005]}>
            <boxGeometry args={[0.025, 2.0, 0.01]} />
            <meshStandardMaterial color={GOLD_HEX} emissive={GOLD_HEX} emissiveIntensity={1.2} />
          </mesh>

          {milestones.map((item, i) => {
            const y = 0.72 - i * 0.42;
            return (
              <group key={item} position={[0, y, 0]}>
                <mesh position={[-1.3, 0, 0]}>
                  <sphereGeometry args={[0.055, 16, 16]} />
                  <meshStandardMaterial
                    color={GOLD_HEX}
                    emissive={GOLD_HEX}
                    emissiveIntensity={1.4}
                  />
                </mesh>
                <Text
                  position={[-1.12, 0, 0]}
                  fontSize={0.135}
                  color="#f3f4f6"
                  anchorX="left"
                  anchorY="middle"
                  maxWidth={2.5}
                >
                  {item}
                </Text>
              </group>
            );
          })}

          <Text
            position={[0, -1.35, 0]}
            fontSize={0.125}
            color={GOLD_BRIGHT}
            anchorX="center"
            anchorY="middle"
            maxWidth={2.9}
            textAlign="center"
          >
            &ldquo;Dreams do come true.&rdquo; — M.S. Dhoni
          </Text>
        </group>
      ) : (
        <group position={[0, 0, 0.05]}>
          <Text
            position={[0, 1.25, 0]}
            fontSize={0.22}
            color={GOLD_BRIGHT}
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
          >
            More Than a Cricketer
          </Text>

          {traits.map((trait, i) => {
            const y = 0.62 - i * 0.42;
            return (
              <group key={trait} position={[-0.95, y, 0]}>
                <mesh position={[0, 0, 0]}>
                  <octahedronGeometry args={[0.075, 0]} />
                  <meshStandardMaterial
                    color={GOLD_HEX}
                    emissive={GOLD_HEX}
                    emissiveIntensity={1.35}
                    metalness={0.85}
                    roughness={0.2}
                  />
                </mesh>
                <Text
                  position={[0.24, 0, 0]}
                  fontSize={0.17}
                  color="#ffffff"
                  anchorX="left"
                  anchorY="middle"
                  fontWeight="bold"
                >
                  {trait}
                </Text>
              </group>
            );
          })}

          <Text
            position={[0, -1.28, 0]}
            fontSize={0.11}
            color={GOLD_BRIGHT}
            anchorX="center"
            anchorY="middle"
            maxWidth={3.15}
            textAlign="center"
          >
            &ldquo;Keep calm and believe in yourself.&rdquo; — M.S. Dhoni
          </Text>
        </group>
      )}
    </group>
  );
}

/**
 * MS Dhoni — The Legend: Animated circular trophy stage, suspended overhead halo ring,
 * glowing monument "7", golden light shaft, floating dust, and flanking legend panels.
 */
export default function LegendCenterpiece({ position = [0, 0, -6.8] }) {
  const haloRingRef = useRef();
  const floorRingMatRef = useRef();
  const stageTopRingMatRef = useRef();
  const beamMatRef = useRef();
  const sevenGlowRef = useRef();

  const beamGradientTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, 'rgba(255, 214, 120, 0.18)');
    grad.addColorStop(0.35, 'rgba(255, 200, 100, 0.09)');
    grad.addColorStop(0.85, 'rgba(255, 190, 90, 0.03)');
    grad.addColorStop(1.0, 'rgba(255, 190, 90, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      if (beamGradientTex) beamGradientTex.dispose();
    };
  }, [beamGradientTex]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const pulse = 1.0 + 0.16 * Math.sin(t * 2.0);
    const slowPulse = 1.0 + 0.1 * Math.sin(t * 1.1);

    // Gentle continuous swaying rotation of the overhead banner ring
    if (haloRingRef.current) {
      haloRingRef.current.rotation.y = Math.sin(t * 0.28) * 0.18;
    }
    if (floorRingMatRef.current) {
      floorRingMatRef.current.emissiveIntensity = 1.35 * pulse;
    }
    if (stageTopRingMatRef.current) {
      stageTopRingMatRef.current.emissiveIntensity = 1.15 * slowPulse;
    }
    if (beamMatRef.current) {
      beamMatRef.current.opacity = 0.11 + 0.03 * Math.sin(t * 1.4);
    }
    if (sevenGlowRef.current) {
      sevenGlowRef.current.scale.setScalar(1.0 + 0.015 * Math.sin(t * 1.8));
    }
  });

  return (
    <group position={position}>
      {/* ================================================================= */}
      {/* 1. GLOWING FLOOR RING & CIRCULAR HERO STAGE                       */}
      {/* ================================================================= */}
      {/* Outer pulsing golden floor halo ring */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.22, 3.32, 72]} />
        <meshStandardMaterial
          ref={floorRingMatRef}
          color={GOLD_BRIGHT}
          emissive={GOLD_HEX}
          emissiveIntensity={1.35}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Main matte-black cylindrical pedestal stage */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.68, 2.75, 0.84, 64]} />
        <meshStandardMaterial color={DARK_STAGE} roughness={0.35} metalness={0.3} />
      </mesh>

      {/* Lower & Upper glowing gold trim rings around stage */}
      <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.75, 0.025, 16, 72]} />
        <meshStandardMaterial color={GOLD_HEX} emissive={GOLD_HEX} emissiveIntensity={1.25} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.83, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.69, 0.03, 16, 72]} />
        <meshStandardMaterial
          ref={stageTopRingMatRef}
          color={GOLD_HEX}
          emissive={GOLD_HEX}
          emissiveIntensity={1.15}
          toneMapped={false}
        />
      </mesh>

      {/* Front stage dedication typography */}
      <Text
        position={[0, 0.49, 2.76]}
        fontSize={0.28}
        color={GOLD_BRIGHT}
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        M.S. Dhoni
      </Text>
      <Text
        position={[0, 0.25, 2.77]}
        fontSize={0.11}
        color="#f5f5f5"
        letterSpacing={0.18}
        anchorX="center"
        anchorY="middle"
      >
        CAPTAIN COOL
      </Text>

      {/* ================================================================= */}
      {/* 2. GIANT GLOWING "7" MONUMENT BEHIND TROPHIES                     */}
      {/* ================================================================= */}
      <group ref={sevenGlowRef} position={[0, 2.75, -1.55]}>
        <Text
          fontSize={3.6}
          color={GOLD_BRIGHT}
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
          outlineWidth={0.09}
          outlineColor={GOLD_HEX}
        >
          7
        </Text>
      </group>

      {/* ================================================================= */}
      {/* 3. TROPHY SHOWCASE ARC ATOP THE STAGE (all rotating smoothly)     */}
      {/* ================================================================= */}
      {/* Center Hero: 2011 ICC World Cup */}
      <StageTrophyPlinth position={[0, 0.84, 0.35]} plinthHeight={0.62} caseHeight={1.25} caseSize={0.78}>
        <IccWorldCupTrophy scale={1.12} rotationSpeed={0.45} />
      </StageTrophyPlinth>

      {/* Left Inner: 2007 T20 World Cup */}
      <StageTrophyPlinth position={[-1.08, 0.84, 0.12]} plinthHeight={0.45} caseHeight={1.08} caseSize={0.64}>
        <T20WorldCupTrophy scale={0.92} rotationSpeed={0.4} />
      </StageTrophyPlinth>

      {/* Right Inner: 2013 Champions Trophy */}
      <StageTrophyPlinth position={[1.08, 0.84, 0.12]} plinthHeight={0.45} caseHeight={1.08} caseSize={0.64}>
        <ChampionsTrophy scale={0.92} rotationSpeed={-0.4} />
      </StageTrophyPlinth>

      {/* Left Outer: 5× IPL Trophy */}
      <StageTrophyPlinth position={[-1.95, 0.84, -0.35]} plinthHeight={0.32} caseHeight={0.96} caseSize={0.58}>
        <IplTrophy scale={0.86} rotationSpeed={0.38} />
      </StageTrophyPlinth>

      {/* Right Outer: 5× IPL Trophy */}
      <StageTrophyPlinth position={[1.95, 0.84, -0.35]} plinthHeight={0.32} caseHeight={0.96} caseSize={0.58}>
        <IplTrophy scale={0.86} rotationSpeed={-0.38} />
      </StageTrophyPlinth>

      {/* ================================================================= */}
      {/* 4. OVERHEAD CIRCULAR HALO BANNER RING (flush under mezzanine)     */}
      {/* ================================================================= */}
      <group ref={haloRingRef} position={[0, 5.95, 0]}>
        {/* Open cylindrical black ring band */}
        <mesh>
          <cylinderGeometry args={[2.42, 2.42, 1.32, 64, 1, true]} />
          <meshStandardMaterial color="#111113" roughness={0.5} metalness={0.25} side={THREE.DoubleSide} />
        </mesh>

        {/* Glowing top & bottom gold LED rim rings (top sits cleanly below mezzanine underside) */}
        <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.43, 0.055, 16, 72]} />
          <meshStandardMaterial color={GOLD_HEX} emissive={GOLD_HEX} emissiveIntensity={1.65} toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.64, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.43, 0.055, 16, 72]} />
          <meshStandardMaterial color={GOLD_HEX} emissive={GOLD_HEX} emissiveIntensity={1.65} toneMapped={false} />
        </mesh>

        {/* Overhead Ring Signage (Centered cleanly inside ring band) */}
        {[0, Math.PI].map((rotY, idx) => (
          <group key={idx} rotation={[0, rotY, 0]}>
            <Text
              position={[0, 0.16, 2.46]}
              fontSize={0.44}
              color={GOLD_BRIGHT}
              anchorX="center"
              anchorY="middle"
              fontWeight="bold"
              letterSpacing={0.05}
            >
              MS DHONI
            </Text>
            <Text
              position={[0, -0.24, 2.46]}
              fontSize={0.15}
              color="#ffffff"
              anchorX="center"
              anchorY="middle"
              letterSpacing={0.22}
            >
              — THE LEGEND —
            </Text>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* 5. SOFT VOLUMETRIC LIGHT COLUMN & FLOATING GOLDEN DUST            */}
      {/* ================================================================= */}
      {beamGradientTex && (
        <mesh position={[0, 3.3, 0]} raycast={() => null}>
          <cylinderGeometry args={[3.15, 2.75, 5.2, 48, 1, true]} />
          <meshBasicMaterial
            ref={beamMatRef}
            map={beamGradientTex}
            transparent
            opacity={0.11}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      <GoldenDust count={70} />

      {/* Warm balanced spotlight illuminating the trophies without washing out glass cases */}
      <pointLight position={[0, 4.9, 1.4]} intensity={1.35} distance={9} decay={2} color="#ffe8ad" />

      {/* ================================================================= */}
      {/* 6. LEFT & RIGHT EDITORIAL QUOTE WINGS (near North wall)           */}
      {/* ================================================================= */}
      <LegendWingPanel position={[-5.4, 2.4, -1.65]} rotation={[0, 0.18, 0]} side="left" />
      <LegendWingPanel position={[5.4, 2.4, -1.65]} rotation={[0, -0.18, 0]} side="right" />
    </group>
  );
}
