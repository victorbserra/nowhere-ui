import { AnimatePresence, domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { div as Div } from "motion/react-m";
import type { PresenceProps } from "@/lib/parts";

/** Short entrance and exit. People who ask their system for less motion only see a fade. */
export function Presence({ id, children, wait, appear = false, className }: PresenceProps) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.15 }}>
        <AnimatePresence mode={wait ? "wait" : "popLayout"} initial={appear}>
          {children && <Div key={id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={className}>{children}</Div>}
        </AnimatePresence>
      </MotionConfig>
    </LazyMotion>
  );
}
