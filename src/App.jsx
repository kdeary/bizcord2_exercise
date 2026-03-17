import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GlobalProvider, useGlobal } from './context/GlobalContext';
import { ConnectPage } from './pages/ConnectPage';
import { AuthPage } from './pages/AuthPage';
import { ChatApp } from './pages/ChatApp';
import { GraderPage } from './pages/GraderPage';
import './App.css'; // Removed old styling, relying on index.css for global

const ProtectedRoute = ({ children }) => {
  const { serverUrl, token } = useGlobal();
  
  if (!serverUrl) {
    return <Navigate to="/" replace />;
  }
  
  if (!token) {
    return <Navigate to="/auth" replace />;
  }
  
  return children;
};

const AppRoutes = () => {
  const { serverUrl, token } = useGlobal();

  return (
    <Routes>
      <Route path="/" element={
        serverUrl ? <Navigate to="/auth" replace /> : <ConnectPage />
      } />
      <Route path="/auth" element={
        token ? <Navigate to="/chat" replace /> : <AuthPage />
      } />
      <Route path="/chat" element={
        <ProtectedRoute>
          <ChatApp />
        </ProtectedRoute>
      } />
      <Route path="/grader" element={
        <GraderPage />
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <GlobalProvider>
       <BrowserRouter>
         <AppRoutes />
       </BrowserRouter>
    </GlobalProvider>
  )
}

export default App
