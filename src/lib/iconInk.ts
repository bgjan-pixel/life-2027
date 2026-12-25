export function iconInk(color: string) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return '#51435f'
  const [r, g, b] = [1, 3, 5].map((i) => {
    const x = parseInt(color.slice(i, i + 2), 16) / 255
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance > 0.179 ? '#15101b' : '#ffffff'
}
