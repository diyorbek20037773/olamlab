import { MotionConfig } from 'framer-motion'
import Backdrop from './components/Backdrop'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Stats from './components/Stats'
import Problem from './components/Problem'
import HowItWorks from './components/HowItWorks'
import Features from './components/Features'
import DemoVideo from './components/DemoVideo'
import LiveLab from './components/LiveLab'
import News from './components/News'
import Roadmap from './components/Roadmap'
import Tech from './components/Tech'
import Team from './components/Team'
import Footer from './components/Footer'
import ScrollProgress from './components/ScrollProgress'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Backdrop />
      <div className="relative min-h-screen overflow-x-clip">
        <ScrollProgress />
        <Nav />
        <main>
          <Hero />
          <Stats />
          <Problem />
          <HowItWorks />
          <Features />
          <DemoVideo />
          <LiveLab />
          <News />
          <Roadmap />
          <Tech />
          <Team />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  )
}
