
import { useState } from "react";
import API from "./services/api";
import "./App.css";
import Dashboard from "./components/Dashboard";
import DoctorDashboard from "./components/DoctorDashboard";

// Get role from JWT token if role is not directly returned by API
const getRoleFromToken = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.role || "patient";
  } catch (error) {
    return "patient";
  }
};

function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  const [isLoggedIn, setIsLoggedIn] = useState(
    Boolean(localStorage.getItem("token"))
  );

  const [role, setRole] = useState(() => {
    const savedRole = localStorage.getItem("role");

    if (savedRole) {
      return savedRole;
    }

    const token = localStorage.getItem("token");

    return token ? getRoleFromToken(token) : "patient";
  });

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";

      const data = isLogin
        ? { email, password }
        : { name, email, password };

      const response = await API.post(endpoint, data);

      if (isLogin && response.data.token) {
        const token = response.data.token;

        const userRole =
          response.data.role || getRoleFromToken(token);

        localStorage.setItem("token", token);
        localStorage.setItem("role", userRole);

        setRole(userRole);
        setIsLoggedIn(true);
      } else {
        setMessage(
          response.data.message ||
            "Account created successfully. Please login."
        );

        setIsLogin(true);
        setPassword("");
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");

    setRole("patient");
    setIsLoggedIn(false);
    setPassword("");
    setMessage("");
  };

  // ROLE-BASED DASHBOARD
  if (isLoggedIn) {
    if (role === "doctor") {
      return <DoctorDashboard onLogout={handleLogout} />;
    }

    return <Dashboard onLogout={handleLogout} />;
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        {/* Left wellness section */}
        <section className="auth-visual">
          <div className="visual-brand">
            <div className="visual-logo">♡</div>
            <div>
              <h2>Sweety</h2>
              <p>Blood Glucose Tracker</p>
            </div>
          </div>

          <div className="visual-content">
            <span className="visual-tag">
              YOUR PERSONAL WELLNESS SPACE
            </span>

            <h1>
              A little care
              <br />
              goes a <span>long way.</span>
            </h1>

            <p>
              Keep track of your glucose readings, understand your daily
              patterns, and make space for healthier habits.
            </p>

            <div className="visual-art">
              <div className="visual-orbit orbit-one"></div>
              <div className="visual-orbit orbit-two"></div>

              <div className="visual-heart">♡</div>
              <div className="visual-flower flower-one">🌸</div>
              <div className="visual-flower flower-two">🌼</div>
              <div className="visual-leaf">🌿</div>

              <div className="floating-note note-one">
                <span>♡</span> Your health matters
              </div>

              <div className="floating-note note-two">
                <span>✦</span> One day at a time
              </div>
            </div>
          </div>

          <div className="visual-footer">
            <span>Made with ♡ for your wellness</span>
            <span>Simple · Personal · Organized</span>
          </div>
        </section>

        {/* Right login section */}
        <section className="auth-form-section">
          <div className="auth-form-card">
            <div className="mobile-brand">
              <div className="visual-logo">♡</div>
              <h2>Sweety</h2>
            </div>

            <div className="form-heading">
              <span className="form-eyebrow">
                {isLogin ? "WELCOME BACK" : "JOIN SWEETY"}
              </span>

              <h1>
                {isLogin ? "Hello again!" : "Create account"}
              </h1>

              <p>
                {isLogin
                  ? "Sign in to continue your wellness journey."
                  : "Start keeping track of your daily readings."}
              </p>
            </div>

            <form
              className="enhanced-auth-form"
              onSubmit={handleSubmit}
            >
              {!isLogin && (
                <div className="auth-input-group">
                  <label htmlFor="full-name">Full Name</label>

                  <div className="auth-input-wrapper">
                    <span className="input-icon">♙</span>

                    <input
                      id="full-name"
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="auth-input-group">
                <label htmlFor="email">Email Address</label>

                <div className="auth-input-wrapper">
                  <span className="input-icon">✉</span>

                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-input-group">
                <label htmlFor="password">Password</label>

                <div className="auth-input-wrapper">
                  <span className="input-icon">♙</span>

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {message && (
                <div className="auth-message">{message}</div>
              )}

              <button
                type="submit"
                className="auth-submit-button"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isLogin
                  ? "Sign In  →"
                  : "Create Account  →"}
              </button>
            </form>

            <div className="auth-switch">
              {isLogin
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setMessage("");
                  setPassword("");
                  setShowPassword(false);
                }}
              >
                {isLogin ? "Sign Up" : "Sign In"}
              </button>
            </div>

            <div className="auth-security">
              <span>♡</span>
              Your personal readings are protected by secure login.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;
