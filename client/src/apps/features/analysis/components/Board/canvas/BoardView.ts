import { Chess, type Move, type Square } from "chess.js";
import type { PieceTheme } from "@/constants/PieceTheme";
import { drawArrow, loadImage, loadPieces } from "./art";
import { choices, choiceSquare, file, row, squareAt } from "./geometry";

export interface ViewProps {
    fen: string;
    parentFen?: string;
    uci?: string;
    highlight?: string;
    icon?: string;
    light: string;
    dark: string;
    muted: boolean;
    pieces: PieceTheme;
    flipped: boolean;
    draggable: boolean;
    arrows?: [Square, Square, string?][];
    onMove?: (move: Move) => boolean;
}

interface Gesture {
    id: number;
    bounds: DOMRect;
    start: Square;
    x: number;
    y: number;
    initialX: number;
    initialY: number;
    toggle: boolean;
    drawing: boolean;
    dragging: boolean;
}

interface Animation {
    from: Square;
    to: Square;
    start: number;
}

export class BoardView {
    private props!: ViewProps;
    private game!: Chess;
    private pieces = new Map<Square, string>();
    private images = new Map<string, HTMLImageElement>();
    private badge?: HTMLImageElement;
    private selected?: Square;
    private legal: Move[] = [];
    private promotion?: Square;
    private gesture?: Gesture;
    private hold?: number;
    private marks = new Set<Square>();
    private arrows = new Map<string, [Square, Square]>();
    private animation?: Animation;
    private frame = 0;
    private dirty = true;
    private destroyed = false;
    private base: CanvasRenderingContext2D;
    private overlay: CanvasRenderingContext2D;
    private colours: Record<string, string> = {};
    private observer = new ResizeObserver(() => this.resize());
    private listeners = new AbortController();

    constructor(base: HTMLCanvasElement, overlay: HTMLCanvasElement) {
        this.base = base.getContext("2d", { alpha: false })!;
        this.overlay = overlay.getContext("2d")!;
        const style = getComputedStyle(base);
        for (const key of ["accent", "board-mark", "drawn-arrow", "continuation-arrow", "overlay-subtle", "text-muted"]) {
            this.colours[key] = style.getPropertyValue("--color-" + key).trim();
        }
        const options = { signal: this.listeners.signal };
        overlay.addEventListener("pointerdown", this.down, options);
        overlay.addEventListener("pointermove", this.move, options);
        overlay.addEventListener("pointerup", this.up, options);
        overlay.addEventListener("pointercancel", this.cancel, options);
        overlay.addEventListener("lostpointercapture", this.cancel, options);
        overlay.addEventListener("contextmenu", event => event.preventDefault(), options);
        window.addEventListener("resize", this.resize, options);
        this.observer.observe(overlay);
    }

    destroy() {
        this.destroyed = true;
        this.listeners.abort();
        this.observer.disconnect();
        cancelAnimationFrame(this.frame);
        this.resetInput();
    }

    private resize = () => {
        const width = this.overlay.canvas.getBoundingClientRect().width;
        const pixels = Math.round(width * window.devicePixelRatio);
        if (!pixels || (pixels === this.overlay.canvas.width && pixels === this.overlay.canvas.height)) return;
        for (const { canvas } of [this.base, this.overlay]) {
            canvas.width = canvas.height = pixels;
        }
        this.resetInput();
        this.schedule();
    };

    update(next: ViewProps) {
        const previous = this.props;
        this.props = next;
        if (previous?.pieces !== next.pieces) {
            loadPieces(next.pieces).then(images => {
                if (this.destroyed || this.props.pieces !== next.pieces) return;
                this.images = images;
                this.schedule();
            });
        }
        if (previous?.icon !== next.icon) {
            this.badge = undefined;
            if (next.icon) loadImage(next.icon).then(image => {
                if (this.destroyed || this.props.icon !== next.icon) return;
                this.badge = image;
                this.schedule();
            });
        }
        if (!previous) this.resize();
        if (previous?.flipped !== next.flipped) this.resetInput();
        if (previous?.fen !== next.fen) {
            const forward = previous && next.parentFen === previous.fen;
            const backward = previous?.parentFen === next.fen;
            this.position(next, forward ? next.uci : backward ? previous.uci : undefined, backward);
        }
        this.schedule();
    }

    private position(next: ViewProps, uci?: string, reverse = false) {
        this.resetInput();
        this.arrows.clear();
        this.marks.clear();
        this.game = new Chess(next.fen);
        this.pieces.clear();
        for (const piece of this.game.board().flat()) {
            if (piece) this.pieces.set(piece.square, piece.color + piece.type.toUpperCase());
        }
        if (uci) {
            const a = uci.slice(0, 2) as Square;
            const b = uci.slice(2, 4) as Square;
            this.animation = { from: reverse ? b : a, to: reverse ? a : b, start: performance.now() };
        }
    }

