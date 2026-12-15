import {
  createBalloonsChapter,
  createBouquetChapter,
  createDrawingChapter,
  createFinaleChapter,
  createLetterChapter,
  createLoveNotesChapter,
  createMusicChapter,
  createPolaroidsChapter,
  createProjectFromScratch,
  createProjectFromTemplate,
  createScratchCardChapter,
  normalizeGiftProject,
  type ChapterType,
  type GiftChapter,
  type GiftProject,
} from './giftProject';
import { createDefaultOpenWhenData, normalizeOpenWhenData } from './openWhen';
import { findGiftTemplateById, type TemplateId } from './templates';
import { createEditableProjectFromDemo, findDemoGiftById } from './demoGifts';

export type DockCanvasTab =
  | 'letter'
  | 'bouquet'
  | 'polaroids'
  | 'music'
  | 'drawing'
  | 'balloons'
  | 'love_notes'
  | 'scratch_card'
  | 'finale';
export type SelectableStudioItemId = DockCanvasTab | 'wrap' | 'lock';
export type ComingSoonStudioItemId = never;
export type StudioItemId = SelectableStudioItemId;
export type StudioPreset = DockCanvasTab | 'wrap';

export interface StudioPickerItem {
  id: StudioItemId;
  title: string;
  dockLabel: string;
  description: string;
  selectable: boolean;
  isContent: boolean;
}

export const STUDIO_PICKER_ITEMS: StudioPickerItem[] = [
  {
    id: 'letter',
    title: 'Letter',
    dockLabel: 'Letter',
    description: 'Handcrafted note, ruled typewriter or Open When envelopes',
    selectable: true,
    isContent: true,
  },
  {
    id: 'bouquet',
    title: 'Bouquet',
    dockLabel: 'Bouquet',
    description: 'Blooming watercolor flowers',
    selectable: true,
    isContent: true,
  },
  {
    id: 'polaroids',
    title: 'Memory Polaroids',
    dockLabel: 'Polaroids',
    description: 'Photo keepsakes & handwritten captions',
    selectable: true,
    isContent: true,
  },
  {
    id: 'music',
    title: 'Music & Voice',
    dockLabel: 'Music',
    description: 'Voice note, audio upload & Spotify songs',
    selectable: true,
    isContent: true,
  },
  {
    id: 'drawing',
    title: 'Doodles & Sketches',
    dockLabel: 'Doodles',
    description: 'Hand-drawn art, notes & stamps',
    selectable: true,
    isContent: true,
  },
  {
    id: 'balloons',
    title: 'Pop Balloons',
    dockLabel: 'Balloons',
    description: 'Hidden message revealed one pop at a time',
    selectable: true,
    isContent: true,
  },
  {
    id: 'love_notes',
    title: 'Little Notes',
    dockLabel: 'Little Notes',
    description: '3D flip cards of things you love about them',
    selectable: true,
    isContent: true,
  },
  {
    id: 'scratch_card',
    title: 'Scratch Card',
    dockLabel: 'Scratch Card',
    description: 'Antique gold foil card hiding a secret note',
    selectable: true,
    isContent: true,
  },
  {
    id: 'finale',
    title: 'Finale Screen',
    dockLabel: 'Finale',
    description: 'Drifting petals/hearts & closing line',
    selectable: true,
    isContent: true,
  },
  {
    id: 'wrap',
    title: 'Opening Wrap',
    dockLabel: 'Wrap',
    description: 'Keepsake box, 3D book, mailer or wax seal',
    selectable: true,
    isContent: false,
  },
  {
    id: 'lock',
    title: 'Secret Lock',
    dockLabel: 'Lock',
    description: 'Heart passcode & hint',
    selectable: true,
    isContent: false,
  },
];

export const CONTENT_CANVAS_ORDER: DockCanvasTab[] = [
  'letter',
  'bouquet',
  'polaroids',
  'music',
  'drawing',
  'balloons',
  'love_notes',
  'scratch_card',
  'finale',
];

export const SELECTABLE_ITEM_ORDER: SelectableStudioItemId[] = [
  'letter',
  'bouquet',
  'polaroids',
  'music',
  'drawing',
  'balloons',
  'love_notes',
  'scratch_card',
  'finale',
  'wrap',
  'lock',
];

export const STUDIO_ITEMS_STORAGE_KEY = 'dearly_made_studio_items_v1';

export function isContentCanvasTab(id: SelectableStudioItemId): id is DockCanvasTab {
  return CONTENT_CANVAS_ORDER.includes(id as DockCanvasTab);
}

export function sortSelectedItems(
  items: SelectableStudioItemId[]
): SelectableStudioItemId[] {
  const unique = new Set(items);
  return SELECTABLE_ITEM_ORDER.filter((id) => unique.has(id));
}

