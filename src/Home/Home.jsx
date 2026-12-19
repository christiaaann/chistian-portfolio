import React, { useEffect, useState, useRef } from 'react'
import { DotLottieReact } from '@lottiefiles/dotlottie-react'
import { useTheme } from '../context/ThemeContext'

import Profile from '../components/Profile'
import AboutMe from '../components/AboutMe'
import Experience from '../components/Experience'
import School from '../components/School'
import RecentProject from '../components/RecentProject'
import Footer from '../components/Footer'
import Header from '../components/Header'
import Landing from '../components/Landing'
import Project from '../components/Project'
import ChatWidget from '../components/ChatWidget'
import PhysicsTags from '../components/PhysicsTags'

const TAB_ORDER = {
  home: 0,
  projects: 1,
  about: 2,
}

const Home = () => {
  const [showPopup, setShowPopup] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [slideDirection, setSlideDirection] = useState('right');
  const { darkMode } = useTheme();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const visited = sessionStorage.getItem("visitedPortfolio");
    if (!visited) {
      setShowPopup(true);
      sessionStorage.setItem("visitedPortfolio", "true");
    }
  }, []);

  const handleTabChange = (nextTab) => {
    if (nextTab === activeTab) return;
    // Kapag papunta sa mas mataas na index (hal. Home -> About), pa-right ang slide
    setSlideDirection(TAB_ORDER[nextTab] > TAB_ORDER[activeTab] ? 'right' : 'left');
    setActiveTab(nextTab);
  };

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden transition-colors duration-300 font-sans ${
        darkMode
          ? 'bg-black text-zinc-100 selection:bg-zinc-800'
          : 'bg-[rgba(215,215,215,1)] text-zinc-900 selection:bg-zinc-300'
      }`}
    >
      {showPopup && (
        <div className='fixed z-50 flex justify-center items-center inset-0'>
          <div className='backdrop-blur-md border border-white/10 bg-gradient-to-br to-white/70 from-white/5 shadow-lg p-6 max-w-sm h-[18rem] relative rounded-2xl w-full'>
            <DotLottieReact
              src="https://lottie.host/1425a0dd-3865-4e90-853e-a503d681d49b/eTSD4tqMAP.lottie"
              loop
              autoplay
              className='w-48 h-40 object-contain absolute -top-16 left-1/2 -translate-x-1/2'
            />
            <div className='flex flex-col gap-2 h-full justify-center items-center mt-2'>
              <h1 className='text-center drop-shadow-lg font-bold text-3xl text-zinc-900'>Thank You</h1>
              <p className='text-neutral-800 font-semibold'>for visiting my portfolio! 🚀</p>
              <p className='text-neutral-800 text-center font-normal'>Explore my projects and get to know more about me</p>
              <button
                onClick={() => setShowPopup(false)}
                className='bg-white mt-2 text-black font-semibold text-[15px] px-6 py-2 rounded-full cursor-pointer'
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="pt-10 px-6">
        <Header activeTab={activeTab} onTabChange={handleTabChange} />
      </div>

      {/* Animated View Switcher */}
      <div
        key={activeTab}
        className={slideDirection === 'right' ? 'animate-slide-right' : 'animate-slide-left'}
      >
        {activeTab === 'home' && <Landing />}

        {activeTab === 'projects' && (
          <div className="pt-8">
           <Project />
          </div>
        )}

        {activeTab === 'about' && (
          <div className="pt-8">
            <AboutMe />
            {/* <Experience />
            <School /> */}
          </div>
        )}
      </div>

     <ChatWidget />

    {activeTab === 'home' && <PhysicsTags />}
    </div>
  )
}

export default Home