    private resetInput() {
        const canvas = this.overlay.canvas;
        clearTimeout(this.hold);
        const id = this.gesture?.id;
        this.gesture = undefined;
        if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
        this.promotion = undefined;
        this.animation = undefined;
        this.select();
    }

    private select(square?: Square) {
        this.selected = square;
        this.legal = square ? this.game.moves({ square, verbose: true }) : [];
    }

    private down = (event: PointerEvent) => {
        if (this.gesture || !event.isPrimary || (event.button !== 0 && event.button !== 2)) return;
        event.preventDefault();
        const canvas = this.overlay.canvas;
        const bounds = canvas.getBoundingClientRect();
        const x = (event.clientX - bounds.left) * 8 / bounds.width;
        const y = (event.clientY - bounds.top) * 8 / bounds.height;
        const start = squareAt(x, y, this.props.flipped);
        if (!start) return;
        this.animation = undefined;
        const drawing = event.button === 2;
        const toggle = this.selected === start;
        if (!drawing && !this.promotion) {
            if (!toggle && !this.legal.some(move => move.to === start)) {
                this.select(this.game.get(start)?.color === this.game.turn() ? start : undefined);
            }
        }
        canvas.setPointerCapture(event.pointerId);
        this.gesture = {
            id: event.pointerId, bounds, start, toggle, drawing, dragging: false,
            x, y, initialX: event.clientX, initialY: event.clientY
        };
        // Touch has no right button. Hold still to mark, then slide to draw.
        if (event.pointerType === "touch" && !this.promotion) {
            this.hold = window.setTimeout(() => {
                if (!this.gesture) return;
                this.gesture.drawing = true;
                this.select();
                this.schedule();
            }, 450);
        }
        this.schedule();
    };

    private move = (event: PointerEvent) => {
        const g = this.gesture;
        if (!g || g.id !== event.pointerId || this.promotion) return;
        if (!g.dragging && Math.abs(event.clientX - g.initialX) + Math.abs(event.clientY - g.initialY) < 5) return;
        if (!g.dragging) {
            clearTimeout(this.hold);
            if (!g.drawing && (!this.props.draggable || this.selected !== g.start)) return;
        }
        const first = !g.dragging;
        g.dragging = true;
        g.x = (event.clientX - g.bounds.left) * 8 / g.bounds.width;
        g.y = (event.clientY - g.bounds.top) * 8 / g.bounds.height;
        this.schedule(first);
    };

    private cancel = (event: PointerEvent) => {
        if (this.gesture?.id !== event.pointerId) return;
        this.resetInput();
        this.schedule();
    };

    private up = (event: PointerEvent) => {
        const g = this.gesture;
        if (!g || g.id !== event.pointerId) return;
        clearTimeout(this.hold);
        this.gesture = undefined;
        const end = squareAt(
            (event.clientX - g.bounds.left) * 8 / g.bounds.width,
            (event.clientY - g.bounds.top) * 8 / g.bounds.height, this.props.flipped
        );
        this.schedule();
        if (this.promotion) {
            const to = this.promotion;
            const choice = choices.find((_, i) => choiceSquare(to, i) === end);
            const move = this.legal.find(m => m.to === to && m.promotion === choice);
            this.resetInput();
            if (move && choice) this.play(move, false);
        } else if (g.drawing && end) {
            const key = g.start + end;
            if (end === g.start) {
                if (!this.marks.delete(end)) this.marks.add(end);
            } else if (!this.arrows.delete(key)) {
                this.arrows.set(key, [g.start, end]);
            }
        } else if (!g.drawing) {
            this.marks.clear();
            this.arrows.clear();
            const move = this.legal.find(m => m.to === end);
            if (move?.promotion) this.promotion = end;
            else if (move) this.play(move, !g.dragging);
            else if (g.toggle || g.dragging || !end) this.select();
        }
    };

    private play(move: Move, animate: boolean) {
        const previous = this.props;
        if (!previous.onMove) return;
        // Paint the legal result before handing off to the analysis tree.
        // Its matching FEN will acknowledge the move without replaying it.
        const next = {
            ...previous, fen: move.after, parentFen: previous.fen, uci: move.lan,
            highlight: undefined, icon: undefined, arrows: undefined
        };
        this.props = next;
        this.badge = undefined;
        this.position(next, animate ? move.lan : undefined);
        this.dirty = true;
        this.paint(performance.now());
        if (!previous.onMove(move)) this.update(previous);
    }

    private schedule(baseChanged = true) {
        if (baseChanged) this.dirty = true;
        if (!this.frame) this.frame = requestAnimationFrame(this.render);
    }

    private render = (now: number) => {
        this.frame = 0;
        this.paint(now);
    };

