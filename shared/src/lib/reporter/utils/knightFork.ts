import { Chess, KING, KNIGHT, Move, QUEEN, ROOK, Square } from "chess.js";

import { adaptPieceColour } from "@/constants/PieceColour";
import { setFenTurn } from "@/lib/utils/chess";

// A fork must hit two major targets and survive an immediate legal recapture.
function safeFork(move: Move) {
    const board = new Chess(move.after);
    const targets = board.board().flat().filter(piece =>
        piece && piece.color != move.color
        && (piece.type == KING || piece.type == QUEEN || piece.type == ROOK)
        && board.attackers(piece.square, move.color).includes(move.to)
    );
    if (targets.length < 2) return false;
    return !board.attackers(move.to, board.turn()).some(square =>
        board.moves({ square, verbose: true }).some(reply => reply.to == move.to)
    );
}

export function knightForks(after: Chess, move: Move) {
    if (move.piece != KNIGHT || after.isCheck()) return [];
    // Give the knight a hypothetical second turn to identify the threat.
    const board = new Chess(setFenTurn(after.fen(), adaptPieceColour(move.color)));
    return board.moves({ square: move.to, verbose: true }).filter(safeFork);
}

function allowsFork(reply: Move, from: Square, to: Square) {
    const board = new Chess(reply.after);
    if (board.get(from)?.type != KNIGHT || board.get(from)?.color != board.turn()) return false;
    const followUp = board.moves({ square: from, verbose: true }).find(m => m.to == to);
    return !!followUp && safeFork(followUp);
}

export function defendedFork(after: Chess, move: Move, first: Move, second: Move) {
    return knightForks(after, move).find(fork => {
        const allows = (reply: Move) => allowsFork(reply, move.to, fork.to);
        if (allows(first) || allows(second)) return false;

        // Require the threat to survive a majority of legal replies. Stop as
        // soon as the outcome is known, without doing another engine search.
        const replies = after.moves({ verbose: true });
        let needed = Math.floor(replies.length / 2) + 1;
        for (const [index, reply] of replies.entries()) {
            if (replies.length - index < needed) return false;
            if (allows(reply) && --needed == 0) return true;
        }
        return false;
    });
}
