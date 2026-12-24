// Some controls (e.g. react-switch and color pickers) require a real hex
// color instead of a CSS variable. Read the resolved token at render time.
export function getThemeColour(name: string): string {
    return getComputedStyle(document.documentElement)
        .getPropertyValue(`--color-${name}`)
        .trim();
}
