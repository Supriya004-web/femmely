// import { useState, useEffect } from "react";
// import axios from "axios";
// import { Routes, Route } from "react-router-dom";
// import Dashboard from "./components/Dashboard";
// import VideoCallPage from "./components/VideoCallPage";

// const API_URL = "http://localhost:5000/api/auth";

// function App() {
//   const [isLogin, setIsLogin] = useState(false);
//   const [isAuthenticated, setIsAuthenticated] = useState(false);
//   const [user, setUser] = useState(null);
//   const [authChecking, setAuthChecking] = useState(true);
//   const [formData, setFormData] = useState({
//     name: "",
//     email: "",
//     password: "",
//     language: "en",
//   });

//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);

//   useEffect(() => {
//     const verifyUser = async () => {
//       const token = localStorage.getItem("femmelyToken");

//       if (!token) {
//         setAuthChecking(false);
//         return;
//       }

//       try {
//         const response = await axios.get(`${API_URL}/me`, {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//         });

//         // Works whether the server sends the user directly or inside { user }
//         setUser(response.data.user || response.data);
//         setIsAuthenticated(true);
//       } catch (err) {
//         localStorage.removeItem("femmelyToken");
//         setIsAuthenticated(false);
//         setUser(null);
//       } finally {
//         setAuthChecking(false);
//       }
//     };

//     verifyUser();
//   }, []);

//   const handleChange = (e) => {
//     setFormData({
//       ...formData,
//       [e.target.name]: e.target.value,
//     });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     setMessage("");
//     setError("");
//     setLoading(true);

//     try {
//       const endpoint = isLogin ? "/login" : "/signup";

//       const response = await axios.post(`${API_URL}${endpoint}`, formData);

//       localStorage.setItem("femmelyToken", response.data.token);

//       const loggedInUser = response.data.user || response.data;
//       setUser(loggedInUser);
//       setIsAuthenticated(true);

//       setMessage(
//         isLogin
//           ? `Welcome back, ${loggedInUser.name}!`
//           : `Account created successfully, ${loggedInUser.name}!`
//       );

//       setFormData({
//         name: "",
//         email: "",
//         password: "",
//         language: "en",
//       });
//     } catch (err) {
//       setError(
//         err.response?.data?.message ||
//           "Something went wrong. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleLogout = () => {
//     localStorage.removeItem("femmelyToken");
//     setUser(null);
//     setIsAuthenticated(false);
//     setIsLogin(true);
//     setMessage("");
//     setError("");
//   };

//   // ---- What the normal page shows (loading / dashboard / login) ----
//   let mainContent;

//   if (authChecking) {
//     mainContent = (
//       <div className="min-h-screen flex items-center justify-center bg-[#fff8f7]">
//         <p className="text-pink-600 font-semibold">Loading Femmely...</p>
//       </div>
//     );
//   } else if (isAuthenticated) {
//     mainContent = <Dashboard user={user}
//     onLogout={handleLogout}
//     onUserUpdate={(changes) => setUser((prev) => ({ ...prev, ...changes }))}
//   />
//   } else {
//     mainContent = (
//       <div className="min-h-screen bg-[#fff8f7] flex items-center justify-center px-4 py-10">
//         <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8">
//           <div className="text-center mb-8">
//             <h1 className="text-4xl font-bold text-pink-600">Femmely</h1>

//             <p className="text-gray-500 mt-2">
//               Your safe space, your voice, your health.
//             </p>
//           </div>

//           <div className="flex bg-pink-50 rounded-xl p-1 mb-7">
//             <button
//               type="button"
//               onClick={() => {
//                 setIsLogin(false);
//                 setMessage("");
//                 setError("");
//               }}
//               className={`w-1/2 py-3 rounded-lg font-semibold transition ${
//                 !isLogin ? "bg-pink-600 text-white shadow" : "text-gray-600"
//               }`}
//             >
//               Sign Up
//             </button>

//             <button
//               type="button"
//               onClick={() => {
//                 setIsLogin(true);
//                 setMessage("");
//                 setError("");
//               }}
//               className={`w-1/2 py-3 rounded-lg font-semibold transition ${
//                 isLogin ? "bg-pink-600 text-white shadow" : "text-gray-600"
//               }`}
//             >
//               Login
//             </button>
//           </div>

//           <h2 className="text-2xl font-bold text-gray-800 mb-2">
//             {isLogin ? "Welcome Back!" : "Create Your Account"}
//           </h2>

