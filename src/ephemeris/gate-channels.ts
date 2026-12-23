/**
 * 閘門 → 能量中心、以及 36 條通道的靜態對應表。
 */

export type CenterName =
  | 'Head'
  | 'Ajna'
  | 'Throat'
  | 'G'
  | 'Heart'
  | 'Spleen'
  | 'Sacral'
  | 'SolarPlexus'
  | 'Root';

/** 每個能量中心包含的閘門。 */
export const CENTER_GATES: Record<CenterName, number[]> = {
  Head: [64, 61, 63],
  Ajna: [47, 24, 4, 17, 43, 11],
  Throat: [62, 23, 56, 16, 20, 31, 8, 33, 35, 12, 45],
  G: [1, 13, 25, 46, 2, 15, 10, 7],
  Heart: [21, 26, 51, 40],
  Spleen: [48, 57, 44, 50, 32, 28, 18],
  Sacral: [5, 14, 29, 59, 9, 3, 42, 27, 34],
  SolarPlexus: [6, 37, 22, 36, 30, 55, 49],
  Root: [58, 38, 54, 53, 60, 52, 19, 39, 41],
};

/** 反查：閘門 → 所屬能量中心。 */
export const GATE_TO_CENTER: Record<number, CenterName> = (() => {
  const map: Record<number, CenterName> = {};
  (Object.keys(CENTER_GATES) as CenterName[]).forEach((center) => {
    CENTER_GATES[center].forEach((gate) => {
      map[gate] = center;
    });
  });
  return map;
})();

export interface ChannelDef {
  /** 兩端閘門，較小者在前。 */
  gates: [number, number];
  /** 連接的兩個能量中心。 */
  centers: [CenterName, CenterName];
  /** 通道名稱。 */
  name: string;
}

/** 人類圖 36 條通道。 */
export const CHANNELS: ChannelDef[] = [
  { gates: [1, 8], centers: ['G', 'Throat'], name: '靈感 (Inspiration)' },
  { gates: [2, 14], centers: ['G', 'Sacral'], name: '脈動 (The Beat)' },
  { gates: [3, 60], centers: ['Sacral', 'Root'], name: '突變 (Mutation)' },
  { gates: [4, 63], centers: ['Ajna', 'Head'], name: '邏輯 (Logic)' },
  { gates: [5, 15], centers: ['Sacral', 'G'], name: '韻律 (Rhythm)' },
  { gates: [6, 59], centers: ['SolarPlexus', 'Sacral'], name: '親密 (Mating)' },
  { gates: [7, 31], centers: ['G', 'Throat'], name: '主帥 (The Alpha)' },
  { gates: [9, 52], centers: ['Sacral', 'Root'], name: '專注 (Concentration)' },
  { gates: [10, 20], centers: ['G', 'Throat'], name: '覺醒 (Awakening)' },
  { gates: [10, 34], centers: ['G', 'Sacral'], name: '探索 (Exploration)' },
  { gates: [10, 57], centers: ['G', 'Spleen'], name: '完美形體 (Perfected Form)' },
  { gates: [11, 56], centers: ['Ajna', 'Throat'], name: '好奇 (Curiosity)' },
  { gates: [12, 22], centers: ['Throat', 'SolarPlexus'], name: '開放 (Openness)' },
  { gates: [13, 33], centers: ['G', 'Throat'], name: '浪子 (The Prodigal)' },
  { gates: [16, 48], centers: ['Throat', 'Spleen'], name: '波長 (Wavelength)' },
  { gates: [17, 62], centers: ['Ajna', 'Throat'], name: '接受 (Acceptance)' },
  { gates: [18, 58], centers: ['Spleen', 'Root'], name: '評判 (Judgment)' },
  { gates: [19, 49], centers: ['Root', 'SolarPlexus'], name: '整合 (Synthesis)' },
  { gates: [20, 34], centers: ['Throat', 'Sacral'], name: '魅力 (Charisma)' },
  { gates: [20, 57], centers: ['Throat', 'Spleen'], name: '腦波 (The Brainwave)' },
  { gates: [21, 45], centers: ['Heart', 'Throat'], name: '金錢線 (Money Line)' },
  { gates: [23, 43], centers: ['Throat', 'Ajna'], name: '架構 (Structuring)' },
  { gates: [24, 61], centers: ['Ajna', 'Head'], name: '覺知 (Awareness)' },
  { gates: [25, 51], centers: ['G', 'Heart'], name: '發起 (Initiation)' },
  { gates: [26, 44], centers: ['Heart', 'Spleen'], name: '臣服 (Surrender)' },
  { gates: [27, 50], centers: ['Sacral', 'Spleen'], name: '保存 (Preservation)' },
  { gates: [28, 38], centers: ['Spleen', 'Root'], name: '掙扎 (Struggle)' },
  { gates: [29, 46], centers: ['Sacral', 'G'], name: '發現 (Discovery)' },
  { gates: [30, 41], centers: ['SolarPlexus', 'Root'], name: '識別 (Recognition)' },
  { gates: [32, 54], centers: ['Spleen', 'Root'], name: '蛻變 (Transformation)' },
  { gates: [34, 57], centers: ['Sacral', 'Spleen'], name: '力量 (Power)' },
  { gates: [35, 36], centers: ['Throat', 'SolarPlexus'], name: '無常 (Transitoriness)' },
  { gates: [37, 40], centers: ['SolarPlexus', 'Heart'], name: '社群 (Community)' },
  { gates: [39, 55], centers: ['Root', 'SolarPlexus'], name: '情緒 (Emoting)' },
  { gates: [42, 53], centers: ['Sacral', 'Root'], name: '成熟 (Maturation)' },
  { gates: [47, 64], centers: ['Ajna', 'Head'], name: '抽象 (Abstraction)' },
];
