import { createAudio } from "../../_lib/audio";

const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19];

export const createSound = () => {
  const { close, mute, spray, tone, unlock } = createAudio(
    (audio, out, noise) => {
      const source = audio.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const band = audio.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 500;
      const gain = audio.createGain();
      gain.gain.value = 0.025;
      source.connect(band).connect(gain).connect(out);
      source.start();
    }
  );

  const bell = (frequency: number, peak: number, at = 0) => {
    tone(frequency, { at, bend: 1, length: 1.6, peak });
    tone(frequency * 2.76, { at, bend: 1, length: 0.6, peak: peak / 3 });
  };

  return {
    close,
    fall: () => {
      tone(620, { bend: 0.72, length: 0.22, peak: 0.12, type: "triangle" });
      tone(560, {
        at: 0.16,
        bend: 1.35,
        length: 0.42,
        peak: 0.11,
        type: "triangle",
      });
    },
    grip: () => {
      spray(3200, 0.12, 0.05);
      tone(880, { bend: 1.2, length: 0.06, peak: 0.05 });
    },
    land: (drop: number) => {
      tone(80, {
        bend: 0.7,
        length: 0.4,
        peak: Math.min(0.32, 0.08 + drop / 3000),
        type: "triangle",
      });
      spray(500, 0.18, 0.25);
    },
    miss: () => {
      spray(1800, 0.05, 0.06);
    },
    mute,
    slip: () => {
      tone(1200, { bend: 0.6, length: 0.18, peak: 0.07, type: "sawtooth" });
    },
    stage: (level: number) => {
      for (let i = 0; i < 3; i += 1) {
        const step = PENTATONIC[Math.min(PENTATONIC.length - 1, level + i)];
        bell(587.33 * 2 ** (step / 12), 0.06, i * 0.09);
      }
    },
    summit: () => {
      for (const [i, step] of PENTATONIC.entries()) {
        bell(523.25 * 2 ** (step / 12), 0.06, i * 0.08);
      }

      bell(1046.5, 0.08, 0.9);
    },
    unlock,
  };
};
