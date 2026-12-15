import React from 'react'
import { useTheme } from '../context/ThemeContext'
import bonitaImg from '../assets/BONITA.png'
import myrtle from '../assets/MYRTLE.png'

const PROJECTS = [
  {
    id: '1',
    title: 'Bonita',
    description:
      'Marketing Concepts Library is an interactive learning app that helps people understand key marketing theories and UX principles through simple explanations. The app is built with React, TypeScript, and Vite, with a clean responsive interface powered by Tailwind CSS.',
    tech: 'React, Tailwind CSS,  Node.js,  MYSQL',
    category: 'E-Commerce',
    style: 'Minimal,Layout,Narrow',
    color: 'White, Black',
      image: bonitaImg,
    url: 'https://example.com',
    
  },
  {
    id: '2',
    title: 'Myrtle Christian School Inc.',
    description:
      'An automated web-based enrollment system built to streamline student registration, sectioning, and fee evaluations. It eliminates the manual pen-and-paper workload, making the process seamless for both students and school administrators.',
    tech: 'React,Tailwind CSS,Firebase',
    category: 'School Enrollment',
    style: 'Minimal,Layout,Narrow',
    color: 'White, Black',
    image: myrtle,
    url: 'https://example.com',
    
  },
]

const Projects = ({ onBack, onSelectProject }) => {
  const { darkMode, playHoverSound } = useTheme()

  return (
    <section className="max-w-8xl">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          onMouseEnter={() => playHoverSound(1.05)}
          className={`mb-6 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
            darkMode
              ? 'bg-zinc-900 text-zinc-300 border border-white/10 hover:text-white'
              : 'bg-white/80 text-zinc-700 border border-black/10 hover:text-zinc-950'
          }`}
        >
          <span>&lt; Back</span>
        </button>
      )}


      <div className="">
        {PROJECTS.map((project) => (
          <article
            key={project.id}
            onClick={() => onSelectProject?.(project)}  
            className={`group pl-20  pp:pl-0 overflow-hidden flex pp:flex-col sm:pt-8 pb-0 transition ${
              darkMode
                ? ' border border-zinc-800'
                : 'bg-white/50 border border-zinc-200'
            }`}
          >
            <div className='p-6'>

            <h2
              className={`text-3xl sm:text-lg font-semibold ${
                darkMode ? 'text-white' : 'text-zinc-900'
              }`}
            >
              {project.title}
            </h2>

            <p
              className={`mt-2 text-sm leading-relaxed max-w-2xl ${
                darkMode ? 'text-zinc-400' : 'text-zinc-600'
              }`}
            >
              {project.description}

            </p>   

            <div className="mt-4 flex items-center gap-4">
            {project.url && (
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                onMouseEnter={() => playHoverSound(1.2)}
                className={`inline-flex items-center gap-1 text-xs font-medium underline underline-offset-4 transition ${
                  darkMode
                    ? 'text-zinc-200 hover:text-white'
                    : 'text-zinc-800 hover:text-zinc-950'
                }`}
              >
                <span>{project.linkLabel || 'Visit Website '}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
           
            <div className='flex items-center mt-10 gap-5'>
              <div className='flex text-sm flex-col justify-start gap-2'>
             <h2 className='text-zinc-500'>TECH</h2>
             <h2 className=' text-zinc-500'>CATEGORY</h2> 
              <h2 className=' text-zinc-500'>STYLE</h2> 
              <h2 className=' text-zinc-500'>COLOR</h2> 
             </div>

            <div className='flex flex-col w-full gap-2'>
            <p
              className={` text-sm leading-relaxed text-nowrap ${
                darkMode ? 'text-zinc-400' : 'text-zinc-600'
              }`}
            > 
              {project.tech}
            </p>
            <p
              className={` text-sm leading-relaxed text-nowrap ${
                darkMode ? 'text-zinc-400' : 'text-zinc-600'
              }`}
            > 
              {project.category}
            </p>
                        <p
              className={` text-sm leading-relaxed text-nowrap ${
                darkMode ? 'text-zinc-400' : 'text-zinc-600'
              }`}
            > 
              {project.style}
            </p>
            <p
              className={` text-sm leading-relaxed text-nowrap ${
                darkMode ? 'text-zinc-400' : 'text-zinc-600'
              }`}
            > 
              {project.color}
            </p>
           </div>
            </div>        


          </div>
            {/* Bottom-aligned Image Preview katulad sa screenshot */}
            <div className="flex w-full ">
              <img
                src={project.image}
                alt={project.title}
                className="border-l"
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default Projects