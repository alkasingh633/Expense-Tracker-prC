import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  ArrowLeftRight,
  ChartNoAxesCombined,
  UserRound,
  LogOut,
  Mail,
  CalendarDays,
  ShieldCheck,
  Wallet,
  LoaderCircle,
} from "lucide-react";

import API from "../services/api";
import { useAuth } from "../context/AuthContext";

import "./Dashboard.css";
import "./Profile.css";

function Profile() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch logged-in user's profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await API.get("/auth/profile");

        setUser(response.data.user || response.data);
      } catch (err) {
        console.error("Profile error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load profile details. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Logout
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Generate initials from username
  const getInitials = (name) => {
    if (!name) return "U";

    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <div className="dashboard-container">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="sidebar-logo">
          <Wallet size={28} />
          <h2>ExpenseFlow</h2>
        </div>

        <p className="menu-heading">MENU</p>

        <nav className="sidebar-menu">

          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `menu-item ${isActive ? "active" : ""}`
            }
          >
            <LayoutDashboard size={20} />
            Dashboard
          </NavLink>

          <NavLink
            to="/transactions"
            className={({ isActive }) =>
              `menu-item ${isActive ? "active" : ""}`
            }
          >
            <ArrowLeftRight size={20} />
            Transactions
          </NavLink>

          <NavLink
            to="/analytics"
            className={({ isActive }) =>
              `menu-item ${isActive ? "active" : ""}`
            }
          >
            <ChartNoAxesCombined size={20} />
            Analytics
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `menu-item ${isActive ? "active" : ""}`
            }
          >
            <UserRound size={20} />
            Profile
          </NavLink>

        </nav>

        {/* LOGOUT */}
        <button
          className="logout-button"
          onClick={handleLogout}
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main profile-main">

        {/* PAGE HEADER */}
        <header className="profile-header">

          <div>
            <h1>My Profile</h1>
            <p>Manage your personal account information.</p>
          </div>

        </header>

        {/* LOADING */}
        {loading ? (

          <div className="profile-message">

            <LoaderCircle
              className="profile-loader"
              size={30}
            />

            <p>Loading your profile...</p>

          </div>

        ) : error ? (

          <div className="profile-error">
            {error}
          </div>

        ) : (

          <>

            {/* PROFILE CARD */}
            <section className="profile-card">

              <div className="profile-avatar">
                {getInitials(user?.name)}
              </div>

              <div className="profile-user-info">

                <h2>{user?.name || "User"}</h2>

                <p>
                  {user?.email || "Email not available"}
                </p>

                <span className="account-badge">

                  <ShieldCheck size={15} />

                  Active Account

                </span>

              </div>

            </section>

            {/* PERSONAL INFORMATION */}
            <section className="profile-details-card">

              <div className="profile-section-heading">

                <h2>Personal Information</h2>

                <p>Your registered account details</p>

              </div>

              <div className="profile-info-grid">

                {/* NAME */}
                <div className="profile-info-item">

                  <div className="profile-info-icon">
                    <UserRound size={20} />
                  </div>

                  <div>
                    <span>Full Name</span>

                    <h3>
                      {user?.name || "Not available"}
                    </h3>
                  </div>

                </div>

                {/* EMAIL */}
                <div className="profile-info-item">

                  <div className="profile-info-icon">
                    <Mail size={20} />
                  </div>

                  <div>
                    <span>Email Address</span>

                    <h3>
                      {user?.email || "Not available"}
                    </h3>
                  </div>

                </div>

                {/* ACCOUNT CREATION DATE */}
                <div className="profile-info-item">

                  <div className="profile-info-icon">
                    <CalendarDays size={20} />
                  </div>

                  <div>
                    <span>Account Created</span>

                    <h3>
                      {user?.createdAt
                        ? new Date(
                            user.createdAt
                          ).toLocaleDateString("en-IN")
                        : "Not available"}
                    </h3>
                  </div>

                </div>

                {/* ACCOUNT STATUS */}
                <div className="profile-info-item">

                  <div className="profile-info-icon">
                    <ShieldCheck size={20} />
                  </div>

                  <div>
                    <span>Account Status</span>

                    <h3>Active</h3>
                  </div>

                </div>

              </div>

            </section>

            {/* ACCOUNT SETTINGS */}
            <section className="profile-details-card">

              <div className="profile-section-heading">

                <h2>Account Settings</h2>

                <p>Manage your ExpenseFlow account</p>

              </div>

              <div className="profile-settings-row">

                <div>

                  <h3>Logout from Account</h3>

                  <p>
                    Securely sign out of your account.
                  </p>

                </div>

                <button
                  className="profile-logout-btn"
                  onClick={handleLogout}
                >

                  <LogOut size={17} />

                  Logout

                </button>

              </div>

            </section>

          </>

        )}

      </main>

    </div>
  );
}

export default Profile;