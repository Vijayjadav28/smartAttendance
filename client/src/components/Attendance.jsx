import React, {
  useEffect,
  useState,
} from "react";

import axios from "axios";

const Attendance = () => {
  const [attendance, setAttendance] =
    useState([]);

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchAttendance = async () => {
    try {
      const token =
        localStorage.getItem("token");

      const { data } = await axios.get(
        "http://localhost:5000/api/attendance",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setAttendance(data);
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div style={styles.container}>
      <h1>Attendance Records</h1>

      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>
              Name
            </th>

            <th style={styles.th}>
              Roll No
            </th>

            <th style={styles.th}>
              Department
            </th>

            <th style={styles.th}>
              Status
            </th>

            <th style={styles.th}>
              Date & Time
            </th>
          </tr>
        </thead>

        <tbody>
          {attendance.map((item) => (
            <tr key={item._id}>
              <td style={styles.td}>
                {item.student?.name}
              </td>

              <td style={styles.td}>
               {item.student?.stud_roll}
              </td>

              <td style={styles.td}>
                {
                  item.student
                    ?.department
                }
              </td>

              <td style={styles.td}>
                {item.status}
              </td>

              <td style={styles.td}>
                {new Date(
                  item.createdAt
                ).toLocaleString()}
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

  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: "20px",
    background: "white",
  },

  th: {
    border: "1px solid #ddd",
    padding: "12px",
    background: "#1e293b",
    color: "white",
  },

  td: {
    border: "1px solid #ddd",
    padding: "12px",
    textAlign: "center",
  },
};

export default Attendance;