import { useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { profile } from '../data'

type PreloaderProps = { onDone: () => void }

export function Preloader({ onDone }: PreloaderProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [count, setCount] = useState(0)
  useGSAP(
    () => {
      const counter = { value: 0 }
      // about one second in all: count to 100, then slide away. App only shows it once per browser session.
      gsap
        .timeline({ onComplete: onDone })
        .to(counter, {
          value: 100,
          duration: 0.55,
          ease: 'power2.inOut',
          onUpdate: () => setCount(Math.round(counter.value)),
        })
        .to(ref.current, { yPercent: -100, duration: 0.45, ease: 'power4.inOut' }, '+=0.05')
    },
    { scope: ref },
  )
  return (
    <div className="preloader" ref={ref} aria-hidden="true">
      <span>{profile.fullName}</span>
      <b>{count}</b>
    </div>
  )
}
