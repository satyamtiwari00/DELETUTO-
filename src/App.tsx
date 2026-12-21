import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { PageSkeleton } from './components/ui'

const LearnerJourney = lazy(() => import('./pages/LearnerJourney'))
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
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <Suspense fallback={<div className="p-8"><PageSkeleton /></div>}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="journey" element={<LearnerJourney />} />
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
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
