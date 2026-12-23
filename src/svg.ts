export const SANS = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";
export const MONO = "ui-monospace,'SF Mono',Consolas,'Liberation Mono',monospace";

/** 沿用人類圖查詢網站的暗色主題。 */
export const COLOR = {
  bg: '#0A0A0F',
  silhouette: '#1B1926',
  rule: '#2A2935',
  text: '#F4F4F7',
  muted: '#A5A2B5',
  accent: '#8B7CF6',
  accentText: '#B4A9FF',
  channel: '#C9C2E8',
  channelTrack: '#34313F',
  hexagramLine: '#5B586B',
  gateInactive: '#7D7A90',
  gateOnCenter: '#4A4030',
};

export const escapeXml = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

interface TextStyle {
  size?: number;
  fill?: string;
  weight?: number;
  font?: string;
  anchor?: 'start' | 'middle' | 'end';
}

export function text(x: number, y: number, content: string, style: TextStyle = {}): string {
  const { size = 24, fill = COLOR.text, weight = 400, font = SANS, anchor = 'start' } = style;
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${escapeXml(content)}</text>`;
}
