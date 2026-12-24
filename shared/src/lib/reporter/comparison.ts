export interface ComparisonRow {
    ply: number;
    san: string;
    predicted?: string;
    original?: string;
    bestDefense?: string;
    followUp?: string;
    reference?: string;
    rating?: number;
    motif?: string;
    responseGap?: number;
}

export function compareMoves(rows: ComparisonRow[]) {
    const scored = rows.filter(row => row.reference && row.predicted);
    let tp = 0, fp = 0, fn = 0, tn = 0;
    const disagreements: ComparisonRow[] = [];
    const confusion: Record<string, number> = {};
    for (const row of scored) {
        const actual = row.reference == "tricky";
        const predicted = row.predicted == "tricky";
        if (actual && predicted) tp++;
        else if (predicted) fp++;
        else if (actual) fn++;
        else tn++;
        const binaryOnly = row.reference == "not-tricky";
        const match = binaryOnly ? !predicted : row.reference == row.predicted;
        if (!match) disagreements.push(row);
        const pair = row.reference + " -> " + row.predicted;
        confusion[pair] = (confusion[pair] || 0) + 1;
    }
    return {
        scored: scored.length, skipped: rows.length - scored.length,
        tp, fp, fn, tn, confusion, disagreements,
        precision: tp + fp ? tp / (tp + fp) : null,
        recall: tp + fn ? tp / (tp + fn) : null,
        f1: 2 * tp + fp + fn ? 2 * tp / (2 * tp + fp + fn) : null
    };
}
