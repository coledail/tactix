import type { Square } from "chess.js";
import type { PieceTheme } from "@/constants/PieceTheme";
import { assetRoot } from "@/lib/assets";
import { file, row } from "./geometry";

const images = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(url: string) {
    let result = images.get(url);
    if (!result) {
        result = new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error("Failed to load " + url));
            image.src = url;
        });
        images.set(url, result);
    }
    return result;
}

const sets = new Map<PieceTheme, Promise<Map<string, HTMLImageElement>>>();

export function loadPieces(theme: PieceTheme) {
    let result = sets.get(theme);
    if (!result) {
        const keys = ["w", "b"].flatMap(side => [..."KQRBNP"].map(type => side + type));
        result = Promise.all(keys.map(async key => {
            const name = theme === "standard" && key[1] === "K"
                ? (key[0] === "w" ? "white_king" : "black_king") : key;
            const image = await loadImage(assetRoot + "img/pieces/" + theme + "/" + name + ".svg");
            return [key, image] as const;
        })).then(entries => new Map(entries));
        sets.set(theme, result);
    }
    return result;
}

export function drawArrow(
    ctx: CanvasRenderingContext2D, from: Square, to: Square, flipped: boolean, colour: string
) {
    const x = file(from, flipped), y = row(from, flipped);
    const dx = file(to, flipped) - x, dy = row(to, flipped) - y;
    ctx.save();
    ctx.translate(x + 0.5, y + 0.5);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = colour;
    const end = Math.hypot(dx, dy);
    ctx.beginPath();
    ctx.moveTo(0, -0.08);
    ctx.lineTo(end - 0.42, -0.08);
    ctx.lineTo(end - 0.42, -0.24);
    ctx.lineTo(end, 0);
    ctx.lineTo(end - 0.42, 0.24);
    ctx.lineTo(end - 0.42, 0.08);
    ctx.lineTo(0, 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}
