import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTO_VISUAL_QR_DOT_RATIOS,
  DEFAULT_VISUAL_QR_SETTINGS,
  clampVisualQrSettings,
  clampVisualQrZoomPercent,
  generateVisualQrMatrix,
  getAlignmentPatternCenters,
  getQrVersionFromModuleCount,
  getVisualQrFilename,
  isModuleInsideSubjectEllipse,
  isStructuralQrModule,
  verifyVisualQrPipelineHeadless,
} from './visualQr';

describe('visualQr pipeline', () => {
  it('computes QR versions and ISO alignment pattern centers accurately', () => {
    assert.equal(getQrVersionFromModuleCount(21), 1);
    assert.deepEqual(getAlignmentPatternCenters(21), []);

    assert.equal(getQrVersionFromModuleCount(25), 2);
    assert.deepEqual(getAlignmentPatternCenters(25), [{ row: 18, col: 18 }]);

    // Version 7 (45x45) has tracks [6, 22, 38] -> 9 pairs minus 3 corner finders = 6 centers
    assert.equal(getQrVersionFromModuleCount(45), 7);
    assert.equal(getAlignmentPatternCenters(45).length, 6);
  });

  it('classifies finder+separator, timing, and alignment modules as structural', () => {
    const matrix = generateVisualQrMatrix('https://dearly-made.vercel.app/gift/sunday-letter');
    const n = matrix.moduleCount;

    // Top-left 7x7 finder + 1-module separator
    assert.equal(isStructuralQrModule(0, 0, n, matrix.alignmentCenters), true);
    assert.equal(isStructuralQrModule(7, 7, n, matrix.alignmentCenters), true);

    // Top-right & bottom-left finders + separators
    assert.equal(isStructuralQrModule(0, n - 1, n, matrix.alignmentCenters), true);
    assert.equal(isStructuralQrModule(7, n - 8, n, matrix.alignmentCenters), true);
    assert.equal(isStructuralQrModule(n - 1, 0, n, matrix.alignmentCenters), true);
    assert.equal(isStructuralQrModule(n - 8, 7, n, matrix.alignmentCenters), true);

    // Timing patterns (row 6 and col 6)
    assert.equal(isStructuralQrModule(6, 12, n, matrix.alignmentCenters), true);
    assert.equal(isStructuralQrModule(12, 6, n, matrix.alignmentCenters), true);

    // Every alignment 5x5 block
    assert.ok(matrix.alignmentCenters.length >= 1);
    const firstCenter = matrix.alignmentCenters[0];
    assert.equal(
      isStructuralQrModule(firstCenter.row - 2, firstCenter.col + 2, n, matrix.alignmentCenters),
      true
    );

    // Regular data cell away from structural blocks
    assert.equal(isStructuralQrModule(10, 10, n, matrix.alignmentCenters), false);
  });

  it('identifies modules inside vs outside the subject ellipse', () => {
    const ellipse = { enabled: true, cx: 0.5, cy: 0.5, rx: 0.2, ry: 0.2 };
    assert.equal(isModuleInsideSubjectEllipse(20, 20, 41, ellipse), true);
    assert.equal(isModuleInsideSubjectEllipse(2, 2, 41, ellipse), false);
    assert.equal(
      isModuleInsideSubjectEllipse(20, 20, 41, { ...ellipse, enabled: false }),
      false
    );
  });

  it('clamps visual QR slider settings within required bounds', () => {
    const clamped = clampVisualQrSettings({
      zoom: 9,
      posX: -500,
      posY: 500,
      brightness: 10,
      contrast: 300,
      opacity: 5,
      scanProtection: 0.9,
      ellipse: { enabled: true, cx: -1, cy: 2, rx: 0.01, ry: 0.99 },
    });

    assert.equal(clamped.zoom, 2.5);
    assert.equal(clamped.posX, -100);
    assert.equal(clamped.posY, 100);
    assert.equal(clamped.brightness, 50);
    assert.equal(clamped.contrast, 150);
    assert.equal(clamped.opacity, 20);
    assert.equal(clamped.scanProtection, 0.52);
    assert.equal(clamped.ellipse.rx, 0.08);
    assert.equal(clamped.ellipse.ry, 0.46);
  });

  it('renders a 900x900 3x3 center-dot visual QR over a photo pattern that jsQR decodes accurately', () => {
    const targetUrl = 'https://dearly-made.vercel.app/gift/demo-sunday-letter';
    const result = verifyVisualQrPipelineHeadless({
      url: targetUrl,
      settings: DEFAULT_VISUAL_QR_SETTINGS,
      size: 900,
      // Simulate a rich mid-tone photo gradient behind the 3x3 sub-grid
      backgroundLuminance: (x, y) => 90 + ((x + y) % 120),
    });

    assert.equal(result.scan.ok, true);
    assert.equal(result.scan.decodedText, targetUrl);
  });

  it('formats visual QR download filenames cleanly', () => {
    assert.equal(
      getVisualQrFilename('sunday-love-note'),
      'dearly-made-visual-qr-sunday-love-note.png'
    );
  });

  it('auto halftone dot ratio sequence starts at 0.36, bumps to 0.44, and decodes reliably via jsQR', () => {
    assert.equal(AUTO_VISUAL_QR_DOT_RATIOS[0], 0.36);
    assert.equal(AUTO_VISUAL_QR_DOT_RATIOS[1], 0.44);
    assert.equal(clampVisualQrZoomPercent(20), 50);
    assert.equal(clampVisualQrZoomPercent(100), 100);
    assert.equal(clampVisualQrZoomPercent(300), 200);

    const targetUrl = 'https://dearly-made.vercel.app/gift/auto-halftone-1';
    const result = verifyVisualQrPipelineHeadless({
      url: targetUrl,
      settings: {
        scanProtection: 0.36,
        ellipse: { enabled: false, cx: 0.5, cy: 0.5, rx: 0.2, ry: 0.2 },
      },
      size: 900,
      backgroundLuminance: (x, y) => 110 + ((x * 3 + y * 5) % 90),
    });
    assert.equal(result.scan.ok, true);
    assert.equal(result.scan.decodedText, targetUrl);
  });
});
