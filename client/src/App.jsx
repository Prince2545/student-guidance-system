import { useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import DashboardHome from "./components/DashboardHome.jsx";
import TasksWorkspace from "./components/TasksWorkspace.jsx";
import Roadmap from "./components/Roadmap.jsx";
import ProgressAnalytics from "./components/ProgressAnalytics.jsx";
import LoadingScreen from "./components/LoadingScreen.jsx";
import { useGuidanceStore } from "./store/useGuidanceStore.js";
import AuthScreen from "./components/AuthScreen.jsx";
import WelcomeScreen from "./components/WelcomeScreen.jsx";
import CareerDiscoveryFlow from "./components/CareerDiscoveryFlow.jsx";
import MyWork from "./components/MyWork.jsx";
import Profile from "./components/Profile.jsx";

export default function App() {
  const appReady = useGuidanceStore((s) => s.appReady);
  const setAppReady = useGuidanceStore((s) => s.setAppReady);
  const careerTasksActivated = useGuidanceStore((s) => s.careerTasksActivated);
  const authToken = useGuidanceStore((s) => s.authToken);
  const authUser = useGuidanceStore((s) => s.authUser);
  const loading = useGuidanceStore((s) => s.loading);
  const resetExperience = useGuidanceStore((s) => s.resetExperience);
  const logout = useGuidanceStore((s) => s.logout);
  const onboardingComplete = useGuidanceStore((s) => s.onboardingComplete);
  const [showWelcome, setShowWelcome] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const avatarRef = useRef(null);
  const prevAuthTokenRef = useRef(authToken);

  useEffect(() => {
    if (!userMenuOpen) return;
    function onDocMouseDown(e) {
      const target = e.target;
      if (!target) return;
      if (userMenuRef.current?.contains(target)) return;
      if (avatarRef.current?.contains(target)) return;
      setUserMenuOpen(false);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [userMenuOpen]);

  useEffect(() => {
    const t = setTimeout(() => setAppReady(true), 1800);
    return () => clearTimeout(t);
  }, [setAppReady]);

  useEffect(() => {
    const prevAuthToken = prevAuthTokenRef.current;
    const isLoggedInFlag = localStorage.getItem("isLoggedIn") === "true";

    if (prevAuthToken && !authToken) {
    }

    if (location.pathname === "/" && isLoggedInFlag) {
    }

    prevAuthTokenRef.current = authToken;
  }, [authToken, location.pathname, showWelcome]);

  if (!appReady) return <LoadingScreen />;

  function ProtectedShell({ children }) {
    const pathname = location.pathname || "/";
    const isProfile = pathname.startsWith("/profile");

    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true" || Boolean(authToken);
    const onboardingCompleteFlag = localStorage.getItem("onboardingComplete") === "true" || Boolean(onboardingComplete);

    if (!isLoggedIn) return <Navigate to="/login" replace />;
    if (!onboardingCompleteFlag && !isProfile) return <Navigate to="/career-discovery" replace />;

    const activeKey = pathname.startsWith("/tasks")
      ? "tasks"
      : pathname.startsWith("/roadmap")
        ? "roadmap"
        : pathname.startsWith("/progress")
          ? "progress"
          : pathname.startsWith("/mywork")
            ? "mywork"
            : pathname.startsWith("/profile")
              ? "profile"
              : "dashboard";

    return (
      <div className="grid">
        <aside className="card sideNav">
          <button className={activeKey === "dashboard" ? "navBtn active" : "navBtn"} type="button" onClick={() => navigate("/dashboard")}>
            <span>◈</span> Dashboard
          </button>
          <button className={activeKey === "tasks" ? "navBtn active" : "navBtn"} type="button" onClick={() => navigate("/tasks")}>
            <span>☑</span> Tasks
          </button>
          <button className={activeKey === "roadmap" ? "navBtn active" : "navBtn"} type="button" onClick={() => navigate("/roadmap")}>
            <span>⌁</span> Roadmap
          </button>
          <button className={activeKey === "progress" ? "navBtn active" : "navBtn"} type="button" onClick={() => navigate("/progress")}>
            <span>◔</span> Progress
          </button>
          <button className={activeKey === "mywork" ? "navBtn active" : "navBtn"} type="button" onClick={() => navigate("/mywork")}>
            <span>⌂</span> My Work
          </button>
        </aside>

        <main className="card dashboardCard tabBody">{children}</main>
      </div>
    );
  }

  return (
    <div className="wrap stage-enter">
      {authToken ? (
        <header className="header">
          <div>
            <h1>Student Guidance System</h1>
            <div className="sub">Interactive guidance and task productivity workspace</div>
          </div>
          <div className="headerActions">
            {loading && <span className="pulseDot">Syncing...</span>}
            {careerTasksActivated ? (
              <button className="btn ghost resetBtn" onClick={resetExperience}>
                Reset
              </button>
            ) : null}
            <div className="userChip" aria-label="User profile" style={{ position: "relative" }}>
              <div
                ref={avatarRef}
                className="avatarChip"
                aria-hidden="true"
                role="button"
                tabIndex={0}
                onClick={() => setUserMenuOpen((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setUserMenuOpen((v) => !v);
                }}
              >
                {(authUser?.name || "E").slice(0, 1).toUpperCase()}
              </div>
              <span
                className="userName"
                role="button"
                tabIndex={0}
                onClick={() => setUserMenuOpen((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setUserMenuOpen((v) => !v);
                }}
              >
                {authUser?.name || "Emma"}
              </span>

              {userMenuOpen ? (
                <div
                  ref={userMenuRef}
                  className="userDropdown"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "100%",
                    marginTop: 10,
                    background: "rgba(11,19,38,.92)",
                    border: "1px solid rgba(110,168,254,.35)",
                    borderRadius: 12,
                    padding: 10,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    zIndex: 50
                  }}
                >
                  <button
                    className="btn ghost"
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate("/profile");
                    }}
                  >
                    Profile
                  </button>
                  <button
                    className="btn ghost"
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                      navigate("/login", { replace: true });
                    }}
                  >
                    Logout
                  </button>
                  <button
                    className="btn ghost"
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      resetExperience();
                    }}
                  >
                    Reset
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>
      ) : null}

      <Routes>
        <Route
          path="/"
          element={
            showWelcome ? (
              <WelcomeScreen onGetStarted={() => { setShowWelcome(false); navigate("/login"); }} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="/login" element={<AuthScreen />} />

        <Route
          path="/career-discovery"
          element={
            authToken ? (
              <main className="card dashboardCard tabBody">
                <CareerDiscoveryFlow onTasksReady={() => navigate("/tasks")} />
              </main>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedShell>
              <DashboardHome />
            </ProtectedShell>
          }
        />
        <Route
          path="/tasks"
          element={
            <ProtectedShell>
              <TasksWorkspace />
            </ProtectedShell>
          }
        />
        <Route
          path="/roadmap"
          element={
            <ProtectedShell>
              <Roadmap />
            </ProtectedShell>
          }
        />
        <Route
          path="/progress"
          element={
            <ProtectedShell>
              <ProgressAnalytics />
            </ProtectedShell>
          }
        />
        <Route
          path="/mywork"
          element={
            <ProtectedShell>
              <MyWork />
            </ProtectedShell>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedShell>
              <Profile />
            </ProtectedShell>
          }
        />

        <Route
          path="*"
          element={
            (localStorage.getItem("isLoggedIn") === "true" || authToken) ? (
              <Navigate to={(localStorage.getItem("onboardingComplete") === "true" || onboardingComplete) ? "/dashboard" : "/career-discovery"} replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </div>
  );
}
