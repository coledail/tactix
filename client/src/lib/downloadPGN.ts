export default function downloadPGN(pgn: string) {
    const url = URL.createObjectURL(new Blob([pgn + "\n"], { type: "application/x-chess-pgn" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "tactix-" + new Date().toISOString().slice(0, 10) + ".pgn";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
