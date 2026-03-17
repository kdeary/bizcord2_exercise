import React, { createContext, useContext, useState, useEffect } from 'react';

const GlobalContext = createContext(null);

export const GlobalProvider = ({ children }) => {
  const [serverUrl, setServerUrl] = useState(() => localStorage.getItem('bizcord_server_url') || '');
  const [token, setToken] = useState(() => localStorage.getItem('bizcord_token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('bizcord_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [globalError, setGlobalError] = useState(null);

  useEffect(() => {
    if (serverUrl) localStorage.setItem('bizcord_server_url', serverUrl);
    else localStorage.removeItem('bizcord_server_url');
  }, [serverUrl]);

  useEffect(() => {
    if (token) localStorage.setItem('bizcord_token', token);
    else localStorage.removeItem('bizcord_token');
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem('bizcord_user', JSON.stringify(user));
    else localStorage.removeItem('bizcord_user');
  }, [user]);

  const logout = () => {
    setToken('');
    setUser(null);
  };

  const showError = (msg) => {
    setGlobalError(msg);
    setTimeout(() => setGlobalError(null), 5000); // Clear error after 5s
  };

  return (
    <GlobalContext.Provider value={{
      serverUrl, setServerUrl,
      token, setToken,
      user, setUser,
      globalError, showError,
      logout
    }}>
      {children}
      {globalError && (
        <div className="global-error-banner">
          <span>⚠️</span> {globalError}
        </div>
      )}
    </GlobalContext.Provider>
  );
};

export const useGlobal = () => useContext(GlobalContext);
