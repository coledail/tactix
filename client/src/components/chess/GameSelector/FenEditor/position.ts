import { Chess, DEFAULT_POSITION, SQUARES, validateFen } from "chess.js";

export function setup(fen = "") {
    const text = fen.trim();
    const [board, side, rights, ep, half, full] = (validateFen(text).ok ? text : DEFAULT_POSITION).split(/\s+/);
    const cells = board.replaceAll("/", "").replace(/\d/g, n => ".".repeat(Number(n))).split("");
    return { cells, side, rights, ep, half, full };
}

export function possibleRights(cells: string[]) {
    return [
        cells[60] === "K" && cells[63] === "R" ? "K" : "",
        cells[60] === "K" && cells[56] === "R" ? "Q" : "",
        cells[4] === "k" && cells[7] === "r" ? "k" : "",
        cells[4] === "k" && cells[0] === "r" ? "q" : ""
    ].join("");
}

export function compose({ cells, side, rights, ep, half, full }: ReturnType<typeof setup>) {
    const rows = cells.join("").match(/.{8}/g)!;
    const placement = rows.join("/").replace(/\.+/g, spaces => String(spaces.length));
    const castling = [...possibleRights(cells)].filter(right => rights.includes(right)).join("");
    const fen = [placement, side, castling || "-", ep, half, full].join(" ");
    if (!validateFen(fen).ok) return;
    for (const sidePieces of [/[KQRBNP]/g, /[kqrbnp]/g]) {
        const pieces = placement.match(sidePieces)!;
        if (pieces.length > 16 || pieces.filter(piece => piece.toLowerCase() === "p").length > 8) return;
    }
    const board = new Chess(fen);
    // The player who just moved cannot have left their own king in check.
    const king = SQUARES[cells.indexOf(side === "w" ? "k" : "K")];
    if (board.isAttacked(king, board.turn())) return;
    return fen;
}
