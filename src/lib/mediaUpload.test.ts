import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MIC_BLOCKED_NOTICE,
  audioExtensionForMimeType,
  buildCloudinaryUploadUrl,
  classifyMicrophoneError,
  extractCloudinaryPublicIdFromUrl,
  prepareLocalAudioMedia,
  prepareLocalImageMedia,
  selectSupportedAudioMimeType,
  uploadAudioMedia,
  uploadImageMedia,
  validateImageFile,
} from './mediaUpload';

test('validateImageFile rejects SVG, BMP, TIFF, empty, and >20MB files while accepting standard photos', () => {
  const okJpg = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' });
  assert.equal(validateImageFile(okJpg, 'memory.jpg'), null);

  const okHeic = new Blob([new Uint8Array([0, 0, 0, 24])], { type: '' });
  assert.equal(validateImageFile(okHeic, 'iphone.heic'), null);

  const emptyFile = new Blob([], { type: 'image/png' });
  assert.match(validateImageFile(emptyFile, 'empty.png') ?? '', /empty/i);

  const svgFile = new Blob(['<svg></svg>'], { type: 'image/svg+xml' });
  assert.match(validateImageFile(svgFile, 'vector.svg') ?? '', /JPG, PNG, WebP/i);

  const bmpFile = new Blob([new Uint8Array([66, 77])], { type: 'image/bmp' });
  assert.match(validateImageFile(bmpFile, 'raw.bmp') ?? '', /JPG, PNG, WebP/i);

  const oversized = new Blob([new Uint8Array(21 * 1024 * 1024)], { type: 'image/jpeg' });
  assert.match(validateImageFile(oversized, 'huge.jpg') ?? '', /20 MB/i);
});

test('buildCloudinaryUploadUrl uses /image/upload for images and /video/upload for audio', () => {
  assert.equal(
    buildCloudinaryUploadUrl('my-cloud', 'image'),
    'https://api.cloudinary.com/v1_1/my-cloud/image/upload'
  );
  assert.equal(
    buildCloudinaryUploadUrl('my-cloud', 'video'),
    'https://api.cloudinary.com/v1_1/my-cloud/video/upload'
  );
});

