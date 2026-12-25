import ATTRS_JSON from "./attributes.json";

// 44 attributes: 35 outfield + 9 goalkeeper. Each has a phase, a corner,
// a rating guide (watch / looks like a 1 / looks like a 5) and five phrase-bank lines.
export const ATTRS = ATTRS_JSON;
export const BY_ID = Object.fromEntries(ATTRS.map((a) => [a.id, a]));

export const PHASES = ["In possession", "Out of possession", "Transitions", "General"];
export const CORNERS = ["Technical", "Tactical", "Physical", "Mental"];
export const HEADLINES = ["In possession", "Out of possession", "Transitions", "Technical", "Tactical", "Physical", "Mental"];

export const POSITIONS = [
  ["GK", "Goalkeeper"], ["RB", "Right-back"], ["CB", "Centre-back"], ["LB", "Left-back"],
  ["RWB", "Right wing-back"], ["LWB", "Left wing-back"], ["DM", "Defensive midfielder"],
  ["CM", "Central midfielder"], ["AM", "Attacking midfielder"], ["RW", "Right winger"],
  ["LW", "Left winger"], ["ST", "Striker"],
];
export const POS_NAME = Object.fromEntries(POSITIONS);

export const LABEL = { 5: "Excellent", 4: "Good", 3: "Competent", 2: "Below level", 1: "Poor" };
export const GROUP_LINE = {
  5: "is a standout strength, among the best seen at this level.",
  4: "is a clear strength and consistently effective.",
  3: "is adequate for the level without standing out.",
  2: "is inconsistent and an area of concern.",
  1: "is a major weakness at this level.",
};
export const BAND_TEXT = { A: "A – Recommend", B: "B – Monitor closely", C: "C – Monitor", D: "D – Not for us now" };
export const VERDICT = {
  A: "Ready to make an impact now; recommend moving forward as a priority target.",
  B: "Strong profile with clear qualities; recommend further viewings, ideally against stronger opposition.",
  C: "Useful player at this level but not yet above it; keep on file and review next season.",
  D: "Does not currently meet the level required; no further action.",
};
export const POTENTIAL = {
  5: "Has the potential to play at a much higher level.",
  4: "Good potential to step up a level within two to three years.",
  3: "Likely to settle at around the current level.",
  2: "Limited room to develop beyond the current level.",
  1: "Already at or near the ceiling.",
};
// The attributes a narrative report leads with for each position.
export const KEY_ATTRS = {
  GK: ["gk_shot_stopping", "gk_handling"], CB: ["aerial", "duels", "def_positioning"],
  RB: ["duels", "crossing", "trans_lose"], LB: ["duels", "crossing", "trans_lose"],
  RWB: ["crossing", "carrying", "stamina"], LWB: ["crossing", "carrying", "stamina"],
  DM: ["def_positioning", "reading", "short_passing"], CM: ["short_passing", "pressing", "vision"],
  AM: ["vision", "carrying", "shooting"], RW: ["carrying", "crossing", "shooting"],
  LW: ["carrying", "crossing", "shooting"], ST: ["shooting", "movement", "aerial"],
};
export const CORNER_ADJ = { Technical: "technically gifted", Tactical: "intelligent", Physical: "athletic", Mental: "hard-working" };
export const WHERE = {
  ST: "centrally", AM: "in the number 10 role", CM: "in central midfield", DM: "as a holding midfielder",
  CB: "at centre-back", RB: "on the right side of the defence", RWB: "on the right side of the defence",
  LB: "on the left side of the defence", LWB: "on the left side of the defence",
  RW: "from the right", LW: "from the left", GK: "in goal",
};
