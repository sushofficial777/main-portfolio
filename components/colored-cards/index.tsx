'use client'

import type { MouseEvent } from 'react'
import gsap from 'gsap'
import styles from './styles/Home.module.css'

const projects = [
  { title: 'New York', color: '#F06318' },
  { title: 'San Francisco', color: '#DCF018' },
  { title: 'San Antonio', color: '#18F0E8' },
  { title: 'Nashville', color: '#8C0CF0' },
  { title: 'Houston', color: '#F0183C' },
  { title: 'New Orleans', color: '#F0BA18' },
  { title: 'Oklahoma City', color: '#0C34F0' },
  { title: 'Detroit', color: '#0CBCF0' },
  { title: 'Indianapolis', color: '#91F018' },
]

export default function ColoredCards() {
  const manageMouseEnter = (e: MouseEvent<HTMLDivElement>, index: number) => {
    gsap.to(e.currentTarget, {
      top: '-2vw',
      backgroundColor: projects[index].color,
      duration: 0.3,
    })
  }

  const manageMouseLeave = (e: MouseEvent<HTMLDivElement>) => {
    gsap.to(e.currentTarget, {
      top: '0',
      backgroundColor: 'white',
      duration: 0.3,
      delay: 0.1,
    })
  }

  return (
    <section className={styles.container}>
      <div className={styles.projectContainer}>
        {projects.map((project, index) => (
          <div
            key={project.title}
            onMouseEnter={(e) => manageMouseEnter(e, index)}
            onMouseLeave={manageMouseLeave}
          >
            <p>{project.title}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
