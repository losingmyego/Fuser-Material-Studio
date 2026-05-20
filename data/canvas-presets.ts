export type CanvasPresetCategory = "social" | "poster";

export type CanvasPreset = {
  id: string;
  title: string;
  helperText: string;
  width: number;
  height: number;
  category: CanvasPresetCategory;
};

export const CANVAS_PRESETS = [
  {
    id: "ratio-4-5",
    title: "4:5",
    helperText: "Instagram Post",
    width: 1080,
    height: 1350,
    category: "social",
  },
  {
    id: "ratio-1-1",
    title: "1:1",
    helperText: "Instagram Post, LinkedIn Post, general square",
    width: 1080,
    height: 1080,
    category: "social",
  },
  {
    id: "ratio-9-16",
    title: "9:16",
    helperText: "Instagram Story, Reel, TikTok, YouTube Shorts",
    width: 1080,
    height: 1920,
    category: "social",
  },
  {
    id: "ratio-1-91-1",
    title: "1.91:1",
    helperText: "LinkedIn Landscape, social link preview",
    width: 1200,
    height: 627,
    category: "social",
  },
  {
    id: "ratio-16-9",
    title: "16:9",
    helperText: "YouTube Thumbnail, X Landscape, presentation/video still",
    width: 1920,
    height: 1080,
    category: "social",
  },
  {
    id: "ratio-2-3",
    title: "2:3",
    helperText: "Poster Portrait",
    width: 1600,
    height: 2400,
    category: "poster",
  },
] as const satisfies readonly CanvasPreset[];

export const DEFAULT_CANVAS_PRESET = CANVAS_PRESETS[0];

export function getCanvasPreset(presetId: string): CanvasPreset | null {
  return CANVAS_PRESETS.find((preset) => preset.id === presetId) ?? null;
}
