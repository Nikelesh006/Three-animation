import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import {
  ROOM_WIDTH,
  ROOM_DEPTH,
  MEZZANINE_HEIGHT
} from './SkillsGallery3D';
import { createRadialLightTexture } from './ThreeTrophies';

/**
 * Aspect ratios of the 9 web/photo-XX.webp images:
 * Width = height * real_aspect_ratio
 */
export const PHOTO_ASPECTS = {
  1: 576 / 1024,   // 0.5625
  2: 614 / 1024,   // 0.5996
  3: 736 / 920,    // 0.8000
  4: 576 / 1024,   // 0.5625
  5: 576 / 1024,   // 0.5625
  6: 576 / 1024,   // 0.5625
  7: 1006 / 548,   // 1.8358 (landscape)
  8: 576 / 1024,   // 0.5625
  9: 474 / 754     // 0.6286
};

/**
 * Computes frame geometry dimensions:
 * - Shared single eyeline at y = 1.6m (ground) and y = 4.6m (upper)
 * - Mat width: 9 cm for largest hero piece (H >= 2.2m), 6 cm for all standard pieces
 * - Slim black frame: 3.5 cm wide, 3.5 cm deep
 */
export function getFrameMetrics(photo) {
  const ar = photo.aspectRatio || PHOTO_ASPECTS[photo.id] || 0.5625;
  const picH = photo.height;
  const picW = picH * ar;

  // Mat: 9cm for largest hero piece, 6cm for all standard pieces
  const matW = picH >= 2.2 ? 0.09 : 0.06;

  const frameRim = 0.035; // 3.5 cm
  const frameDepth = 0.035; // 3.5 cm

  const matTotalW = picW + 2 * matW;
  const matTotalH = picH + 2 * matW;

  const totalW = matTotalW + 2 * frameRim;
  const totalH = matTotalH + 2 * frameRim;

  return {
    picW,
    picH,
    matW,
    frameRim,
    frameDepth,
    matTotalW,
    matTotalH,
    totalW,
    totalH
  };
}

/**
 * placeInZone(zone, photos):
 * Shared eyeline:
 * - Ground floor: Y = 1.6m
 * - Upper floor: Y = 4.6m (MEZZANINE_HEIGHT + 1.6m)
 */
