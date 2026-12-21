export type TransformType = {
  x: number;
  y: number;
  scale: number;
  rotate: number;
};

export type TwibbonStep = "upload" | "adjust" | "download";

export type CaptionValues = Record<string, string>;

export type TwibbonCompetitionOption = {
  key: string;
  label: string;
  frameSrc: string;
  caption: string;
};
