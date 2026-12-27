import React, { useEffect, useRef, useState } from "react";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import { getGameAccuracy } from "shared/lib/reporter/accuracy";
import { classificationImages, classificationNames } from "@analysis/constants/classifications";
import { stringifyEvaluation } from "shared/lib/utils/chess";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import { positionLink } from "@/lib/positionLink";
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
    const { t } = useTranslation("analysis");
    const { t: tr } = useTranslation("analysis", { keyPrefix: "reviewTools" });
    const game = useAnalysisGameStore(state => state.analysisGame);
    const [flipped, flip] = useState(useAnalysisBoardStore.getState().boardFlipped);
    const [format, setFormat] = useState("portrait");
    const [mode, setMode] = useState("position");
    const puzzle = mode === "puzzle";
    const source = puzzle ? node.parent ?? node : node;
    const [title, setTitle] = useState("");
    const [background, setBackground] = useState("#1b1e20");
    const [accent, setAccent] = useState("#fdc57e");
    const [options, setOptions] = useState({ coordinates: true, highlight: true, grade: true, players: false,
        branding: true, evaluation: false, arrow: false });
    const theme = useSettingsStore(state => state.settings.themes);
    const [pieceSet, setPieceSet] = useState(theme.piece);
    const [light, setLight] = useState(theme.board.lightSquareColour);
    const [dark, setDark] = useState(theme.board.darkSquareColour);
    const { resolvedTheme } = usePieceTheme(pieceSet);
    const sprites = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [images, setImages] = useState<Map<string, HTMLImageElement>>();
    const [error, setError] = useState(false);
    const [caption, setCaption] = useState("");
    const { fen, move, classification } = source.state;
    const badge = !puzzle && options.grade && classification ? classificationImages[classification] : "";
    const [icon, setIcon] = useState<HTMLImageElement>();
    useEffect(() => {
        setIcon(undefined);
        if (!badge) return;
        const image = new Image();
        image.src = badge;
        let active = true;
        image.decode().then(() => {
            if (active) setIcon(image);
        }).catch(() => {
            if (active) setError(true);
        });
        return () => {
            active = false;
        };
    }, [badge]);
    const width = format === "landscape" ? 1600 : format === "square" ? 1200 : 1080;
    const evaluation = getTopEngineLine(source.state.engineLines)?.evaluation;
    const accuracy = getGameAccuracy(game.stateTree);
    function player(side: "white" | "black") {
        const { username, rating } = game.players[side];
        return username + (rating ? " (" + rating + ")" : "")
            + (mode === "review" && Number.isFinite(accuracy[side]) ? " " + accuracy[side].toFixed(1) + "%" : "");
    }
    const players = player("white") + " — " + player("black");
    const turn = t(fen.split(" ")[1] === "w" ? "labPostcard.white" : "labPostcard.black");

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
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, width, 1200);
        ctx.save();
        ctx.translate((width - 1080) / 2, 0);
        const ink = [1, 3, 5].reduce((sum, i) => sum + parseInt(background.slice(i, i + 2), 16), 0)
            > 390 ? "#141414" : "#ffffff";
        ctx.fillStyle = accent;
        ctx.font = "bold 40px Noto Sans, sans-serif";
        ctx.textAlign = "left";
        const grade = badge && classification ? t(classificationNames[classification]) : "";
        const heading = mode === "solution" && move ? move.san + " " + grade : "";
        ctx.fillText(title.trim() || heading || (options.branding ? "tactix" : ""), 60, 65, 590);
        ctx.fillStyle = ink;
        ctx.textAlign = "right";
        ctx.fillText(turn + (!puzzle && options.evaluation && evaluation
            ? " | " + stringifyEvaluation(evaluation, false, 1) : ""), 1020, 65, 350);
        ctx.textAlign = "center";
        ctx.font = "bold 32px Noto Sans, sans-serif";
        if (options.players || mode === "review") ctx.fillText(players, 540, 1135, 980);
        ctx.fillText(caption.trim(), 540, 1180, 980);
        const squares = new Chess(fen).board().flat();
        if (flipped) squares.reverse();
        ctx.font = "28px monospace";
        const coords = (square: string) => {
            const file = square.charCodeAt(0) - 97, rank = 8 - Number(square[1]);
            return [60 + (flipped ? 7 - file : file) * 120, 100 + (flipped ? 7 - rank : rank) * 120];
        };
        const from = move && coords(move.uci.slice(0, 2)), to = move && coords(move.uci.slice(2, 4));
        squares.forEach((piece, index) => {
            const col = index % 8, row = Math.floor(index / 8);
            const x = 60 + col * 120, y = 100 + row * 120;
            ctx.fillStyle = ink;
            if (options.coordinates && !col) ctx.fillText(String(flipped ? row + 1 : 8 - row), 30, y + 70);
            if (options.coordinates && !row) ctx.fillText("abcdefgh"[flipped ? 7 - col : col], x + 60, 1096);
            ctx.fillStyle = (row + col) % 2 ? dark : light;
            ctx.fillRect(x, y, 120, 120);
            if (!puzzle && options.highlight && [from, to].some(p => p && p[0] === x && p[1] === y)) {
                ctx.fillStyle = accent + "99";
                ctx.fillRect(x, y, 120, 120);
            }
            if (piece) {
                const key = roles[piece.type] + (piece.color === "w" ? " white" : " black");
                ctx.drawImage(images.get(key)!, x, y, 120, 120);
            }
        });
        if (!puzzle && options.arrow && from && to) {
            ctx.save();
            ctx.translate(from[0] + 60, from[1] + 60);
            ctx.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]));
            const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
            ctx.fillStyle = accent + "dd";
            ctx.fillRect(0, -8, d - 38, 16);
            ctx.beginPath();
            ctx.moveTo(d, 0);
            ctx.lineTo(d - 40, -26);
            ctx.lineTo(d - 40, 26);
            ctx.fill();
            ctx.restore();
        }
        if (badge && icon && to) ctx.drawImage(icon, to[0] + 78, to[1] - 14, 58, 58);
        ctx.restore();
    }, [images, background, width, accent, title, mode, move, badge, classification, options, turn, puzzle,
        evaluation, players, caption, fen, flipped, light, dark, icon, t]);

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
        <div className={styles.row}>
            {["position", "solution", "puzzle", "review"].map(key => <button key={key}
                aria-pressed={mode === key} disabled={key === "solution" && !node.parent}
                onClick={() => setMode(key)}>{tr(key)}</button>)}
        </div>
        <input placeholder={tr("title")} aria-label={tr("title")} maxLength={48} value={title}
            onChange={event => setTitle(event.target.value)}/>
        <input placeholder={t("labPostcard.caption")} aria-label={t("labPostcard.caption")} maxLength={48} value={caption}
            onChange={event => setCaption(event.target.value)}/>
        <details>
            <summary>{tr("custom")}</summary>
            <div className={styles.row}>
                <select aria-label={tr("format")} value={format} onChange={event => setFormat(event.target.value)}>
                    {["portrait", "square", "landscape"].map(key => <option key={key} value={key}>{tr(key)}</option>)}
                </select>
                <select aria-label={tr("pieces")} value={pieceSet} onChange={event => setPieceSet(event.target.value as typeof pieceSet)}>
                    <option value="standard">Standard</option><option value="merida">Merida</option>
                </select>
                <button aria-pressed={flipped} onClick={() => flip(!flipped)}>{t("analysis:optionsToolbar.flipBoard")}</button>
                {([["background", background, setBackground], ["accent", accent, setAccent],
                    ["light", light, setLight], ["dark", dark, setDark]] as const).map(([key, value, change]) =>
                    <label key={key}>{tr(key)} <input type="color" value={value} style={{ padding: 1 }}
                        onChange={event => change(event.target.value)}/></label>)}
                {(Object.keys(options) as (keyof typeof options)[]).map(key =>
                    <label key={key}><input type="checkbox" checked={options[key]}
                        disabled={puzzle && ["grade", "arrow", "evaluation", "highlight"].includes(key)}
                        onChange={() => setOptions({ ...options, [key]: !options[key] })}/>{tr(key)}</label>)}
            </div>
        </details>
        {puzzle && <input readOnly value={positionLink(location.href, fen)} aria-label={tr("puzzle")}
            onClick={event => event.currentTarget.select()}/>}
        <canvas ref={canvas} width={width} height={1200} aria-label={t("labPostcard.title")}
            style={{ width: "min(100%, 300px)", justifySelf: "center" }}/>
        {error ? <p role="alert">{t("labPostcard.error")}</p>
            : <button className={styles.primary} disabled={!images || (!!badge && !icon)} onClick={download}>{t("labPostcard.save")}</button>}
    </>;
}
