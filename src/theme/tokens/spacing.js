/**
 * =========================================================
 * SPACING TOKENS
 * =========================================================
 *
 * A 4pt grid for margin, padding and gap.
 *
 * Deliberately NOT tied to the user's text setting. Growing the gaps at the
 * same rate as the text compounds: a screen at the largest step would push
 * most of its content off the bottom. Platform accessibility settings behave
 * the same way - type grows, layout metrics do not - so the text gets its room
 * from the container, not from extra padding.
 *
 * For a value that should track the physical screen instead, wrap it in
 * scale() or moderateScale() from src/utils/Responsive.js.
 */
export const spacing = {
  none: 0,
  /** 2 - hairline separation between stacked labels. */
  xxs: 2,
  /** 4 - icon-to-label gaps. */
  xs: 4,
  /** 8 - inside chips and compact buttons. */
  sm: 8,
  /** 12 - between rows in a list. */
  md: 12,
  /** 16 - the default screen gutter. */
  base: 16,
  /** 20 - between grouped sections. */
  lg: 20,
  /** 24 - around modal content. */
  xl: 24,
  /** 32 - major section breaks. */
  xxl: 32,
  /** 40 - empty-state padding. */
  huge: 40,
};

/**
 * Minimum touch target. Below this, taps get missed - it is the floor both
 * Apple (44pt) and Android (48dp) publish.
 */
export const hitTarget = 44;
