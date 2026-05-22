import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Students = () => {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);

  const [formData, setFormData] = useState({
    name: "",
    stud_roll: "",
    department: "",
  });

  const [photo, setPhoto] = useState(null);

  const token = localStorage.getItem("token");

  // GET STUDENTS
  const fetchStudents = async () => {
    try {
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

  useEffect(() => {
    fetchStudents();
  }, []);

  // HANDLE INPUT
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // ADD STUDENT
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.stud_roll || !formData.department) {
      alert("Please fill all fields");
      return;
    }
    console.log(formData);
    try {
      // ADD STUDENT
      const { data } = await axios.post(
        "http://localhost:5000/api/students/add",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const studentId = data.student._id;

      // UPLOAD PHOTO
      const photoData = new FormData();

      photoData.append("photo", photo);

      await axios.post(
        `http://localhost:5000/api/students/uploads/${studentId}`,
        photoData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      alert("Student Added Successfully");

      fetchStudents();

      setFormData({
        name: "",
        stud_roll: "",
        department: "",
      });

      setPhoto(null);
    } catch (error) {
      console.log(error);
      alert("Error");
    }
  };

  // DELETE STUDENT
  const deleteStudent = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/students/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      fetchStudents();
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div style={styles.container}>
      <h1>Students Management</h1>

      {/* FORM */}
      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          type="text"
          name="name"
          placeholder="Student Name"
          value={formData.name}
          onChange={handleChange}
          style={styles.input}
        />

        <input
          type="text"
          name="stud_roll"
          placeholder="Roll No"
          value={formData.stud_roll}
          onChange={handleChange}
          style={styles.input}
        />

        <input
          type="text"
          name="department"
          placeholder="Department"
          value={formData.department}
          onChange={handleChange}
          style={styles.input}
        />

        <input
          type="file"
          onChange={(e) => setPhoto(e.target.files[0])}
          style={styles.input}
        />

        <button style={styles.button}>Add Student</button>
      </form>

      {/* STUDENTS TABLE */}
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Photo</th>
            <th style={styles.th}>Name</th>
            <th style={styles.th}>Roll No</th>
            <th style={styles.th}>Department</th>
            <th style={styles.th}>Face</th>
            <th style={styles.th}>Action</th>
          </tr>
        </thead>

        <tbody>
          {students.map((student) => (
            <tr key={student._id}>
              <td style={styles.td}>
                <img
                  src={`http://localhost:5000/${student.photo}`}
                  alt=""
                  width="60"
                  height="60"
                  style={{
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                />
              </td>

              <td style={styles.td}>{student.name}</td>

              <td style={styles.td}>{student.stud_roll}</td>

              <td style={styles.td}>{student.department}</td>

              <td style={styles.td}>
                {student.faceDescriptor?.length > 0
                  ? "Registered"
                  : "Not Registered"}
              </td>

              <td style={styles.td}>
                <button
                  onClick={() => navigate(`/registerface/${student._id}`)}
                  style={styles.faceBtn}
                >
                  Register Face
                </button>

                <button
                  onClick={() => deleteStudent(student._id)}
                  style={styles.deleteBtn}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const styles = {
  container: {
    padding: "30px",
  },

  form: {
    display: "flex",
    gap: "10px",
    marginBottom: "30px",
    flexWrap: "wrap",
  },

  input: {
    padding: "10px",
  },

  button: {
    padding: "10px 20px",
    cursor: "pointer",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
  },

  th: {
    border: "1px solid #ddd",
    padding: "12px",
    background: "#f1f5f9",
  },

  td: {
    border: "1px solid #ddd",
    padding: "12px",
    textAlign: "center",
  },

  faceBtn: {
    padding: "8px",
    background: "green",
    color: "white",
    border: "none",
    marginRight: "5px",
    cursor: "pointer",
  },

  deleteBtn: {
    padding: "8px",
    background: "red",
    color: "white",
    border: "none",
    cursor: "pointer",
  },
};

export default Students;
