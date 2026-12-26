import test from "node:test";
import assert from "node:assert/strict";
import getChessComGames from "../client/src/lib/games/chessCom.ts";
import getLichessGames from "../client/src/lib/games/lichess.ts";

test("Lichess search covers exactly the requested UTC month", async t => {
    const fetch = t.mock.method(globalThis, "fetch", async () => new Response(""));
    for (const [month, year, end] of [
        [2, 2023, "2023-02-28"],
        [2, 2024, "2024-02-29"],
        [12, 2024, "2024-12-31"]
    ]) {
        await getLichessGames("player", month, year);
        const params = new URL(fetch.mock.calls.at(-1).arguments[0]).searchParams;
        assert.equal(Number(params.get("since")), Date.UTC(year, month - 1, 1));
        assert.equal(Number(params.get("until")), Date.parse(end + "T23:59:59.999Z"));
    }
});

test("Chess.com distinguishes an unknown player from an empty future month", async t => {
    const fetch = t.mock.method(globalThis, "fetch", async () =>
        Response.json({ message: "Player not found" }, { status: 404 }));
    assert.deepEqual(await getChessComGames("player", 2, 2024), { status: 404 });
    assert.match(fetch.mock.calls[0].arguments[0], /games\/2024\/02$/);
    fetch.mock.mockImplementation(async () =>
        Response.json({ message: "Date cannot be set in the future" }, { status: 404 }));
    assert.deepEqual(await getChessComGames("player", 2, 2024), { status: 200, games: [] });
});
