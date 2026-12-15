import type { DeleteGiftResult, UnifiedGiftRecord } from '../lib/giftStorage';
import {
  isGiftExpired,
  isGiftFinalised,
  partitionChaptersWithUniverse,
  resolveInitialOpeningStage,
  resolvePasscodeLength,
  type GiftProject,
  type PasscodeLength,
} from './giftProject';

export type PasscodeCheckStatus = 'idle' | 'wrong' | 'unlocking';

export interface PasscodeCheckResult {
  unlocked: boolean;
  status: PasscodeCheckStatus;
  normalizedCandidate: string;
  targetLength: PasscodeLength;
}

/**
 * Pure passcode verification helper used by PasscodeGate and unit tests.
 * Keeps wrong or incomplete passcodes locked and unlocks only on exact digit match.
 */
export function verifyGiftPasscode(
  candidate: string,
  expectedCode: string,
  fallbackLength: PasscodeLength = 4
): PasscodeCheckResult {
  const normalizedExpected = expectedCode.replace(/\D/g, '');
  const normalizedCandidate = candidate.replace(/\D/g, '');
  const targetLength: PasscodeLength =
    normalizedExpected.length === 4 || normalizedExpected.length === 6
      ? (normalizedExpected.length as PasscodeLength)
      : fallbackLength;

  if (!normalizedExpected || normalizedCandidate.length < targetLength) {
    return {
      unlocked: false,
      status: 'idle',
      normalizedCandidate,
      targetLength,
    };
  }

  if (normalizedCandidate === normalizedExpected) {
    return {
      unlocked: true,
      status: 'unlocking',
      normalizedCandidate,
      targetLength,
    };
  }

  return {
    unlocked: false,
    status: 'wrong',
    normalizedCandidate,
    targetLength,
  };
}

/**
 * Unpublished local/draft gifts and expired gifts may NEVER expose a live share link.
 */
export function canExposeShareLink(
  project?: Pick<GiftProject, 'id' | 'status' | 'expiresAt'> | null,
  nowMs: number = Date.now()
): boolean {
  if (!project) return false;
  if (!project.id || !project.id.trim()) return false;
  if (!isGiftFinalised(project)) return false;
  if (isGiftExpired(project, nowMs)) return false;
  return true;
}

export function resolveShareableGiftUrl(
  project?: Pick<GiftProject, 'id' | 'status' | 'expiresAt'> | null,
  origin: string = 'https://dearly-made.vercel.app',
  nowMs: number = Date.now()
): string | null {
  if (!canExposeShareLink(project, nowMs) || !project) {
    return null;
  }
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/gift/${encodeURIComponent(project.id.trim())}`;
}

/**
 * Finalised gifts are strictly read-only in Studio and must be duplicated to edit.
 */
export function canEditGiftInStudio(
  project?: Pick<GiftProject, 'status'> | null
): boolean {
  if (!project) return false;
  return !isGiftFinalised(project);
}

export type GiftPageViewState = 'loading' | 'expired' | 'experience' | 'not_found';

/**
 * Resolves which screen `/gift/:slug` must render.
 * Expired gifts always route to the Expired Gift screen instead of unwrapping.
 */
export function resolveGiftPageViewState(params: {
  loading: boolean;
  project: GiftProject | null;
  isExpired: boolean;
  nowMs?: number;
}): GiftPageViewState {
  if (params.loading) return 'loading';
  if (!params.project) return 'not_found';
  if (params.isExpired || isGiftExpired(params.project, params.nowMs)) {
    return 'expired';
  }
  return 'experience';
}

/**
 * Applies the result of a Dashboard delete call without optimistically dropping
 * cards when Supabase returns an error.
 */
export function applyDashboardDeleteResult(
  records: UnifiedGiftRecord[],
  slug: string,
  result: DeleteGiftResult
): { records: UnifiedGiftRecord[]; errorMessage: string | null } {
  if (!result.ok) {
    return {
      records,
      errorMessage:
        result.errorMessage ||
        'Could not delete this keepsake right now. Please try again.',
    };
  }
  return {
    records: records.filter((item) => item.slug !== slug),
    errorMessage: null,
  };
}

export type RecipientUnwrapStep =
  | 'yesno'
  | 'locked'
  | 'curtain_opening'
  | 'chapters'
  | 'universe'
  | 'finale';

/**
 * Builds the mandatory recipient progression order for a keepsake:
 * Popup -> Lock -> Curtain Intro / Opening -> Keepsake Chapters -> Locked Final Memory Universe -> Finale.
 */
export function buildMandatoryUnwrapSequence(
  project: GiftProject
): RecipientUnwrapStep[] {
  const sanitizedCode = project.lock.code.replace(/\D/g, '');
  const hasPreOpenPasscode = Boolean(
    project.lock.enabled &&
      sanitizedCode.length > 0 &&
      project.lock.placement !== 'mid_gift'
  );
  const hasPopup = Boolean(project.yesNoGate?.enabled);
  const initialGate = resolveInitialOpeningStage({
    hasPopup,
    hasPasscode: hasPreOpenPasscode,
  });

  const steps: RecipientUnwrapStep[] = [];
  if (initialGate === 'yesno') {
    steps.push('yesno');
    if (hasPreOpenPasscode) {
      steps.push('locked');
    }
  } else if (initialGate === 'locked') {
    steps.push('locked');
  }

  steps.push('curtain_opening');

  const { regularChapters, finaleChapters, universeChapter } =
    partitionChaptersWithUniverse(project.chapters);
  const hasFinale =
    finaleChapters.length > 0 || Boolean(project.ending?.enabled);

  if (regularChapters.length > 0) {
    steps.push('chapters');
  }
  if (universeChapter) {
    steps.push('universe');
  }
  if (hasFinale) {
    steps.push('finale');
  }

  return steps;
}

/**
 * Enforces strictly sequential progression through the recipient unwrapping flow
 * so recipients cannot skip past Popup, Passcode Lock, Curtain Intro, Chapters,
 * or Memory Universe directly to the Finale.
 */
export function canAdvanceUnwrapStep(
  sequence: RecipientUnwrapStep[],
  currentStep: RecipientUnwrapStep,
  targetStep: RecipientUnwrapStep
): boolean {
  const currentIndex = sequence.indexOf(currentStep);
  const targetIndex = sequence.indexOf(targetStep);
  if (currentIndex === -1 || targetIndex === -1) return false;
  return targetIndex === currentIndex + 1;
}

export function getExpectedPasscodeLength(project: GiftProject): PasscodeLength {
  return resolvePasscodeLength(project.lock);
}
