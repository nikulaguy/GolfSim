import { createBrowserRouter } from "react-router";
import type { RouteObject } from "react-router";

import { ContributePage } from "../pages/course/ContributePage";
import { CoursePage } from "../pages/course/CoursePage";
import { HistoryPage } from "../pages/HistoryPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { PlayPage } from "../pages/PlayPage";
import { RoundPage } from "../pages/round/RoundPage";
import { ScorecardPage } from "../pages/round/ScorecardPage";
import { SettingsPage } from "../pages/settings/SettingsPage";
import { ComparePage } from "../pages/swing/ComparePage";
import { SwingDetailPage } from "../pages/swing/SwingDetailPage";
import { SwingPage } from "../pages/swing/SwingPage";
import { AppShell } from "./AppShell";

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <PlayPage /> },
      { path: "golf/:id", element: <CoursePage /> },
      { path: "golf/:id/contribuer", element: <ContributePage /> },
      { path: "partie", element: <RoundPage /> },
      { path: "partie/carte", element: <ScorecardPage /> },
      { path: "historique/:id", element: <ScorecardPage /> },
      { path: "swing", element: <SwingPage /> },
      { path: "swing/comparer/:a/:b", element: <ComparePage /> },
      { path: "swing/:id", element: <SwingDetailPage /> },
      { path: "historique", element: <HistoryPage /> },
      { path: "reglages", element: <SettingsPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const createAppRouter = () =>
  createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });
