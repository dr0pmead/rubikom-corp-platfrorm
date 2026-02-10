export const RPLUS_MOTION_SPRING = {
  type: "spring",
  damping: 30,
  stiffness: 350,
  mass: 1,
} as const;

export const RPLUS_MOTION_MATERIALIZE = {
  type: "spring",
  damping: 25,
  stiffness: 400,
  mass: 0.8,
  restDelta: 0.001,
} as const;

export const RPLUS_MOTION_FADE = {
  duration: 0.2,
  ease: "easeOut",
} as const;
