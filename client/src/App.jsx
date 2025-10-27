import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layout
import Layout from './components/Layout';
import ChatWidget from './components/ChatWidget';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Main Pages
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Alumni from './pages/Alumni';
import AlumniProfile from './pages/AlumniProfile';
import Events from './pages/Events';
import EventDetails from './pages/EventDetails';
import Surveys from './pages/Surveys';
import SurveyBuilder from './pages/SurveyBuilder';
import SurveyResponses from './pages/SurveyResponses';
import Todos from './pages/Todos';

// Protected Route Component
const ProtectedRoute = ({ children, requiredRole }) => {
  const { isAuthenticated, hasRole, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-offwhite">
        <div className="spinner border-primary-600"></div>
      </div>
    );
  }

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && !hasRole(requiredRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />

            <Route
              path="users"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <Users />
                </ProtectedRoute>
              }
            />

            <Route path="alumni" element={<Alumni />} />
            <Route path="alumni/:id" element={<AlumniProfile />} />

            <Route path="events" element={<Events />} />
            <Route path="events/:id" element={<EventDetails />} />

            <Route path="surveys" element={<Surveys />} />
            <Route path="surveys/:id/builder" element={<SurveyBuilder />} />
            <Route path="surveys/:id/responses" element={<SurveyResponses />} />

            <Route path="todos" element={<Todos />} />
          </Route>

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>

        {/* Chat Widget - Show only for authenticated users */}
        <ChatWidgetWrapper />
      </Router>
    </AuthProvider>
  );
}

// Wrapper to check auth before showing chat
function ChatWidgetWrapper() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated()) {
    return null;
  }

  return <ChatWidget />;
}

export default App;
