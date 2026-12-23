// Colors for canvas drawing: reads the CSS variables that apply to the element (see styles.css).

export function themeColors(el) {
  const style = getComputedStyle(el);
  return (name) => style.getPropertyValue(`--${name}`).trim();
}
