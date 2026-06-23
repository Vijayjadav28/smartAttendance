import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard/Dashboard";
import Students from "./components/Students/Students";
import RegisterFace from "./components/RegisterFace";
import AttendanceRecognition from "./components/AttendanceRecognition";
import ManualAttendance from "./components/ManualAttendance";
import Attendance from "./components/Attendance";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Signed-in pages share the sidebar Layout */}
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/students/:id/face" element={<RegisterFace />} />
          <Route path="/take-attendance" element={<AttendanceRecognition />} />
          <Route path="/manual-attendance" element={<ManualAttendance />} />
          <Route path="/attendance" element={<Attendance />} />
        </Route>

        {/* Anything else falls back to the dashboard. */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
