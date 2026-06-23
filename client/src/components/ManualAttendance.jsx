import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";

const STATUSES = ["Present", "Absent", "Leave"];
const today = () => new Date().toISOString().split("T")[0];

const ManualAttendance = () => {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(today());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/students");
        // Everyone starts as Present; the admin only flips the exceptions.
        setStudents(data.map((s) => ({ ...s, status: "Present" })));
      } catch (error) {
        console.error("Failed to load students:", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const setStatus = (id, status) =>
    setStudents((prev) =>
      prev.map((s) => (s._id === id ? { ...s, status } : s)),
    );

  const setAll = (status) =>
    setStudents((prev) => prev.map((s) => ({ ...s, status })));

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await api.post("/attendance/manual", { students, date });
      navigate("/attendance");
    } catch (error) {
      alert(error.response?.data?.message || "Could not submit attendance");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Manual Attendance</h1>
          <p className="page-subtitle">Mark attendance by hand for any date</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={saving || students.length === 0}
        >
          {saving ? "Submitting..." : "Submit Attendance"}
        </button>
      </div>

      <div className="toolbar">
        <div className="form-group" style={{ margin: 0 }}>
          <label className="label">Date</label>
          <input
            className="input"
            type="date"
            value={date}
            max={today()}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <button className="chip" onClick={() => setAll("Present")}>
            All Present
          </button>
          <button className="chip" onClick={() => setAll("Absent")}>
            All Absent
          </button>
        </div>
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll No</th>
                <th>Department</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <div className="empty-state">
                      <div className="empty-icon">🎓</div>
                      No students to mark. Add students first.
                    </div>
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student._id}>
                    <td>
                      <strong>{student.name}</strong>
                    </td>
                    <td>{student.stud_roll}</td>
                    <td>{student.department}</td>
                    <td>
                      <div className="filter-group">
                        {STATUSES.map((status) => (
                          <button
                            key={status}
                            className={`chip ${student.status === status ? "active" : ""}`}
                            onClick={() => setStatus(student._id, status)}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                    </td>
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

export default ManualAttendance;
