/**
 * Generate extension icons as PNG files using Canvas.
 * Run: node scripts/generate-icons.js
 * Requires no external dependencies - generates simple but recognizable icons.
 */

const fs = require('fs');
const path = require('path');

// Since we can't use canvas in a vanilla Node.js setup without native deps,
// we'll generate simple SVGs and provide them as the icons.
// Chrome extensions actually support SVG icons in many contexts,
// but for maximum compatibility we'll create a minimal PNG using a data approach.

const iconsDir = path.join(__dirname, '..', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate SVG icon
function generateSvg(size) {
  const padding = Math.round(size * 0.1);
  const shieldW = size - padding * 2;
  const shieldH = size - padding * 2;
  const cx = size / 2;
  const cy = size / 2;
  const r = shieldW * 0.38;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6366f1"/>
      <stop offset="100%" style="stop-color:#4f46e5"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.2)}" fill="url(#bg)"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="white" stroke-width="${Math.max(1.5, size * 0.06)}" opacity="0.9"/>
  <text x="${cx}" y="${cy + size * 0.08}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="${Math.round(size * 0.38)}px" fill="white">A</text>
  <circle cx="${cx + r * 0.7}" cy="${cy - r * 0.7}" r="${Math.max(2, size * 0.09)}" fill="#22c55e"/>
</svg>`;
}

// Write SVG files
const sizes = [16, 48, 128];
sizes.forEach(size => {
  const svg = generateSvg(size);
  const svgPath = path.join(iconsDir, `icon${size}.svg`);
  fs.writeFileSync(svgPath, svg);
  console.log(`✓ Generated ${svgPath}`);
});

// For Chrome extension, we need PNG. Create a simple HTML converter instruction.
console.log('\nNote: Chrome extensions require PNG icons.');
console.log('SVG files generated. Converting to PNG...');

// Generate minimal valid PNG files using pure JavaScript
// This creates simple colored squares as fallback PNGs
function createMinimalPng(size) {
  // We'll create the PNG using an approach that builds the binary format
  // For simplicity, generate a solid-color PNG

  const { createPngBuffer } = require('./png-encoder');
  return createPngBuffer(size);
}

// Since we can't easily create complex PNGs without deps,
// let's use the SVG as a data URI approach won't work for manifest icons.
// Instead, we provide pre-built minimal PNG data.

// Create a helper that generates base64 PNGs
function writeSimplePng(filepath, size) {
  // Minimal 1-color PNG generator
  const width = size;
  const height = size;

  // IHDR chunk
  function crc32(buf) {
    let crc = -1;
    for (let i = 0; i < buf.length; i++) {
      crc = (crc >>> 8) ^ crc32Table[(crc ^ buf[i]) & 0xFF];
    }
    return (crc ^ -1) >>> 0;
  }

  // CRC32 lookup table
  const crc32Table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crc32Table[i] = c;
  }

  function createChunk(type, data) {
    const typeBytes = Buffer.from(type, 'ascii');
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const combined = Buffer.concat([typeBytes, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(combined));
    return Buffer.concat([length, combined, crc]);
  }

  // Create IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type (RGB)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Create IDAT (image data) - purple square with rounded-corner feel
  const rawData = [];
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = width * 0.38;

  for (let y = 0; y < height; y++) {
    rawData.push(0); // filter byte: none
    for (let x = 0; x < width; x++) {
      // Background gradient (indigo)
      const gradientT = (x + y) / (width + height);
      const bgR = Math.round(99 + (79 - 99) * gradientT);
      const bgG = Math.round(102 + (70 - 102) * gradientT);
      const bgB = Math.round(241 + (229 - 241) * gradientT);

      // Check if in rounded rect
      const cornerRadius = width * 0.2;
      let inRect = true;

      // Top-left corner
      if (x < cornerRadius && y < cornerRadius) {
        const dx = cornerRadius - x;
        const dy = cornerRadius - y;
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inRect = false;
      }
      // Top-right corner
      if (x > width - cornerRadius && y < cornerRadius) {
        const dx = x - (width - cornerRadius);
        const dy = cornerRadius - y;
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inRect = false;
      }
      // Bottom-left corner
      if (x < cornerRadius && y > height - cornerRadius) {
        const dx = cornerRadius - x;
        const dy = y - (height - cornerRadius);
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inRect = false;
      }
      // Bottom-right corner
      if (x > width - cornerRadius && y > height - cornerRadius) {
        const dx = x - (width - cornerRadius);
        const dy = y - (height - cornerRadius);
        if (dx * dx + dy * dy > cornerRadius * cornerRadius) inRect = false;
      }

      if (!inRect) {
        rawData.push(248, 250, 252); // Near-white background
        continue;
      }

      // Circle outline
      const dx = x - centerX;
      const dy = y - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const ringWidth = Math.max(1.5, width * 0.04);

      if (Math.abs(dist - radius) < ringWidth) {
        rawData.push(255, 255, 255); // White ring
        continue;
      }

      // Letter "A" - simplified
      const letterSize = width * 0.36;
      const letterTop = centerY - letterSize * 0.45;
      const letterBottom = centerY + letterSize * 0.55;
      const letterLeft = centerX - letterSize * 0.4;
      const letterRight = centerX + letterSize * 0.4;
      const strokeW = Math.max(1, width * 0.07);

      // A shape: two diagonals + horizontal bar
      const inLetter = (() => {
        const ly = (y - letterTop) / (letterBottom - letterTop);
        if (ly < 0 || ly > 1) return false;

        const mid = centerX;
        const halfWidth = (letterRight - letterLeft) / 2;
        const currentHalfW = halfWidth * ly;

        // Left stroke
        const leftEdge = mid - currentHalfW;
        if (Math.abs(x - leftEdge) < strokeW) return true;

        // Right stroke
        const rightEdge = mid + currentHalfW;
        if (Math.abs(x - rightEdge) < strokeW) return true;

        // Cross bar
        if (Math.abs(ly - 0.6) < 0.08) {
          if (x > leftEdge && x < rightEdge) return true;
        }

        return false;
      })();

      if (inLetter) {
        rawData.push(255, 255, 255); // White letter
        continue;
      }

      // Green dot (top-right of circle)
      const dotX = centerX + radius * 0.7;
      const dotY = centerY - radius * 0.7;
      const dotR = Math.max(2, width * 0.08);
      const dotDist = Math.sqrt((x - dotX) ** 2 + (y - dotY) ** 2);
      if (dotDist < dotR) {
        rawData.push(34, 197, 94); // Green
        continue;
      }

      rawData.push(bgR, bgG, bgB);
    }
  }

  // Compress with zlib (deflate)
  const zlib = require('zlib');
  const compressed = zlib.deflateSync(Buffer.from(rawData));

  const idatChunk = createChunk('IDAT', compressed);
  const ihdrChunk = createChunk('IHDR', ihdr);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const png = Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
  fs.writeFileSync(filepath, png);
  console.log(`✓ Generated PNG: ${filepath} (${size}x${size})`);
}

sizes.forEach(size => {
  writeSimplePng(path.join(iconsDir, `icon${size}.png`), size);
});

console.log('\n✓ All icons generated successfully!');
