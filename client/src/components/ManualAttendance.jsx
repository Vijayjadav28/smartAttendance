import React, { useEffect, useState } from "react";

import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

const ManualAttendance = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem("token");

      const { data } = await axios.get("http://localhost:5000/api/students", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const updatedStudents = data.map((student) => ({
        ...student,
        status: "Present",
      }));

      setStudents(updatedStudents);
    } catch (error) {
      console.log(error);
    }
  };

  const handleStatusChange = (id, status) => {
    setStudents((prev) =>
      prev.map((student) =>
        student._id === id ? { ...student, status } : student,
      ),
    );
  };

  const submitAttendance = async () => {
    try {
      const token = localStorage.getItem("token");

      await axios.post(
        "http://localhost:5000/api/attendance/manual",
        { students },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      alert("Attendance Submitted");
      navigate("/attendance");
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div style={styles.container}>
      <h1>Manual Attendance</h1>

      <table style={styles.table}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Roll No</th>
            <th>Present</th>
            <th>Absent</th>
          </tr>
        </thead>

        <tbody>
          {students.map((student) => (
            <tr key={student._id}>
              <td>{student.name}</td>

              <td>{student.stud_roll}</td>

              <td>
                <input
                  type="radio"
                  name={student._id}
                  checked={student.status === "Present"}
                  onChange={() => handleStatusChange(student._id, "Present")}
                />
              </td>

              <td>
                <input
                  type="radio"
                  name={student._id}
                  checked={student.status === "Absent"}
                  onChange={() => handleStatusChange(student._id, "Absent")}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <button style={styles.button} onClick={submitAttendance}>
        Submit Attendance
      </button>
    </div>
  );
};

const styles = {
  container: {
    padding: "30px",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: "20px",
  },

  button: {
    marginTop: "20px",
    padding: "10px 20px",
    background: "green",
    color: "white",
    border: "none",
  },
};

export default ManualAttendance;