export function placeInZone(zone, photosForZone) {
  const placed = [];

  if (zone === 'south') {
    // South Wall: Z = 7.0 (mesh at Z = 6.99), normal = [0, 0, -1], rotation = [0, Math.PI, 0]
    // Eyeline center at Y = 1.6m
    photosForZone.forEach((photo) => {
      const metrics = getFrameMetrics(photo);
      let posX = 0;
      if (photo.id === 8) {
        posX = -7.5;
      } else if (photo.id === 2) {
        posX = -4.5; // Hero piece slightly left of center
      } else if (photo.id === 7) {
        posX = 5.2;  // Landscape piece on right
      } else {
        posX = -6.0;
      }

      const posY = 1.6; // Shared 1.6m eyeline
      const posZ = ROOM_DEPTH / 2 - 0.01; // 6.99m
      const flyDist = THREE.MathUtils.clamp(photo.height * 1.5 + 0.8, 2.0, 3.6);

      placed.push({
        ...photo,
        ...metrics,
        position: [posX, posY, posZ],
        rotation: [0, Math.PI, 0],
        floor: 0,
        inspectCam: [posX, 1.65, posZ - flyDist],
        inspectTarget: [posX, posY, posZ]
      });
    });
  } else if (zone === 'northUnder') {
    // North Wall beneath Mezzanine: Z = -7.0 (mesh at Z = -6.99), normal = [0, 0, 1], rotation = [0, 0, 0]
    // Eyeline center at Y = 1.6m
    const xPositions = {
      5: -6.0,
      9: -2.0,
      4: 2.0,
      3: 6.0
    };

    photosForZone.forEach((photo) => {
      const metrics = getFrameMetrics(photo);
      const posX = xPositions[photo.id] ?? 0;
      const posY = 1.6; // Shared 1.6m eyeline
      const posZ = -ROOM_DEPTH / 2 + 0.01; // -6.99m
      const flyDist = THREE.MathUtils.clamp(photo.height * 1.5 + 0.8, 2.0, 3.6);

      placed.push({
        ...photo,
        ...metrics,
        position: [posX, posY, posZ],
        rotation: [0, 0, 0],
        floor: 0,
        inspectCam: [posX, 1.65, posZ + flyDist],
        inspectTarget: [posX, posY, posZ]
      });
    });
  } else if (zone === 'upperNorthWest') {
    // Mezzanine Back Wall: Z = -7.0, rotation = [0, 0, 0]
    // Eyeline center at Y = 4.6m (3.0 + 1.6m)
    photosForZone.forEach((photo) => {
      const metrics = getFrameMetrics(photo);
      const posX = -8.6;
      const posY = MEZZANINE_HEIGHT + 1.6; // 4.6m
      const posZ = -ROOM_DEPTH / 2 + 0.01; // -6.99m
      const flyDist = THREE.MathUtils.clamp(photo.height * 1.5 + 0.8, 2.0, 3.6);

      placed.push({
        ...photo,
        ...metrics,
        position: [posX, posY, posZ],
        rotation: [0, 0, 0],
        floor: 1, // Upper floor
        inspectCam: [posX, 4.65, posZ + flyDist],
        inspectTarget: [posX, posY, posZ]
      });
    });
  } else if (zone === 'upperWestEnd') {
    // West end wall of Mezzanine: X = -10.5, normal = [1, 0, 0], rotation = [0, Math.PI / 2, 0]
    // Eyeline center at Y = 4.6m
    photosForZone.forEach((photo) => {
      const metrics = getFrameMetrics(photo);
      const posX = -ROOM_WIDTH / 2 + 0.01; // -10.49m
      const posY = MEZZANINE_HEIGHT + 1.6; // 4.6m
      const posZ = -4.75;
      const flyDist = THREE.MathUtils.clamp(photo.height * 1.5 + 0.8, 2.0, 3.6);

      placed.push({
        ...photo,
        ...metrics,
        position: [posX, posY, posZ],
        rotation: [0, Math.PI / 2, 0],
        floor: 1, // Upper floor
        inspectCam: [posX + flyDist, 4.65, posZ],
        inspectTarget: [posX, posY, posZ]
      });
    });
  }

  return placed;
}

/**
 * Individual Framed Art Photograph with Optional Typographic Plaque and Fake Light Pool
 */
