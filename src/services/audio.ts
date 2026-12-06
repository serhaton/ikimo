/**
 * Ses servisi. Ekranlar expo-audio'yu doğrudan çağırmaz: "Ses" ayarı tek yerden
 * uygulanır ve ses dosyaları tek yerde eşlenir. Dosyalar
 * scripts/generate-sounds.mjs ile üretilir (bkz. assets/sounds/README.md).
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { useSettings } from '@/store/settings';

const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  punch: require('../../assets/sounds/punch.wav'),
  half: require('../../assets/sounds/half.wav'),
  full: require('../../assets/sounds/full.wav'),
  win: require('../../assets/sounds/win.wav'),
  nope: require('../../assets/sounds/nope.wav'),
} as const;

export type SoundName = keyof typeof SOURCES;

const players = new Map<SoundName, AudioPlayer>();
let configured = false;

function configureAudio(): void {
  if (configured) return;
  configured = true;
  // Sessiz moddaysa çalma; başka uygulamanın müziğini kesme. Arka planda ses yok (ders A-1).
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

function playerFor(name: SoundName): AudioPlayer {
  let player = players.get(name);
  if (!player) {
    player = createAudioPlayer(SOURCES[name]);
    players.set(name, player);
  }
  return player;
}

export const audio = {
  /** Sesleri önceden yükler ki ilk delmede gecikme olmasın. */
  preload(): void {
    try {
      configureAudio();
      (Object.keys(SOURCES) as SoundName[]).forEach(playerFor);
    } catch {
      // Ses asla uygulamayı bozmamalı.
    }
  },

  play(name: SoundName): void {
    if (!useSettings.getState().sfx) return;
    try {
      configureAudio();
      const player = playerFor(name);
      // Baştan çal. Başa sarma eşzamansızdır: önce sar, sonra çal.
      const start = () => player.play();
      player.seekTo(0).then(start, start);
    } catch {
      // Ses asla uygulamayı bozmamalı.
    }
  },
};
