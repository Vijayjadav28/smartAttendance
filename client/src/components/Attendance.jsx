import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const Attendance = () => {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all"); // all, present, absent
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please login to view attendance");
        navigate("/login");
        return;
      }

      const { data } = await axios.get("http://localhost:5000/api/attendance", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setAttendance(data);
    } catch (error) {
      console.error("Error fetching attendance:", error);
      if (error.response?.status === 401) {
        setError("Session expired. Please login again.");
        localStorage.removeItem("token");
        navigate("/login");
      } else {
        setError(error.response?.data?.message || "Failed to fetch attendance records");
      }
    } finally {
      setLoading(false);
    }
  };

  // Filter and search attendance
  const filteredAttendance = attendance.filter((item) => {
    // Filter by status
    if (filter !== "all" && item.status?.toLowerCase() !== filter) {
      return false;
    }
    
    // Search by name or roll number
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const studentName = item.student?.name?.toLowerCase() || "";
      const studentRoll = item.student?.stud_roll?.toString() || "";
      return studentName.includes(searchLower) || studentRoll.includes(searchLower);
    }
    
    return true;
  });

  // Group attendance by date
  const groupByDate = () => {
    const grouped = {};
    filteredAttendance.forEach((item) => {
      const date = new Date(item.createdAt).toLocaleDateString();
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(item);
    });
    return grouped;
  };

  const groupedAttendance = groupByDate();

  // Calculate statistics
  const stats = {
    total: attendance.length,
    present: attendance.filter(item => item.status?.toLowerCase() === "present").length,
    absent: attendance.filter(item => item.status?.toLowerCase() === "absent").length,
    late: attendance.filter(item => item.status?.toLowerCase() === "late").length,
  };

  const handleExportCSV = () => {
    const headers = ["Name", "Roll No", "Department", "Status", "Date & Time"];
    const csvData = filteredAttendance.map(item => [
      item.student?.name || "N/A",
      item.student?.stud_roll || "N/A",
      item.student?.department || "N/A",
      item.status || "N/A",
      new Date(item.createdAt).toLocaleString()
    ]);
    
    const csvContent = [headers, ...csvData]
      .map(row => row.join(","))
      .join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p>Loading attendance records...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorContainer}>
          <p style={styles.errorText}>{error}</p>
          <button onClick={fetchAttendance} style={styles.retryButton}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Attendance Records</h1>
        <div style={styles.buttonGroup}>
          <button onClick={handleExportCSV} style={styles.exportButton}>
            📥 Export CSV
          </button>
          <button
            style={styles.markButton}
            onClick={() => navigate("/manual-attendance")}
          >
            📝 Mark Attendance
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div style={styles.statsContainer}>
        <div style={styles.statCard}>
          <h3>Total Records</h3>
          <p style={styles.statNumber}>{stats.total}</p>
        </div>
        <div style={{...styles.statCard, background: "#10b981"}}>
          <h3>Present</h3>
          <p style={styles.statNumber}>{stats.present}</p>
        </div>
        <div style={{...styles.statCard, background: "#ef4444"}}>
          <h3>Absent</h3>
          <p style={styles.statNumber}>{stats.absent}</p>
        </div>
        <div style={{...styles.statCard, background: "#f59e0b"}}>
          <h3>Late</h3>
          <p style={styles.statNumber}>{stats.late}</p>
        </div>
      </div>

      {/* Filters and Search */}
      <div style={styles.filterContainer}>
        <div style={styles.filterButtons}>
          <button
            onClick={() => setFilter("all")}
            style={{...styles.filterButton, ...(filter === "all" && styles.activeFilter)}}
          >
            All ({stats.total})
          </button>
          <button
            onClick={() => setFilter("present")}
            style={{...styles.filterButton, ...(filter === "present" && styles.activeFilter)}}
          >
            Present ({stats.present})
          </button>
          <button
            onClick={() => setFilter("absent")}
            style={{...styles.filterButton, ...(filter === "absent" && styles.activeFilter)}}
          >
            Absent ({stats.absent})
          </button>
          <button
            onClick={() => setFilter("late")}
            style={{...styles.filterButton, ...(filter === "late" && styles.activeFilter)}}
          >
            Late ({stats.late})
          </button>
        </div>
        
        <input
          type="text"
          placeholder="🔍 Search by name or roll number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={styles.searchInput}
        />
      </div>

      {/* Attendance Table */}
      {filteredAttendance.length === 0 ? (
        <div style={styles.noData}>
          <p>No attendance records found</p>
          <button onClick={() => navigate("/manual-attendance")} style={styles.markButton}>
            Mark First Attendance
          </button>
        </div>
      ) : (
        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>S.No</th>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Roll No</th>
                <th style={styles.th}>Department</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Date & Time</th>
              </tr>
            </thead>
           <tbody>
  {Object.entries(groupedAttendance).map(
    ([date, records]) => (
      <React.Fragment key={date}>
        
        {/* Date Header */}
        <tr>
          <td
            colSpan="6"
            style={{
              background: "#dbeafe",
              padding: "12px",
              fontWeight: "bold",
              textAlign: "left",
              fontSize: "16px",
            }}
          >
            📅 {date}
          </td>
        </tr>

        {/* Attendance Records */}
        {records.map((item, index) => (
          <tr key={item._id}>
            <td style={styles.td}>
              {index + 1}
            </td>

            <td style={styles.td}>
              <strong>
                {item.student?.name ||
                  "N/A"}
              </strong>
            </td>

            <td style={styles.td}>
              {item.student?.stud_roll ||
                "N/A"}
            </td>

            <td style={styles.td}>
              {item.student
                ?.department || "N/A"}
            </td>

            <td style={styles.td}>
              <span
                style={{
                  ...styles.statusBadge,

                  ...(item.status?.toLowerCase() ===
                    "present" &&
                    styles.statusPresent),

                  ...(item.status?.toLowerCase() ===
                    "absent" &&
                    styles.statusAbsent),

                  ...(item.status?.toLowerCase() ===
                    "late" &&
                    styles.statusLate),
                }}
              >
                {item.status}
              </span>
            </td>

            <td style={styles.td}>
              {new Date(
                item.createdAt
              ).toLocaleString()}
            </td>
          </tr>
        ))}
      </React.Fragment>
    )
  )}
</tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: "30px",
    background: "#f8fafc",
    minHeight: "100vh",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "30px",
    flexWrap: "wrap",
    gap: "15px",
  },
  title: {
    fontSize: "28px",
    color: "#1e293b",
    margin: 0,
  },
  buttonGroup: {
    display: "flex",
    gap: "10px",
  },
  exportButton: {
    padding: "10px 20px",
    background: "#64748b",
    color: "white",
    border: "none",
    cursor: "pointer",
    borderRadius: "5px",
    fontSize: "14px",
    fontWeight: "500",
  },
  markButton: {
    padding: "10px 20px",
    background: "#2563eb",
    color: "white",
    border: "none",
    cursor: "pointer",
    borderRadius: "5px",
    fontSize: "14px",
    fontWeight: "500",
  },
  statsContainer: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "20px",
    marginBottom: "30px",
  },
  statCard: {
    background: "#3b82f6",
    color: "white",
    padding: "20px",
    borderRadius: "10px",
    textAlign: "center",
    boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
  },
  statNumber: {
    fontSize: "32px",
    fontWeight: "bold",
    margin: "10px 0 0",
  },
  filterContainer: {
    marginBottom: "20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
  },
  filterButtons: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },
  filterButton: {
    padding: "8px 16px",
    background: "#e2e8f0",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "500",
  },
  activeFilter: {
    background: "#2563eb",
    color: "white",
  },
  searchInput: {
    padding: "8px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "5px",
    fontSize: "14px",
    width: "250px",
  },
  tableWrapper: {
    overflowX: "auto",
    borderRadius: "8px",
    boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    background: "white",
  },
  th: {
    border: "1px solid #e2e8f0",
    padding: "12px",
    background: "#1e293b",
    color: "white",
    textAlign: "center",
    fontWeight: "600",
  },
  td: {
    border: "1px solid #e2e8f0",
    padding: "12px",
    textAlign: "center",
  },
  tr: {
    transition: "background 0.3s",
    cursor: "pointer",
  },
  statusBadge: {
    padding: "4px 8px",
    borderRadius: "4px",
    fontSize: "12px",
    fontWeight: "600",
    display: "inline-block",
  },
  statusPresent: {
    background: "#d1fae5",
    color: "#065f46",
  },
  statusAbsent: {
    background: "#fee2e2",
    color: "#991b1b",
  },
  statusLate: {
    background: "#fed7aa",
    color: "#92400e",
  },
  loadingContainer: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
  },
  spinner: {
    border: "4px solid #f3f3f3",
    borderTop: "4px solid #2563eb",
    borderRadius: "50%",
    width: "40px",
    height: "40px",
    animation: "spin 1s linear infinite",
  },
  errorContainer: {
    textAlign: "center",
    padding: "40px",
  },
  errorText: {
    color: "#dc2626",
    fontSize: "18px",
    marginBottom: "20px",
  },
  retryButton: {
    padding: "10px 20px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  noData: {
    textAlign: "center",
    padding: "50px",
    background: "white",
    borderRadius: "8px",
    marginTop: "20px",
  },
};

// Add keyframes for spinner animation
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);

export default Attendance;