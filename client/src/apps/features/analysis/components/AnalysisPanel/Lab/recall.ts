import { Chess } from "chess.js";
import { shuffle } from "lodash-es";

export function recallChoices(fen: string, answer: string) {
    const moves = new Chess(fen).moves();
    if (!moves.includes(answer)) return [];
    const others = shuffle(moves.filter(move => move !== answer));
    return shuffle([answer, ...others.slice(0, 3)]);
}
