import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { PageSkeleton } from './components/ui'
import { RouteMetadata } from './components/RouteMetadata'

const Admin = lazy(() => import('./pages/Admin'))
const Feedback = lazy(() => import('./pages/Feedback'))
const LandingPage = lazy(() => import('./pages/LandingPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const JourneyEntry = lazy(() => import('./pages/JourneyEntry'))
const FreePath = lazy(() => import('./pages/FreePath'))
const WebPilot = lazy(() => import('./pages/WebPilot'))
const DataPath = lazy(() => import('./pages/DataPath'))
const Guided = lazy(() => import('./pages/Guided'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Explore = lazy(() => import('./pages/Explore'))
const SkillDetails = lazy(() => import('./pages/SkillDetails'))
const Library = lazy(() => import('./pages/Library'))
const ChallengeDetail = lazy(() => import('./pages/ChallengeDetail'))
const Workspace = lazy(() => import('./pages/Workspace'))
const MentorPage = lazy(() => import('./pages/MentorPage'))
const Submission = lazy(() => import('./pages/Submission'))
const Evaluation = lazy(() => import('./pages/Evaluation'))
const Portfolio = lazy(() => import('./pages/Portfolio'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const Progress = lazy(() => import('./pages/Progress'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <Suspense fallback={<div className="p-8"><PageSkeleton /></div>}>
      <RouteMetadata />
      <Routes>
        <Route index element={<LandingPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="admin" element={<Admin />} />
        <Route element={<AppShell />}>
          <Route path="feedback" element={<Feedback />} />
          <Route path="app" element={<Dashboard />} />
          <Route path="journey" element={<JourneyEntry />} />
          <Route path="free-path/:track" element={<FreePath />} />
          <Route path="web-pilot" element={<WebPilot />} />
          <Route path="web-pilot/:taskId" element={<WebPilot />} />
          <Route path="level-1" element={<Guided />} />
          <Route path="data-path" element={<DataPath />} />
          <Route path="explore" element={<Explore />} />
          <Route path="explore/:domainId" element={<SkillDetails />} />
          <Route path="challenges" element={<Library />} />
          <Route path="challenges/:id" element={<ChallengeDetail />} />
          <Route path="workspace/:id" element={<Workspace />} />
          <Route path="mentor" element={<MentorPage />} />
          <Route path="submit/:id" element={<Submission />} />
          <Route path="evaluation/:id" element={<Evaluation />} />
          <Route path="portfolio" element={<Portfolio />} />
          <Route path="portfolio/:id" element={<ProjectDetail />} />
          <Route path="progress" element={<Progress />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

