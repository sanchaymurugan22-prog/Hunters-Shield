import { createBrowserRouter } from 'react-router'
import { SystemCheckPage } from '../features/system/SystemCheckPage'
import { NotFoundPage } from './NotFoundPage'

// Routes grow screen by screen from step 4 onwards (see docs/build-plan.md).
export const router = createBrowserRouter([
  { path: '/', element: <SystemCheckPage /> },
  { path: '/system', element: <SystemCheckPage /> },
  { path: '*', element: <NotFoundPage /> },
])
