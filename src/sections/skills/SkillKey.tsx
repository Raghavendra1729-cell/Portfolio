import type { MouseEvent, PointerEvent, RefObject } from 'react'
import type { BoardKey } from '../../lib/keyboard'
import type { CssVars } from '../../lib/theme'

type SkillKeyProps = {
  skill: BoardKey
  wide?: boolean // the space bar
  state: string // the classes for how the key looks right now: on, kin, down, hit
  ripple?: CssVars
  // what the last pointer on the board was (mouse, touch or pen). All the keys share it.
  lastPointer: RefObject<string>
  show: () => void
  press: (withSound: boolean) => void
}

/* One key of the skills keyboard. The button is only the hit area and never moves.
   The cap inside is what you see. */
export function SkillKey({ skill, wide = false, state, ripple, lastPointer, show, press }: SkillKeyProps) {
  // a finger only shows a skill when it taps, so a swipe across the board changes nothing
  const onPointerEnter = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') show()
  }
  const onPointerDown = (e: PointerEvent) => {
    lastPointer.current = e.pointerType
    if (e.pointerType === 'mouse' && e.button === 0) press(true)
  }
  // a mouse press already happened on pointer down, so its click is kept from playing a second sound.
  // Taps and Enter or Space come here.
  const onClick = (e: MouseEvent) => {
    const fromKeyboard = e.detail === 0
    if (fromKeyboard || lastPointer.current !== 'mouse') press(false)
    else e.stopPropagation()
  }
  return (
    <button
      style={ripple}
      className={`key ${wide ? 'space' : ''} ${state}`}
      aria-label={skill.name}
      onPointerEnter={onPointerEnter}
      onFocus={show}
      onPointerDown={onPointerDown}
      onClick={onClick}
    >
      <span className="cap">
        {!wide && <i>{skill.char}</i>}
        <b>{skill.key}</b>
      </span>
    </button>
  )
}
