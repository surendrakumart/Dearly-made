import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

test('manifest.webmanifest defines standalone metadata and required PNG icons', () => {
  const raw = fs.readFileSync(
    path.join(ROOT_DIR, 'public/manifest.webmanifest'),
    'utf8'
  );
  const manifest = JSON.parse(raw) as {
    id?: string;
    name?: string;
    short_name?: string;
    display?: string;
    icons?: Array<{ src?: string; sizes?: string; purpose?: string; type?: string }>;
  };

  assert.equal(manifest.id, '/');
  assert.equal(manifest.short_name, 'Dearly Made');
  assert.equal(manifest.display, 'standalone');
  const icons = manifest.icons ?? [];
  assert.ok(icons.some((i) => i.src === '/pwa-192x192.png' && i.sizes === '192x192'));
  assert.ok(icons.some((i) => i.src === '/pwa-512x512.png' && i.sizes === '512x512'));
  assert.ok(
    icons.some(
      (i) => i.src === '/pwa-maskable-512x512.png' && i.purpose === 'maskable'
    )
  );
});

test('vercel.json excludes /api/*, PWA icons, manifest, and sw.js from SPA fallback rewrites', () => {
  const raw = fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'), 'utf8');
  const config = JSON.parse(raw) as {
    rewrites?: Array<{ source?: string; destination?: string }>;
    headers?: Array<{
      source?: string;
      headers?: Array<{ key?: string; value?: string }>;
    }>;
  };

  const spaRewrite = config.rewrites?.[0]?.source ?? '';
  assert.match(spaRewrite, /api\//);
  assert.match(spaRewrite, /manifest\\\.webmanifest/);
  assert.match(spaRewrite, /sw\\\.js/);
  assert.match(spaRewrite, /pwa-\.\*\\\.png/);
  assert.match(spaRewrite, /apple-touch-icon\\\.png/);

  const swHeader = (config.headers ?? []).find((h) => h.source === '/sw.js');
  assert.ok(swHeader, 'Expected explicit Cache-Control header rule for /sw.js');
  assert.match(
    swHeader.headers?.[0]?.value ?? '',
    /no-cache/i
  );
});

test('public/sw.js strictly bypasses /api/*, cross-origin URLs, HTML navigations, and payment/draft queries', () => {
  const swSource = fs.readFileSync(path.join(ROOT_DIR, 'public/sw.js'), 'utf8');

  assert.match(swSource, /url\.pathname\.startsWith\('\/api\/'\)/);
  assert.match(swSource, /url\.origin !== self\.location\.origin/);
  assert.match(swSource, /request\.mode === 'navigate'/);
  assert.match(swSource, /request\.method !== 'GET'/);
  assert.match(swSource, /'payment'/);
  assert.match(swSource, /'order'/);
  assert.match(swSource, /'draft'/);
  assert.match(swSource, /'checkout'/);
});
