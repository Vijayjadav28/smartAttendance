import React, { useEffect, useState } from "react";

import axios from "axios";

import { Link, useNavigate } from "react-router-dom";

const Dashboard = () => {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);

  const [attendance, setAttendance] = useState([]);

  const logoutHandler = () => {
    localStorage.removeItem("token");

    navigate("/");
  };

  useEffect(() => {
    fetchStudents();

    fetchAttendance();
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

    return attendanceDate === today;
  }).length;

  // ABSENT
  const absentToday = totalStudents - presentToday;

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <div style={styles.sidebar}>
        <h2 style={styles.logo}>Smart Attendance</h2>

        <ul style={styles.menu}>
          <li style={styles.menuItem}>
            <Link to="/dashboard" style={styles.link}>
              Dashboard
            </Link>
          </li>

          <li style={styles.menuItem}>
            <Link to="/students" style={styles.link}>
              Students
            </Link>
          </li>

          <li style={styles.menuItem}>
            <Link to="/attendance" style={styles.link}>
              Attendance Records
            </Link>
          </li>

          <li style={styles.menuItem}>
            <Link to="/attendancerecognition" style={styles.link}>
              Start Attendance
            </Link>
          </li>
        </ul>

        <button onClick={logoutHandler} style={styles.logoutBtn}>
          Logout
        </button>
      </div>

      {/* Main */}
      <div style={styles.main}>
        <h1>Dashboard</h1>

        {/* CARDS */}
        <div style={styles.cardContainer}>
          <div style={styles.card}>
            <h2>Total Students</h2>

            <p style={styles.number}>{totalStudents}</p>
          </div>

          <div style={styles.card}>
            <h2>Present Today</h2>

            <p style={styles.number}>{presentToday}</p>
          </div>

          <div style={styles.card}>
            <h2>Absent Today</h2>

            <p style={styles.number}>{absentToday}</p>
          </div>
        </div>

        {/* RECENT ATTENDANCE */}
        <div style={styles.tableContainer}>
          <h2>Recent Attendance</h2>

          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Name</th>

                <th style={styles.th}>Roll No</th>

                <th style={styles.th}>Department</th>

                <th style={styles.th}>Status</th>

                <th style={styles.th}>Time</th>
              </tr>
            </thead>

            <tbody>
              {attendance.slice(0, 5).map((item) => (
                <tr key={item._id}>
                  <td style={styles.td}>{item.student?.name}</td>

                  <td style={styles.td}>{item.student?.stud_roll}</td>

                  <td style={styles.td}>{item.student?.department}</td>

                  <td style={styles.td}>{item.status}</td>

                  <td style={styles.td}>
                    {new Date(item.createdAt).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: "flex",
    minHeight: "100vh",
    fontFamily: "Arial",
  },

  sidebar: {
    width: "250px",
    background: "#1e293b",
    color: "white",
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },

  logo: {
    textAlign: "center",
    marginBottom: "30px",
  },

  menu: {
    listStyle: "none",
    padding: 0,
  },

  menuItem: {
    marginBottom: "20px",
  },

  link: {
    color: "white",
    textDecoration: "none",
    fontSize: "18px",
  },

  logoutBtn: {
    padding: "10px",
    background: "red",
    color: "white",
    border: "none",
    cursor: "pointer",
    borderRadius: "5px",
  },

  main: {
    flex: 1,
    padding: "30px",
    background: "#f1f5f9",
  },

  cardContainer: {
    display: "flex",
    gap: "20px",
    marginTop: "20px",
    flexWrap: "wrap",
  },

  card: {
    background: "white",
    padding: "20px",
    borderRadius: "10px",
    width: "250px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
  },

  number: {
    fontSize: "32px",
    fontWeight: "bold",
    marginTop: "10px",
  },

  tableContainer: {
    marginTop: "40px",
    background: "white",
    padding: "20px",
    borderRadius: "10px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: "20px",
  },

  th: {
    border: "1px solid #ddd",
    padding: "12px",
    background: "#e2e8f0",
  },

  td: {
    border: "1px solid #ddd",
    padding: "12px",
    textAlign: "center",
  },
};

export default Dashboard;
