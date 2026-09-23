/**
 * =========================================================
 * CONTROL TOKENS - buttons, inputs, anything tappable
 * =========================================================
 *
 * The app currently declares button heights of 35, 36, 37, 38, 40, 41, 42,
 * 44, 45 and 48 across ~290 style rules. They are all trying to be "a button",
 * and the differences are accidents rather than decisions. These are the
 * standard sizes to converge on.
 *
 * Heights are MINIMUMS, never fixed heights: the label inside scales with the
 * user's Adjust Icon/Text setting, and a fixed height clips it at the larger
 * steps. Use `minHeight`.
 */
export const control = {
  height: {
    /** 36 - compact/inline actions, chips, table row buttons. */
    sm: 36,
    /** 40 - the default button and text input. */
    md: 40,
    /** 44 - primary actions. Also Apple's minimum comfortable touch target. */
    lg: 44,
  },

  /** Stops a short label ("OK") collapsing into an un-tappable sliver. */
  minWidth: 96,

  /** Horizontal breathing room inside a button. */
  paddingX: 16,

  /**
   * Upper bound for a button that stretches to its container. Prevents a
   * single action spanning a whole tablet or landscape screen, which is what
   * `width: (WINDOWWIDTH * 58) / 100` was reaching for - except that measured
   * the SCREEN, froze at launch orientation, and so was wrong after a
   * rotation. `alignSelf: 'stretch'` with this cap is the rotation-correct
   * way to express the same intent.
   */
  maxWidth: 320,
};
