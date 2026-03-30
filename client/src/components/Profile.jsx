import { useEffect, useMemo, useState } from "react";
import { useGuidanceStore } from "../store/useGuidanceStore.js";

export default function Profile() {
  const authUser = useGuidanceStore((s) => s.authUser);
  const loading = useGuidanceStore((s) => s.loading);
  const error = useGuidanceStore((s) => s.error);

  const updateProfile = useGuidanceStore((s) => s.updateProfile);
  const changePassword = useGuidanceStore((s) => s.changePassword);
  const changeSecurityQuestion = useGuidanceStore((s) => s.changeSecurityQuestion);

  const [info, setInfo] = useState({ name: "", email: "", phone: "", birthdate: "" });
  const [pw, setPw] = useState({ oldPassword: "", newPassword: "" });
  const [sec, setSec] = useState({ oldPassword: "", securityQuestion: "", securityAnswer: "" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!authUser) return;
    setInfo({
      name: authUser?.name || "",
      email: authUser?.email || "",
      phone: authUser?.phone || "",
      birthdate: authUser?.birthdate || ""
    });
  }, [authUser]);

  const canSaveInfo = useMemo(() => {
    return Boolean(String(info.name || "").trim()) && Boolean(String(info.email || "").trim());
  }, [info.email, info.name]);

  async function submitInfo(e) {
    e.preventDefault();
    setMessage("");
    await updateProfile({
      name: info.name,
      email: info.email,
      phone: info.phone || null,
      birthdate: info.birthdate || null
    });
    setMessage("Profile updated successfully.");
  }

  async function submitPassword(e) {
    e.preventDefault();
    setMessage("");
    await changePassword({ oldPassword: pw.oldPassword, newPassword: pw.newPassword });
    setMessage("Password changed successfully.");
    setPw({ oldPassword: "", newPassword: "" });
  }

  async function submitSecurity(e) {
    e.preventDefault();
    setMessage("");
    await changeSecurityQuestion({
      oldPassword: sec.oldPassword,
      securityQuestion: sec.securityQuestion,
      securityAnswer: sec.securityAnswer
    });
    setMessage("Security question updated successfully.");
    setSec({ oldPassword: "", securityQuestion: "", securityAnswer: "" });
  }

  return (
    <div className="workspace">
      <h2>Profile</h2>
      <p className="hint">Edit your student workspace details and account security.</p>

      {message ? <div className="success" style={{ marginTop: 10 }}>{message}</div> : null}
      {error ? <div className="error" style={{ marginTop: 10 }}>{error}</div> : null}

      <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 14 }}>
        <section className="boxCard">
          <div className="boxTitle">Account Info</div>
          <form onSubmit={submitInfo} style={{ marginTop: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
              <label className="floatingField">
                <input value={info.name} onChange={(e) => setInfo((f) => ({ ...f, name: e.target.value }))} required placeholder=" " />
                <span>Name</span>
              </label>
              <div>
                <label className="hint" style={{ display: "block", marginBottom: 8 }}>
                  Email
                </label>
                <input
                  type="email"
                  value={info.email}
                  onChange={(e) => setInfo((f) => ({ ...f, email: e.target.value }))}
                  placeholder="Enter your email"
                  required
                />
              </div>
              <label className="floatingField">
                <input value={info.phone} onChange={(e) => setInfo((f) => ({ ...f, phone: e.target.value }))} placeholder=" " />
                <span>Phone (optional)</span>
              </label>
              <label className="floatingField">
                <input type="date" value={info.birthdate} onChange={(e) => setInfo((f) => ({ ...f, birthdate: e.target.value }))} placeholder=" " />
                <span>Birthdate (optional)</span>
              </label>
            </div>
            <div className="stepActions" style={{ marginTop: 14 }}>
              <button className="btn ghost" type="button" onClick={() => setMessage("")} disabled={loading}>
                Clear message
              </button>
              <button className="btn primary" type="submit" disabled={loading || !canSaveInfo}>
                {loading ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </section>

        <section className="boxCard">
          <div className="boxTitle">Change Password</div>
          <form onSubmit={submitPassword} style={{ marginTop: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label className="floatingField">
                <input type="password" value={pw.oldPassword} onChange={(e) => setPw((f) => ({ ...f, oldPassword: e.target.value }))} required placeholder=" " />
                <span>Current password</span>
              </label>
              <label className="floatingField">
                <input type="password" value={pw.newPassword} onChange={(e) => setPw((f) => ({ ...f, newPassword: e.target.value }))} required placeholder=" " />
                <span>New password</span>
              </label>
            </div>
            <div className="stepActions" style={{ marginTop: 14 }}>
              <button className="btn ghost" type="button" onClick={() => setPw({ oldPassword: "", newPassword: "" })} disabled={loading}>
                Reset form
              </button>
              <button className="btn primary" type="submit" disabled={loading}>
                {loading ? "Updating..." : "Change password"}
              </button>
            </div>
          </form>
        </section>

        <section className="boxCard">
          <div className="boxTitle">Change Security Question</div>
          <form onSubmit={submitSecurity} style={{ marginTop: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label className="floatingField">
                <input type="password" value={sec.oldPassword} onChange={(e) => setSec((f) => ({ ...f, oldPassword: e.target.value }))} required placeholder=" " />
                <span>Current password</span>
              </label>
              <label className="floatingField">
                <input value={sec.securityQuestion} onChange={(e) => setSec((f) => ({ ...f, securityQuestion: e.target.value }))} required placeholder=" " />
                <span>New security question</span>
              </label>
              <label className="floatingField" style={{ gridColumn: "1 / -1" }}>
                <input
                  type="password"
                  value={sec.securityAnswer}
                  onChange={(e) => setSec((f) => ({ ...f, securityAnswer: e.target.value }))}
                  required
                  placeholder=" "
                />
                <span>New security answer</span>
              </label>
            </div>
            <div className="stepActions" style={{ marginTop: 14 }}>
              <button
                className="btn ghost"
                type="button"
                onClick={() => setSec({ oldPassword: "", securityQuestion: "", securityAnswer: "" })}
                disabled={loading}
              >
                Reset form
              </button>
              <button className="btn primary" type="submit" disabled={loading}>
                {loading ? "Updating..." : "Update security"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

