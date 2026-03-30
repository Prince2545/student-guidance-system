import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGuidanceStore } from "../store/useGuidanceStore.js";

function ffClass(value) {
  return `floatingField${String(value ?? "").length ? " floatingField--hasValue" : ""}`;
}

export default function AuthScreen() {
  const signup = useGuidanceStore((s) => s.signup);
  const login = useGuidanceStore((s) => s.login);
  const authToken = useGuidanceStore((s) => s.authToken);
  const requestPasswordResetQuestion = useGuidanceStore((s) => s.requestPasswordResetQuestion);
  const confirmPasswordReset = useGuidanceStore((s) => s.confirmPasswordReset);
  const loading = useGuidanceStore((s) => s.loading);
  const error = useGuidanceStore((s) => s.error);
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    birthdate: "",
    securityQuestion: "",
    securityAnswer: ""
  });

  const [resetStep, setResetStep] = useState("none"); // none | request | confirm
  const [resetEmail, setResetEmail] = useState("");
  const [resetQuestion, setResetQuestion] = useState("");
  const [resetForm, setResetForm] = useState({ answer: "", newPassword: "" });
  const [showPassword, setShowPassword] = useState(false);

  function backToLogin() {
    setResetStep("none");
    setMode("login");
    setResetEmail("");
    setResetQuestion("");
    setResetForm({ answer: "", newPassword: "" });
    navigate("/login");
  }

  useEffect(() => {
    if (!authToken) return;
    const onboardingComplete = localStorage.getItem("onboardingComplete");
    const target = onboardingComplete === "true" ? "/dashboard" : "/career-discovery";
    navigate(target, { replace: true });
  }, [authToken, navigate]);

  async function submit(e) {
    e.preventDefault();
    const emailTrim = String(form.email || "").trim();
    try {
      if (mode === "signup") {
        await signup({ ...form, email: emailTrim });
      } else {
        await login({ email: emailTrim, password: form.password });
      }
    } catch {
      return;
    }

    // Persist simple flags for router guards (do not rely only on in-memory state).
    localStorage.setItem("isLoggedIn", "true");

    const onboardingComplete = localStorage.getItem("onboardingComplete");
    const target = onboardingComplete === "true" ? "/dashboard" : "/career-discovery";
    navigate(target, { replace: true });
  }

  async function submitResetRequest(e) {
    e.preventDefault();
    const email = String(form.email || "").trim();
    if (!email) return;
    const q = await requestPasswordResetQuestion({ email });
    setResetEmail(email);
    setResetQuestion(q);
    setResetStep("confirm");
    setResetForm({ answer: "", newPassword: "" });
  }

  async function submitResetConfirm(e) {
    e.preventDefault();
    await confirmPasswordReset({ email: resetEmail, answer: resetForm.answer, newPassword: resetForm.newPassword });
    // After a successful reset, bring the user back to login.
    setResetStep("none");
    setMode("login");
    setForm((f) => ({ ...f, password: "" }));
    setResetEmail("");
    setResetQuestion("");
  }

  return (
    <section className="startup stage-enter">
      <div className="authShell">
        <div className="authLeftPanel">
          <p className="eyebrow">Welcome</p>
          <h2>
            {resetStep !== "none"
              ? "Reset your password"
              : mode === "signup"
                ? "Create your student workspace"
                : "Welcome back"}
          </h2>
          <p className="hint">
            {resetStep !== "none"
              ? "Answer your security question to set a new password."
              : "Track meaningful tasks, build your portfolio, and discover the right career path."}
          </p>
        </div>
        <form
          className="authFormCard"
          onSubmit={resetStep === "request" ? submitResetRequest : resetStep === "confirm" ? submitResetConfirm : submit}
        >
          <p className="eyebrow">Secure access</p>
          {resetStep === "none" && mode === "signup" && (
            <label className={ffClass(form.name)}>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
                placeholder=" "
              />
              <span>Name</span>
            </label>
          )}

          {resetStep === "none" ? (
            <>
              <label className={ffClass(form.email)}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  required
                  placeholder=" "
                />
                <span>Email</span>
              </label>

              {mode === "login" ? (
                <label className={ffClass(form.password)}>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    required
                    placeholder=" "
                  />
                  <span>Password</span>
                </label>
              ) : null}

              {resetStep === "none" ? (
                <label className="subtle" style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10, cursor: "pointer" }}>
                  <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(Boolean(e.target.checked))} />
                  Show Password
                </label>
              ) : null}

              {mode === "signup" ? (
                <>
                  <label className={ffClass(form.password)}>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                      required
                      placeholder=" "
                    />
                    <span>Password</span>
                  </label>

                  <label className={ffClass(form.phone)}>
                    <input
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder=" "
                    />
                    <span>Phone (optional)</span>
                  </label>

                  <label className={ffClass(form.birthdate)}>
                    <input
                      type="date"
                      value={form.birthdate}
                      onChange={(e) => setForm((f) => ({ ...f, birthdate: e.target.value }))}
                      placeholder=" "
                    />
                    <span>Birthdate (optional)</span>
                  </label>

                  <label className={ffClass(form.securityQuestion)}>
                    <input
                      value={form.securityQuestion}
                      onChange={(e) => setForm((f) => ({ ...f, securityQuestion: e.target.value }))}
                      required
                      placeholder=" "
                    />
                    <span>Security question</span>
                  </label>

                  <label className={ffClass(form.securityAnswer)}>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.securityAnswer}
                      onChange={(e) => setForm((f) => ({ ...f, securityAnswer: e.target.value }))}
                      required
                      placeholder=" "
                    />
                    <span>Security answer</span>
                  </label>
                </>
              ) : null}
            </>
          ) : null}

          {resetStep === "request" ? (
            <>
              <label className={ffClass(form.email)}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  required
                  placeholder=" "
                />
                <span>Email</span>
              </label>
            </>
          ) : null}

          {resetStep === "confirm" ? (
            <>
              <div className="boxCard" style={{ marginBottom: 14, background: "rgba(11,19,38,.25)" }}>
                <div className="subtle" style={{ marginBottom: 6 }}>
                  Security question
                </div>
                <div style={{ fontWeight: 900 }}>{resetQuestion}</div>
              </div>

              <label className="subtle" style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8, cursor: "pointer" }}>
                <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(Boolean(e.target.checked))} />
                Show Password
              </label>

              <label className={ffClass(resetForm.answer)}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={resetForm.answer}
                  onChange={(e) => setResetForm((f) => ({ ...f, answer: e.target.value }))}
                  required
                  placeholder=" "
                />
                <span>Answer</span>
              </label>

              <label className={ffClass(resetForm.newPassword)}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={resetForm.newPassword}
                  onChange={(e) => setResetForm((f) => ({ ...f, newPassword: e.target.value }))}
                  required
                  placeholder=" "
                />
                <span>New password</span>
              </label>
            </>
          ) : null}

          {error && <div className="error">{error}</div>}
          <div className="stepActions">
            {resetStep !== "none" ? (
              <button className="btn ghost" type="button" onClick={backToLogin} disabled={loading}>
                Back to Login
              </button>
            ) : null}
            {resetStep === "none" ? (
              <button className="btn ghost" type="button" onClick={() => setMode(mode === "signup" ? "login" : "signup")}>
                {mode === "signup" ? "Have account? Login" : "Need account? Signup"}
              </button>
            ) : null}

            {resetStep === "none" && mode === "login" ? (
              <button
                className="btn ghost"
                type="button"
                onClick={() => {
                  setResetStep("request");
                  setResetForm({ answer: "", newPassword: "" });
                  setResetEmail("");
                  setResetQuestion("");
                }}
              >
                Forgot password?
              </button>
            ) : null}

            <button className="btn primary" type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : resetStep !== "none"
                  ? resetStep === "request"
                    ? "Continue"
                    : "Reset password"
                  : mode === "signup"
                    ? "Signup"
                    : "Login"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
