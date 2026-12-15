import { useRef, useCallback, useEffect } from 'react';

export const useSoundEffects = () => {
  const audioCtxRef = useRef(null);

  const getContext = useCallback(() => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  useEffect(() => {
    const unlockAudio = () => {
      try {
        getContext();
      } catch {}
    };

    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, [getContext]);

  const playHoverSound = useCallback(
    (pitchMultiplier = 1) => {
      try {
        const ctx = getContext();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        const startFreq = 1800 * pitchMultiplier;
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.018);

        filter.type = 'highpass';
        filter.frequency.setValueAtTime(600, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.022);
      } catch {}
    },
    [getContext]
  );


  const playBubbleSound = useCallback(
    (noteIndex = 0) => {
      try {
        const ctx = getContext();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        // Bahagyang nag-iiba ang pitch base sa kung pang-ilang note na
        const pitchOffset = (noteIndex % 5) * 35;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(340 + pitchOffset, now);
        osc.frequency.exponentialRampToValueAtTime(760 + pitchOffset, now + 0.055);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.07);
      } catch {}
    },
    [getContext]
  );

  const playThemeSwitchSound = useCallback(
    (isSwitchingToDark) => {
      try {
        const ctx = getContext();
        const now = ctx.currentTime;

        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(isSwitchingToDark ? 900 : 1100, now);
        osc1.frequency.exponentialRampToValueAtTime(220, now + 0.015);

        gain1.gain.setValueAtTime(0.0001, now);
        gain1.gain.linearRampToValueAtTime(0.08, now + 0.002);
        gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.02);

        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(isSwitchingToDark ? 420 : 620, now + 0.018);
        osc2.frequency.exponentialRampToValueAtTime(95, now + 0.055);

        gain2.gain.setValueAtTime(0.0001, now + 0.018);
        gain2.gain.linearRampToValueAtTime(0.14, now + 0.021);
        gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.018);
        osc2.stop(now + 0.065);
      } catch {}
    },
    [getContext]
  );

 const playTypingSound = useCallback(
    (isSpace = false) => {
      try {
        const ctx = getContext();
        if (!ctx) return;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }

        const now = ctx.currentTime;
        const pitchJitter = (Math.random() - 0.5) * 70;

        // 1. Keycap clack (short filtered burst)
        const clackDuration = isSpace ? 0.026 : 0.016;
        const clackFrames = Math.max(1, Math.floor(ctx.sampleRate * clackDuration));
        const clackBuffer = ctx.createBuffer(1, clackFrames, ctx.sampleRate);
        const clackData = clackBuffer.getChannelData(0);

        for (let i = 0; i < clackFrames; i++) {
          const env = Math.pow(1 - i / clackFrames, 3.2);
          clackData[i] = (Math.random() * 2 - 1) * env;
        }

        const clackSource = ctx.createBufferSource();
        clackSource.buffer = clackBuffer;

        const clackFilter = ctx.createBiquadFilter();
        clackFilter.type = 'bandpass';
        clackFilter.frequency.setValueAtTime(
          (isSpace ? 1150 : 2150) + pitchJitter,
          now
        );
        clackFilter.Q.setValueAtTime(1.9, now);

        const clackGain = ctx.createGain();
        clackGain.gain.setValueAtTime(0.0001, now);
        clackGain.gain.linearRampToValueAtTime(isSpace ? 0.07 : 0.095, now + 0.0015);
        clackGain.gain.exponentialRampToValueAtTime(0.0001, now + clackDuration);

        clackSource.connect(clackFilter);
        clackFilter.connect(clackGain);
        clackGain.connect(ctx.destination);
        clackSource.start(now);

        // 2. Mechanical switch "thock" body
        const bodyOsc = ctx.createOscillator();
        const bodyGain = ctx.createGain();

        bodyOsc.type = 'triangle';
        const bodyStart = (isSpace ? 190 : 340) + pitchJitter * 0.6;
        const bodyEnd = isSpace ? 72 : 115;

        bodyOsc.frequency.setValueAtTime(bodyStart, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(bodyEnd, now + 0.024);

        bodyGain.gain.setValueAtTime(0.0001, now);
        bodyGain.gain.linearRampToValueAtTime(isSpace ? 0.13 : 0.09, now + 0.002);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

        bodyOsc.connect(bodyGain);
        bodyGain.connect(ctx.destination);
        bodyOsc.start(now);
        bodyOsc.stop(now + 0.03);

        // 3. Bottom-out low thud (mas buo sa spacebar)
        const thudOsc = ctx.createOscillator();
        const thudGain = ctx.createGain();

        thudOsc.type = 'sine';
        thudOsc.frequency.setValueAtTime(isSpace ? 125 : 175, now + 0.003);
        thudOsc.frequency.exponentialRampToValueAtTime(isSpace ? 48 : 65, now + 0.032);

        thudGain.gain.setValueAtTime(0.0001, now + 0.003);
        thudGain.gain.linearRampToValueAtTime(isSpace ? 0.14 : 0.065, now + 0.005);
        thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

        thudOsc.connect(thudGain);
        thudGain.connect(ctx.destination);
        thudOsc.start(now + 0.003);
        thudOsc.stop(now + 0.038);
      } catch {}
    },
    [getContext]
  );

  return { playHoverSound, playBubbleSound, playThemeSwitchSound, playTypingSound };
};