import type { BlendMode } from "@/schemas/blend-mode";

import {
  FUSER_BLEND_SHADER,
  type FuserBlendShaderIndex,
} from "@/rendering/compositing/fuserBlendShaderConstants";

export type FuserBlendRouting =
  | { kind: "shader"; uniform: FuserBlendShaderIndex }
  | { kind: "unsupported"; uniform: typeof FUSER_BLEND_SHADER.unsupported };

/**
 * Maps schema blend names to shader uniform values.
 * Non-separable HSL modes are routed to the explicit unsupported / warning path.
 */
export function mapBlendModeToShaderUniform(
  blendMode: BlendMode,
): FuserBlendRouting {
  switch (blendMode) {
    case "normal":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.normal };
    case "multiply":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.multiply };
    case "screen":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.screen };
    case "overlay":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.overlay };
    case "soft-light":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.softLight };
    case "hard-light":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.hardLight };
    case "lighten":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.lighten };
    case "darken":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.darken };
    case "difference":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.difference };
    case "exclusion":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.exclusion };
    case "color-dodge":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.colorDodge };
    case "color-burn":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.colorBurn };
    case "add":
      return { kind: "shader", uniform: FUSER_BLEND_SHADER.add };
    case "hue":
    case "saturation":
    case "color":
    case "luminosity":
      return {
        kind: "unsupported",
        uniform: FUSER_BLEND_SHADER.unsupported,
      };
    default: {
      const _x: never = blendMode;
      void _x;
      return {
        kind: "unsupported",
        uniform: FUSER_BLEND_SHADER.unsupported,
      };
    }
  }
}
