// Renders a coloured pill for an attendance status (Present / Absent / Leave).
const ICONS = { present: "✓", absent: "✕", leave: "•" };

const StatusBadge = ({ status }) => {
  const key = (status || "").toLowerCase();
  const className = `badge badge-${key || "muted"}`;

  return (
    <span className={className}>
      {ICONS[key]} {status || "—"}
    </span>
  );
};

export default StatusBadge;