//           <p className="text-gray-500 text-sm mb-6">
//             {isLogin
//               ? "Login to continue your journey with Femmely."
//               : "Join Femmely and take a step towards better wellbeing."}
//           </p>

//           <form onSubmit={handleSubmit} className="space-y-4">
//             {!isLogin && (
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Your Name
//                 </label>

//                 <input
//                   type="text"
//                   name="name"
//                   value={formData.name}
//                   onChange={handleChange}
//                   placeholder="Enter your name"
//                   required
//                   className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
//                 />
//               </div>
//             )}

//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">
//                 Email Address
//               </label>

//               <input
//                 type="email"
//                 name="email"
//                 value={formData.email}
//                 onChange={handleChange}
//                 placeholder="Enter your email"
//                 required
//                 className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
//               />
//             </div>

//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">
//                 Password
//               </label>

//               <input
//                 type="password"
//                 name="password"
//                 value={formData.password}
//                 onChange={handleChange}
//                 placeholder="Enter your password"
//                 required
//                 minLength={6}
//                 className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
//               />
//             </div>

//             {!isLogin && (
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Preferred Language
//                 </label>

//                 <select
//                   name="language"
//                   value={formData.language}
//                   onChange={handleChange}
//                   className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500"
//                 >
//                   <option value="en">English</option>
//                   <option value="hi">Hindi</option>
//                 </select>
//               </div>
//             )}

//             {error && (
//               <p className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">
//                 {error}
//               </p>
//             )}

//             {message && (
//               <p className="text-green-700 text-sm bg-green-50 p-3 rounded-lg">
//                 {message}
//               </p>
//             )}

//             <button
//               type="submit"
//               disabled={loading}
//               className="w-full bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition"
//             >
//               {loading
//                 ? "Please wait..."
//                 : isLogin
//                 ? "Login"
//                 : "Create Account"}
//             </button>
//           </form>

//           <p className="text-center text-xs text-gray-400 mt-7">
//             Your wellbeing matters. You are not alone.
//           </p>
//         </div>
//       </div>
//     );
//   }

//   // ---- Routes: video call page + everything else ----
//   return (
//     <Routes>
//       <Route path="/video-call/:appointmentId" element={<VideoCallPage />} />
//       <Route path="*" element={mainContent} />
//     </Routes>
//   );
// }

// export default App;

import { useState, useEffect } from "react";
import axios from "axios";
import { Routes, Route } from "react-router-dom";
import Dashboard from "./components/Dashboard";
import VideoCallPage from "./components/VideoCallPage";

const API_URL = "http://localhost:5000/api/auth";

const inputClass =
  "w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500";
const labelClass = "block text-sm font-medium text-gray-700 mb-2";
const primaryButton =
  "w-full bg-pink-600 hover:bg-pink-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition";

// Page frame used by the code and forgot-password screens
function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#fff8f7] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-pink-600">Femmely</h1>
          <p className="text-gray-500 mt-2">{subtitle}</p>
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function Alerts({ error, message }) {
  return (
    <>
      {error && (
        <p className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">{error}</p>
      )}
      {message && (
        <p className="text-green-700 text-sm bg-green-50 p-3 rounded-lg">{message}</p>
      )}
    </>
  );
}

