import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import "./dashboard.css";

const Dashboard = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  const logoutHandler = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      await Promise.all([fetchStudents(), fetchAttendance()]);
      setLoading(false);
    };
    fetchData();
  }, []);

  // FETCH STUDENTS
  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem("token");
      const { data } = await axios.get("http://localhost:5000/api/students", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setStudents(data);
    } catch (error) {
      console.log(error);
    }
  };

  // FETCH ATTENDANCE
  const fetchAttendance = async () => {
    try {
      const token = localStorage.getItem("token");
      const { data } = await axios.get("http://localhost:5000/api/attendance", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setAttendance(data);
    } catch (error) {
      console.log(error);
    }
  };

  // TOTAL STUDENTS
  const totalStudents = students.length;

  // PRESENT TODAY
  const today = new Date().toISOString().split("T")[0];
  const presentToday = attendance.filter((item) => {
    const attendanceDate = new Date(item.createdAt).toISOString().split("T")[0];
    return attendanceDate === today && item.status?.toLowerCase() === 'present';
  }).length;

  // ABSENT
  const absentToday = totalStudents - presentToday;

  // Function to get status class
  const getStatusClass = (status) => {
    switch(status?.toLowerCase()) {
      case 'present':
        return 'dashboard-status-present';
      case 'absent':
        return 'dashboard-status-absent';
      case 'late':
        return 'dashboard-status-late';
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="dashboard-main" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div className="dashboard-loading" style={{ fontSize: '24px', color: 'white' }}>
            Loading amazing dashboard...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Sidebar */}
      <div className="dashboard-sidebar">
        <div>
          <h2 className="dashboard-logo">✨ Smart Attendance</h2>
          <ul className="dashboard-menu">
            <li className="dashboard-menu-item">
              <Link to="/dashboard" className="dashboard-link">
                Dashboard
              </Link>
            </li>
            <li className="dashboard-menu-item">
              <Link to="/students" className="dashboard-link">
                Students
              </Link>
            </li>
            <li className="dashboard-menu-item">
              <Link to="/attendance" className="dashboard-link">
                Attendance Records
              </Link>
            </li>
            <li className="dashboard-menu-item">
              <Link to="/attendancerecognition" className="dashboard-link">
                Start Attendance
              </Link>
            </li>
          </ul>
        </div>
        <button onClick={logoutHandler} className="dashboard-logout-btn">
          🚪 Logout
        </button>
      </div>

      {/* Main Content */}
      <div className="dashboard-main">
        <h1>📊 Dashboard Overview</h1>

        {/* Statistics Cards */}
        <div className="dashboard-card-container">
          <div className="dashboard-card">
            <h2>Total Students</h2>
            <p className="dashboard-number">{totalStudents}</p>
          </div>
          <div className="dashboard-card">
            <h2>Present Today</h2>
            <p className="dashboard-number">{presentToday}</p>
          </div>
          <div className="dashboard-card">
            <h2>Absent Today</h2>
            <p className="dashboard-number">{absentToday}</p>
          </div>
        </div>

        {/* Recent Attendance Table */}
        <div className="dashboard-table-container">
          <h2>📋 Recent Attendance Records</h2>
          <table className="dashboard-table">
            <thead>
              <tr>
                <th className="dashboard-th">Student Name</th>
                <th className="dashboard-th">Roll Number</th>
                <th className="dashboard-th">Department</th>
                <th className="dashboard-th">Status</th>
                <th className="dashboard-th">Time</th>
              </tr>
            </thead>
            <tbody>
              {attendance.length > 0 ? (
                attendance.slice(0, 5).map((item) => (
                  <tr key={item._id}>
                    <td className="dashboard-td">
                      <strong>{item.student?.name || 'N/A'}</strong>
                    </td>
                    <td className="dashboard-td">{item.student?.stud_roll || 'N/A'}</td>
                    <td className="dashboard-td">{item.student?.department || 'N/A'}</td>
                    <td className="dashboard-td">
                      <span className={getStatusClass(item.status)}>
                        {item.status || 'N/A'}
                      </span>
                    </td>
                    <td className="dashboard-td">
                      🕒 {new Date(item.createdAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="dashboard-td" style={{ textAlign: 'center' }}>
                    No attendance records found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;