export function FramedPhoto({
  photo,
  onSelect,
  isAiming = false,
  isHovered = false,
  onHover,
  onUnhover,
  isQualityReduced = false,
  shadowTexture,
  lightTexture,
  sharedMatMaterial,
  sharedFrameMaterial
}) {
  const { gl } = useThree();
  const localGroupRef = useRef();
  const photoMatRef = useRef();

  const [texture, setTexture] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [fadeProgress, setFadeProgress] = useState(0);

  const currentLift = useRef(0);
  const currentBright = useRef(1.0);

  // Lazy load texture after mount
  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();

    loader.load(
      photo.src,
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
        setTexture(tex);
        setIsLoaded(true);
      },
      undefined,
      (err) => {
        console.warn(`Failed to load texture for photo ${photo.id}:`, err);
      }
    );

    return () => {
      active = false;
      if (texture) texture.dispose();
    };
  }, [photo.src, gl, isQualityReduced]);

  useEffect(() => {
    return () => {
      if (texture) texture.dispose();
    };
  }, [texture]);

  // Frame animation: Hover/Aim lift (1.5 cm) + 6% brighten + 300ms texture fade-in
  useFrame((_, delta) => {
    if (isLoaded && fadeProgress < 1) {
      const nextFade = Math.min(1, fadeProgress + delta / 0.3);
      setFadeProgress(nextFade);
      if (photoMatRef.current) {
        photoMatRef.current.opacity = nextFade;
        if (nextFade >= 1) {
          photoMatRef.current.transparent = false;
        }
      }
    }

    const targetLift = isHovered || isAiming ? 0.015 : 0.0;
    currentLift.current = THREE.MathUtils.lerp(currentLift.current, targetLift, 0.18);
    if (localGroupRef.current) {
      localGroupRef.current.position.z = currentLift.current;
    }

    const targetBright = isHovered || isAiming ? 1.06 : 1.0;
    currentBright.current = THREE.MathUtils.lerp(currentBright.current, targetBright, 0.18);
    if (photoMatRef.current) {
      photoMatRef.current.color.setRGB(
        currentBright.current,
        currentBright.current,
        currentBright.current
      );
    }
  });

  const {
    picW,
    picH,
    matTotalW,
    matTotalH,
    totalW,
    totalH,
    frameRim,
    frameDepth
  } = photo;

  const hasCaptionOrYear = Boolean(photo.caption || photo.title || photo.year);

  return (
    <group position={photo.position} rotation={photo.rotation}>
      {/* 1. Fake Light Pool on Wall behind frame (Soft warm radial, additive blending, 18% opacity) */}
      {!isQualityReduced && lightTexture && (
        <mesh position={[0, 0, 0.001]}>
          <planeGeometry args={[totalW * 1.6, totalH * 1.6]} />
          <meshBasicMaterial
            map={lightTexture}
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* 2. Soft Contact Shadow Decal on Wall */}
      <mesh position={[0.01, -0.02, 0.002]}>
        <planeGeometry args={[totalW + 0.12, totalH + 0.12]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>

      {/* 3. Interactive Frame Assembly */}
      <group
        ref={localGroupRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(photo);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover?.(photo.id);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onUnhover?.();
        }}
      >
        {/* White Mat Backing: 1 cm off wall surface */}
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[matTotalW, matTotalH]} />
          <primitive object={sharedMatMaterial} attach="material" />
        </mesh>

        {/* Art Photograph Plane */}
        <mesh position={[0, 0, 0.012]}>
          <planeGeometry args={[picW, picH]} />
          {texture ? (
            <meshBasicMaterial
              ref={photoMatRef}
              map={texture}
              toneMapped={false}
              transparent
              opacity={fadeProgress}
            />
          ) : (
            <meshBasicMaterial color="#e2e8f0" />
          )}
        </mesh>

        {/* Slim Black Frame: 3.5cm wide, 3.5cm deep */}
        <mesh position={[0, matTotalH / 2 + frameRim / 2, frameDepth / 2 + 0.005]}>
          <boxGeometry args={[totalW, frameRim, frameDepth]} />
          <primitive object={sharedFrameMaterial} attach="material" />
        </mesh>
        <mesh position={[0, -matTotalH / 2 - frameRim / 2, frameDepth / 2 + 0.005]}>
          <boxGeometry args={[totalW, frameRim, frameDepth]} />
          <primitive object={sharedFrameMaterial} attach="material" />
        </mesh>
        <mesh position={[-matTotalW / 2 - frameRim / 2, 0, frameDepth / 2 + 0.005]}>
          <boxGeometry args={[frameRim, matTotalH, frameDepth]} />
          <primitive object={sharedFrameMaterial} attach="material" />
        </mesh>
        <mesh position={[matTotalW / 2 + frameRim / 2, 0, frameDepth / 2 + 0.005]}>
          <boxGeometry args={[frameRim, matTotalH, frameDepth]} />
          <primitive object={sharedFrameMaterial} attach="material" />
        </mesh>

        {/* 4. Museum Plaque Beneath Frame (White card, 1px light border, Title 8cm, Subtitle 5cm) */}
        {hasCaptionOrYear && (
          <group position={[0, -totalH / 2 - 0.16, 0.015]}>
            {/* White Card Body */}
            <mesh position={[0, 0, 0]}>
              <planeGeometry args={[Math.min(totalW, 0.72), 0.22]} />
              <meshStandardMaterial color="#ffffff" roughness={0.85} metalness={0.0} />
            </mesh>
            {/* Thin Light Border Frame */}
            <mesh position={[0, 0, -0.001]}>
              <planeGeometry args={[Math.min(totalW, 0.72) + 0.006, 0.226]} />
              <meshBasicMaterial color="#e5e7eb" />
            </mesh>
            {/* Title (8 cm tall) */}
            <Text
              position={[0, 0.04, 0.002]}
              fontSize={0.08}
              color="#111111"
              anchorX="center"
              anchorY="middle"
              maxWidth={Math.min(totalW, 0.72) - 0.06}
              textAlign="center"
            >
              {photo.title || photo.caption}
            </Text>
            {/* Year / Event (5 cm tall) */}
            {photo.year && (
              <Text
                position={[0, -0.045, 0.002]}
                fontSize={0.05}
                color="#4b5563"
                anchorX="center"
                anchorY="middle"
                maxWidth={Math.min(totalW, 0.72) - 0.06}
                textAlign="center"
              >
                {photo.year}
              </Text>
            )}
          </group>
        )}
      </group>
    </group>
  );
}

