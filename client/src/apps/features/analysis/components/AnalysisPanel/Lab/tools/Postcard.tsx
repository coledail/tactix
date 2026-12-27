import React, { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useSettingsStore from "@/stores/SettingsStore";
import { usePieceTheme } from "@/lib/pieceThemes";
import * as ground from "@analysis/components/Board/Ground.module.css";
import type { ToolProps } from "..";
import * as styles from "../Lab.module.css";

const roles = { k: "king", q: "queen", b: "bishop", n: "knight", r: "rook", p: "pawn" };

// Read the same bundled sprites as Chessground, independent of animations on the live board.
async function loadSprites(element: HTMLDivElement) {
    const images = new Map<string, HTMLImageElement>();
    await Promise.all(Array.from(element.children, async piece => {
        const image = new Image();
        const background = getComputedStyle(piece).backgroundImage;
        image.src = background.slice(5, -2);
        await image.decode();
        images.set(piece.className, image);
    }));
    return images;
}

export default function Postcard({ node }: ToolProps) {
    const { t } = useTranslation("labPostcard");
    const flipped = useAnalysisBoardStore(state => state.boardFlipped);
    const theme = useSettingsStore(state => state.settings.themes);
    const { resolvedTheme } = usePieceTheme(theme.piece);
    const sprites = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [images, setImages] = useState<Map<string, HTMLImageElement>>();
    const [error, setError] = useState(false);
    const [caption, setCaption] = useState("");
    const { fen } = node.state;
    const turn = t(fen.split(" ")[1] === "w" ? "white" : "black");

    useEffect(() => {
        let active = true;
        setImages(undefined);
        setError(false);
        loadSprites(sprites.current!).then(result => {
            if (active) setImages(result);
        }).catch(() => {
            if (active) setError(true);
        });
        return () => {
            active = false;
        };
    }, [resolvedTheme]);

    useEffect(() => {
        if (!images) return;
        const ctx = canvas.current!.getContext("2d")!;
        ctx.fillStyle = "#1b1e20";
        ctx.fillRect(0, 0, 1080, 1200);
        ctx.fillStyle = "#fdc57e";
        ctx.font = "bold 42px Noto Sans, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("tactix", 60, 66);
        ctx.fillStyle = "#f3f0eb";
        ctx.textAlign = "right";
        ctx.fillText(turn, 1020, 66, 700);
        ctx.textAlign = "center";
        ctx.fillText(caption.trim(), 540, 1152, 980);

        const squares = new Chess(fen).board().flat();
        if (flipped) squares.reverse();
        ctx.font = "28px monospace";
        squares.forEach((piece, index) => {
            const col = index % 8, row = Math.floor(index / 8);
            const x = 60 + col * 120, y = 100 + row * 120;
            ctx.fillStyle = "#f3f0eb";
            if (!col) ctx.fillText(String(flipped ? row + 1 : 8 - row), 30, y + 70);
            if (!row) ctx.fillText("abcdefgh"[flipped ? 7 - col : col], x + 60, 1096);
            ctx.fillStyle = (row + col) % 2 ? theme.board.darkSquareColour : theme.board.lightSquareColour;
            ctx.fillRect(x, y, 120, 120);
            if (piece) {
                const key = roles[piece.type] + (piece.color === "w" ? " white" : " black");
                ctx.drawImage(images.get(key)!, x, y, 120, 120);
            }
        });
    }, [images, theme.board, fen, flipped, turn, caption]);

    function download() {
        const link = document.createElement("a");
        link.download = "tactix.png";
        link.href = canvas.current!.toDataURL();
        link.click();
    }

    return <>
        <div ref={sprites} className={"cg-wrap " + ground.surface} style={{ display: "none" }}
            aria-hidden="true" data-pieces={resolvedTheme}>
            {Object.values(roles).flatMap(role => ["white", "black"].map(side =>
                React.createElement("piece", { key: role + side, className: role + " " + side })))}
        </div>
        <input placeholder={t("caption")} aria-label={t("caption")} maxLength={48} value={caption}
            onChange={event => setCaption(event.target.value)}/>
        <canvas ref={canvas} width={1080} height={1200} aria-label={t("title")}
            style={{ width: "min(100%, 300px)", justifySelf: "center" }}/>
        {error ? <p role="alert">{t("error")}</p>
            : <button className={styles.primary} disabled={!images} onClick={download}>{t("save")}</button>}
    </>;
}
