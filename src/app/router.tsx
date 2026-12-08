import { createBrowserRouter, Navigate } from 'react-router';
import type * as AdminConsole from '@/features/inventory-admin';
import { RequireAuth, SignInPage } from '@/features/auth';
import { CataloguePage, FunctionTypesPage } from '@/features/catalogue';
import { CompanyProfilePage } from '@/features/company';
import { ClientFormPage } from '@/features/client-form';
import { DashboardPage } from '@/features/dashboard';
import { TodayPage, UpcomingPage } from '@/features/day-of';
import { EventOverviewPage, EventsPage, EventWorkspace } from '@/features/events';
import { InventoryPage } from '@/features/inventory';
import { ByFunctionPage, PlanPage, SummaryPage } from '@/features/plan';
import { RoomsPage } from '@/features/rooms';
import { TasksPage } from '@/features/tasks';
import {
  EditVendorPage,
  NewVendorPage,
  VendorDirectoryPage,
  VendorProfilePage,
} from '@/features/vendors';
import { HomeRedirect } from './home-redirect';
import { NotFoundPage } from './not-found-page';
import { PlannerLayout } from './planner-layout';
import { SettingsLayout } from './settings-layout';

/**
 * Spec §16 S16: the admin console is its own chunk, loaded only on /admin, so planners never
 * download it (and never start its Supabase session).
 */
const adminScreen = (name: keyof typeof AdminConsole) => async () => {
  const module = await import('@/features/inventory-admin');
  return { Component: module[name] };
};

export const routes = [
  // Public client form (spec §3: /f/{form_token}), outside the planner shell and auth.
  { path: '/f/:token', element: <ClientFormPage /> },
  { path: '/sign-in', element: <SignInPage /> },
  {
    path: '/admin',
    lazy: adminScreen('AdminRoot'),
    children: [
      { path: 'sign-in', lazy: adminScreen('AdminSignInPage') },
      {
        lazy: adminScreen('RequireAdmin'),
        children: [
          {
            lazy: adminScreen('AdminLayout'),
            children: [
              { index: true, element: <Navigate to="/admin/items" replace /> },
              { path: 'items', lazy: adminScreen('ItemsPage') },
              { path: 'categories', lazy: adminScreen('CategoriesPage') },
              { path: 'contacts', lazy: adminScreen('ContactsPage') },
            ],
          },
        ],
      },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <PlannerLayout />,
        children: [
          { index: true, element: <HomeRedirect /> },
          // Spec §15 S13: home on the web; on phones it sits in the ⋯ menu (decision 2026-11-26).
          { path: '/dashboard', element: <DashboardPage /> },
          // Spec §14 planner mobile app (S12 Today, Upcoming); responsive, every width.
          { path: '/today', element: <TodayPage /> },
          { path: '/upcoming', element: <UpcomingPage /> },
          { path: '/events', element: <EventsPage /> },
          {
            // Spec §3 event workspace: Overview (S6), Plan by category (S7, with S14 under it),
            // By function (S9), Summary (S10) and Tasks (S11) tabs.
            path: '/events/:eventId',
            element: <EventWorkspace />,
            children: [
              { index: true, element: <EventOverviewPage /> },
              { path: 'plan', element: <PlanPage /> },
              // Spec §3: Rooms and guests (S14) sits under Plan, opened from a line (decision 2026-11-27).
              { path: 'plan/rooms', element: <RoomsPage /> },
              { path: 'by-function', element: <ByFunctionPage /> },
              { path: 'summary', element: <SummaryPage /> },
              { path: 'tasks', element: <TasksPage /> },
            ],
          },
          // Spec §9: S3 directory and S4 profile / edit.
          { path: '/vendors', element: <VendorDirectoryPage /> },
          { path: '/vendors/new', element: <NewVendorPage /> },
          { path: '/vendors/:vendorId', element: <VendorProfilePage /> },
          { path: '/vendors/:vendorId/edit', element: <EditVendorPage /> },
          { path: '/company', element: <CompanyProfilePage /> },
          { path: '/inventory', element: <InventoryPage /> },
          {
            path: '/settings',
            element: <SettingsLayout />,
            children: [
              { index: true, element: <Navigate to="/settings/catalogue" replace /> },
              { path: 'catalogue', element: <CataloguePage /> },
              { path: 'function-types', element: <FunctionTypesPage /> },
              // Company profile moved out of Services to its own sidebar item (2026-11-29).
              { path: 'company', element: <Navigate to="/company" replace /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const router = createBrowserRouter(routes);
