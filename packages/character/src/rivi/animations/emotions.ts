import { Emotion } from "../../animation/emotion.js";
import type { FaceChannels, SampleContext } from "../../animation/channels.js";

function face(patch: Partial<FaceChannels>): FaceChannels {
  return {
    eyeOpen: 1,
    eyeScaleX: 1,
    eyeScaleY: 1,
    lookX: 0,
    lookY: 0,
    squint: 0,
    browRaise: 0,
    mouthSmile: 0.35,
    mouthOpen: 0,
    mouthWidth: 1,
    blush: 0,
    ...patch,
  };
}

export class NeutralEmotion extends Emotion {
  readonly id = "neutral";
  readonly label = "Neutral";
  sample(_ctx: SampleContext): FaceChannels {
    return face({});
  }
}

export class HappyEmotion extends Emotion {
  readonly id = "happy";
  readonly label = "Happy";
  sample(ctx: SampleContext): FaceChannels {
    const bounce = Math.sin(ctx.time * 4) * 0.04;
    return face({
      mouthSmile: 0.95,
      squint: 0.8,
      mouthOpen: 0.2,
      mouthWidth: 1.15,
      eyeScaleY: 0.82,
      blush: 0.35,
      browRaise: 0.15,
      lookY: -0.4 + bounce,
    });
  }
}

export class ShyEmotion extends Emotion {
  readonly id = "shy";
  readonly label = "Shy";
  sample(ctx: SampleContext): FaceChannels {
    const glance = Math.sin(ctx.time * 0.7) * 0.35;
    return face({
      mouthSmile: 0.62,
      lookX: -1.1 + glance * 0.4,
      lookY: 0.8,
      blush: 0,
      eyeOpen: 1,
      eyeScaleY: 1,
    });
  }
}

export class SadEmotion extends Emotion {
  readonly id = "sad";
  readonly label = "Sad";
  sample(_ctx: SampleContext): FaceChannels {
    return face({
      mouthSmile: -0.75,
      lookY: 2.4,
      browRaise: -0.7,
      eyeScaleY: 0.9,
      eyeOpen: 0.85,
      mouthWidth: 0.9,
    });
  }
}

export class ExcitedEmotion extends Emotion {
  readonly id = "excited";
  readonly label = "Excited";
  sample(ctx: SampleContext): FaceChannels {
    const pulse = 0.5 + 0.5 * Math.sin(ctx.time * 6);
    return face({
      mouthSmile: 1,
      eyeScaleX: 1.08,
      eyeScaleY: 1.16 + pulse * 0.06,
      browRaise: 0.45,
      blush: 0.28,
      lookY: -1.2,
      mouthWidth: 1.08,
    });
  }
}

export class ThinkingEmotion extends Emotion {
  readonly id = "thinking";
  readonly label = "Thinking";
  sample(ctx: SampleContext): FaceChannels {
    const drift = Math.sin(ctx.time * 1.1) * 0.4;
    return face({
      lookX: -1.2 + drift,
      lookY: -3.4,
      mouthSmile: 0.08,
      browRaise: 0.55,
      eyeScaleY: 0.95,
    });
  }
}

export class SurprisedEmotion extends Emotion {
  readonly id = "surprised";
  readonly label = "Surprised";
  sample(ctx: SampleContext): FaceChannels {
    const pop = 0.5 + 0.5 * Math.sin(ctx.time * 5);
    return face({
      eyeScaleX: 1.18,
      eyeScaleY: 1.34,
      eyeOpen: 1,
      browRaise: 0.9,
      mouthSmile: 0.05,
      mouthOpen: 0.55 + pop * 0.12,
      mouthWidth: 0.85,
      lookY: -0.6,
    });
  }
}

export const RIVI_EMOTION_LIST = [
  new NeutralEmotion(),
  new HappyEmotion(),
  new ShyEmotion(),
  new SadEmotion(),
  new ExcitedEmotion(),
  new ThinkingEmotion(),
  new SurprisedEmotion(),
] as const;

export type RiviEmotionId = (typeof RIVI_EMOTION_LIST)[number]["id"];

export const RIVI_EMOTIONS: readonly { id: RiviEmotionId; label: string }[] = RIVI_EMOTION_LIST.map((emotion) => ({
  id: emotion.id,
  label: emotion.label,
}));
