import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import StatusBadge from "./StatusBadge";

const FILTERS = ["all", "present", "absent", "leave"];

const Attendance = () => {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/attendance");
        setRecords(data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load records");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const countBy = (status) =>
    records.filter((r) => r.status?.toLowerCase() === status).length;

  const stats = {
    total: records.length,
    present: countBy("present"),
    absent: countBy("absent"),
    leave: countBy("leave"),
  };

  // Apply the active status filter and the search box.
  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((r) => {
      if (filter !== "all" && r.status?.toLowerCase() !== filter) return false;
      if (!query) return true;
      const name = r.student?.name?.toLowerCase() || "";
      const roll = r.student?.stud_roll?.toString().toLowerCase() || "";
      return name.includes(query) || roll.includes(query);
    });
  }, [records, filter, search]);

  // Group the visible records by day so the table reads like a diary.
  const grouped = useMemo(() => {
    const map = {};
    visible.forEach((r) => {
      const day = new Date(r.date || r.createdAt).toLocaleDateString();
      (map[day] = map[day] || []).push(r);
    });
    return map;
  }, [visible]);

  const exportCSV = () => {
    const header = ["Name", "Roll No", "Department", "Status", "Date", "Time"];
    const rows = visible.map((r) => [
      r.student?.name || "N/A",
      r.student?.stud_roll || "N/A",
      r.student?.department || "N/A",
      r.status || "N/A",
      new Date(r.date || r.createdAt).toLocaleDateString(),
      new Date(r.createdAt).toLocaleTimeString(),
    ]);

    const csv = [header, ...rows].map((row) => row.join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <p>{error}</p>
      </div>
    );
  }

  const statCards = [
    { label: "Total", value: stats.total, icon: "📋" },
    { label: "Present", value: stats.present, icon: "✅" },
    { label: "Absent", value: stats.absent, icon: "❌" },
    { label: "Leave", value: stats.leave, icon: "🌴" },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Records</h1>
          <p className="page-subtitle">Full attendance history</p>
        </div>
        <div className="row-actions">
          <button className="btn btn-secondary" onClick={exportCSV}>
            📥 Export CSV
          </button>
          <button
            className="btn btn-primary"
            onClick={() => navigate("/manual-attendance")}
          >
            ✍️ Manual Entry
          </button>
        </div>
      </div>

      <div className="stat-grid">
        {statCards.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-icon">{s.icon}</div>
            <div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-value">{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="toolbar">
        <div className="filter-group">
          {FILTERS.map((f) => (
            <button
              key={f}
              className={`chip ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <input
          className="input"
          style={{ maxWidth: 280 }}
          placeholder="🔍 Search by name or roll no..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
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
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    <div className="empty-state">
                      <div className="empty-icon">📭</div>
                      No matching records.
                    </div>
                  </td>
                </tr>
              ) : (
                Object.entries(grouped).map(([day, items]) => (
                  <FragmentRows key={day} day={day} items={items} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

// A date header row followed by that day's attendance rows.
const FragmentRows = ({ day, items }) => (
  <>
    <tr>
      <td
        colSpan="5"
        style={{
          background: "var(--primary-soft)",
          fontWeight: 700,
          color: "var(--primary-dark)",
        }}
      >
        📅 {day}
      </td>
    </tr>
    {items.map((r) => (
      <tr key={r._id}>
        <td>
          <strong>{r.student?.name || "Deleted student"}</strong>
        </td>
        <td>{r.student?.stud_roll || "—"}</td>
        <td>{r.student?.department || "—"}</td>
        <td>
          <StatusBadge status={r.status} />
        </td>
        <td>{new Date(r.createdAt).toLocaleTimeString()}</td>
      </tr>
    ))}
  </>
);

export default Attendance;
