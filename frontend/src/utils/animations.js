// Framer Motion animation variants
// All durations are ≤ 0.6s (600ms)

export const fadeInUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  exit:    { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

export const staggerContainer = {
  animate: { transition: { staggerChildren: 0.06 } },
};

export const staggerItem = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25 } },
};

export const scaleIn = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.25 } },
  exit:    { opacity: 0, scale: 0.95, transition: { duration: 0.2 } },
};

export const slideInLeft = {
  initial: { x: '-100%' },
  animate: { x: 0, transition: { duration: 0.25, ease: 'easeOut' } },
  exit:    { x: '-100%', transition: { duration: 0.2, ease: 'easeIn' } },
};

export const pressEffect = {
  whileTap: { scale: 0.95 },
};
