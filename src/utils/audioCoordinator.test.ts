import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createAudioCoordinator } from './audioCoordinator';
import {
  AMBIENT_BGM_OPTIONS,
  getAmbientBgmOption,
  isValidAmbientTrackId,
} from './ambientChime';
import {
  normalizeMusicData,
  resolveAmbientTrack,
} from './chaptersMedia';

describe('AudioCoordinator — strict single-audio mutual exclusion', () => {
  it('immediately pauses BGM when any Spotify song starts playing', () => {
    const coord = createAudioCoordinator();
    let bgmPauseCount = 0;
    coord.registerBgm({
      pause: () => {
        bgmPauseCount += 1;
      },
    });

    let song1Paused = 0;
    coord.registerSpotify('song-1', {
      pause: () => {
        song1Paused += 1;
      },
    });

    coord.notifySpotifyPlaying('song-1');

    assert.equal(bgmPauseCount, 1);
    assert.equal(song1Paused, 0);
    assert.equal(coord.getActiveSpotifyId(), 'song-1');
  });

  it('pauses every other Spotify controller when a second Spotify song plays', () => {
    const coord = createAudioCoordinator();
    const pausedIds: string[] = [];

    coord.registerSpotify('song-1', {
      pause: () => pausedIds.push('song-1'),
    });
    coord.registerSpotify('song-2', {
      pause: () => pausedIds.push('song-2'),
    });
    coord.registerSpotify('song-3', {
      pause: () => pausedIds.push('song-3'),
    });

    coord.notifySpotifyPlaying('song-1');
    assert.deepEqual(pausedIds, ['song-2', 'song-3']);
    assert.equal(coord.getActiveSpotifyId(), 'song-1');

    pausedIds.length = 0;
    coord.notifySpotifyPlaying('song-2');
    assert.deepEqual(pausedIds, ['song-1', 'song-3']);
    assert.equal(coord.getActiveSpotifyId(), 'song-2');
  });

  it('pauses all Spotify controllers when BGM is manually restarted', () => {
    const coord = createAudioCoordinator();
    let p1 = 0;
    let p2 = 0;
    coord.registerSpotify('song-1', { pause: () => (p1 += 1) });
    coord.registerSpotify('song-2', { pause: () => (p2 += 1) });

    coord.notifySpotifyPlaying('song-1');
    coord.notifyBgmStarted();

    assert.equal(p1, 1);
    assert.equal(p2, 2); // once when song-1 started, once when BGM started
    assert.equal(coord.getActiveSpotifyId(), null);
  });

  it('cleans up unregistered Spotify controllers cleanly', () => {
    const coord = createAudioCoordinator();
    const unreg1 = coord.registerSpotify('song-1', { pause: () => {} });
    coord.registerSpotify('song-2', { pause: () => {} });
    assert.equal(coord.getRegisteredSpotifyCount(), 2);

    unreg1();
    assert.equal(coord.getRegisteredSpotifyCount(), 1);
  });

  it('enforces strict single-audio lock between YouTube, Spotify, and Ambient BGM', () => {
    const coord = createAudioCoordinator();
    let bgmPaused = 0;
    let spotifyPaused = 0;
    let yt1Paused = 0;
    let yt2Paused = 0;

    coord.registerBgm({ pause: () => (bgmPaused += 1) });
    coord.registerSpotify('sp-1', { pause: () => (spotifyPaused += 1) });
    coord.registerYouTube('yt-1', { pause: () => (yt1Paused += 1) });
    coord.registerYouTube('yt-2', { pause: () => (yt2Paused += 1) });

    // Playing YouTube #1 immediately pauses BGM, Spotify, and YouTube #2
    coord.notifyYouTubePlaying('yt-1');
    assert.equal(bgmPaused, 1);
    assert.equal(spotifyPaused, 1);
    assert.equal(yt1Paused, 0);
    assert.equal(yt2Paused, 1);
    assert.equal(coord.getActiveYouTubeId(), 'yt-1');

    // Playing Spotify immediately pauses YouTube #1 & BGM
    coord.notifySpotifyPlaying('sp-1');
    assert.equal(yt1Paused, 1);
    assert.equal(bgmPaused, 2);
    assert.equal(coord.getActiveYouTubeId(), null);
    assert.equal(coord.getActiveSpotifyId(), 'sp-1');

    // Restarting BGM pauses both Spotify and YouTube
    coord.notifyYouTubePlaying('yt-2');
    coord.notifyBgmStarted();
    assert.equal(coord.getActiveYouTubeId(), null);
    assert.equal(coord.getActiveSpotifyId(), null);
    assert.equal(yt2Paused, 3);
  });

  it('tracks explicit mute state cleanly via setAudioMuted/isAudioMuted', () => {
    const coord = createAudioCoordinator();
    assert.equal(coord.isAudioMuted(), false);
    coord.setAudioMuted(true);
    assert.equal(coord.isAudioMuted(), true);
    coord.setAudioMuted(false);
    assert.equal(coord.isAudioMuted(), false);
  });
});

describe('Instrumental-only BGM library & backward-compatible music normalization', () => {
  it('exposes all 6 soothing instrumental music options with zero nature or noise tracks', () => {
    assert.equal(AMBIENT_BGM_OPTIONS.length, 6);
    const ids = AMBIENT_BGM_OPTIONS.map((o) => o.id);
    assert.deepEqual(ids, [
      'soft_felt_piano',
      'warm_violin_strings',
      'acoustic_guitar',
      'harp_flute_serenade',
      'music_box_chime',
      'none',
    ]);
    assert.equal(isValidAmbientTrackId('soft_felt_piano'), true);
    assert.equal(isValidAmbientTrackId('warm_violin_strings'), true);
    assert.equal(isValidAmbientTrackId('ocean_waves'), false);
    assert.equal(isValidAmbientTrackId('soft_rain'), false);
    assert.equal(isValidAmbientTrackId('warm_white_noise'), false);
    assert.equal(getAmbientBgmOption('soft_felt_piano').label, 'Soft Felt Piano');
  });

  it('migrates legacy ambientEnabled booleans and deprecated nature tracks into soothing instrumentals', () => {
    assert.equal(resolveAmbientTrack({ ambientEnabled: true }), 'soft_felt_piano');
    assert.equal(resolveAmbientTrack({ ambientEnabled: false }), 'none');
    assert.equal(
      resolveAmbientTrack({
        ambientEnabled: false,
        ambientTrack: 'ocean_waves' as never,
      }),
      'acoustic_guitar'
    );
    assert.equal(
      resolveAmbientTrack({
        ambientEnabled: true,
        ambientTrack: 'personal_chime' as never,
      }),
      'music_box_chime'
    );

    const normalizedViolin = normalizeMusicData({
      ambientTrack: 'warm_violin_strings',
      tracks: [],
      voiceNote: null,
    });
    assert.equal(normalizedViolin.ambientTrack, 'warm_violin_strings');
    assert.equal(normalizedViolin.ambientEnabled, true);

    const normalizedSilent = normalizeMusicData({
      ambientTrack: 'none',
      ambientEnabled: true,
      tracks: [],
      voiceNote: null,
    });
    assert.equal(normalizedSilent.ambientTrack, 'none');
    assert.equal(normalizedSilent.ambientEnabled, false);
  });
});