    private paint(now: number) {
        const { flipped } = this.props;
        const g = this.gesture;
        const ctx = this.overlay;
        const unit = ctx.canvas.width / 8;
        const progress = this.animation ? Math.max(0, (now - this.animation.start) / 125) : 0;
        if (progress >= 1) {
            this.animation = undefined;
            this.dirty = true;
        }
        if (this.dirty) {
            this.drawBase(unit);
            this.dirty = false;
        }
        ctx.setTransform(unit, 0, 0, unit, 0, 0);
        ctx.clearRect(0, 0, 8, 8);
        if (this.animation) {
            const { from, to } = this.animation;
            const remaining = (1 - progress) ** 2;
            const x = file(to, flipped), y = row(to, flipped);
            this.piece(ctx, this.pieces.get(to), x + (file(from, flipped) - x) * remaining,
                y + (row(from, flipped) - y) * remaining);
            this.schedule(false);
        }
        if (g?.dragging) {
            const target = squareAt(g.x, g.y, flipped);
            if (g.drawing) {
                if (target && target !== g.start) {
                    drawArrow(ctx, g.start, target, flipped, this.colours["drawn-arrow"]);
                }
            } else {
                if (target) {
                    ctx.fillStyle = this.colours["overlay-subtle"];
                    ctx.fillRect(file(target, flipped), row(target, flipped), 1, 1);
                }
                this.piece(ctx, this.pieces.get(g.start), g.x - 0.5, g.y - 0.5);
            }
        }
        if (this.promotion) {
            ctx.fillStyle = "rgba(0,0,0,0.45)";
            ctx.fillRect(0, 0, 8, 8);
            const x = file(this.promotion, flipped);
            for (const [i, type] of choices.entries()) {
                const y = row(choiceSquare(this.promotion, i), flipped);
                ctx.fillStyle = "white";
                ctx.fillRect(x, y, 1, 1);
                this.piece(ctx, this.game.turn() + type.toUpperCase(), x, y);
            }
        }
    }

    private piece(ctx: CanvasRenderingContext2D, name: string | undefined, x: number, y: number) {
        const image = name && this.images.get(name);
        if (image) ctx.drawImage(image, x, y, 1, 1);
    }

    // Stationary pieces, coordinates and marks stay on the lower canvas
    // throughout a drag. Only the upper canvas changes with pointer movement.
    private drawBase(unit: number) {
        const ctx = this.base;
        const { light, dark, muted, flipped, uci, highlight, arrows } = this.props;
        const from = uci?.slice(0, 2);
        const to = uci?.slice(2, 4) as Square | undefined;
        const g = this.gesture;
        const moving = g?.dragging && !g.drawing ? g.start : this.animation?.to;
        ctx.setTransform(unit, 0, 0, unit, 0, 0);
        ctx.font = "bold 0.19px sans-serif";
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                const square = squareAt(x, y, flipped)!;
                const odd = (x + y) % 2;
                ctx.fillStyle = odd ? dark : light;
                ctx.fillRect(x, y, 1 + 1 / unit, 1 + 1 / unit);
                if (square === from || square === to || square === this.selected) {
                    ctx.fillStyle = square === this.selected ? this.colours.accent : highlight ?? this.colours.accent;
                    ctx.globalAlpha = 0.5;
                    ctx.fillRect(x, y, 1, 1);
                    ctx.globalAlpha = 1;
                }
                if (this.marks.has(square) || (g?.drawing && square === g.start && !g.dragging)) {
                    ctx.fillStyle = this.colours["board-mark"];
                    ctx.globalAlpha = 0.8;
                    ctx.fillRect(x, y, 1, 1);
                    ctx.globalAlpha = 1;
                }
                if (x === 0 || y === 7) {
                    ctx.fillStyle = muted ? this.colours["text-muted"] : odd ? light : dark;
                    if (!x) ctx.fillText(square[1], 0.04, y + 0.19);
                    if (y === 7) ctx.fillText(square[0], x + 0.84, 7.95);
                }
                if (square !== moving) this.piece(ctx, this.pieces.get(square), x, y);
            }
        }
        for (const move of this.legal) {
            if (move.promotion && move.promotion !== "q") continue;
            const x = file(move.to, flipped), y = row(move.to, flipped);
            ctx.beginPath();
            ctx.arc(x + 0.5, y + 0.5, move.captured ? 0.45 : 0.15, 0, Math.PI * 2);
            ctx.fillStyle = ctx.strokeStyle = this.colours["overlay-subtle"];
            ctx.lineWidth = 0.1;
            if (move.captured) ctx.stroke();
            else ctx.fill();
        }
        if (this.badge && to) {
            ctx.drawImage(this.badge, Math.min(7.55, file(to, flipped) + 0.7),
                Math.max(0, row(to, flipped) - 0.15), 0.45, 0.45);
        }
        for (const [start, end, colour] of arrows ?? []) {
            const stroke = colour === "var(--color-continuation-arrow)"
                ? this.colours["continuation-arrow"] : colour ?? this.colours["drawn-arrow"];
            drawArrow(ctx, start, end, flipped, stroke);
        }
        for (const [start, end] of this.arrows.values()) {
            drawArrow(ctx, start, end, flipped, this.colours["drawn-arrow"]);
        }
    }
}
