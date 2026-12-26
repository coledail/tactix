import { CSSProperties } from "react";
import type { Move, Square } from "chess.js";

import { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import PlayerProfile from "shared/types/game/PlayerProfile";
import Evaluation from "shared/types/game/position/Evaluation";
import type { PieceTheme } from "@/constants/PieceTheme";

export type Arrow = [from: Square, to: Square, colour: string];

interface BoardProps {
    className?: string;
    style?: CSSProperties;
    profileClassName?: string;
    profileStyle?: CSSProperties;
    whiteProfile?: PlayerProfile;
    blackProfile?: PlayerProfile;
    node?: StateTreeNode;
    flipped?: boolean;
    evaluation?: Evaluation;
    arrows?: Arrow[];
    theme?: {
        lightSquareColour?: string;
        darkSquareColour?: string;
        pieceSet?: PieceTheme;
    };
    piecesDraggable?: boolean;
    enableClassifications?: boolean;

    onAddMove?: (move: Move) => boolean;
}

export default BoardProps;
