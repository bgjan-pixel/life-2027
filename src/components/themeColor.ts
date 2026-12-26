// A new entry takes a snapshot of the active palette. Existing choices stay intact.
export function themeColor() {
  const accent = getComputedStyle(document.documentElement)
    .getPropertyValue('--muted')
    .trim()
  return /^#[a-f0-9]{6}$/i.test(accent) ? accent : '#B39BCB'
}
