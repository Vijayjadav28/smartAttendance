import { useState } from "react";
import reactLogo from "./assets/react.svg";
import viteLogo from "./assets/vite.svg";
import heroImg from "./assets/hero.png";
import "./App.css";
import RegisterFace from "./components/RegisterFace";
import AttendanceRecognition from "./components/AttendanceRecognition";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard/Dashboard";
import Students from "./components/Students/Students";
import Attendance from "./components/Attendance";
import ManualAttendance from "./components/ManualAttendance";


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/students" element={<Students />} />
        <Route path="/registerface/:id" element={<RegisterFace />} />
        <Route
          path="/attendancerecognition"
          element={<AttendanceRecognition />}
        />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/manual-attendance" element={<ManualAttendance />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
