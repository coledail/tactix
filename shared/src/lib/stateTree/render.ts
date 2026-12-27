import { Chess, BLACK } from "chess.js";
import { trim } from "lodash-es";
import type { ParseTree } from "@mliebelt/pgn-parser";

import {
    StateTreeNode,
    getNodeChain,
    getNodeSiblings
} from "@/types/game/position/StateTreeNode";
import Game from "@/types/game/Game";
import { classifNags } from "@/constants/Classification";

type PGNHeaders = {
    [K in keyof NonNullable<ParseTree["tags"]>]?: string;
};

function getLastNodeResult(root: StateTreeNode) {
    const board = new Chess(
        getNodeChain(root).at(-1)?.state.fen
    );

    if (board.isCheckmate()) {
        return board.turn() == BLACK ? "1-0" : "0-1";
    }

    if (
        board.isDraw()
        || board.isStalemate()
        || board.isThreefoldRepetition()
    ) return "1/2-1/2";

    return "*";
}

function renderHeaders(headers: Record<string, string>) {
    return Object.keys(headers)
        .filter(key => !!headers[key])
        .map(key => `[${key} "${headers[key]}"]`)
        .join("\n");
}

/**
 * @description Renders a state tree into a PGN string. If a game context
 * is provided, headers will be generated from the PGN and other game data.
 * The result may be copied, should the final FEN positions in the state
 * tree and PGN be the same.
 */
function renderStateTree(
    stateTree: StateTreeNode,
    gameContext?: Partial<Game>,
    includeNotes = false
) {
    function renderNode(
        node: StateTreeNode,
        renderVariations = false,
        forceNumber = false
    ) {
        const renderedParts: string[] = [];

        const [, turn, , , , number] = (node.parent ?? stateTree).state.fen.split(" ");
        if (turn === "w" || forceNumber || node.parent === stateTree) {
            renderedParts.push(number + (turn === "w" ? "." : "..."));
        }

        renderedParts.push(node.state.move!.san);

        const nag = node.state.classification
            ? classifNags[node.state.classification]
            : undefined;

        if (nag) renderedParts.push(nag);
        if (includeNotes && node.state.note) {
            renderedParts.push("{" + node.state.note.replace(/[{}\r\n]/g, " ") + "}");
        }

        if (renderVariations) {
            for (const sibling of getNodeSiblings(node)) {
                const renderedSibling = getNodeChain(sibling)
                    .map((node, index) => renderNode(
                        node, index != 0, index == 0
                    ))
                    .join(" ");

                renderedParts.push(`(${renderedSibling})`);
            }
        }

        return renderedParts.join(" ");
    }

    const nodeChain = getNodeChain(stateTree);

    // Render moves text
    const moves = nodeChain
        .filter(node => node.state.move)
        .map(node => renderNode(node, true))
        .join(" ");

    // Render headers from game context
    // Retain PGN result if last FEN of context PGN matches state tree
    let result = getLastNodeResult(stateTree);

    let headers: PGNHeaders = {
        FEN: gameContext?.initialPosition,
        Date: gameContext?.date?.toString(),
        TimeControl: gameContext?.timeControl,
        Variant: gameContext?.variant,
        White: gameContext?.players?.white.username,
        Black: gameContext?.players?.black.username
    };

    if (gameContext?.pgn) {
        // The archive tree is authoritative. A source PGN accepted by the importer
        // may contain annotations or notation unsupported by chess.js.
        try {
            const board = new Chess();
            board.loadPgn(gameContext.pgn);
            const source = board.getHeaders();
            if (nodeChain.at(-1)?.state.fen === board.fen() && source.Result) result = source.Result;
            headers = { ...headers, ...source };
        } catch {
            // Retain the computed result and metadata for the saved line.
        }
    }

    headers.Result = result;
    if (headers.FEN) headers.SetUp = "1";
    return trim(`${renderHeaders(headers)}\n\n${moves} ${result}`);
}

export default renderStateTree;