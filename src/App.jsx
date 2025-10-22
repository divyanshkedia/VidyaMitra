import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/Admin/AdminDashboard';
import TeacherDashboard from './pages/Teacher/TeacherDashboard';
import StudentDashboard from './pages/Student/StudentDashboard';
import PrivateRoute from './components/PrivateRoute';
import RoleRoute from './components/RoleRoute';

// --- NEW IMPORTS ---
import TakeQuiz from './pages/Student/TakeQuiz.jsx';
import QuizResult from './pages/Student/QuizResult.jsx';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route redirects to login */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Admin dashboard */}
        <Route
          path="/admin"
          element={
            <PrivateRoute>
              <RoleRoute role="admin">
                <AdminDashboard />
              </RoleRoute>
            </PrivateRoute>
          }
        />

        {/* Teacher dashboard */}
        <Route
          path="/teacher"
          element={
            <PrivateRoute>
              <RoleRoute role="teacher">
                <TeacherDashboard />
              </RoleRoute>
            </PrivateRoute>
          }
        />

        {/* Student dashboard */}
        <Route
          path="/student"
          element={
            <PrivateRoute>
              <RoleRoute role="student">
                <StudentDashboard />
              </RoleRoute>
            </PrivateRoute>
          }
        />

        {/* --- NEW QUIZ ROUTES --- */}
        <Route
          path="/quiz/take/:quizId"
          element={
            <PrivateRoute>
              <RoleRoute role="student">
                <TakeQuiz />
              </RoleRoute>
            </PrivateRoute>
          }
        />
        <Route
          path="/quiz/result/:resultId"
          element={
            <PrivateRoute>
              <RoleRoute role="student">
                <QuizResult />
              </RoleRoute>
            </PrivateRoute>
          }
        />

        {/* Catch-all: redirect unknown paths to login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;