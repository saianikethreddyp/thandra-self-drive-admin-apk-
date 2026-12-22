import { useWindowDimensions } from 'react-native';

export const SIDEBAR_WIDTH = 240;
export const CONTENT_MAX = 760;

/**
 * One place that decides the layout from the live window size, so rotation, split screen,
 * foldables and tablets all work without per-device code.
 *  - wide:    1100+  sidebar, list and details side by side
 *  - tablet:  700+   bottom tabs, two-column lists, centred content
 *  - phone:   below that, one column; `small` is under 360 (compact phones)
 *  - short:   under 500 tall (a phone held sideways), so the chrome shrinks
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const wide = width >= 1100;
  const tablet = width >= 700;
  const small = width < 360;
  const short = height < 500;
  const pad = tablet ? 24 : small ? 12 : 16;
  return { width, height, wide, tablet, small, short, pad };
}
