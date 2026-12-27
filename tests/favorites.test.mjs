import assert from "node:assert/strict";
import test from "node:test";
import { readFavorites, toggleFavorite } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/favorites.ts";

test("Lab favorites are reversible and tolerate malformed or unavailable storage", () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    let saved = "bad data";
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
        getItem: () => saved,
        setItem: (_, value) => { saved = value; }
    } });
    try {
        assert.deepEqual(readFavorites(), []);
        toggleFavorite(["a"], "b");
        assert.deepEqual(readFavorites(), ["b", "a"]);
        toggleFavorite(readFavorites(), "a");
        assert.deepEqual(readFavorites(), ["b"]);
        globalThis.localStorage.setItem = () => { throw Error("blocked"); };
        assert.deepEqual(toggleFavorite(["b"], "b"), []);
    } finally {
        if (original) Object.defineProperty(globalThis, "localStorage", original);
        else delete globalThis.localStorage;
    }
});
