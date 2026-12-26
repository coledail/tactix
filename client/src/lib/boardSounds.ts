import { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import { parseSanMove } from "shared/lib/utils/chess";

import useSettingsStore from "@/stores/SettingsStore";
import { playSound } from "./boardAudio";
import iconMove from "@assets/audio/move.mp3";
import iconCheck from "@assets/audio/check.mp3";
import iconCapture from "@assets/audio/capture.mp3";
import iconCastle from "@assets/audio/castle.mp3";
import iconPromote from "@assets/audio/promote.mp3";
import lichessMove from "@assets/audio/lichess/move.mp3";
import lichessCapture from "@assets/audio/lichess/capture.mp3";

function soundFor(move?: ReturnType<typeof parseSanMove>) {
    if (useSettingsStore.getState().settings.themes.sound === "lichess") {
        return move?.capture ? lichessCapture : lichessMove;
    }
    if (move?.check || move?.checkmate) return iconCheck;
    if (move?.castling) return iconCastle;
    if (move?.promotion) return iconPromote;
    if (move?.capture) return iconCapture;
    return iconMove;
}

export function previewBoardSound() {
    void playSound(soundFor());
}

export default function playBoardSound(node: StateTreeNode) {
    const move = node.state.move;
    if (move) void playSound(soundFor(parseSanMove(move.san)));
}
