import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import NavBar from "./components/NavBar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import BookAppointmentPage from "./pages/BookAppointmentPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MyAppointmentsPage from "./pages/MyAppointmentsPage.jsx";

const DoctorPanel = lazy(() => import("./components/DoctorPanel.jsx"));

function HomeRedirect() {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={role === "doctor" ? "/doctor" : "/appointments"} replace />;
}

export default function App() {
  return (
    <div className="page">
      <NavBar />

      <main className="main">
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/book"
            element={
              <ProtectedRoute allowedRoles={["patient", "admin"]}>
                <BookAppointmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/appointments"
            element={
              <ProtectedRoute>
                <MyAppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <Suspense fallback={<div className="alert info">Loading Doctor Panel...</div>}>
                  <DoctorPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </main>
    </div>
  );
}