test('uploadImageMedia uses /image/upload and returns secure_url when Cloudinary succeeds', async () => {
  let calledUrl = '';
  let presetSent = '';
  let fileSent: unknown = null;

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calledUrl = String(input);
    const body = init?.body as FormData;
    presetSent = String(body.get('upload_preset') ?? '');
    fileSent = body.get('file');
    return new Response(
      JSON.stringify({
        secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/gifts/photo.webp',
        public_id: 'gifts/photo',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const sampleImg = new Blob([new Uint8Array([137, 80, 78, 71])], {
    type: 'image/png',
  });
  const res = await uploadImageMedia(sampleImg, {
    cloudinaryConfig: { cloudName: 'demo-cloud', uploadPreset: 'unsigned_gifts' },
    fetchImpl: mockFetch,
  });

  assert.equal(
    calledUrl,
    'https://api.cloudinary.com/v1_1/demo-cloud/image/upload'
  );
  assert.equal(presetSent, 'unsigned_gifts');
  assert.ok(fileSent instanceof Blob);
  assert.equal(
    res.url,
    'https://res.cloudinary.com/demo/image/upload/v1/gifts/photo.webp'
  );
  assert.equal(res.publicId, 'gifts/photo');
  assert.equal(res.mode, 'cloudinary');
  assert.equal(res.isLocalFallback, false);
  assert.equal(res.errorMessage, undefined);
});

test('uploadImageMedia falls back safely to local data URL with errorMessage when Cloudinary returns an error', async () => {
  const originalConsoleError = console.error;
  const logged: unknown[] = [];
  console.error = (...args: unknown[]) => {
    logged.push(args.join(' '));
  };

  try {
    const mockFetch = (async () =>
      new Response(
        JSON.stringify({ error: { message: 'Upload preset not found' } }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const sampleImg = new Blob([new Uint8Array([137, 80, 78, 71])], {
      type: 'image/png',
    });
    const res = await uploadImageMedia(sampleImg, {
      cloudinaryConfig: { cloudName: 'demo-cloud', uploadPreset: 'bad_preset' },
      fetchImpl: mockFetch,
    });

    assert.equal(res.mode, 'local');
    assert.equal(res.isLocalFallback, true);
    assert.equal(res.errorMessage, 'Upload preset not found');
    assert.ok(res.url.startsWith('data:image/png;base64,'));
    assert.ok(
      logged.some((msg) => String(msg).includes('Upload preset not found'))
    );
  } finally {
    console.error = originalConsoleError;
  }
});

test('uploadAudioMedia uses /video/upload and falls back safely to local data URL on network error', async () => {
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    let calledUrl = '';
    const mockFetch = (async (input: RequestInfo | URL) => {
      calledUrl = String(input);
      throw new Error('Failed to fetch');
    }) as typeof fetch;

    const audioBlob = new Blob([new Uint8Array([82, 73, 70, 70])], {
      type: 'audio/wav',
    });
    const res = await uploadAudioMedia(audioBlob, 'voice.wav', {
      cloudinaryConfig: { cloudName: 'demo-cloud', uploadPreset: 'unsigned_gifts' },
      fetchImpl: mockFetch,
    });

    assert.equal(
      calledUrl,
      'https://api.cloudinary.com/v1_1/demo-cloud/video/upload'
    );
    assert.equal(res.mode, 'local');
    assert.equal(res.isLocalFallback, true);
    assert.equal(res.errorMessage, 'Failed to fetch');
    assert.ok(res.url.startsWith('data:audio/wav;base64,'));
  } finally {
    console.error = originalConsoleError;
  }
});

test('selectSupportedAudioMimeType picks the first supported cross-browser MIME type or undefined', () => {
  assert.equal(
    selectSupportedAudioMimeType((m) => m === 'audio/mp4'),
    'audio/mp4'
  );
  assert.equal(
    selectSupportedAudioMimeType(
      (m) => m === 'audio/webm' || m === 'audio/ogg;codecs=opus'
    ),
    'audio/webm'
  );
  assert.equal(selectSupportedAudioMimeType(() => false), undefined);
  assert.equal(audioExtensionForMimeType('audio/mp4'), 'm4a');
  assert.equal(audioExtensionForMimeType('audio/ogg;codecs=opus'), 'ogg');
  assert.equal(audioExtensionForMimeType('audio/webm;codecs=opus'), 'webm');
});

test('classifyMicrophoneError returns the explicit iframe/mic-blocked notice for permission errors', () => {
  const errNames = ['NotAllowedError', 'NotFoundError', 'SecurityError'];
  for (const name of errNames) {
    const err = new Error('blocked');
    err.name = name;
    assert.equal(classifyMicrophoneError(err), MIC_BLOCKED_NOTICE);
  }
});

test('prepareLocalImageMedia and prepareLocalAudioMedia stay strictly local without calling fetch', async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = (async () => {
    fetchCalled = true;
    throw new Error('fetch should not be called during local-first editing');
  }) as typeof fetch;

  try {
    const sampleImg = new Blob([new Uint8Array([137, 80, 78, 71])], {
      type: 'image/png',
    });
    const imgRes = await prepareLocalImageMedia(sampleImg);
    assert.equal(imgRes.mode, 'local');
    assert.equal(imgRes.isLocalFallback, false);
    assert.ok(imgRes.url.startsWith('data:image/png;base64,'));

    const sampleAudio = new Blob([new Uint8Array([82, 73, 70, 70])], {
      type: 'audio/wav',
    });
    const audioRes = await prepareLocalAudioMedia(sampleAudio, 'memo.wav');
    assert.equal(audioRes.mode, 'local');
    assert.equal(audioRes.isLocalFallback, false);
    assert.ok(audioRes.url.startsWith('data:audio/wav;base64,'));
    assert.equal(fetchCalled, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('extractCloudinaryPublicIdFromUrl parses standard, nested, transformed, and audio Cloudinary URLs safely', () => {
  assert.equal(
    extractCloudinaryPublicIdFromUrl(
      'https://res.cloudinary.com/demo/image/upload/v1700000000/sample.webp'
    ),
    'sample'
  );
  assert.equal(
    extractCloudinaryPublicIdFromUrl(
      'https://res.cloudinary.com/demo/image/upload/c_fill,w_800,q_auto/v1700000000/dearly/user_1/photo_42.jpg'
    ),
    'dearly/user_1/photo_42'
  );
  assert.equal(
    extractCloudinaryPublicIdFromUrl(
      'https://res.cloudinary.com/demo/video/upload/v987654/voice-notes/hello-world.webm'
    ),
    'voice-notes/hello-world'
  );
  assert.equal(
    extractCloudinaryPublicIdFromUrl(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/folder/no-version.png'
    ),
    'folder/no-version'
  );
  assert.equal(
    extractCloudinaryPublicIdFromUrl('https://example.com/image/upload/v1/not-cloudinary.webp'),
    null
  );
  assert.equal(
    extractCloudinaryPublicIdFromUrl('data:image/png;base64,AAAA'),
    null
  );
  assert.equal(
    extractCloudinaryPublicIdFromUrl(
      'https://res.cloudinary.com/demo/image/upload/v1/..%2Fsecret.png'
    ),
    null
  );
});
