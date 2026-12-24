import type { PieceTheme } from "@/constants/PieceTheme";

interface BoardColourPresetProps {
    lightSquareColour: string;
    darkSquareColour: string;
    pieceTheme: PieceTheme;
    title?: string;
    selected?: boolean;
    onClick?: () => void;
}

export default BoardColourPresetProps;
