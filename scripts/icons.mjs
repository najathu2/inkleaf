// Renders the app icons from public/favicon.svg at build time (keeps binary files out of the repo).
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';

const svg = readFileSync('public/favicon.svg');
const full = Buffer.from(svg.toString().replace('rx="16"', 'rx="0"'));
mkdirSync('public/icons', { recursive: true });
await sharp(svg, { density: 600 }).resize(192, 192).png().toFile('public/icons/icon-192.png');
await sharp(svg, { density: 600 }).resize(512, 512).png().toFile('public/icons/icon-512.png');
const inset = (size, file) => sharp(full, { density: 600 }).resize(Math.round(size * 0.8), Math.round(size * 0.8))
  .extend({ top: Math.round(size * 0.1), bottom: Math.round(size * 0.1), left: Math.round(size * 0.1), right: Math.round(size * 0.1), background: '#2F6B4F' })
  .resize(size, size).png().toFile(file);
await inset(512, 'public/icons/icon-maskable-512.png');
await inset(180, 'public/icons/apple-touch-icon.png');