export function firstAvailableCanvasTab(
  items: SelectableStudioItemId[]
): DockCanvasTab {
  for (const tab of CONTENT_CANVAS_ORDER) {
    if (items.includes(tab)) return tab;
  }
  return 'letter';
}

export function canOpenStudio(items: SelectableStudioItemId[]): boolean {
  return items.some((id) => isContentCanvasTab(id));
}

export function formatSelectedItemsLabel(items: SelectableStudioItemId[]): string {
  const ordered = sortSelectedItems(items);
  if (ordered.length === 0) return 'None yet';
  return ordered
    .map((id) => STUDIO_PICKER_ITEMS.find((item) => item.id === id)?.title ?? id)
    .join(', ');
}

export function isOpenWhenPresetParam(raw?: string | null): boolean {
  if (!raw) return false;
  const normalized = raw.trim().toLowerCase();
  return (
    normalized === 'open_when' ||
    normalized === 'openwhen' ||
    normalized === 'open-when' ||
    normalized === 'envelopes'
  );
}

export function parseStudioPreset(raw?: string | null): StudioPreset | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'doodles') {
    return 'drawing';
  }
  if (normalized === 'notes' || normalized === 'lovenotes') {
    return 'love_notes';
  }
  if (normalized === 'scratch' || normalized === 'scratchcard') {
    return 'scratch_card';
  }
  if (isOpenWhenPresetParam(normalized)) {
    return 'letter';
  }
  if (
    normalized === 'letter' ||
    normalized === 'bouquet' ||
    normalized === 'polaroids' ||
    normalized === 'music' ||
    normalized === 'drawing' ||
    normalized === 'balloons' ||
    normalized === 'love_notes' ||
    normalized === 'scratch_card' ||
    normalized === 'finale' ||
    normalized === 'wrap'
  ) {
    return normalized;
  }
  return null;
}

export type CreateStage = 'picker' | 'studio' | 'wrap_flow';

export function getContentDockTabs(items: SelectableStudioItemId[]): DockCanvasTab[] {
  return CONTENT_CANVAS_ORDER.filter((tab) => items.includes(tab));
}

export interface InitialStudioResolution {
  skipPicker: boolean;
  initialStage: CreateStage;
  items: SelectableStudioItemId[];
  initialCanvasTab: DockCanvasTab;
  initialPopover: SelectableStudioItemId | null;
  templateId: TemplateId | null;
  preset: StudioPreset | null;
  draftId: string | null;
  demoId: string | null;
}

export function resolveInitialStudioRoute(
  templateParam?: string | null,
  presetParam?: string | null,
  draftParam?: string | null,
  demoParam?: string | null
): InitialStudioResolution {
  if (draftParam && draftParam.trim()) {
    return {
      skipPicker: true,
      initialStage: 'studio',
      items: ['letter'],
      initialCanvasTab: 'letter',
      initialPopover: null,
      templateId: null,
      preset: null,
      draftId: draftParam.trim(),
      demoId: null,
    };
  }

  if (demoParam && findDemoGiftById(demoParam)) {
    const demo = findDemoGiftById(demoParam)!;
    const demoItems = deriveItemsFromProject(demo);
    return {
      skipPicker: true,
      initialStage: 'studio',
      items: demoItems,
      initialCanvasTab: firstAvailableCanvasTab(demoItems),
      initialPopover: null,
      templateId: null,
      preset: null,
      draftId: null,
      demoId: demo.id,
    };
  }

  const matchedTemplate = findGiftTemplateById(templateParam);
  if (matchedTemplate) {
    const isFloristTemplate = matchedTemplate.id === 'flowers-quick-florist';
    const items: SelectableStudioItemId[] = isFloristTemplate
      ? ['letter', 'bouquet', 'wrap']
      : ['letter', 'wrap'];
    return {
      skipPicker: true,
      initialStage: 'studio',
      items,
      initialCanvasTab: isFloristTemplate ? 'bouquet' : 'letter',
      initialPopover: null,
      templateId: matchedTemplate.id,
      preset: null,
      draftId: null,
      demoId: null,
    };
  }

  const preset = parseStudioPreset(presetParam);
  if (preset && preset !== 'wrap') {
    return {
      skipPicker: true,
      initialStage: 'studio',
      items: [preset],
      initialCanvasTab: preset,
      initialPopover: null,
      templateId: null,
      preset,
      draftId: null,
      demoId: null,
    };
  }
  if (preset === 'wrap') {
    return {
      skipPicker: true,
      initialStage: 'wrap_flow',
      items: ['letter', 'wrap'],
      initialCanvasTab: 'letter',
      initialPopover: null,
      templateId: null,
      preset,
      draftId: null,
      demoId: null,
    };
  }

  return {
    skipPicker: false,
    initialStage: 'picker',
    items: ['letter'],
    initialCanvasTab: 'letter',
    initialPopover: null,
    templateId: null,
    preset: null,
    draftId: null,
    demoId: null,
  };
}

