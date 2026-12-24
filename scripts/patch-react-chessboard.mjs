import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

for (const file of [
    "node_modules/react-chessboard/dist/index.js",
    "node_modules/react-chessboard/dist/index.esm.js"
]) {
    const path = resolve(file);
    const source = await readFile(path, "utf8");
    const patched = source
        .replaceAll(
            "let ARROW_LENGTH_REDUCER = boardWidth / 32;",
            "let ARROW_LENGTH_REDUCER = (boardWidth / 64) + 5;"
        )
        .replaceAll(
            "let ARROW_LENGTH_REDUCER = boardWidth / 64;",
            "let ARROW_LENGTH_REDUCER = (boardWidth / 64) + 5;"
        )
        .replaceAll(
            "ARROW_LENGTH_REDUCER = boardWidth / 16;",
            "ARROW_LENGTH_REDUCER = (boardWidth / 32) + 5;"
        )
        .replaceAll(
            "ARROW_LENGTH_REDUCER = boardWidth / 32;",
            "ARROW_LENGTH_REDUCER = (boardWidth / 32) + 5;"
        );

    const jsx = file.endsWith(".esm.js") ? "jsx" : "jsxRuntime.jsx";
    const jsxs = file.endsWith(".esm.js") ? "jsxs" : "jsxRuntime.jsxs";
    const arrowLine = `${jsx}("line", { x1: from.x, y1: from.y, x2: end.x, y2: end.y, opacity:`;
    const lineStart = "x1: from.x, y1: from.y, x2: end.x";
    const shiftedLineStart = "x1: from.x + ((dx / r) * (isArrowActive ? (0.9 * boardWidth) / 40 : boardWidth / 40)) / 2, y1: from.y + ((dy / r) * (isArrowActive ? (0.9 * boardWidth) / 40 : boardWidth / 40)) / 2, x2: end.x";
    const colour = "arrowColor !== null && arrowColor !== void 0 ? arrowColor : primaryArrowCollor";
    const opacity = 'isArrowActive ? "0.5" : "0.65"';
    const circle = `${jsx}("circle", { cx: from.x, cy: from.y, r: arrowRadius, fill: ${colour} })`;
    const previousCircle = `${jsx}("circle", { cx: from.x, cy: from.y, r: (isArrowActive ? (0.9 * boardWidth) / 40 : boardWidth / 40) / 2, fill: ${colour}, opacity: ${opacity} })`;
    const previousTail = `${jsx}("path", { d: \`M \${from.x - (dy / r) * arrowRadius} \${from.y + (dx / r) * arrowRadius} A \${arrowRadius} \${arrowRadius} 0 0 1 \${from.x + (dy / r) * arrowRadius} \${from.y - (dx / r) * arrowRadius} Z\`, fill: ${colour}, opacity: ${opacity} })`;
    const line = `${jsx}("line", { x1: from.x, y1: from.y, x2: end.x, y2: end.y, opacity: ${opacity}, stroke: ${colour}, strokeWidth: isArrowActive ? (0.9 * boardWidth) / 40 : boardWidth / 40, markerEnd: \`url(#arrowhead-\${i})\` })`;
    const lineWithoutOpacity = line.replace(`opacity: ${opacity}, `, "");
    const separateArrow = `${circle}, ${line}`;
    const groupedArrow = `${jsxs}("g", { opacity: ${opacity}, children: [${circle}, ${lineWithoutOpacity}] })`;

    let updated = patched;
    const legacyTail = updated.includes(previousTail);
    const legacyCircle = updated.includes(previousCircle);
    if (legacyTail) {
        updated = updated.replace(previousTail, circle);
    } else if (legacyCircle) {
        updated = updated.replace(previousCircle, circle);
    } else if (!updated.includes(circle) && updated.includes(arrowLine)) {
        updated = updated.replace(arrowLine, `${circle}, ${arrowLine}`);
    } else if (!updated.includes(circle) && !updated.includes(groupedArrow)) {
        throw new Error(`Could not patch arrow rendering in ${file}`);
    }

    if (updated.includes(shiftedLineStart)) {
        updated = updated.replaceAll(shiftedLineStart, lineStart);
    } else if (!updated.includes(lineStart)) {
        throw new Error(`Could not align arrow tail in ${file}`);
    }

    if (updated.includes(separateArrow)) {
        updated = updated.replace(separateArrow, groupedArrow);
    } else if (!updated.includes(groupedArrow)) {
        throw new Error(`Could not group arrow transparency in ${file}`);
    }

    const endBlock = /const end = \{\s*x: from\.x \+ \(dx \* \(r - ARROW_LENGTH_REDUCER\)\) \/ r,\s*y: from\.y \+ \(dy \* \(r - ARROW_LENGTH_REDUCER\)\) \/ r,\s*\};/;
    const arrowRadius = "const arrowRadius = (isArrowActive ? (0.9 * boardWidth) / 40 : boardWidth / 40) / 2;";
    const duplicateRadius = `${arrowRadius}\n            ${arrowRadius}`;
    while (updated.includes(duplicateRadius)) {
        updated = updated.replaceAll(duplicateRadius, arrowRadius);
    }

    if (!updated.includes(arrowRadius) && endBlock.test(updated)) {
        updated = updated.replace(endBlock, match => `${match}\n            ${arrowRadius}`);
    } else if (!updated.includes(arrowRadius)) {
        throw new Error(`Could not set arrow tail radius in ${file}`);
    }

    if (updated !== source) {
        await writeFile(path, updated);
    }
}
