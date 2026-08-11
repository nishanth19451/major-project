import { NavLink } from "react-router-dom";

export default function Sidebar() {
  return (
    <aside className="w-64 shrink-0 border-r border-[#E3E7E4] bg-white">
      <nav className="space-y-1 p-4">

        <NavLink to="/dashboard">
          Dashboard
        </NavLink>

        <NavLink to="/activity">
          Activity
        </NavLink>

        <NavLink to="/realtime-reader">
          Real-Time Reader
        </NavLink>

        <NavLink to="/text-assistance">
          Text Assistance
        </NavLink>

        <NavLink to="/progress-dashboard">
          Progress
        </NavLink>

      </nav>
    </aside>
  );
}