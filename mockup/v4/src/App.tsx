import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RequireRole } from "./features/auth/RequireRole";
import { RequireProfile } from "./features/auth/RequireProfile";
import { LoginPage } from "./pages/LoginPage";
import { RoleNotificationsPage } from "./pages/RoleNotificationsPage";
import { ClientSportsLevelPage } from "./pages/client/ClientSportsLevelPage";
import { ClientTournamentsPage } from "./pages/client/ClientTournamentsPage";
import { TrainerTournamentsPage } from "./pages/trainer/TrainerTournamentsPage";
import { TrainerWorkoutSessionPage } from "./pages/trainer/TrainerWorkoutSessionPage";
import { ClientLayout } from "./layouts/ClientLayout";
import { TrainerLayout } from "./layouts/TrainerLayout";
import { AdminLayout } from "./layouts/AdminLayout";
import { ClientDashboard } from "./pages/client/ClientDashboard";
import { ClientTraining } from "./pages/client/ClientTraining";
import { PersonalServiceBookingPage } from "./components/personalTraining/PersonalServiceBookingPage";
import { TrainerPublicProfilePage } from "./pages/client/TrainerPublicProfilePage";
import { ClientTrainingSessionDetail } from "./pages/client/ClientTrainingSessionDetail";
import { ClientRoutineDetail } from "./pages/client/ClientRoutineDetail";
import { ClientWorkout } from "./pages/client/ClientWorkout";
import { ClientCreateWorkout } from "./pages/client/ClientCreateWorkout";
import { ClientProgress } from "./pages/client/ClientProgress";
import { ClientCommunity } from "./pages/client/ClientCommunity";
import { ClientPromotions } from "./pages/client/ClientPromotions";
import { CommunityProfile } from "./pages/client/CommunityProfile";
import { ClientAI } from "./pages/client/ClientAI";
import { ClientBookings } from "./pages/client/ClientBookings";
import { ClientClassDetail } from "./pages/client/ClientClassDetail";
import { ClientBookingDetail } from "./pages/client/ClientBookingDetail";
import { ClientExerciseLibrary } from "./pages/client/ClientExerciseLibrary";
import { ClientExerciseDetail } from "./pages/client/ClientExerciseDetail";
import { ClientProfile } from "./pages/client/ClientProfile";
import { ClientCalendarPage } from "./pages/client/ClientCalendarPage";
import { ClientExercisesPage } from "./pages/client/ClientExercisesPage";
import { ClientStatsPage } from "./pages/client/ClientStatsPage";
import { ClientMeasuresPage } from "./pages/client/ClientMeasuresPage";
import { ClientBookingsPage } from "./pages/client/ClientBookingsPage";
import { ClientReservationsPage } from "./pages/client/ClientReservationsPage";
import { ClientMyReservationsPage } from "./pages/client/ClientMyReservationsPage";
import { ClientSettingsPage } from "./pages/client/ClientSettingsPage";
import { SportsHomePage } from "./pages/client/SportsHomePage";
import { SportPage } from "./pages/client/SportPage";
import { PersonalTrainingPage } from "./pages/client/PersonalTrainingPage";
import { CrossTrainingPage } from "./pages/client/CrossTrainingPage";
import { SincroStadioPage } from "./pages/client/SincroStadioPage";
import { TrainerDashboard } from "./pages/trainer/TrainerDashboard";
import { TrainerClients } from "./pages/trainer/TrainerClients";
import { TrainerSessionsPage } from "./pages/trainer/TrainerSessionsPage";
import { TrainerClientDetail } from "./pages/trainer/TrainerClientDetail";
import { TrainerClientSessionDetail } from "./pages/trainer/TrainerClientSessionDetail";
import { TrainerWorkouts } from "./pages/trainer/TrainerWorkouts";
import { TrainerCreateWorkout } from "./pages/trainer/TrainerCreateWorkout";
import { TrainerRoutineDetail } from "./pages/trainer/TrainerRoutineDetail";
import { TrainerClasses } from "./pages/trainer/TrainerClasses";
import { TrainerClassDetail } from "./pages/trainer/TrainerClassDetail";
import { TrainerSchedule } from "./pages/trainer/TrainerSchedule";
import { TrainerAI } from "./pages/trainer/TrainerAI";
import { TrainerProfile } from "./pages/trainer/TrainerProfile";
import { SportsMonitorPage } from "./pages/trainer/SportsMonitorPage";
import { FitnessInstructorPage } from "./pages/trainer/FitnessInstructorPage";
import { TrainerMemberProfilePage } from "./pages/trainer/TrainerMemberProfilePage";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminNotifications } from "./pages/admin/AdminNotifications";
import { AdminClients } from "./pages/admin/AdminClients";
import { AdminClientDetail } from "./pages/admin/AdminClientDetail";
import { AdminEmployees } from "./pages/admin/AdminEmployees";
import { AdminEmployeeDetail } from "./pages/admin/AdminEmployeeDetail";
import { AdminClasses } from "./pages/admin/AdminClasses";
import { AdminBookings } from "./pages/admin/AdminBookings";
import { AdminSportsPage } from "./pages/admin/AdminSportsPage";
import { AdminPromotions } from "./pages/admin/AdminPromotions";
import { AdminCommunity } from "./pages/admin/AdminCommunity";
import { AdminProfile } from "./pages/admin/AdminProfile";
import { AdminFacilities } from "./pages/admin/AdminFacilities";
import { AdminSettings } from "./pages/admin/AdminSettings";
import { MaintenanceLayout } from "./layouts/MaintenanceLayout";
import { MaintenanceIncidentsPage } from "./pages/maintenance/MaintenanceIncidentsPage";
import { MaintenanceEquipmentPage } from "./pages/maintenance/MaintenanceEquipmentPage";
import { MaintenanceProfile } from "./pages/maintenance/MaintenanceProfile";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />

        <Route path="/client" element={<RequireRole role="client"><ClientLayout /></RequireRole>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ClientDashboard />} />
          <Route path="notifications" element={<RoleNotificationsPage />} />
          <Route path="training" element={<ClientTraining />} />
          <Route path="training/routine/:id" element={<ClientRoutineDetail />} />
          <Route path="training/session/:id" element={<ClientTrainingSessionDetail />} />
          <Route path="training/new" element={<ClientCreateWorkout />} />
          <Route path="training/workout" element={<ClientWorkout />} />
          <Route
            path="training/personal"
            element={<PersonalServiceBookingPage service="personal" />}
          />
          <Route
            path="training/checkup"
            element={<PersonalServiceBookingPage service="checkup" />}
          />
          <Route path="trainers/:id" element={<TrainerPublicProfilePage />} />
          <Route path="progress" element={<ClientProgress />} />
          <Route path="community" element={<ClientCommunity />} />
          <Route path="promotions" element={<ClientPromotions />} />
          <Route path="community/user/:id" element={<CommunityProfile />} />
          <Route path="ai" element={<ClientAI />} />
          <Route path="bookings" element={<ClientBookings />} />
          <Route path="bookings/:id" element={<ClientClassDetail />} />
          <Route path="bookings/detail/:id" element={<ClientBookingDetail />} />
          <Route path="reservations" element={<ClientReservationsPage />} />
          <Route path="sports" element={<SportsHomePage />} />
          <Route path="sports/padel" element={<SportPage sport="padel" />} />
          <Route path="sports/tennis" element={<SportPage sport="tennis" />} />
          <Route path="sports/level" element={<ClientSportsLevelPage />} />
          <Route path="sports/tournaments" element={<ClientTournamentsPage />} />
          <Route path="sports/personal" element={<PersonalTrainingPage />} />
          <Route path="sports/cross-training" element={<CrossTrainingPage />} />
          <Route path="sports/sincro" element={<SincroStadioPage />} />
          <Route path="exercises" element={<ClientExerciseLibrary />} />
          <Route path="exercises/:id" element={<ClientExerciseDetail />} />
          <Route path="profile" element={<ClientProfile />} />
          <Route path="profile/calendar" element={<ClientCalendarPage />} />
          <Route path="profile/exercises" element={<ClientExercisesPage />} />
          <Route path="profile/stats" element={<ClientStatsPage />} />
          <Route path="profile/measures" element={<ClientMeasuresPage />} />
          <Route path="profile/bookings" element={<ClientBookingsPage />} />
          <Route path="profile/reservations" element={<ClientMyReservationsPage />} />
          <Route path="profile/settings" element={<ClientSettingsPage />} />
        </Route>

        <Route path="/trainer" element={<RequireRole role="trainer"><TrainerLayout /></RequireRole>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<TrainerDashboard />} />
          <Route path="notifications" element={<RoleNotificationsPage />} />
          <Route path="clients" element={<RequireProfile profile="personal"><TrainerClients /></RequireProfile>} />
          <Route path="sessions" element={<RequireProfile profile="personal"><TrainerSessionsPage /></RequireProfile>} />
          <Route path="clients/:id" element={<RequireProfile profile="personal"><TrainerClientDetail /></RequireProfile>} />
          <Route path="clients/:clientId/workout" element={<RequireProfile profile="personal"><TrainerWorkoutSessionPage /></RequireProfile>} />
          <Route path="clients/:clientId/session/:id" element={<RequireProfile profile="personal"><TrainerClientSessionDetail /></RequireProfile>} />
          <Route path="workouts" element={<RequireProfile profile="personal"><TrainerWorkouts /></RequireProfile>} />
          <Route path="workouts/new" element={<RequireProfile profile="personal"><TrainerCreateWorkout /></RequireProfile>} />
          <Route path="workouts/:id" element={<RequireProfile profile="personal"><TrainerRoutineDetail /></RequireProfile>} />
          <Route path="exercises" element={<RequireProfile profile="personal"><ClientExerciseLibrary basePath="/trainer/exercises" /></RequireProfile>} />
          <Route path="exercises/:id" element={<RequireProfile profile="personal"><ClientExerciseDetail basePath="/trainer/exercises" showAddToRoutine={false} /></RequireProfile>} />
          <Route path="classes" element={<RequireProfile profile="class_instructor"><TrainerClasses /></RequireProfile>} />
          <Route path="classes/:id" element={<RequireProfile profile="class_instructor"><TrainerClassDetail /></RequireProfile>} />
          <Route path="sports-classes" element={<RequireProfile profile="sports_monitor"><SportsMonitorPage /></RequireProfile>} />
          <Route path="tournaments" element={<RequireProfile profile="sports_monitor"><TrainerTournamentsPage /></RequireProfile>} />
          <Route path="floor" element={<RequireProfile profile="fitness_instructor"><FitnessInstructorPage /></RequireProfile>} />
          <Route path="members/:id" element={<TrainerMemberProfilePage />} />
          <Route path="schedule" element={<TrainerSchedule />} />
          <Route
            path="ai"
            element={
              <RequireProfile profile={["personal", "fitness_instructor", "sports_monitor"]}>
                <TrainerAI />
              </RequireProfile>
            }
          />
          <Route path="profile" element={<TrainerProfile />} />
        </Route>

        <Route path="/admin" element={<RequireRole role={["admin", "reception"]}><AdminLayout /></RequireRole>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="clients" element={<AdminClients />} />
          <Route path="clients/:id" element={<AdminClientDetail />} />
          <Route path="employees" element={<AdminEmployees />} />
          <Route path="employees/:id" element={<AdminEmployeeDetail />} />
          <Route path="classes" element={<AdminClasses />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="sports" element={<AdminSportsPage />} />
          <Route path="community" element={<AdminCommunity />} />
          <Route path="promotions" element={<RequireRole role="admin"><AdminPromotions /></RequireRole>} />
          <Route path="profile" element={<AdminProfile />} />
          <Route path="facilities" element={<RequireRole role="admin"><AdminFacilities /></RequireRole>} />
          <Route path="settings" element={<RequireRole role="admin"><AdminSettings /></RequireRole>} />
        </Route>

        <Route path="/maintenance" element={<RequireRole role="maintenance"><MaintenanceLayout /></RequireRole>}>
          <Route index element={<Navigate to="incidents" replace />} />
          <Route path="incidents" element={<MaintenanceIncidentsPage />} />
          <Route path="notifications" element={<RoleNotificationsPage />} />
          <Route path="equipment" element={<MaintenanceEquipmentPage />} />
          <Route path="profile" element={<MaintenanceProfile />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}