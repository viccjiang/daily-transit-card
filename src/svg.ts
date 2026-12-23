/** SVG 放在 README 時不能載入網路字型，所以只用各系統內建、都有細體的黑體。 */
const FONT = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";

/** 整張卡只有一種顏色：月光。層次靠明暗，不靠換色。 */
export const COLOR = {
  night: '#0A0A0C',
  disc: '#060607',
  body: '#111114',
  light: '#EFE9DD',
  pale: '#CFC8BB',
  soft: '#A9A49B',
  faint: '#55524E',
  dim: '#8F8A81',
  dimOnPale: '#625C52',
  hair: '#34322F',
  track: '#2A2927',
};

export const escapeXml = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

interface TextStyle {
  size?: number;
  fill?: string;
  weight?: number;
  anchor?: 'start' | 'middle' | 'end';
  spacing?: number;
}

export function text(x: number, y: number, content: string, style: TextStyle = {}): string {
  const { size = 18, fill = COLOR.light, weight = 300, anchor = 'start', spacing } = style;
  const tracking = spacing ? ` letter-spacing="${spacing}"` : '';
  return `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${tracking}>${escapeXml(content)}</text>`;
}
