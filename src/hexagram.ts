// 閘門編號即《易經》通行本卦序。每卦記為「上卦下卦」。
const TRIGRAMS: Record<string, string> = {
  乾: '111', 兌: '110', 離: '101', 震: '100',
  巽: '011', 坎: '010', 艮: '001', 坤: '000',
};

const PAIRS = `
乾乾 坤坤 坎震 艮坎 坎乾 乾坎 坤坎 坎坤
巽乾 乾兌 坤乾 乾坤 乾離 離乾 坤艮 震坤
兌震 艮巽 坤兌 巽坤 離震 艮離 艮坤 坤震
乾震 艮乾 艮震 兌巽 坎坎 離離 兌艮 震巽
乾艮 震乾 離坤 坤離 巽離 離兌 坎艮 震坎
艮兌 巽震 兌乾 乾巽 兌坤 坤巽 兌坎 坎巽
兌離 離巽 震震 艮艮 巽艮 震兌 震離 離艮
巽巽 兌兌 巽坎 坎兌 巽兌 震艮 坎離 離坎
`.trim().split(/\s+/);

/** 閘門 → 六爻，由初爻（底）到上爻（頂），true 為陽爻。 */
export function hexagramLines(gate: number): boolean[] {
  const [upper, lower] = PAIRS[gate - 1];
  return [...TRIGRAMS[lower] + TRIGRAMS[upper]].map((bit) => bit === '1');
}