/**
 * Main Container for all 9 Framed Gallery Photos
 */
export default function FramedGalleryPhotos({
  photos = [],
  onSelectPhoto,
  aimedPhotoId = null,
  isQualityReduced = false
}) {
  const [hoveredPhotoId, setHoveredPhotoId] = useState(null);

  const placedPhotos = useMemo(() => {
    const zones = ['south', 'northUnder', 'upperNorthWest', 'upperWestEnd'];
    const allPlaced = [];

    zones.forEach((zone) => {
      const zonePhotos = photos.filter((p) => p.zone === zone);
      const placed = placeInZone(zone, zonePhotos);
      allPlaced.push(...placed);
    });

    return allPlaced;
  }, [photos]);

  const shadowTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 16, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.40)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.18)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }, []);

  const lightTexture = useMemo(() => createRadialLightTexture(), []);

  const sharedMatMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#fcfcfc', roughness: 0.85, metalness: 0.0 }),
    []
  );

  const sharedFrameMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.6, metalness: 0.1 }),
    []
  );

  useEffect(() => {
    return () => {
      if (shadowTexture) shadowTexture.dispose();
      if (lightTexture) lightTexture.dispose();
      if (sharedMatMaterial) sharedMatMaterial.dispose();
      if (sharedFrameMaterial) sharedFrameMaterial.dispose();
    };
  }, [shadowTexture, lightTexture, sharedMatMaterial, sharedFrameMaterial]);

  const handleHover = useCallback((id) => {
    setHoveredPhotoId(id);
    document.body.style.cursor = 'pointer';
  }, []);

  const handleUnhover = useCallback(() => {
    setHoveredPhotoId(null);
    document.body.style.cursor = 'auto';
  }, []);

  return (
    <group name="FramedGalleryPhotos">
      {placedPhotos.map((photo) => (
        <FramedPhoto
          key={photo.id}
          photo={photo}
          onSelect={onSelectPhoto}
          isAiming={aimedPhotoId === photo.id}
          isHovered={hoveredPhotoId === photo.id}
          onHover={handleHover}
          onUnhover={handleUnhover}
          isQualityReduced={isQualityReduced}
          shadowTexture={shadowTexture}
          lightTexture={lightTexture}
          sharedMatMaterial={sharedMatMaterial}
          sharedFrameMaterial={sharedFrameMaterial}
        />
      ))}
    </group>
  );
}
