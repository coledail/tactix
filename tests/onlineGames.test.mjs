import test from "node:test";
import assert from "node:assert/strict";
import getChessComGames from "../client/src/lib/games/chessCom.ts";
import getLichessGames from "../client/src/lib/games/lichess.ts";

test("Lichess search covers exactly the requested UTC month", async t => {
    const fetch = t.mock.method(globalThis, "fetch", async () => new Response(""));
    for (const [month, year] of [
        [2, 2023],
        [2, 2024],
        [12, 2024]
    ]) {
        await getLichessGames("player", month, year, 50);
        const params = new URL(fetch.mock.calls.at(-1).arguments[0]).searchParams;
        assert.equal(Number(params.get("since")), Date.UTC(year, month - 1, 1));
        assert.equal(Number(params.get("until")), Date.UTC(year, month, 1));
        assert.equal(params.get("max"), "51");
        assert.equal(params.get("clocks"), "true");
    }
});

test("Lichess pages keep every game when creation times tie at the page boundary", async t => {
    const start = Date.UTC(2024, 1, 1);
    const archive = [4, 3, 3, 2, 1].map((offset, index) => ({
        id: `game${index}`,
        pgn: `pgn${index}`,
        createdAt: start + offset,
        lastMoveAt: start + offset + 100,
        players: { white: {}, black: {} }
    }));
    const fetch = t.mock.method(globalThis, "fetch", async url => {
        const params = new URL(url).searchParams;
        const games = archive.filter(game =>
            game.createdAt >= Number(params.get("since")) && game.createdAt < Number(params.get("until"))
        ).slice(0, Number(params.get("max")));
        return new Response(games.map(game => JSON.stringify(game)).join("\n"));
    });

    const first = await getLichessGames("player", 2, 2024, 2);
    const second = await getLichessGames("player", 2, 2024, 2, first.nextCursor);
    const third = await getLichessGames("player", 2, 2024, 2, second.nextCursor);

    assert.deepEqual([first, second, third].map(page => page.games.map(game => game.pgn)), [
        ["pgn0", "pgn1"], ["pgn2", "pgn3"], ["pgn4"]
    ]);
    const followups = fetch.mock.calls.slice(1).map(call => new URL(call.arguments[0]).searchParams);
    assert.deepEqual(followups.map(params => params.get("until")), [String(start + 4), String(start + 2)]);
    assert.deepEqual(followups.map(params => params.get("max")), ["4", "3"]);
    assert.equal(third.nextCursor, undefined);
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
