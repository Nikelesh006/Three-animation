import * as THREE from 'three';

/**
 * Generates an ultra-sharp 1536px canvas texture for an exhibit plaque beside MS Dhoni's portrait
 */
export function createPanelTexture(category) {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background - Museum crisp warm gallery surface
  const bgGrad = ctx.createLinearGradient(0, 0, 1536, 1280);
  bgGrad.addColorStop(0, '#ffffff');
  bgGrad.addColorStop(1, '#f8fafc');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1536, 1280);

  // Subtle interior framing border
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, 1440, 1184);

  // Category Color Accent Bar
  ctx.fillStyle = category.color || '#3b82f6';
  ctx.fillRect(96, 96, 20, 100);

  // Section Index & Tag
  ctx.fillStyle = '#64748b';
  ctx.font = '600 38px "JetBrains Mono", monospace';
  ctx.fillText('MS DHONI TRIBUTE // ' + category.id.toUpperCase(), 144, 142);

  // Category Title
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 96px "Manrope", sans-serif';
  ctx.fillText(category.title, 144, 258);

  // Short Subtitle / Description (two lines)
  ctx.fillStyle = '#475569';
  ctx.font = '500 40px "Manrope", sans-serif';
  const desc = category.description || '';
  if (desc.length <= 54) {
    ctx.fillText(desc, 144, 335);
  } else {
    const splitIndex = desc.lastIndexOf(' ', 52);
    const line1 = desc.slice(0, splitIndex > 0 ? splitIndex : 52);
    const line2 = desc.slice(splitIndex > 0 ? splitIndex + 1 : 52);
    ctx.fillText(line1, 144, 330);
    ctx.fillText(line2.slice(0, 56), 144, 385);
  }

  // Divider Line
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(144, 440);
  ctx.lineTo(1392, 440);
  ctx.stroke();

  // Milestone Badge Pills Grid
  const tags = category.tags || [];
  let startX = 144;
  let startY = 510;

  tags.forEach((tag) => {
    ctx.font = '700 42px "JetBrains Mono", monospace';
    const textWidth = ctx.measureText(tag).width;
    const pillWidth = textWidth + 84;
    const pillHeight = 108;

    // Check line wrapping
    if (startX + pillWidth > 1392) {
      startX = 144;
      startY += 140;
    }

    // Pill background
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(startX, startY, pillWidth, pillHeight, 24);
    ctx.fill();

    // Small colored indicator dot inside pill
    ctx.fillStyle = category.color || '#3b82f6';
    ctx.beginPath();
    ctx.arc(startX + 40, startY + pillHeight / 2, 12, 0, Math.PI * 2);
    ctx.fill();

    // Pill text
    ctx.fillStyle = '#ffffff';
    ctx.fillText(tag, startX + 72, startY + 70);

    startX += pillWidth + 32;
  });

  // Key Highlights preview line
  if (category.highlights && category.highlights[0]) {
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 40px "JetBrains Mono", monospace';
    ctx.fillText(`★ ${category.highlights[0].label}: ${category.highlights[0].value}`, 144, 980);
  }

  // Bottom action cue
  ctx.fillStyle = '#64748b';
  ctx.font = '600 36px "JetBrains Mono", monospace';
  ctx.fillText('✦ CLICK TO INSPECT TOURNAMENT ARCHIVE & STATS', 144, 1140);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  return texture;
}

/**
 * Generates an ultra-sharp 2048px canvas texture for trophy dedication plaques
 */
export function createTrophyPlaqueTexture(title = '2011 ICC WORLD CUP', subtitle = 'CHAMPIONS · TEAM INDIA') {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Dark metallic bronze plaque surface
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 1024, 512);

  // Polished gold border
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 984, 472);

  // Corner notches
  ctx.fillStyle = '#facc15';
  ctx.fillRect(20, 20, 32, 14);
  ctx.fillRect(20, 20, 14, 32);
  ctx.fillRect(972, 20, 32, 14);
  ctx.fillRect(990, 20, 14, 32);
  ctx.fillRect(20, 478, 32, 14);
  ctx.fillRect(20, 460, 14, 32);
  ctx.fillRect(972, 478, 32, 14);
  ctx.fillRect(990, 460, 14, 32);

  // Top sub-header
  ctx.fillStyle = '#a1a1aa';
  ctx.font = '600 36px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MS DHONI TROPHY CABINET', 512, 110);

  // Main Trophy Title
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 68px "Manrope", sans-serif';
  ctx.fillText(title, 512, 230);

  // Subtitle
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 38px monospace';
  ctx.fillText(subtitle, 512, 330);

  // Bottom note
  ctx.fillStyle = '#d4af37';
  ctx.font = '600 28px monospace';
  ctx.fillText('★ CAPTAIN: MAHENDRA SINGH DHONI ★', 512, 420);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
