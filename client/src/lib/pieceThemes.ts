import { useEffect, useState } from "react";
import type { PieceTheme } from "@/constants/PieceTheme";
import { assetRoot } from "@/lib/assets";
import standardBlackKing from "@assets/img/pieces/standard/black_king.svg";
import standardWhiteKing from "@assets/img/pieces/standard/white_king.svg";

const pieces = [
    "wK", "wQ", "wR", "wB", "wN", "wP",
    "bK", "bQ", "bR", "bB", "bN", "bP"
] as const;

function meridaAsset(piece: typeof pieces[number]) {
    return assetRoot + "img/pieces/merida/" + piece + ".svg";
}

export function kingPreview(theme: PieceTheme, colour: "w" | "b") {
    return theme === "merida"
        ? meridaAsset(colour === "w" ? "wK" : "bK")
        : colour === "w" ? standardWhiteKing : standardBlackKing;
}

// Switch only after the entire set has loaded, to avoid mixed or missing pieces.
type Availability = "loading" | "ready" | "unavailable";
let meridaAvailability: Availability = "loading";
let meridaLoad: Promise<Availability> | undefined;

function loadMerida() {
    if (!meridaLoad) {
        meridaLoad = Promise.all(pieces.map(piece => new Promise<void>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve();
            image.onerror = () => reject(new Error("Missing Merida asset: " + piece));
            image.src = meridaAsset(piece);
        }))).then(
            () => meridaAvailability = "ready",
            () => meridaAvailability = "unavailable"
        );
    }
    return meridaLoad;
}

export function usePieceTheme(theme: PieceTheme) {
    const [availability, setAvailability] = useState(meridaAvailability);
    useEffect(() => {
        if (theme !== "merida") return;
        let active = true;
        loadMerida().then(result => {
            if (active) setAvailability(result);
        });
        return () => {
            active = false;
        };
    }, [theme]);

    return {
        resolvedTheme: theme === "merida" && availability !== "ready"
            ? "standard" as const : theme,
        unavailable: theme === "merida" && availability === "unavailable"
    };
}
