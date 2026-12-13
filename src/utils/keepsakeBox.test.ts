import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_KEEPSAKE_BOX_CONFIG,
  adjustHexLuminance,
  getBoxOpeningSteps,
  isHexColorDark,
  normalizeKeepsakeBoxConfig,
  sanitizeHexColor,
} from './keepsakeBox';

describe('keepsakeBox configuration & opening sequence', () => {
  it('returns default config when input is null or partial', () => {
    const normalized = normalizeKeepsakeBoxConfig(null);
    assert.deepEqual(normalized, DEFAULT_KEEPSAKE_BOX_CONFIG);

    const partial = normalizeKeepsakeBoxConfig({
      boxStyle: 'classic_linen',
      boxColor: '#cfa0a0',
      tieStyle: 'none',
    });
    assert.equal(partial.boxStyle, 'classic_linen');
    assert.equal(partial.boxColor, '#CFA0A0');
    assert.equal(partial.tieStyle, 'none');
    assert.equal(partial.tiePlacement, DEFAULT_KEEPSAKE_BOX_CONFIG.tiePlacement);
  });

  it('sanitizes invalid hex colors safely', () => {
    assert.equal(sanitizeHexColor('not-a-color', '#1F4E54'), '#1F4E54');
    assert.equal(sanitizeHexColor('#a1b2c3', '#1F4E54'), '#A1B2C3');
  });

  it('computes adaptive opening steps based on tieStyle and boxStyle', () => {
    assert.deepEqual(
      getBoxOpeningSteps({
        ...DEFAULT_KEEPSAKE_BOX_CONFIG,
        boxStyle: 'heirloom_clasp',
        tieStyle: 'silk_bow',
      }),
      ['untie', 'unlatch']
    );

    assert.deepEqual(
      getBoxOpeningSteps({
        ...DEFAULT_KEEPSAKE_BOX_CONFIG,
        boxStyle: 'heirloom_clasp',
        tieStyle: 'none',
      }),
      ['unlatch']
    );

    assert.deepEqual(
      getBoxOpeningSteps({
        ...DEFAULT_KEEPSAKE_BOX_CONFIG,
        boxStyle: 'classic_linen',
        tieStyle: 'velvet_bow',
      }),
      ['untie', 'lift']
    );

    assert.deepEqual(
      getBoxOpeningSteps({
        ...DEFAULT_KEEPSAKE_BOX_CONFIG,
        boxStyle: 'classic_linen',
        tieStyle: 'none',
      }),
      ['lift']
    );
  });

  it('detects dark vs light box colors and shades cleanly', () => {
    assert.equal(isHexColorDark('#1F4E54'), true);
    assert.equal(isHexColorDark('#1E2A44'), true);
    assert.equal(isHexColorDark('#EAE3D5'), false);
    assert.match(adjustHexLuminance('#1F4E54', 0.8), /^#[0-9a-f]{6}$/);
  });
});
