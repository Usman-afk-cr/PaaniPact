import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from '../layout/AppLayout';
import { GuestOnly, RequireAuth } from '../auth/guards';
import { LoadingBlock } from '../components/ui';

/*
 * Each page is loaded on demand ("code splitting").
 *
 * Route protection:
 *   /                    → public landing page
 *   /login, /register    → only when logged out (GuestOnly)
 *   /farmer/…            → RequireAuth roles={['farmer']}
 *   /owner/…             → RequireAuth roles={['owner']}
 *   /settings            → any logged-in user
 * A user who opens another role's page is redirected to their own dashboard.
 */
const page = (loader) => lazy(loader);

// Public
const LandingPage = page(() => import('../pages/LandingPage'));
const LoginPage = page(() => import('../pages/auth/LoginPage'));
const RegisterPage = page(() => import('../pages/auth/RegisterPage'));

// Farmer
const FarmerDashboard = page(() => import('../pages/farmer/FarmerDashboard'));
const FindTubewellsPage = page(() => import('../pages/farmer/FindTubewellsPage'));
const TubewellDetailsPage = page(() => import('../pages/farmer/TubewellDetailsPage'));
const MyBookingsPage = page(() => import('../pages/farmer/MyBookingsPage'));
const CropProfilesPage = page(() => import('../pages/farmer/CropProfilesPage'));
const AquaCropPage = page(() => import('../pages/farmer/AquaCropPage'));
const WeatherPage = page(() => import('../pages/WeatherPage'));
const AssistantPage = page(() => import('../pages/farmer/AssistantPage'));

// Tubewell owner
const OwnerDashboard = page(() => import('../pages/owner/OwnerDashboard'));
const MyTubewellsPage = page(() => import('../pages/owner/MyTubewellsPage'));
const TubewellFormPage = page(() => import('../pages/owner/TubewellFormPage'));
const AvailabilityPage = page(() => import('../pages/owner/AvailabilityPage'));
const BookingRequestsPage = page(() => import('../pages/owner/BookingRequestsPage'));

// Shared by both roles (content adapts to the role)
const SharingPage = page(() => import('../pages/shared/SharingPage'));
const SessionDetailsPage = page(() => import('../pages/shared/SessionDetailsPage'));
const FairTurnPage = page(() => import('../pages/shared/FairTurnPage'));
const UsagePage = page(() => import('../pages/shared/UsagePage'));
const CostReportsPage = page(() => import('../pages/shared/CostReportsPage'));
const SettingsPage = page(() => import('../pages/SettingsPage'));
const NotFoundPage = page(() => import('../pages/NotFoundPage'));

function PageFallback() {
  return (
    <div className="page-fallback">
      <LoadingBlock rows={5} height={22} />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<RequireAuth roles={['farmer']} />}>
          <Route element={<AppLayout />}>
            <Route path="/farmer" element={<FarmerDashboard />} />
            <Route path="/farmer/find" element={<FindTubewellsPage />} />
            <Route path="/farmer/tubewells/:id" element={<TubewellDetailsPage />} />
            <Route path="/farmer/bookings" element={<MyBookingsPage />} />
            <Route path="/farmer/sharing" element={<SharingPage />} />
            <Route path="/farmer/sharing/:id" element={<SessionDetailsPage />} />
            <Route path="/farmer/fairturn" element={<FairTurnPage />} />
            <Route path="/farmer/crops" element={<CropProfilesPage />} />
            <Route path="/farmer/aquacrop" element={<AquaCropPage />} />
            <Route path="/farmer/weather" element={<WeatherPage />} />
            <Route path="/farmer/assistant" element={<AssistantPage />} />
            <Route path="/farmer/usage" element={<UsagePage />} />
            <Route path="/farmer/costs" element={<CostReportsPage />} />
          </Route>
        </Route>

        <Route element={<RequireAuth roles={['owner']} />}>
          <Route element={<AppLayout />}>
            <Route path="/owner" element={<OwnerDashboard />} />
            <Route path="/owner/tubewells" element={<MyTubewellsPage />} />
            <Route path="/owner/tubewells/new" element={<TubewellFormPage />} />
            <Route path="/owner/tubewells/:id/edit" element={<TubewellFormPage />} />
            <Route path="/owner/availability" element={<AvailabilityPage />} />
            <Route path="/owner/bookings" element={<BookingRequestsPage />} />
            <Route path="/owner/sharing" element={<SharingPage />} />
            <Route path="/owner/sharing/:id" element={<SessionDetailsPage />} />
            <Route path="/owner/fairturn" element={<FairTurnPage />} />
            <Route path="/owner/usage" element={<UsagePage />} />
            <Route path="/owner/costs" element={<CostReportsPage />} />
          </Route>
        </Route>

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
