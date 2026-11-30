import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import {
  LayoutDashboard,
  FolderOpen,
  Clock3,
  Star,
  Trash2,
  Settings,
  Cloud,
  NotebookPen,
  MoreHorizontal,
  X,
} from "lucide-react";

import "./Sidebar.css";

const mainLinks = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    to: "/my-files",
    label: "My Files",
    icon: FolderOpen,
  },
  {
    to: "/notes",
    label: "Notes",
    icon: NotebookPen,
  },
];

const additionalLinks = [
  {
    to: "/recent",
    label: "Recent",
    icon: Clock3,
  },
  {
    to: "/favorites",
    label: "Favorites",
    icon: Star,
  },
  {
    to: "/trash",
    label: "Trash",
    icon: Trash2,
  },
  {
    to: "/settings",
    label: "Settings",
    icon: Settings,
  },
];

function Sidebar() {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setIsMoreOpen(false);
  }, [location.pathname]);

  const isMoreActive = additionalLinks.some(
    (link) => location.pathname === link.to
  );

  return (
    <aside className="sidebar">

      {/* Desktop Sidebar */}

      <div className="sidebar-desktop">

        <div className="sidebar-section">
          <p className="sidebar-title">WORKSPACE</p>

          <nav className="sidebar-nav">
            {[...mainLinks, ...additionalLinks.slice(0, 3)].map(
              ({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={19} strokeWidth={1.9} />
                  <span>{label}</span>
                </NavLink>
              )
            )}
          </nav>
        </div>

        <div className="sidebar-section sidebar-settings-section">
          <p className="sidebar-title">PREFERENCES</p>

          <nav className="sidebar-nav">
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <Settings size={19} strokeWidth={1.9} />
              <span>Settings</span>
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-footer-icon">
            <Cloud size={20} />
          </div>

          <div className="sidebar-footer-text">
            <p>Cloudora Storage</p>
            <span>Secure personal cloud</span>
          </div>
        </div>

      </div>

      {/* Mobile Bottom Navigation */}

      <nav className="mobile-bottom-nav">

        {mainLinks.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `mobile-nav-link ${isActive ? "active" : ""}`
            }
          >
            <Icon size={21} strokeWidth={1.9} />
            <span>{label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          className={`mobile-nav-link mobile-more-button ${
            isMoreActive || isMoreOpen ? "active" : ""
          }`}
          onClick={() => setIsMoreOpen((prev) => !prev)}
          aria-expanded={isMoreOpen}
          aria-label="More navigation options"
        >
          {isMoreOpen ? (
            <X size={21} />
          ) : (
            <MoreHorizontal size={21} />
          )}

          <span>More</span>
        </button>

      </nav>

      {/* Mobile More Menu */}

      {isMoreOpen && (
        <>
          <button
            type="button"
            className="mobile-menu-backdrop"
            onClick={() => setIsMoreOpen(false)}
            aria-label="Close menu"
          />

          <div className="mobile-more-menu">

            <div className="mobile-more-header">
              <div>
                <h3>More Options</h3>
                <p>Manage your workspace</p>
              </div>

              <button
                type="button"
                onClick={() => setIsMoreOpen(false)}
                aria-label="Close more menu"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mobile-more-links">
              {additionalLinks.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `mobile-more-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={19} strokeWidth={1.9} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>

            <div className="mobile-more-footer">
              <Cloud size={18} />
              <div>
                <p>Cloudora Storage</p>
                <span>Secure personal cloud</span>
              </div>
            </div>

          </div>
        </>
      )}

    </aside>
  );
}

export default Sidebar;