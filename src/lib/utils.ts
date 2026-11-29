import { createCn } from 'cn/config';

/**
 * The design system's type styles (`@utility text-*` in globals.css). They set font size and line
 * height, so they belong to tailwind-merge's "font-size" group. Unregistered, the merger reads any
 * unknown `text-*` as a text colour and drops the real colour beside it: `text-primary-foreground
 * text-body-touch` lost its white, leaving S1's "Send to planner" ink on ink (bug 2026-11-29).
 */
export const TYPE_STYLES = [
  'display',
  'headline',
  'title-serif',
  'heading',
  'body',
  'body-touch',
  'label',
  'caption',
  'overline',
  'figure',
  'figure-lg',
] as const;

/** Merge class names, with later Tailwind classes winning. Import it from here, never the stock `cn` package. */
export const cn = createCn({
  extend: { classGroups: { 'font-size': [{ text: [...TYPE_STYLES] }] } },
});
