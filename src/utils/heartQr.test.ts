import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEART_QR_PALETTES,
  getHeartQrFilename,
  isInsideHeartShape,
  verifyHeartQrPipelineHeadless,
} from './heartQr';

test('Heart QR Code defines exactly 3 preset palettes: Velvet Rose, Blush Pink, Antique Gold', () => {
  assert.deepEqual(
    HEART_QR_PALETTES.map((p) => p.label),
    ['Velvet Rose', 'Blush Pink', 'Antique Gold']
  );
  assert.equal(
    getHeartQrFilename('Our Anniversary Gift!'),
    'dearly-made-heart-qr-our-anniversary-gift.png'
  );
});

test('Implicit heart geometry encloses center and upper lobes while excluding outer corners', () => {
  assert.equal(isInsideHeartShape(0, 0), true);
  assert.equal(isInsideHeartShape(0.55, 0.7), true);
  assert.equal(isInsideHeartShape(-0.55, 0.7), true);
  assert.equal(isInsideHeartShape(0, -0.95), true);
  assert.equal(isInsideHeartShape(1.2, 1.2), false);
  assert.equal(isInsideHeartShape(0.8, -0.8), false);
});

test('Heart QR Code decodes accurately with jsQR across all 3 palettes with decorative heart-edge modules', () => {
  const sampleUrl = 'https://dearly-made.vercel.app/gift/heart-keepsake-2026';

  for (const palette of HEART_QR_PALETTES) {
    const result = verifyHeartQrPipelineHeadless({
      url: sampleUrl,
      paletteId: palette.id,
      size: 600,
    });
    assert.equal(
      result.scan.ok,
      true,
      `Expected Heart QR (${palette.label}) to decode via jsQR, got: ${String(
        result.scan.decodedText
      )}`
    );
    assert.equal(result.scan.decodedText, sampleUrl);
    assert.ok(
      result.decorModuleCount > 120,
      `Expected rich decorative heart-edge modules for ${palette.label}, got ${result.decorModuleCount}`
    );
  }
});
