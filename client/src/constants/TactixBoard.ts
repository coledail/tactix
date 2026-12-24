// Board presets are persisted as concrete hex colors, independent of UI styling.
export const tactixBoardColours = {
    lightSquareColour: "#50504f",
    darkSquareColour: "#424241"
};

export function isTactixBoard(board?: {
    lightSquareColour?: string;
    darkSquareColour?: string;
}) {
    return board?.lightSquareColour?.toLowerCase() === tactixBoardColours.lightSquareColour
        && board.darkSquareColour?.toLowerCase() === tactixBoardColours.darkSquareColour;
}