function App() {
  const [isLogin, setIsLogin] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    language: "en",
  });

  // Email code after signup / login
  const [otpStep, setOtpStep] = useState(null); // { email, purpose } or null
  const [otp, setOtp] = useState("");

  // Forgot password: null | { stage: "email" } | { stage: "reset", email }
  const [forgot, setForgot] = useState(null);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [resendIn, setResendIn] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const verifyUser = async () => {
      const token = localStorage.getItem("femmelyToken");

      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {
        const response = await axios.get(`${API_URL}/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setUser(response.data.user || response.data);
        setIsAuthenticated(true);
      } catch {
        localStorage.removeItem("femmelyToken");
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    };

    verifyUser();
  }, []);

  // Countdown for the "Resend code" button
  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const clearNotices = () => {
    setMessage("");
    setError("");
  };

  // Called when the server accepts the code
  const finishLogin = (data) => {
    localStorage.setItem("femmelyToken", data.token);
    setUser(data.user || data);
    setIsAuthenticated(true);
    setOtpStep(null);
    setOtp("");
    setError("");
    setFormData({ name: "", email: "", password: "", language: "en" });
  };

  // Step 1: email + password (and name/language for signup)
  const handleSubmit = async (e) => {
    e.preventDefault();
    clearNotices();
    setLoading(true);

    try {
      const endpoint = isLogin ? "/login" : "/signup";
      const response = await axios.post(`${API_URL}${endpoint}`, formData);

      if (response.data.otpRequired) {
        setOtpStep({ email: response.data.email, purpose: response.data.purpose });
        setOtp("");
        setResendIn(60);
        setMessage(response.data.message);
        return;
      }

      finishLogin(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: the 6-digit code from the email
  const handleVerify = async (e) => {
    e.preventDefault();
    clearNotices();
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/verify-otp`, {
        email: otpStep.email,
        purpose: otpStep.purpose,
        code: otp,
      });

      finishLogin(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not verify the code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Resend the code (works for signup, login and password reset)
  const handleResend = async () => {
    if (resendIn > 0 || loading) return;
    clearNotices();

    const target = forgot
      ? { email: forgot.email, purpose: "reset" }
      : { email: otpStep.email, purpose: otpStep.purpose };

    try {
      const response = await axios.post(`${API_URL}/resend-otp`, target);
      setMessage(response.data.message);
      setResendIn(60);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send a new code.");
    }
  };

  const cancelOtp = () => {
    setOtpStep(null);
    setOtp("");
    clearNotices();
    setFormData((prev) => ({ ...prev, password: "" }));
  };

  // ---- Forgot password ----

  const startForgot = () => {
    clearNotices();
    setForgot({ stage: "email" });
  };

  const cancelForgot = () => {
    setForgot(null);
    setResetCode("");
    setNewPassword("");
    setConfirmPassword("");
    clearNotices();
  };

  const handleForgotEmail = async (e) => {
    e.preventDefault();
    clearNotices();
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/forgot-password`, {
        email: formData.email,
      });

      setForgot({ stage: "reset", email: response.data.email });
      setResetCode("");
      setResendIn(60);
      setMessage(response.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    clearNotices();

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/reset-password`, {
        email: forgot.email,
        code: resetCode,
        newPassword,
      });

      // Back to the login page with a success note
      setForgot(null);
      setResetCode("");
      setNewPassword("");
      setConfirmPassword("");
      setFormData((prev) => ({ ...prev, password: "" }));
      setIsLogin(true);
      setMessage(response.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Could not change the password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("femmelyToken");
    setUser(null);
    setIsAuthenticated(false);
    setIsLogin(true);
    setOtpStep(null);
    setForgot(null);
    clearNotices();
  };

  // ---- What the normal page shows ----
  let mainContent;

  if (authChecking) {
    mainContent = (
      <div className="min-h-screen flex items-center justify-center bg-[#fff8f7]">
        <p className="text-pink-600 font-semibold">Loading Femmely...</p>
      </div>
    );
  } else if (isAuthenticated) {
    mainContent = (
      <Dashboard
        user={user}
        onLogout={handleLogout}
        onUserUpdate={(changes) => setUser((prev) => ({ ...prev, ...changes }))}
      />
    );
  } else if (forgot?.stage === "email") {
    mainContent = (
      <AuthShell title="Forgot your password?" subtitle="We will email you a code to set a new one.">
        <p className="text-gray-500 text-sm mb-6">
          Enter the email address of your account.
        </p>

        <form onSubmit={handleForgotEmail} className="space-y-4">
          <div>
            <label className={labelClass}>Email Address</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
              autoFocus
              className={inputClass}
            />
          </div>

          <Alerts error={error} message={message} />

          <button type="submit" disabled={loading} className={primaryButton}>
            {loading ? "Please wait..." : "Send code"}
          </button>
        </form>

        <button
          type="button"
          onClick={cancelForgot}
          className="mt-5 text-sm text-gray-500 hover:text-pink-600"
        >
          ← Back to login
        </button>
      </AuthShell>
    );
  } else if (forgot?.stage === "reset") {
    mainContent = (
      <AuthShell title="Set a new password" subtitle="Enter the code from your email.">
        <p className="text-gray-500 text-sm mb-6">
          We sent a 6-digit code to{" "}
          <span className="font-semibold text-gray-700">{forgot.email}</span>. It expires in 10
          minutes.
        </p>

        <form onSubmit={handleReset} className="space-y-4">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={resetCode}
            onChange={(e) => setResetCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="••••••"
            autoFocus
            required
            className="w-full text-center text-3xl tracking-[0.5em] border border-gray-200 rounded-xl px-4 py-4 outline-none focus:border-pink-500"
          />

          <div>
            <label className={labelClass}>New password</label>
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Confirm new password</label>
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={6}
              required
              className={inputClass}
            />
          </div>

          <Alerts error={error} message={message} />

          <button
            type="submit"
            disabled={loading || resetCode.length !== 6}
            className={primaryButton}
          >
            {loading ? "Please wait..." : "Change password"}
          </button>
        </form>

        <div className="flex items-center justify-between mt-5 text-sm">
          <button
            type="button"
            onClick={cancelForgot}
            className="text-gray-500 hover:text-pink-600"
          >
            ← Back to login
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={resendIn > 0}
            className="font-semibold text-pink-600 disabled:text-gray-400"
          >
            {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
          </button>
        </div>
      </AuthShell>
    );
  } else if (otpStep) {
    mainContent = (
      <AuthShell title="Enter your code" subtitle="One more step to keep your account safe.">
        <p className="text-gray-500 text-sm mb-6">
          We sent a 6-digit code to{" "}
          <span className="font-semibold text-gray-700">{otpStep.email}</span>. It expires in 10
          minutes.
        </p>

        <form onSubmit={handleVerify} className="space-y-4">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="••••••"
            autoFocus
            required
            className="w-full text-center text-3xl tracking-[0.5em] border border-gray-200 rounded-xl px-4 py-4 outline-none focus:border-pink-500"
          />

          <Alerts error={error} message={message} />

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className={primaryButton}
          >
            {loading
              ? "Please wait..."
              : otpStep.purpose === "signup"
              ? "Verify and create account"
              : "Verify and login"}
          </button>
        </form>

        <div className="flex items-center justify-between mt-5 text-sm">
          <button type="button" onClick={cancelOtp} className="text-gray-500 hover:text-pink-600">
            ← Back
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={resendIn > 0}
            className="font-semibold text-pink-600 disabled:text-gray-400"
          >
            {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
          </button>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Never share this code with anyone.
        </p>
      </AuthShell>
    );
  } else {
    mainContent = (
      <div className="min-h-screen bg-[#fff8f7] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-pink-600">Femmely</h1>

            <p className="text-gray-500 mt-2">
              Your safe space, your voice, your health.
            </p>
          </div>

          <div className="flex bg-pink-50 rounded-xl p-1 mb-7">
            <button
              type="button"
              onClick={() => {
                setIsLogin(false);
                clearNotices();
              }}
              className={`w-1/2 py-3 rounded-lg font-semibold transition ${
                !isLogin ? "bg-pink-600 text-white shadow" : "text-gray-600"
              }`}
            >
              Sign Up
            </button>

            <button
              type="button"
              onClick={() => {
                setIsLogin(true);
                clearNotices();
              }}
              className={`w-1/2 py-3 rounded-lg font-semibold transition ${
                isLogin ? "bg-pink-600 text-white shadow" : "text-gray-600"
              }`}
            >
              Login
            </button>
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {isLogin ? "Welcome Back!" : "Create Your Account"}
          </h2>

          <p className="text-gray-500 text-sm mb-6">
            {isLogin
              ? "Login to continue your journey with Femmely."
              : "Join Femmely and take a step towards better wellbeing."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className={labelClass}>Your Name</label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  required
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label className={labelClass}>Email Address</label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Password</label>

              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                required
                minLength={6}
                className={inputClass}
              />

              {isLogin && (
                <div className="text-right mt-2">
                  <button
                    type="button"
                    onClick={startForgot}
                    className="text-sm font-semibold text-pink-600 hover:text-pink-700"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            {!isLogin && (
              <div>
                <label className={labelClass}>Preferred Language</label>

                <select
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                </select>
              </div>
            )}

            <Alerts error={error} message={message} />

            <button type="submit" disabled={loading} className={primaryButton}>
              {loading
                ? "Please wait..."
                : isLogin
                ? "Continue"
                : "Send verification code"}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-7">
            Your wellbeing matters. You are not alone.
          </p>
        </div>
      </div>
    );
  }

  // ---- Routes: video call page + everything else ----
  return (
    <Routes>
      <Route path="/video-call/:appointmentId" element={<VideoCallPage />} />
      <Route path="*" element={mainContent} />
    </Routes>
  );
}

export default App;