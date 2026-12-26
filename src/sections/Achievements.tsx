import { useRef, useState, type PointerEvent } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { SectionHead } from '../components/SectionHead'
import { achievements } from '../data'
import { calm, onceAt } from '../lib/motion'
import { cardColours } from '../lib/theme'
import { sound } from '../sound'

const NONE = -1

// The tiles are dealt like cards: they start in one stack in the middle of the grid and fly to
// their places, the top card first. On a phone the grid is one long column, so each tile is
// dealt in from the side when it gets there.
function dealTiles(grid: HTMLElement) {
  const tiles = [...grid.querySelectorAll<HTMLElement>('.tile')]
  const oneColumn = tiles.every((tile) => tile.offsetLeft === tiles[0].offsetLeft)
  const landing = { x: 0, y: 0, rotation: 0, duration: 0.8, ease: 'back.out(1.1)', clearProps: 'transform,zIndex' }
  if (oneColumn) {
    tiles.forEach((tile, i) => {
      const from = { x: window.innerWidth, rotation: i % 2 ? -14 : 14 }
      gsap.fromTo(tile, from, { ...landing, scrollTrigger: onceAt(tile, 'top 92%') })
    })
    return
  }
  const middle = { x: grid.offsetWidth / 2, y: tiles[0].offsetHeight / 2 }
  gsap.set(tiles, { zIndex: (i) => tiles.length - i })
  gsap.fromTo(
    tiles,
    {
      x: (_, tile) => middle.x - (tile.offsetLeft - grid.offsetLeft + tile.offsetWidth / 2),
      y: (_, tile) => middle.y - (tile.offsetTop - grid.offsetTop + tile.offsetHeight / 2),
      rotation: (i) => ((i % 5) - 2) * 4,
    },
    { ...landing, stagger: 0.12, scrollTrigger: onceAt(grid, 'top 65%') },
  )
}

export function Achievements() {
  // Mouse: the tile flips on hover. Keyboard: it flips while focused.
  // Touch screens have no hover, so a tap flips it and a second tap turns it back.
  const [flipped, setFlipped] = useState(NONE)
  const touched = useRef(false)
  const grid = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    if (!calm && grid.current) dealTiles(grid.current)
  })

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
      <div className="tiles" ref={grid}>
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
