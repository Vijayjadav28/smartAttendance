import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { photoUrl } from "../../lib/api";

const emptyForm = { name: "", stud_roll: "", department: "" };

const Students = () => {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);

  // Refresh the table (used after adding or deleting a student).
  const fetchStudents = async () => {
    const { data } = await api.get("/students");
    setStudents(data);
  };

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/students");
        setStudents(data);
      } catch (error) {
        console.error("Failed to load students:", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // 1. Create the student record.
      const { data } = await api.post("/students/add", form);

      // 2. Upload the photo (only if one was chosen).
      if (photo) {
        const photoData = new FormData();
        photoData.append("photo", photo);
        await api.post(`/students/uploads/${data.student._id}`, photoData);
      }

      // 3. Reset the form and refresh the list.
      setForm(emptyForm);
      setPhoto(null);
      setShowModal(false);
      fetchStudents();
    } catch (error) {
      alert(error.response?.data?.message || "Could not add student");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Delete ${student.name}?`)) return;

    try {
      await api.delete(`/students/${student._id}`);
      setStudents((prev) => prev.filter((s) => s._id !== student._id));
    } catch (error) {
      console.error("Failed to delete student:", error);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">{students.length} registered</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Student
        </button>
      </div>

      {loading ? (
        <div className="loading-screen">
          <div className="spinner" />
        </div>
      ) : (
        <div className="table-card">
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll No</th>
                  <th>Department</th>
                  <th>Face</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr>
                    <td colSpan="5">
                      <div className="empty-state">
                        <div className="empty-icon">🎓</div>
                        No students yet. Add your first one.
                      </div>
                    </td>
                  </tr>
                ) : (
                  students.map((student) => (
                    <tr key={student._id}>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.75rem",
                          }}
                        >
                          {student.photo ? (
                            <img
                              className="avatar"
                              src={photoUrl(student.photo)}
                              alt={student.name}
                            />
                          ) : (
                            <div className="avatar avatar-placeholder">
                              {student.name?.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <strong>{student.name}</strong>
                        </div>
                      </td>
                      <td>{student.stud_roll}</td>
                      <td>{student.department}</td>
                      <td>
                        {student.faceDescriptor?.length > 0 ? (
                          <span className="badge badge-present">Registered</span>
                        ) : (
                          <span className="badge badge-muted">Not set</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              navigate(`/students/${student._id}/face`)
                            }
                          >
                            📷 Face
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(student)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAdd}
          >
            <h2 className="modal-title">Add Student</h2>

            <div className="form-group">
              <label className="label">Name</label>
              <input
                className="input"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Student name"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="label">Roll No</label>
                <input
                  className="input"
                  name="stud_roll"
                  value={form.stud_roll}
                  onChange={handleChange}
                  placeholder="e.g. 101"
                  required
                />
              </div>
              <div className="form-group">
                <label className="label">Department</label>
                <input
                  className="input"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="e.g. MCA"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="label">Photo (optional)</label>
              <input
                className="input"
                type="file"
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files[0])}
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Add Student"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default Students;
