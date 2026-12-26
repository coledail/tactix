# Third-party notices

Tactix derives from WintrChess (https://github.com/WintrCat/wintrchess), by
WintrCat and contributors, originally Game Report. Original copyright
© wintrchess.com and its contributors. Modified by Cole Dail, December 2026.
GPLv3; see LICENSE. Distributed without warranty.

## Stockfish

- Stockfish.js 19.0.2: GPLv3. Source and builds:
  https://github.com/nmrugg/stockfish.js/tree/v19.0.2
- Stockfish.js 17 Lite: copyright Chess.com, LLC (2025), GPLv3; based on
  Stockfish by T. Romstad, M. Costalba, J. Kiiski, G. Linscott and contributors.
  Corresponding source: https://github.com/nmrugg/stockfish.js/tree/v17.1.0
- Stockfish.js 10.0.2: GPLv3. Source and builds:
  https://github.com/niklasf/stockfish.js/tree/e105072e84cf8ee5dd5219e2c5be29c3b8bf8a5a

See the notices and license files in `client/public/engines/`.

The Stockfish 17 files match the SHA-256 fingerprints of the v17.1.0
build (commit f9512ef). See the verification reference in
https://fifouopenings.com/licences-en and the adjacent source notice.

## Fonts

- JetBrains Mono NL 2.304: Copyright 2020 The JetBrains Mono NL Project Authors.
- Noto Sans 2.015: Copyright 2022 The Noto Project Authors.
- Nunito 3.602: Copyright 2014 The Nunito Project Authors.

Each font is licensed under SIL Open Font License 1.1. See FONT_LICENSE.txt.
Copyright notices and license links are also embedded in the original TTF files.

## Artwork

Merida chess pieces by Armando Hernandez Marroquin, GPL-2.0-or-later.
Original SVGs: https://github.com/lichess-org/lila/tree/master/public/piece/merida
See `client/public/img/pieces/merida/README.txt`.

Third-party code and assets retain their own applicable license and copyright notices.
Package dependencies and exact versions are recorded in package-lock.json.

## Interface icons

Tactix's rounded-outline interface, time-control, and game-result SVGs are
locally drawn assets; no external icon package is bundled.

## Other bundled dependencies and inherited assets

The production build includes DEPENDENCY_LICENSES.txt generated from the actual
bundled packages. Inherited game sounds and remaining artwork are retained
from WintrChess; their original individual provenance has not been independently
verified. Review upstream asset-specific terms before public distribution.

## Chessground

Chessground by the Lichess team, GPL-3.0-or-later.
Source: https://github.com/lichess-org/chessground
The bundled standard chess pieces are Cburnett's SVGs
(https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces),
CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/.

## Lichess standard move sounds

The unmodified move.mp3 and capture.mp3 in client/public/audio/lichess
are copyright © 2022–2023 Lichess Mobile contributors, GPL-3.0-or-later.
See LICENSE and https://github.com/lichess-org/mobile/blob/main/COPYING.md.
Source: https://github.com/lichess-org/mobile/tree/main/assets/sounds/standard
