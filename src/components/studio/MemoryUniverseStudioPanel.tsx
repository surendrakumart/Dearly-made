import { Sparkles } from 'lucide-react';
import {
  NEBULA_PALETTES,
  normalizeMemoryUniverseConfig,
  type MemoryUniverseConfig,
  type NebulaPaletteId,
} from '../../utils/memoryUniverse';

interface MemoryUniverseStudioPanelProps {
  config?: MemoryUniverseConfig;
  photoCount: number;
  onChange: (
    updater:
      | Partial<MemoryUniverseConfig>
      | ((prev: MemoryUniverseConfig) => MemoryUniverseConfig)
  ) => void;
}

export function MemoryUniverseStudioPanel({
  config: rawConfig,
  photoCount,
  onChange,
}: MemoryUniverseStudioPanelProps) {
  const config = normalizeMemoryUniverseConfig(rawConfig);

  return (
    <div
      data-testid="memory-universe-studio-panel"
      className="mt-5 space-y-4 rounded-2xl border border-[#D8C39E] bg-[#FAF7F0] p-4 shadow-2xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#7D6644]" aria-hidden="true" />
          <div>
            <p className="font-serif text-lg font-semibold text-[#2C2627]">
              Memory Universe (3D Star Galaxy) Settings
            </p>
            <p className="text-xs text-[#6E625B]">
              Arranges your {photoCount} uploaded gift {photoCount === 1 ? 'photo' : 'photos'} and captions into an orbiting 3D star galaxy.
            </p>
          </div>
        </div>
      </div>

      {photoCount === 0 && (
        <div
          data-testid="memory-universe-no-photos-notice"
          className="rounded-xl border border-amber-700/25 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950"
        >
          Add at least 1 photo in Studio (Polaroids, Open When, Photo-Petal Bouquet, or Digicam Cover) to populate your 3D star galaxy.
        </div>
      )}

      {/* Two Stardust Names */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="universe-sender-name"
            className="block text-xs font-semibold text-[#5C534E]"
          >
            Sender Stardust Name
          </label>
          <input
            id="universe-sender-name"
            data-testid="universe-sender-name-input"
            type="text"
            maxLength={32}
            value={config.senderName}
            onChange={(e) => onChange({ senderName: e.target.value })}
            placeholder="Ananya"
            className="mt-1 min-h-[40px] w-full rounded-xl border border-[#D8C39E] bg-white px-3 py-1.5 text-sm text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="universe-recipient-name"
            className="block text-xs font-semibold text-[#5C534E]"
          >
            Recipient Stardust Name
          </label>
          <input
            id="universe-recipient-name"
            data-testid="universe-recipient-name-input"
            type="text"
            maxLength={32}
            value={config.recipientName}
            onChange={(e) => onChange({ recipientName: e.target.value })}
            placeholder="Arjun"
            className="mt-1 min-h-[40px] w-full rounded-xl border border-[#D8C39E] bg-white px-3 py-1.5 text-sm text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
          />
        </div>
      </div>

      {/* Opening Cosmic Teaser */}
      <div>
        <label
          htmlFor="universe-cosmic-teaser"
          className="block text-xs font-semibold text-[#5C534E]"
        >
          Opening Cosmic Teaser
        </label>
        <input
          id="universe-cosmic-teaser"
          data-testid="universe-teaser-input"
          type="text"
          maxLength={80}
          value={config.cosmicTeaser}
          onChange={(e) => onChange({ cosmicTeaser: e.target.value })}
          placeholder="someone rearranged the stars for you"
          className="mt-1 min-h-[40px] w-full rounded-xl border border-[#D8C39E] bg-white px-3 py-1.5 text-sm text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
        />
      </div>

      {/* 3 Nebula Accent Palettes */}
      <div>
        <p className="mb-2 text-xs font-semibold text-[#5C534E]">
          Nebula Accent Palette
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {NEBULA_PALETTES.map((palette) => {
            const active = config.paletteId === palette.id;
            return (
              <button
                key={palette.id}
                type="button"
                aria-pressed={active}
                data-testid={`nebula-palette-${palette.id}`}
                onClick={() =>
                  onChange({ paletteId: palette.id as NebulaPaletteId })
                }
                className={`flex flex-col items-start overflow-hidden rounded-xl border-2 text-left transition-all ${
                  active
                    ? 'border-[#2C3B31] bg-white shadow-xs'
                    : 'border-[#D8C39E]/75 bg-white/75 hover:border-[#2C3B31]/50'
                }`}
              >
                <div
                  className="h-8 w-full"
                  style={{ background: palette.swatchGradient }}
                />
                <div className="px-2.5 py-2">
                  <span className="block text-xs font-semibold text-[#2C2627]">
                    {palette.label}
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-[#6E625B]">
                    {palette.subtitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
