import { Chess } from "chess.js";
import { pieceValues } from "shared/constants/utils";

const directions = [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dy => ({ dx, dy })))
    .filter(({ dx, dy }) => dx || dy);

export function xRays(fen: string) {
    const grid = new Chess(fen).board();
    const rays = [];
    for (const source of grid.flat()) {
        if (!source || !"brq".includes(source.type)) continue;
        for (const { dx, dy } of directions) {
            const diagonal = dx !== 0 && dy !== 0;
            if (source.type === "b" && !diagonal || source.type === "r" && diagonal) continue;
            let x = source.square.charCodeAt(0) - 97;
            let y = 8 - Number(source.square[1]);
            let front;
            for (let step = 1; step < 8; step++) {
                x += dx;
                y += dy;
                const target = grid[y]?.[x];
                if (target === undefined || target?.color === source.color) break;
                if (!target) continue;
                if (!front) {
                    front = target;
                    continue;
                }
                const near = pieceValues[front.type], far = pieceValues[target.type];
                if (near !== far) {
                    const kind = target.type === "k" ? "absolute" : near < far ? "relative" : "skewer";
                    rays.push({ source, front, target, kind });
                }
                break;
            }
        }
    }
    return rays;
}
