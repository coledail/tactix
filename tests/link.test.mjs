import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_POSITION } from "chess.js";
import { linkedPosition, positionLink } from "../client/src/lib/positionLink.ts";

test("position links preserve only the route and valid FEN", () => {
    const link = positionLink("https://example.org/tactix/?a=private#other", DEFAULT_POSITION);
    const url = new URL(link);
    assert.equal(url.pathname, "/tactix/");
    assert.equal(url.search, "");
    assert.equal(linkedPosition(url.hash), DEFAULT_POSITION);
    assert.equal(linkedPosition("#fen=%broken"), undefined);
    assert.equal(linkedPosition("#anchor"), undefined);
    assert.equal(linkedPosition(url.hash + "garbage"), undefined);
});
