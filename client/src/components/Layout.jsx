import { NavLink, Outlet, useNavigate } from "react-router-dom";

// Links shown in the sidebar. Adding a page is as simple as adding a row here.
const navItems = [
  { to: "/", label: "Dashboard", icon: "📊", end: true },
  { to: "/students", label: "Students", icon: "🎓" },
  { to: "/take-attendance", label: "Take Attendance", icon: "📷" },
  { to: "/manual-attendance", label: "Manual Entry", icon: "✍️" },
  { to: "/attendance", label: "Records", icon: "📋" },
];

// Shared shell for every signed-in page: sidebar on the left, page in <Outlet />.
const Layout = () => {
  const navigate = useNavigate();

  const admin = JSON.parse(localStorage.getItem("admin") || "{}");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("admin");
    navigate("/login");
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <span className="logo-mark">✨</span>
            <span>Smart Attendance</span>
          </div>

          <nav>
            <ul className="sidebar-nav">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className="nav-link">
                    <span className="nav-icon">{item.icon}</span>
                    <span className="nav-text">{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            Signed in as
            <strong>{admin.name || "Admin"}</strong>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            🚪 Logout
          </button>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
