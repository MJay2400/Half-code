import React, { useState } from 'react';
import './HomePage.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function HomePage({ onLogin, students }) {
  const [selectedPortal, setSelectedPortal] = useState(null);
  const [password, setPassword] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');

  const handleStudentSearch = (term) => {
    setSearchTerm(term);
  };

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleStudentSelect = (student) => {
    onLogin('student', student);
  };

  const handlePasswordSubmit = async (type) => {
    try {
      const response = await fetch(`${API_URL}/api/auth/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await response.json();

      if (data.success) {
        onLogin(type);
      } else {
        setError('Invalid password');
      }
    } catch (err) {
      setError('Connection error');
    }
  };

  return (
    <div className="homepage">
      <div className="homepage-header">
        <div className="school-badge">
          <div className="badge-icon">🎓</div>
          <div className="badge-text">
            <div className="school-name">ASSURANCE GCE</div>
            <div className="school-subtitle">PREPARATORY CLASSES</div>
          </div>
        </div>
        <p className="tagline">Excellence in Education • Building Future Leaders</p>
      </div>

      <div className="login-container">
        <h2 className="login-title">Welcome Back</h2>
        <p className="login-subtitle">Choose your portal to continue</p>

        <div className="portal-grid">
          {/* Student Portal */}
          <div className="portal-card" onClick={() => setSelectedPortal('student')}>
            <div className="portal-icon">👨‍🎓</div>
            <h3 className="portal-name">Student Portal</h3>
            <p className="portal-description">Access your classes and schedule</p>
            <div className="portal-arrow">→</div>
          </div>

          {/* Teacher Portal */}
          <div className="portal-card" onClick={() => setSelectedPortal('teacher')}>
            <div className="portal-icon">👨‍🏫</div>
            <h3 className="portal-name">Teacher Portal</h3>
            <p className="portal-description">Manage your subjects and students</p>
            <div className="portal-arrow">→</div>
          </div>

          {/* Admin Portal */}
          <div className="portal-card" onClick={() => setSelectedPortal('admin')}>
            <div className="portal-icon">👨‍💼</div>
            <h3 className="portal-name">Admin Portal</h3>
            <p className="portal-description">Complete system management</p>
            <div className="portal-arrow">→</div>
          </div>
        </div>

        <div className="analytics-link">
          <button
            className="btn-link"
            onClick={() => setSelectedPortal('analytics')}
          >
            📊 Analytics Dashboard
          </button>
        </div>
      </div>

      {/* Login Modals */}
      {selectedPortal === 'student' && (
        <div className="modal-overlay" onClick={() => setSelectedPortal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Student Login</h3>
              <button className="modal-close" onClick={() => setSelectedPortal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Type your name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter your name..."
                  value={searchTerm}
                  onChange={(e) => handleStudentSearch(e.target.value)}
                  autoFocus
                />
              </div>
              {searchTerm && (
                <div className="student-list">
                  {filteredStudents.length > 0 ? (
                    filteredStudents.map(student => (
                      <div
                        key={student._id}
                        className="student-item"
                        onClick={() => handleStudentSelect(student)}
                      >
                        <div className="student-avatar">
                          {student.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="student-info">
                          <div className="student-name">{student.name}</div>
                          <div className="student-meta">
                            {student.subjects.length} subject{student.subjects.length !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-results">No students found</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {(selectedPortal === 'teacher' || selectedPortal === 'admin' || selectedPortal === 'analytics') && (
        <div className="modal-overlay" onClick={() => setSelectedPortal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {selectedPortal === 'teacher' && 'Teacher Login'}
                {selectedPortal === 'admin' && 'Admin Login'}
                {selectedPortal === 'analytics' && 'Analytics Access'}
              </h3>
              <button className="modal-close" onClick={() => setSelectedPortal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit(selectedPortal)}
                  autoFocus
                />
              </div>
              {error && <div className="error-message">{error}</div>}
              <button
                className="btn btn-primary w-full mt-2"
                onClick={() => handlePasswordSubmit(selectedPortal)}
              >
                Login
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="homepage-footer">
        <p>© 2024 Assurance GCE Preparatory Classes. All rights reserved.</p>
      </div>
    </div>
  );
}

export default HomePage;
