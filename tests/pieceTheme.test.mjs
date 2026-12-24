import test from "node:test";
import assert from "node:assert/strict";
import { defaultPieceTheme, normalizePieceTheme, pieceThemes } from "../client/src/constants/PieceTheme.ts";

test("new and legacy unset piece preferences default to Standard", () => {
    assert.equal(defaultPieceTheme, "standard");
    for (const value of [undefined, null, ""]) {
        assert.equal(normalizePieceTheme(value), "standard");
    }
});

test("explicit valid piece theme preferences are preserved", () => {
    for (const theme of pieceThemes) {
        assert.equal(normalizePieceTheme(theme), theme);
    }
});

test("unknown or invalid saved piece themes fall back to Standard", () => {
    for (const value of ["unknown", 42, false, {}, []]) {
        assert.equal(normalizePieceTheme(value), "standard");
    }
});
