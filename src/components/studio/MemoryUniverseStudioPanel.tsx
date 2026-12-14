import { Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  NEBULA_PALETTES,
  addMilestonePlanet,
  normalizeMemoryUniverseConfig,
  removeMilestonePlanet,
  updateMilestonePlanet,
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
              Combines your {photoCount} gift {photoCount === 1 ? 'photo' : 'photos'} and{' '}
              {config.milestones.length} milestone{' '}
              {config.milestones.length === 1 ? 'planet' : 'planets'} into a 3D orbiting galaxy.
            </p>
          </div>
        </div>
      </div>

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

      {/* Dated Milestone Story Planets */}
      <div className="border-t border-[#D8C39E]/60 pt-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#2C2627]">
              Dated Milestone Story Planets ({config.milestones.length}/12)
            </p>
            <p className="text-[11px] text-[#6E625B]">
              Each milestone floats in the spiral galaxy with its glowing date label.
            </p>
          </div>
          <button
            type="button"
            data-testid="add-milestone-planet-btn"
            disabled={config.milestones.length >= 12}
            onClick={() =>
              onChange((prev) =>
                addMilestonePlanet(prev, {
                  date: 'New Memory',
                  title: 'A Moment in Our Sky',
                  story: '',
                })
              )
            }
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#2C3B31] bg-[#2C3B31] px-3 py-1 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#1E2A22] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Milestone</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {config.milestones.map((ms, idx) => (
            <div
              key={ms.id}
              data-testid={`milestone-editor-${idx}`}
              className="rounded-xl border border-[#D8C39E]/75 bg-white p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label={`Milestone ${idx + 1} date`}
                  value={ms.date}
                  onChange={(e) =>
                    onChange((prev) =>
                      updateMilestonePlanet(prev, ms.id, { date: e.target.value })
                    )
                  }
                  placeholder="June 2019"
                  className="w-32 rounded-lg border border-[#D8C39E]/80 bg-[#FAF7F0]/60 px-2.5 py-1 text-xs font-semibold text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
                />
                <input
                  type="text"
                  aria-label={`Milestone ${idx + 1} title`}
                  value={ms.title}
                  onChange={(e) =>
                    onChange((prev) =>
                      updateMilestonePlanet(prev, ms.id, { title: e.target.value })
                    )
                  }
                  placeholder="Milestone title"
                  className="min-w-[160px] flex-1 rounded-lg border border-[#D8C39E]/80 bg-[#FAF7F0]/60 px-2.5 py-1 text-xs font-semibold text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={`Remove milestone ${idx + 1}`}
                  onClick={() =>
                    onChange((prev) => removeMilestonePlanet(prev, ms.id))
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7B6E66] hover:bg-[#F5E3E6] hover:text-[#A63A50]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <textarea
                rows={2}
                aria-label={`Milestone ${idx + 1} story`}
                value={ms.story}
                onChange={(e) =>
                  onChange((prev) =>
                    updateMilestonePlanet(prev, ms.id, { story: e.target.value })
                  )
                }
                placeholder="Write the memory story for this star..."
                className="mt-2 w-full rounded-lg border border-[#D8C39E]/75 bg-[#FAF7F0]/40 px-2.5 py-1.5 text-xs text-[#2C2627] focus:border-[#2C3B31] focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
