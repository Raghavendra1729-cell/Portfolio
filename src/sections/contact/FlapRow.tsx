import { cardColours, type CssVars } from '../../lib/theme'
import { FIRST_WORD, SLOTS } from './board'

// Every layer of a tile has one job: slot (width), drop (entrance), crook (the resting angle),
// lean (the pointer) and flap (the flip). board.ts moves them.
export function FlapRow() {
  return (
    <span className="board" aria-hidden="true">
      {Array.from({ length: SLOTS }, (_, i) => {
        const letter = FIRST_WORD[i] ?? ''
        return (
          <span
            className="slot"
            key={i}
            data-letter={letter}
            style={{ ...cardColours(i), '--grow': letter ? 1 : 0 } as CssVars}
          >
            <span className="drop">
              <span className="crook">
                <span className="lean">
                  <span className="flap">
                    <span className="side-face front">
                      <b>{letter}</b>
                    </span>
                    <span className="side-face back">
                      <b>{letter}</b>
                    </span>
                  </span>
                </span>
              </span>
            </span>
          </span>
        )
      })}
    </span>
  )
}