function dockTabToChapterType(tab: DockCanvasTab): ChapterType {
  return tab === 'music' ? 'spotify_songs' : tab;
}

function createChapterForTab(tab: DockCanvasTab): GiftChapter {
  switch (tab) {
    case 'letter':
      return createLetterChapter();
    case 'bouquet':
      return createBouquetChapter();
    case 'polaroids':
      return createPolaroidsChapter();
    case 'music':
      return createMusicChapter();
    case 'drawing':
      return createDrawingChapter();
    case 'balloons':
      return createBalloonsChapter();
    case 'love_notes':
      return createLoveNotesChapter();
    case 'scratch_card':
      return createScratchCardChapter();
    case 'finale':
      return createFinaleChapter();
  }
}

/**
 * Migrates any legacy standalone `open_when` chapters into the project's
 * `letter` chapter (`letterMode: 'open_when'`, `openWhen: ...`) so Studio
 * shows Open When directly inside Letter settings without losing existing data.
 */
export function migrateLegacyOpenWhenChapters(project: GiftProject): GiftProject {
  const legacyOpenWhen = project.chapters.find((ch) => ch.type === 'open_when');
  if (!legacyOpenWhen || legacyOpenWhen.type !== 'open_when') {
    return project;
  }

  const normalizedOpenWhen = normalizeOpenWhenData(legacyOpenWhen.data);
  const hasLetter = project.chapters.some((ch) => ch.type === 'letter');

  const nextChapters: GiftChapter[] = [];
  for (const ch of project.chapters) {
    if (ch.type === 'open_when') {
      if (!hasLetter && !nextChapters.some((x) => x.type === 'letter')) {
        nextChapters.push(
          createLetterChapter({
            letterMode: 'open_when',
            openWhen: normalizedOpenWhen,
          })
        );
      }
      continue;
    }
    if (ch.type === 'letter') {
      nextChapters.push({
        ...ch,
        data: {
          ...ch.data,
          openWhen: ch.data.openWhen
            ? normalizeOpenWhenData(ch.data.openWhen)
            : normalizedOpenWhen,
        },
      });
      continue;
    }
    nextChapters.push(ch);
  }

  return normalizeGiftProject({
    ...project,
    chapters: nextChapters,
  });
}

/**
 * Synchronizes a GiftProject's chapters and lock state so it contains ONLY
 * the items the creator selected in the Picker or Studio '+' popover,
 * preserving existing custom chapter order across toggles while appending
 * newly selected items cleanly.
 */
export function applySelectedItemsToProject(
  project: GiftProject,
  rawItems: SelectableStudioItemId[]
): GiftProject {
  const items = sortSelectedItems(rawItems);
  const wantLock = items.includes('lock');
  const wantedTabs = CONTENT_CANVAS_ORDER.filter((tab) => items.includes(tab));
  const wantedTypes = new Set<ChapterType>(wantedTabs.map(dockTabToChapterType));

  // Keep already-present chapters in the creator's exact custom sequence
  const nextChapters: GiftChapter[] = project.chapters.filter((ch) =>
    wantedTypes.has(ch.type)
  );
  const presentTypes = new Set<ChapterType>(nextChapters.map((ch) => ch.type));

  // Append any newly selected chapters in natural story order
  for (const tab of wantedTabs) {
    const chType = dockTabToChapterType(tab);
    if (!presentTypes.has(chType)) {
      nextChapters.push(createChapterForTab(tab));
      presentTypes.add(chType);
    }
  }

  return normalizeGiftProject({
    ...project,
    chapters: nextChapters,
    lock: {
      ...project.lock,
      enabled: wantLock,
    },
    updatedAt: new Date().toISOString(),
  });
}

