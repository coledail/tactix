import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { compareMoves } from "../shared/src/lib/reporter/comparison.ts";
import { defaultGap, qualifies } from "../shared/src/lib/reporter/classification/trickyPolicy.ts";

const args = process.argv.slice(2);
const directory = args.find(arg => !arg.startsWith("--")) || "comparisons";
const holdout = args.includes("--holdout");
const replay = args.includes("--replay");
const seen = new Set();
const rows = [];
let games = 0;

async function reclassify(game) {
    const { getGameAnalysis } = await import("../shared/dist/lib/reporter/report.js");
    const { boardStateSchema } = await import("../shared/dist/types/game/position/BoardState.js");
    const nodes = game.positions.map((state, i) => ({
        id: String(i), state: boardStateSchema.parse(state), mainline: true, children: []
    }));
    for (let i = 1; i < nodes.length; i++) {
        nodes[i].parent = nodes[i - 1];
        nodes[i - 1].children.push(nodes[i]);
    }
    getGameAnalysis(nodes[0], { ratings: game.ratings });
    return nodes.slice(1).map(({ state }, i) => ({
        ...game.rows[i], predicted: state.classification,
        original: state.trickyDetails?.original || state.classification,
        bestDefense: state.trickyDetails?.bestDefense,
        followUp: state.trickyDetails?.followUp,
        motif: state.trickyDetails?.motif, responseGap: state.trickyDetails?.responseGap
    }));
}

for (const file of readdirSync(directory).filter(name => name.endsWith(".json")).sort()) {
    const game = JSON.parse(readFileSync(join(directory, file), "utf8").replace(/^\uFEFF/, ""));
    if (game.format !== "tactix-1" || !Array.isArray(game.rows)
        || game.positions?.length !== game.rows.length + 1
        || game.rows.some((row, i) => row.ply !== i + 1
            || !row.san || row.san !== game.positions[i + 1].move?.san)) {
        throw Error("Invalid or misaligned comparison: " + file);
    }
    const key = createHash("sha256").update(JSON.stringify([
        game.positions[0].fen, game.positions.slice(1).map(pos => pos.move.uci)
    ])).digest("hex");
    if (seen.has(key)) throw Error("Duplicate game: " + file);
    seen.add(key);
    if ((parseInt(key.slice(0, 8), 16) % 5 === 0) !== holdout) continue;
    games++;
    const predictions = replay ? await reclassify(game) : game.rows;
    rows.push(...predictions.map(row => ({ ...row, file, source: game.source })));
}

const report = compareMoves(rows);
function byRating(minimum, maximum) {
    const subset = rows.filter(row => minimum === null
        ? !row.rating : row.rating >= minimum && row.rating < maximum);
    const { scored, tp, fp, fn, precision, recall, f1 } = compareMoves(subset);
    return { scored, tp, fp, fn, precision, recall, f1 };
}
const ratings = {
    under1000: byRating(1, 1000), intermediate: byRating(1000, 1800),
    overOrEqual1800: byRating(1800, Infinity), unknown: byRating(null, null)
};
const result = { split: holdout ? "holdout" : "tuning", games, ratings, ...report };
// Sweep only the training partition. Never automatically change production settings.
if (!holdout && report.tp + report.fn && report.tn + report.fp) {
    result.sweep = [0.06, 0.08, defaultGap, 0.12, 0.14, 0.16].map(gap => {
        const adjusted = rows.map(row => {
            if (!row.predicted || !row.motif || row.responseGap == null) return row;
            return { ...row, predicted: qualifies(row, row.rating, gap) ? "tricky" : "not-tricky" };
        });
        const { precision, recall, f1, fp, fn } = compareMoves(adjusted);
        return { gap, precision, recall, f1, fp, fn };
    });
}
console.log(JSON.stringify(result, null, 2));
