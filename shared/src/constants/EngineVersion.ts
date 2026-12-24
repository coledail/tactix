enum EngineVersion {
    LICHESS_CLOUD = "lichess-cloud",
    STOCKFISH_19_LITE = "stockfish-19-lite-single.js",
    STOCKFISH_19 = "stockfish-19-single.js",
    STOCKFISH_17_LITE = "stockfish-17-lite-single.js",
    // Retain legacy source IDs so archived analysis and comparison exports still parse.
    STOCKFISH_17_ASM = "stockfish-17-asm.js",
    STOCKFISH_17 = "stockfish-17-single.js"
}

export default EngineVersion;
