import { parseGame } from "@mliebelt/pgn-parser";
import { Chess } from "chess.js";
import { getNodeChain, type StateTreeNode } from "shared/types/game/position/StateTreeNode";

function seconds(clock?: string) {
    if (!clock || !/^\d+:[0-5]\d:[0-5]\d(?:\.\d+)?$/.test(clock)) return;
    return clock.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

export function clockHistory(root: StateTreeNode, pgn: string) {
    if (!pgn.includes("[%clk")) return [];
    const line = getNodeChain(root);
    const rows = [];
    try {
        const { moves } = parseGame(pgn);
        // Only estimate elapsed time for single-stage controls with known increment.
        const control = pgn.match(/^\[TimeControl "(\d+)(?:\+(\d+))?"\]/m);
        const increment = Number(control?.[2] ?? 0);
        const initial = control && root.state.fen.endsWith(" 0 1") ? Number(control[1]) : undefined;
        const previous = { w: initial, b: initial };
        const board = new Chess(root.state.fen);
        for (const [index, move] of moves.entries()) {
            const node = line[index + 1];
            const side = board.turn();
            const number = board.moveNumber();
            const played = board.move(move.notation.notation);
            if (node?.state.move?.uci !== played.lan) break;

            const time = seconds(move.commentDiag?.clk);
            const before = previous[side];
            previous[side] = time;
            if (time === undefined) continue;
            const spent = control && before !== undefined && before + increment >= time
                ? Math.round((before + increment - time) * 10) / 10 : undefined;
            rows.push({ node, time, spent, label: number + (side === "w" ? "." : "…") + played.san });
        }
    } catch {
        // Archives may contain an edited or unparseable source PGN.
        return [];
    }
    return rows;
}
