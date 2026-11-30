
import { Navigate, Route, Routes } from 'react-router-dom';

import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

import { AuthProvider } from './context/AuthContext';
import { DialogProvider } from './context/DialogContext';

import Dashboard from './pages/Dashboard/Dashboard';
import MyFiles from './pages/MyFiles/MyFiles';
import Recent from './pages/Recent/Recent';
import Favorites from './pages/Favorites/Favorites';
import Trash from './pages/Trash/Trash';
import Settings from './pages/Settings/Settings';
import Notes from './pages/Notes';

import SignUp from './pages/Auth/SignUp';
import Login from './pages/Auth/Login';
import ForgotPassword from './pages/Auth/ForgotPassword';
import ResetPassword from './pages/Auth/ResetPassword';
import AuthCallback from './pages/Auth/AuthCallback';

function App() {
  return (
    <AuthProvider>
      <DialogProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/auth/callback" element={<AuthCallback />} />

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/my-files" element={<MyFiles />} />
              <Route path="/notes" element={<Notes />} />
              <Route path="/recent" element={<Recent />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/trash" element={<Trash />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>
        </Routes>
      </DialogProvider>
    </AuthProvider>
  );
}

export default App;
