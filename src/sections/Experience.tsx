import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { SectionHead } from '../components/SectionHead'
import { experience } from '../data'
import { calm, riseOnScroll } from '../lib/motion'

export function Experience() {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      if (calm) return
      gsap.utils.toArray<HTMLElement>('.job').forEach((job) => {
        riseOnScroll(job.querySelectorAll('h3, .job-meta, li'), {
          y: 34,
          stagger: 0.07,
          trigger: job,
          start: 'top 80%',
        })
      })
    },
    { scope: ref },
  )
  return (
    <section className="experience" id="experience" ref={ref}>
      <SectionHead title="Experience" />
      <div className="jobs">
        {experience.map((job) => (
          <article className="job" key={job.role}>
            <div className="job-meta">
              <b>{job.when}</b>
              <span>{job.place}</span>
            </div>
            <div>
              <h3>{job.role}</h3>
              <ul>
                {job.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
