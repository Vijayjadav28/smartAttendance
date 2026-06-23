import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import StatusBadge from "../StatusBadge";

const today = () => new Date().toISOString().split("T")[0];

const Dashboard = () => {
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [studentsRes, attendanceRes] = await Promise.all([
          api.get("/students"),
          api.get("/attendance"),
        ]);
        setStudents(studentsRes.data);
        setAttendance(attendanceRes.data);
      } catch (error) {
        console.error("Failed to load dashboard:", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // How many students were marked present today?
  const presentToday = attendance.filter((a) => {
    const date = new Date(a.date || a.createdAt).toISOString().split("T")[0];
    return date === today() && a.status?.toLowerCase() === "present";
  }).length;

  const totalStudents = students.length;
  const absentToday = Math.max(totalStudents - presentToday, 0);
  const rate = totalStudents
    ? Math.round((presentToday / totalStudents) * 100)
    : 0;

  const stats = [
    { label: "Total Students", value: totalStudents, icon: "🎓" },
    { label: "Present Today", value: presentToday, icon: "✅" },
    { label: "Absent Today", value: absentToday, icon: "❌" },
    { label: "Attendance Rate", value: `${rate}%`, icon: "📈" },
  ];

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of today's attendance</p>
        </div>
        <Link to="/take-attendance" className="btn btn-primary">
          📷 Take Attendance
        </Link>
      </div>

      <div className="stat-grid">
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-icon">{s.icon}</div>
            <div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-value">{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="table-card">
        <div className="table-card-header">Recent Activity</div>
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll No</th>
                <th>Department</th>
                <th>Status</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    <div className="empty-state">
                      <div className="empty-icon">📭</div>
                      No attendance records yet.
                    </div>
                  </td>
                </tr>
              ) : (
                attendance.slice(0, 6).map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.student?.name || "Deleted student"}</strong>
                    </td>
                    <td>{item.student?.stud_roll || "—"}</td>
                    <td>{item.student?.department || "—"}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>{new Date(item.createdAt).toLocaleTimeString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default Dashboard;