export function buildProjectForStudioEntry(
  resolution: InitialStudioResolution,
  savedDraft: GiftProject | null,
  rawPresetParam?: string | null
): GiftProject {
  if (resolution.demoId) {
    const cloned = createEditableProjectFromDemo(resolution.demoId);
    if (cloned) {
      return applySelectedItemsToProject(
        migrateLegacyOpenWhenChapters(cloned),
        resolution.items
      );
    }
  }

  if (resolution.templateId) {
    if (savedDraft && savedDraft.templateId === resolution.templateId) {
      return applySelectedItemsToProject(
        migrateLegacyOpenWhenChapters(savedDraft),
        resolution.items
      );
    }
    return applySelectedItemsToProject(
      createProjectFromTemplate(resolution.templateId),
      resolution.items
    );
  }

  if (resolution.preset) {
    const base = migrateLegacyOpenWhenChapters(
      savedDraft ?? createProjectFromScratch()
    );
    const applied = applySelectedItemsToProject(base, resolution.items);
    if (isOpenWhenPresetParam(rawPresetParam)) {
      return normalizeGiftProject({
        ...applied,
        chapters: applied.chapters.map((ch) =>
          ch.type === 'letter'
            ? {
                ...ch,
                data: {
                  ...ch.data,
                  letterMode: 'open_when',
                  openWhen: ch.data.openWhen
                    ? normalizeOpenWhenData(ch.data.openWhen)
                    : createDefaultOpenWhenData(),
                },
              }
            : ch
        ),
      });
    }
    return applied;
  }

  return savedDraft
    ? migrateLegacyOpenWhenChapters(savedDraft)
    : createProjectFromScratch();
}

export function toggleStudioItemInDock(
  currentItems: SelectableStudioItemId[],
  itemId: SelectableStudioItemId,
  activeCanvasTab: DockCanvasTab
): { items: SelectableStudioItemId[]; nextCanvasTab: DockCanvasTab } {
  const hasItem = currentItems.includes(itemId);

  if (hasItem) {
    const candidate = currentItems.filter((id) => id !== itemId);
    // Keep at least one content chapter active in Studio A
    if (!canOpenStudio(candidate)) {
      return { items: currentItems, nextCanvasTab: activeCanvasTab };
    }
    const nextCanvasTab: DockCanvasTab =
      itemId === activeCanvasTab
        ? firstAvailableCanvasTab(candidate)
        : activeCanvasTab;
    return { items: sortSelectedItems(candidate), nextCanvasTab };
  }

  const nextItems = sortSelectedItems([...currentItems, itemId]);
  const nextCanvasTab: DockCanvasTab = isContentCanvasTab(itemId)
    ? itemId
    : activeCanvasTab;
  return { items: nextItems, nextCanvasTab };
}

export function deriveItemsFromProject(project: GiftProject): SelectableStudioItemId[] {
  const items: SelectableStudioItemId[] = [];
  if (
    project.chapters.some(
      (ch) => ch.type === 'letter' || ch.type === 'open_when'
    )
  ) {
    items.push('letter');
  }
  if (project.chapters.some((ch) => ch.type === 'bouquet')) {
    items.push('bouquet');
  }
  if (project.chapters.some((ch) => ch.type === 'polaroids')) {
    items.push('polaroids');
  }
  if (project.chapters.some((ch) => ch.type === 'spotify_songs')) {
    items.push('music');
  }
  if (project.chapters.some((ch) => ch.type === 'drawing')) {
    items.push('drawing');
  }
  if (project.chapters.some((ch) => ch.type === 'balloons')) {
    items.push('balloons');
  }
  if (project.chapters.some((ch) => ch.type === 'love_notes')) {
    items.push('love_notes');
  }
  if (project.chapters.some((ch) => ch.type === 'scratch_card')) {
    items.push('scratch_card');
  }
  if (project.chapters.some((ch) => ch.type === 'finale')) {
    items.push('finale');
  }
  if (items.length === 0) {
    items.push('letter');
  }
  if (
    project.openingVariant !== 'gift_box_3tap' ||
    project.openingMode !== 'classic' ||
    project.mood !== 'sweet'
  ) {
    items.push('wrap');
  }
  if (project.lock.enabled) {
    items.push('lock');
  }
  return sortSelectedItems(items);
}

export function saveStudioItemsForProject(
  projectId: string,
  items: SelectableStudioItemId[],
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): void {
  if (!storage || !projectId) return;
  try {
    const raw = storage.getItem(STUDIO_ITEMS_STORAGE_KEY);
    const map: Record<string, SelectableStudioItemId[]> = raw
      ? (JSON.parse(raw) as Record<string, SelectableStudioItemId[]>)
      : {};
    map[projectId] = sortSelectedItems(items);
    storage.setItem(STUDIO_ITEMS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadStudioItemsForProject(
  projectId: string,
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): SelectableStudioItemId[] | null {
  if (!storage || !projectId) return null;
  try {
    const raw = storage.getItem(STUDIO_ITEMS_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, unknown>;
    const entry = map[projectId];
    if (!Array.isArray(entry)) return null;
    const valid = entry.filter((id): id is SelectableStudioItemId =>
      SELECTABLE_ITEM_ORDER.includes(id as SelectableStudioItemId)
    );
    return canOpenStudio(valid) ? sortSelectedItems(valid) : null;
  } catch {
    return null;
  }
}
