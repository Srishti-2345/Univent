import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../api/client.js";
import { setDemoSessionUser } from "../api/mockData.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => window.localStorage.getItem("univent-token"));
  const [user, setUser] = useState(null);
  const [isRestoring, setIsRestoring] = useState(Boolean(window.localStorage.getItem("univent-token")));
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    const onExpired = () => {
      window.localStorage.removeItem("univent-token");
      setDemoSessionUser(null);
      setToken(null);
      setUser(null);
      setSessionExpired(true);
      setIsRestoring(false);
    };
    window.addEventListener("univent:session-expired", onExpired);
    return () => window.removeEventListener("univent:session-expired", onExpired);
  }, []);

  useEffect(() => {
    if (!token) {
      setIsRestoring(false);
      return;
    }
    let active = true;
    authApi.profile()
      .then((response) => {
        if (active) {
          setUser(response.data);
          setDemoSessionUser(response.data);
        }
      })
      .catch((error) => {
        if (active && error.status === 401) {
          window.localStorage.removeItem("univent-token");
          setDemoSessionUser(null);
          setToken(null);
          setSessionExpired(true);
        }
      })
      .finally(() => {
        if (active) setIsRestoring(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const login = async (credentials) => {
    const response = await authApi.login(credentials);
    const { token: nextToken, user: nextUser } = response.data;
    window.localStorage.setItem("univent-token", nextToken);
    setDemoSessionUser(nextUser);
    setToken(nextToken);
    setUser(nextUser);
    setSessionExpired(false);
    return nextUser;
  };

  const register = async (details) => {
    await authApi.register(details);
    return login({ email: details.email, password: details.password });
  };

  const logout = () => {
    window.localStorage.removeItem("univent-token");
    setDemoSessionUser(null);
    setToken(null);
    setUser(null);
  };

  const value = useMemo(() => ({
    user,
    token,
    isRestoring,
    sessionExpired,
    clearSessionExpired: () => setSessionExpired(false),
    login,
    register,
    logout,
  }), [user, token, isRestoring, sessionExpired]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
