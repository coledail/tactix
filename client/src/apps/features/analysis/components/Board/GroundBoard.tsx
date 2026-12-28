import React, { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { SQUARES } from "chess.js";
import useSettingsStore from "@/stores/SettingsStore";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import { useTranslation } from "react-i18next";
import { clockHistory } from "../AnalysisPanel/Lab/clocks";
import { material } from "../AnalysisPanel/Lab/material";
import { inspectDraw } from "../AnalysisPanel/Lab/draw";
import { Chessground } from "@lichess-org/chessground";
import * as draw from "@lichess-org/chessground/draw";
import type { Api } from "@lichess-org/chessground/api";
import type { Move, Square } from "chess.js";
import "@lichess-org/chessground/assets/chessground.base.css";
import "@lichess-org/chessground/assets/chessground.cburnett.css";

import pawn from "@assets/img/icons/chess-pawn.svg";
import knight from "@assets/img/icons/chess-knight.svg";
import bishop from "@assets/img/icons/chess-bishop.svg";
import rook from "@assets/img/icons/chess-rook.svg";
import queen from "@assets/img/icons/chess-queen.svg";
import { defaultRootNode } from "shared/constants/utils";
import { parseUciMove } from "shared/lib/utils/chess";
import { classificationColours, classificationImages } from "@analysis/constants/classifications";
import PlayerProfile from "@/components/chess/PlayerProfile";
import { defaultPieceTheme } from "@/constants/PieceTheme";
import { isTactixBoard } from "@/constants/TactixBoard";
import { usePieceTheme } from "@/lib/pieceThemes";
import EvaluationBar from "../EvaluationBar";
import type BoardProps from "./BoardProps";
import { groundPosition } from "./groundPosition";
import * as styles from "./Board.module.css";
import * as ground from "./Ground.module.css";

const pieceIcons = { p: pawn, n: knight, b: bishop, r: rook, q: queen };
const roles = { q: "queen", r: "rook", b: "bishop", n: "knight" } as const;

function squarePosition(square: Square, flipped: boolean) {
    const x = square.charCodeAt(0) - 97;
    const y = 8 - Number(square[1]);
    return { left: (flipped ? 7 - x : x) * 12.5 + "%", top: (flipped ? 7 - y : y) * 12.5 + "%" };
}

interface SurfaceProps {
    fen: string;
    uci?: string;
    flipped: boolean;
    draggable: boolean;
    arrows: BoardProps["arrows"];
    onMove: BoardProps["onAddMove"];
}

// React owns the surrounding UI. Chessground owns the board DOM and gestures.
const Surface = memo(function Surface({ fen, uci, flipped, draggable, arrows, onMove }: SurfaceProps) {
    const element = useRef<HTMLDivElement>(null);
    const api = useRef<Api>();
    const hold = useRef<number>();
    const [promotion, setPromotion] = useState<Move[]>();
    const { color, moves, dests } = useMemo(() => groundPosition(fen), [fen]);
    const position = useMemo(() => {
        const last = uci && parseUciMove(uci);
        return {
            fen, turnColor: color, movable: { color, dests },
            lastMove: last ? [last.from, last.to] : undefined
        };
    }, [fen, uci, color, dests]);

    useLayoutEffect(() => {
        const board = Chessground(element.current!, {
            ...position,
            orientation: flipped ? "black" : "white",
            blockTouchScroll: true,
            animation: { duration: 125 },
            premovable: { enabled: false },
            draggable: { enabled: draggable, showGhost: false },
            movable: { ...position.movable, free: false, rookCastle: false },
            drawable: { eraseOnMovablePieceClick: true }
        });
        board.state.drawable.brushes.green.color = "var(--color-drawn-arrow)";
        api.current = board;
        return () => {
            clearTimeout(hold.current);
            draw.cancel(board.state);
            board.cancelMove();
            board.destroy();
            api.current = undefined;
        };
    }, []);

    function finish(move?: Move) {
        setPromotion(undefined);
        if (!move || !onMove?.(move)) api.current?.set(position);
    }

    useLayoutEffect(() => {
        const board = api.current!;
        let active = true;
        clearTimeout(hold.current);
        draw.cancel(board.state);
        board.cancelMove();
        setPromotion(undefined);
        board.set({
            ...position,
            movable: {
                ...position.movable,
                events: {
                    after(from, to) {
                        // Chessground dispatches after the move, possibly after navigation.
                        if (!active) return;
                        const choices = moves.filter(m => m.from === from && m.to === to);
                        if (choices[0]?.promotion) setPromotion(choices);
                        else finish(choices[0]);
                    }
                }
            }
        });
        return () => {
            active = false;
        };
    }, [position, moves, onMove]);

    useLayoutEffect(() => {
        api.current!.set({ orientation: flipped ? "black" : "white", draggable: { enabled: draggable } });
    }, [flipped, draggable]);

    useLayoutEffect(() => {
        const board = api.current!;
        const brushes = board.state.drawable.brushes;
        board.setAutoShapes((arrows ?? []).map(([orig, dest, colour]) => {
            const brush = colour?.startsWith("#") ? "alternative" : "continuation";
            brushes[brush] = { key: brush, color: colour ?? "var(--color-continuation-arrow)", opacity: 1, lineWidth: 10 };
            return { orig, dest, brush };
        }));
    }, [arrows]);

    // Chessground handles the rest of a drawing gesture once started.
    // A moving finger keeps its normal drag, a stationary hold starts a mark.
    function startHold({ nativeEvent }: React.TouchEvent) {
        clearTimeout(hold.current);
        if (nativeEvent.touches.length !== 1) return;
        hold.current = window.setTimeout(() => {
            const board = api.current!;
            board.cancelMove();
            draw.start(board.state, nativeEvent);
        }, 450);
    }

    const target = promotion && squarePosition(promotion[0].to, flipped);
    return <>
        <div ref={element} className={ground.board} aria-label={fen}
            onTouchStart={startHold}
            onTouchMove={() => clearTimeout(hold.current)}
            onTouchEnd={() => clearTimeout(hold.current)}
            onTouchCancel={() => {
                clearTimeout(hold.current);
                draw.cancel(api.current!.state);
                api.current!.cancelMove();
            }} />
        {promotion && target && <div className={`cg-wrap ${ground.picker}`}
            onClick={() => finish()}>
            <div className={ground.options} style={{
                left: target.left,
                flexDirection: target.top === "0%" ? "column" : "column-reverse",
                top: target.top === "0%" ? 0 : "50%"
            }}>
                {Object.entries(roles).map(([symbol, role]) => <button
                    key={symbol} aria-label={role} type="button"
                    onClick={event => {
                        event.stopPropagation();
                        finish(promotion.find(m => m.promotion === symbol));
                    }}
                >{React.createElement("piece", { className: color + " " + role })}</button>)}
            </div>
        </div>}
    </>;
});

export default function GroundBoard({
    className, style, profileClassName, profileStyle, whiteProfile, blackProfile,
    theme, piecesDraggable = true, node = defaultRootNode, flipped = false,
    evaluation, arrows, enableClassifications = true, onAddMove
}: BoardProps) {
    const { resolvedTheme } = usePieceTheme(theme?.pieceSet ?? defaultPieceTheme);
    const { fen, move, classification, moveColour } = node.state;
    const inspection = useAnalysisBoardStore(state => state.inspection);
    const mask = useSettingsStore(state => state.settings.themes.blindfold);
    const game = useAnalysisGameStore(state => state.analysisGame);
    const open = useAnalysisGameStore(state => state.gameAnalysisOpen);
    const { t } = useTranslation("analysis");
    const clocks = useMemo(() => new Map(clockHistory(game.stateTree, game.pgn)
        .map(row => [row.node.id, row])), [game.stateTree, game.pgn]);
    const drawInfo = useMemo(() => open ? inspectDraw(node) : undefined, [node, open]);
    const difference = useMemo(() => material(fen), [fen]);
    function details(side: "white" | "black") {
        if (!open) return;
        const last = node.state.moveColour === side ? node : node.parent;
        const clock = last && clocks.get(last.id);
        const pieces = difference[side];
        const lead = side === "white" ? difference.balance : -difference.balance;
        if (!pieces.length && !clock) return null;
        return <span className={styles.details}>
            {pieces.length > 0 && <span className={styles.material} title={t("reviewTools.material")}>
                {pieces.map((piece, index) => <img key={index} src={pieceIcons[piece]} alt={piece.toUpperCase()}
                    className={piece === pieces[index - 1] ? styles.repeat : undefined}/>)}
                {lead > 0 && <strong>+{lead}</strong>}
            </span>}
            {clock && <strong title={clock.spent === undefined ? undefined : t("reviewTools.spent") + " " + clock.spent + "s"}>
                ◷ {Math.floor(clock.time / 60)}:{String(Math.floor(clock.time % 60)).padStart(2, "0")}
            </strong>}
        </span>;
    }
    const top = flipped ? whiteProfile : blackProfile;
    const bottom = flipped ? blackProfile : whiteProfile;
    const colours = {
        "--light": theme?.lightSquareColour ?? "#f0d9b5",
        "--dark": theme?.darkSquareColour ?? "#b58863",
        "--notation": isTactixBoard(theme) ? "var(--color-text-muted)" : undefined,
        "--last": enableClassifications && classification ? classificationColours[classification] : "var(--color-accent)"
    } as React.CSSProperties;

    return <div className={`${styles.wrapper} ${className}`} style={style}>
        {top && <div className={`${styles.profile} ${profileClassName}`}
            style={{ borderRadius: "7px 7px 0 0", ...profileStyle }}>
            <PlayerProfile profile={top} />{details(flipped ? "white" : "black")}
        </div>}
        <div className={styles.boardContainer}>
            {evaluation && <EvaluationBar evaluation={evaluation}
                moveColour={moveColour} flipped={flipped} />}
            <div className={ground.surface} data-mask={mask === "off" ? undefined : mask} data-pieces={resolvedTheme} style={colours}>
                <Surface fen={fen} uci={move?.uci} flipped={flipped}
                    draggable={piecesDraggable} arrows={arrows} onMove={onAddMove} />
                {inspection && <div className={ground.inspection}>
                    {(flipped ? [...SQUARES].reverse() : SQUARES).map(square =>
                        <button key={square} aria-label={square} aria-pressed={inspection.target === square}
                            style={{ backgroundColor: inspection.colors[square] }}
                            onClick={() => inspection.select(square)}/>)}
                </div>}
                {enableClassifications && classification && move?.uci && <img
                    className={ground.badge} alt="" src={classificationImages[classification]}
                    style={squarePosition(parseUciMove(move.uci).to, flipped)} />}
            </div>
        </div>
        {bottom && <div className={`${styles.profile} ${profileClassName}`}
            style={{ borderRadius: "0 0 7px 7px", ...profileStyle }}>
            <PlayerProfile profile={bottom} />
            {drawInfo && drawInfo.status !== "mate" && (drawInfo.status !== "live"
                || drawInfo.clock >= 90 || drawInfo.visits.length >= 2 || drawInfo.candidates.length > 0) &&
                <span className={styles.draw} title={t("labDraw.hint")}>
                    {drawInfo.status !== "live" ? t("labDraw." + drawInfo.status)
                        : drawInfo.candidates.length ? t("labDraw.before") + " " + drawInfo.candidates.join(", ")
                            : drawInfo.clock >= 90 ? drawInfo.clock + "/100" : t("labDraw.visits") + " " + drawInfo.visits.length}
                </span>}
            {details(flipped ? "black" : "white")}
        </div>}
    </div>;
}
