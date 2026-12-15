#!/usr/bin/env node
/**
 * Converts the 8 large florist wrap PNGs in `wraps/` (and `public/wraps/` if present)
 * into transparent WebP files targeting < 350 KB each while keeping the original PNGs
 * intact as safe fallbacks for `<picture>` elements.
 *
 * Usage:
 *   npm install -D sharp   # once if not already installed
 *   node scripts/convert-wraps-to-webp.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const MAX_TARGET_BYTES = 350 * 1024;
const TARGET_DIRS = ['wraps', path.join('public', 'wraps')];
const QUALITY_STEPS = [82, 76, 70, 64, 58];

async function loadSharp() {
  try {
    const mod = await import('sharp');
    return mod.default ?? mod;
  } catch {
    console.error(
      'Missing dependency "sharp". Install it first with:\n  npm install -D sharp\nThen re-run:\n  node scripts/convert-wraps-to-webp.mjs'
    );
    process.exit(1);
  }
}

async function dirExists(dirPath) {
  try {
    const stat = await fs.stat(dirPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

async function convertPngToTargetWebp(sharp, inputPath, outputPath) {
  const sourceStat = await fs.stat(inputPath);
  let bestBuffer = null;
  let usedQuality = QUALITY_STEPS[0];

  for (const quality of QUALITY_STEPS) {
    const buffer = await sharp(inputPath)
      .resize({ width: 1200, withoutEnlargement: true })
      .webp({
        quality,
        alphaQuality: 90,
        effort: 6,
        smartSubsample: true,
      })
      .toBuffer();

    bestBuffer = buffer;
    usedQuality = quality;
    if (buffer.byteLength <= MAX_TARGET_BYTES) {
      break;
    }
  }

  await fs.writeFile(outputPath, bestBuffer);
  return {
    beforeKb: (sourceStat.size / 1024).toFixed(1),
    afterKb: (bestBuffer.byteLength / 1024).toFixed(1),
    quality: usedQuality,
    underBudget: bestBuffer.byteLength <= MAX_TARGET_BYTES,
  };
}

async function main() {
  const sharp = await loadSharp();
  const cwd = process.cwd();
  let convertedCount = 0;

  for (const relDir of TARGET_DIRS) {
    const absDir = path.join(cwd, relDir);
    if (!(await dirExists(absDir))) continue;

    const entries = await fs.readdir(absDir);
    const pngFiles = entries.filter((name) => name.toLowerCase().endsWith('.png')).sort();

    for (const filename of pngFiles) {
      const inputPath = path.join(absDir, filename);
      const outputName = filename.replace(/\.png$/i, '.webp');
      const outputPath = path.join(absDir, outputName);

      const stats = await convertPngToTargetWebp(sharp, inputPath, outputPath);
      convertedCount += 1;
      const badge = stats.underBudget ? 'OK' : 'OVER_350KB';
      console.log(
        `[${badge}] ${relDir}/${filename} (${stats.beforeKb} KB) -> ${outputName} (${stats.afterKb} KB, q=${stats.quality})`
      );
    }
  }

  if (convertedCount === 0) {
    console.log('No wrap PNG files found in wraps/ or public/wraps/.');
  } else {
    console.log(`\nConverted ${convertedCount} wrap PNG files to transparent WebP.`);
  }
}

main().catch((err) => {
  console.error('Wrap WebP conversion failed:', err);
  process.exit(1);
});
