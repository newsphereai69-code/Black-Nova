import { useCallback, useRef } from 'react';
import { GameEvent } from '../core/types';

export type SoundType =
  | 'select'
  | 'place'
  | 'clear_line'
  | 'combo'
  | 'game_over'
  | 'new_batch';

export interface SoundEffectsOptions {
  enabled?: boolean;
  volume?: number;
}

/**
 * Audio synthesis helper using standard Web Audio API.
 * Provides instant sound feedback with zero audio assets required,
 * while allowing Codex to swap or enhance as needed.
 */
export function useSoundEffects(options: SoundEffectsOptions = {}) {
  const { enabled = true, volume = 0.3 } = options;
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const playSound = useCallback(
    (type: SoundType, customPitchModifier = 1) => {
      if (!enabled) return;
      const ctx = getAudioContext();
      if (!ctx) return;

      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        switch (type) {
          case 'select': {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440 * customPitchModifier, now);
            gain.gain.setValueAtTime(volume * 0.4, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            osc.start(now);
            osc.stop(now + 0.08);
            break;
          }
          case 'place': {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
            gain.gain.setValueAtTime(volume * 0.7, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.start(now);
            osc.stop(now + 0.12);
            break;
          }
          case 'clear_line': {
            osc.type = 'sine';
            const baseFreq = 523.25; // C5
            osc.frequency.setValueAtTime(baseFreq * customPitchModifier, now);
            osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5 * customPitchModifier, now + 0.25);
            gain.gain.setValueAtTime(volume * 0.8, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.25);
            break;
          }
          case 'combo': {
            osc.type = 'triangle';
            const comboFreq = 659.25 * (1 + (customPitchModifier - 1) * 0.15); // E5 ascending
            osc.frequency.setValueAtTime(comboFreq, now);
            osc.frequency.exponentialRampToValueAtTime(comboFreq * 1.6, now + 0.35);
            gain.gain.setValueAtTime(volume * 0.9, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
            osc.start(now);
            osc.stop(now + 0.35);
            break;
          }
          case 'new_batch': {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(330, now);
            osc.frequency.exponentialRampToValueAtTime(493.88, now + 0.15);
            gain.gain.setValueAtTime(volume * 0.5, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
            break;
          }
          case 'game_over': {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(260, now);
            osc.frequency.exponentialRampToValueAtTime(65, now + 0.6);
            gain.gain.setValueAtTime(volume * 0.8, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
            osc.start(now);
            osc.stop(now + 0.6);
            break;
          }
        }
      } catch {
        // Audio synthesis failure should never crash the game
      }
    },
    [enabled, volume, getAudioContext]
  );

  const handleGameEvent = useCallback(
    (event: GameEvent) => {
      switch (event.type) {
        case 'PIECE_PLACED':
          playSound('place');
          break;
        case 'LINES_CLEARED':
          if (event.payload.isCombo) {
            playSound('combo', event.payload.comboCount);
          } else {
            playSound('clear_line', 1 + (event.payload.totalLines - 1) * 0.2);
          }
          break;
        case 'NEW_BATCH':
          playSound('new_batch');
          break;
        case 'GAME_OVER':
          playSound('game_over');
          break;
      }
    },
    [playSound]
  );

  return { playSound, handleGameEvent };
}
