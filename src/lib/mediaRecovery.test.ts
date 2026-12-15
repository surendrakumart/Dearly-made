import test from 'node:test';
import assert from 'node:assert/strict';
import {
  retryAllFailedMediaUploads,
  retrySingleFailedMediaUpload,
  syncLocalMediaToCloudinaryDetailed,
} from './mediaRecovery';
import { createProjectFromScratch } from '../utils/giftProject';
import { createDefaultPolaroidsData } from '../utils/chaptersMedia';

const SAMPLE_DATA_URL_1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
const SAMPLE_DATA_URL_2 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function createProjectWithTwoLocalPolaroids() {
  const base = createProjectFromScratch();
  const pol = createDefaultPolaroidsData();
  pol.photos = [
    {
      id: 'photo-1',
      imageUrl: SAMPLE_DATA_URL_1,
      caption: 'Beach sunset',
      date: '2026-07-12',
      tiltDeg: -2,
      washiTone: 'rose',
      uploadMode: 'local',
      frameStyle: 'classic_polaroid',
      crop: { posX: 50, posY: 50, scale: 1 },
    },
    {
      id: 'photo-2',
      imageUrl: SAMPLE_DATA_URL_2,
      caption: 'Coffee walk',
      date: '2026-07-13',
      tiltDeg: 3,
      washiTone: 'sage',
      uploadMode: 'local',
      frameStyle: 'classic_polaroid',
      crop: { posX: 50, posY: 50, scale: 1 },
    },
  ];
  return {
    ...base,
    chapters: [
      ...base.chapters,
      {
        id: 'ch-polaroids-1',
        type: 'polaroids' as const,
        data: pol,
      },
    ],
  };
}

test('syncLocalMediaToCloudinaryDetailed preserves local preview on upload failure and marks failed status', async () => {
  const project = createProjectWithTwoLocalPolaroids();
  let calls = 0;

  const result = await syncLocalMediaToCloudinaryDetailed(project, {
    cloudinaryConfigured: true,
    uploadDataUrl: async (_dataUrl, fileName) => {
      calls += 1;
      if (calls === 1) {
        return {
          url: 'https://res.cloudinary.com/demo/image/upload/v1/dearly-made/p1.png',
          publicId: 'dearly-made/p1',
          mode: 'cloudinary',
          isLocalFallback: false,
          sizeKb: 12,
          mimeType: 'image/png',
        };
      }
      return {
        url: SAMPLE_DATA_URL_2,
        mode: 'local',
        isLocalFallback: true,
        sizeKb: 12,
        mimeType: 'image/png',
        errorMessage: `Upload timed out for ${fileName}`,
      };
    },
  });

  assert.equal(result.uploadedCount, 1);
  assert.equal(result.failedItems.length, 1);
  assert.equal(result.failedItems[0].previewUrl, SAMPLE_DATA_URL_2);
  assert.match(result.failedItems[0].errorMessage, /Upload timed out/);

  const polChapter = result.project.chapters.find((c) => c.type === 'polaroids');
  assert.ok(polChapter && polChapter.type === 'polaroids');
  assert.equal(polChapter.data.photos.length, 2); // Never silently drops the failed photo
  assert.equal(
    polChapter.data.photos[0].imageUrl,
    'https://res.cloudinary.com/demo/image/upload/v1/dearly-made/p1.png'
  );
  assert.equal(polChapter.data.photos[1].imageUrl, SAMPLE_DATA_URL_2);
  assert.equal(polChapter.data.photos[1].uploadStatus, 'failed');
  assert.deepEqual(result.project.mediaPublicIds, ['dearly-made/p1']);
});

test('retrySingleFailedMediaUpload and retryAllFailedMediaUploads recover failed photos and track public_id', async () => {
  const project = createProjectWithTwoLocalPolaroids();

  // First pass fails both
  const firstPass = await syncLocalMediaToCloudinaryDetailed(project, {
    cloudinaryConfigured: true,
    uploadDataUrl: async (dataUrl) => ({
      url: dataUrl,
      mode: 'local',
      isLocalFallback: true,
      sizeKb: 12,
      mimeType: 'image/png',
      errorMessage: 'Temporary network hiccup',
    }),
  });
  assert.equal(firstPass.failedItems.length, 2);

  // Retry first photo only
  const retryOne = await retrySingleFailedMediaUpload(
    firstPass.project,
    firstPass.failedItems[0],
    {
      cloudinaryConfigured: true,
      uploadDataUrl: async () => ({
        url: 'https://res.cloudinary.com/demo/image/upload/v2/dearly-made/recovered-1.png',
        publicId: 'dearly-made/recovered-1',
        mode: 'cloudinary',
        isLocalFallback: false,
        sizeKb: 12,
        mimeType: 'image/png',
      }),
    }
  );
  assert.equal(retryOne.ok, true);
  assert.ok(retryOne.project.mediaPublicIds?.includes('dearly-made/recovered-1'));

  // Retry remaining failed items via Retry All Failed
  const retryRest = await retryAllFailedMediaUploads(
    retryOne.project,
    [firstPass.failedItems[1]],
    {
      cloudinaryConfigured: true,
      uploadDataUrl: async () => ({
        url: 'https://res.cloudinary.com/demo/image/upload/v2/dearly-made/recovered-2.png',
        publicId: 'dearly-made/recovered-2',
        mode: 'cloudinary',
        isLocalFallback: false,
        sizeKb: 12,
        mimeType: 'image/png',
      }),
    }
  );
  assert.equal(retryRest.remainingFailures.length, 0);
  assert.ok(retryRest.project.mediaPublicIds?.includes('dearly-made/recovered-1'));
  assert.ok(retryRest.project.mediaPublicIds?.includes('dearly-made/recovered-2'));
});
