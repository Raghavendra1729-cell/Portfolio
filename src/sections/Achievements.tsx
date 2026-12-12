import { useRef, useState, type PointerEvent } from 'react'
import { SectionHead } from '../components/SectionHead'
import { achievements } from '../data'
import { cardColours } from '../lib/theme'
import { sound } from '../sound'

const NONE = -1

export function Achievements() {
  // Mouse: the tile flips on hover. Keyboard: it flips while focused.
  // Touch screens have no hover, so a tap flips it and a second tap turns it back.
  const [flipped, setFlipped] = useState(NONE)
  const touched = useRef(false)

  const rememberPointer = (e: PointerEvent) => {
    touched.current = e.pointerType !== 'mouse'
  }
  // the hover flip itself is CSS, this only adds its sound
  const hoverSound = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') sound.flip()
  }
  const tap = (i: number) => {
    if (!touched.current) return
    setFlipped(flipped === i ? NONE : i)
    sound.flip()
  }

  return (
    <section className="achievements" id="achievements">
      <SectionHead title="Achievements" />
      <div className="tiles">
        {achievements.map((a, i) => (
          <div
            className={`tile ${flipped === i ? 'on' : ''}`}
            key={a.big + a.small}
            tabIndex={0}
            data-sfx
            onPointerDown={rememberPointer}
            onPointerEnter={hoverSound}
            onClick={() => tap(i)}
            style={cardColours(i)}
          >
            <div className="tile-in">
              <div className={`tile-face ${a.image ? 'has-img' : ''}`}>
                {a.image && <img src={a.image} alt="" loading="lazy" decoding="async" />}
                <span>{a.small}</span>
                <b>{a.big}</b>
              </div>
              <div className="tile-face tile-back">
                <p>{a.back}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
