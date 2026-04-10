import React, { useState } from 'react';
import './AdminPortal.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function AdminPortal({ students, subjects, timetable, expenses, onLogout, onRefresh }) {
  const [activeTab, setActiveTab] = useState('students');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [editItem, setEditItem] = useState(null);
  const [formData, setFormData] = useState({});

  const openModal = (type, item = null) => {
    setModalType(type);
    setEditItem(item);
    
    if (type === 'student') {
      setFormData(item || { name: '', subjects: [] });
    } else if (type === 'subject') {
      setFormData(item || { name: '', hasPractical: false });
    } else if (type === 'timetable') {
      setFormData(item || { subjectId: '', subjectName: '', dayOfWeek: 1, startTime: '', endTime: '' });
    } else if (type === 'payment') {
      setFormData({ 
        studentId: item?._id || '',
        subjectId: '',
        subjectName: '',
        amount: '',
        type: 'Theory',
        date: new Date().toISOString().split('T')[0]
      });
    } else if (type === 'notification') {
      setFormData({ 
        studentId: item?._id || '',
        message: ''
      });
    } else if (type === 'password') {
      setFormData({ type: 'admin', newPassword: '', confirmPassword: '', adminPassword: '' });
    }
    
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditItem(null);
    setFormData({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (modalType === 'student') {
        await handleStudentSubmit();
      } else if (modalType === 'subject') {
        await handleSubjectSubmit();
      } else if (modalType === 'timetable') {
        await handleTimetableSubmit();
      } else if (modalType === 'payment') {
        await handlePaymentSubmit();
      } else if (modalType === 'notification') {
        await handleNotificationSubmit();
      } else if (modalType === 'password') {
        await handlePasswordChange();
      }
      
      closeModal();
      onRefresh();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleStudentSubmit = async () => {
    const url = editItem 
      ? `${API_URL}/api/students/${editItem._id}`
      : `${API_URL}/api/students`;
    
    const method = editItem ? 'PUT' : 'POST';
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
  };

  const handleSubjectSubmit = async () => {
    const url = editItem 
      ? `${API_URL}/api/subjects/${editItem._id}`
      : `${API_URL}/api/subjects`;
    
    const method = editItem ? 'PUT' : 'POST';
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
  };

  const handleTimetableSubmit = async () => {
    const selectedSubject = subjects.find(s => s._id === formData.subjectId);
    const data = {
      ...formData,
      subjectName: selectedSubject?.name || formData.subjectName
    };
    
    const url = editItem 
      ? `${API_URL}/api/timetable/${editItem._id}`
      : `${API_URL}/api/timetable`;
    
    const method = editItem ? 'PUT' : 'POST';
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  };

  const handlePaymentSubmit = async () => {
    const selectedSubject = subjects.find(s => s._id === formData.subjectId);
    const paymentData = {
      subjectId: formData.subjectId,
      subjectName: selectedSubject?.name,
      amount: parseFloat(formData.amount),
      type: formData.type,
      date: formData.date
    };
    
    await fetch(`${API_URL}/api/students/${formData.studentId}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(paymentData)
    });
  };

  const handleNotificationSubmit = async () => {
    await fetch(`${API_URL}/api/students/${formData.studentId}/notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: formData.message })
    });
  };

  const handlePasswordChange = async () => {
    if (formData.newPassword !== formData.confirmPassword) {
      throw new Error('Passwords do not match');
    }
    
    await fetch(`${API_URL}/api/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    
    alert('Password changed successfully');
  };

  const handleDelete = async (type, id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    
    try {
      const urls = {
        student: `${API_URL}/api/students/${id}`,
        subject: `${API_URL}/api/subjects/${id}`,
        timetable: `${API_URL}/api/timetable/${id}`
      };
      
      await fetch(urls[type], { method: 'DELETE' });
      onRefresh();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleDeletePayment = async (studentId, paymentId) => {
    if (!window.confirm('Are you sure you want to delete this payment?')) return;
    
    try {
      await fetch(`${API_URL}/api/students/${studentId}/payments/${paymentId}`, {
        method: 'DELETE'
      });
      onRefresh();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleDeleteNotification = async (studentId, notificationId) => {
    try {
      await fetch(`${API_URL}/api/students/${studentId}/notifications/${notificationId}`, {
        method: 'DELETE'
      });
      onRefresh();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const toggleSubjectForStudent = (subjectId, subjectName) => {
    const exists = formData.subjects?.some(s => s.subjectId === subjectId);
    
    if (exists) {
      setFormData({
        ...formData,
        subjects: formData.subjects.filter(s => s.subjectId !== subjectId)
      });
    } else {
      setFormData({
        ...formData,
        subjects: [...(formData.subjects || []), { subjectId, subjectName }]
      });
    }
  };

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const formatTime = (time) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <div className="admin-portal">
      <div className="portal-header">
        <div className="header-content">
          <div className="user-info">
            <div className="user-icon">👨‍💼</div>
            <div>
              <h1 className="welcome-text">Admin Dashboard</h1>
              <p className="role-text">System Management</p>
            </div>
          </div>
          <div className="header-actions">
            <button 
              className="btn btn-outline" 
              onClick={() => openModal('password')}
            >
              🔐 Change Password
            </button>
            <button className="btn btn-secondary" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="admin-tabs">
        <button 
          className={`tab ${activeTab === 'students' ? 'active' : ''}`}
          onClick={() => setActiveTab('students')}
        >
          👥 Students
        </button>
        <button 
          className={`tab ${activeTab === 'subjects' ? 'active' : ''}`}
          onClick={() => setActiveTab('subjects')}
        >
          📚 Subjects
        </button>
        <button 
          className={`tab ${activeTab === 'timetable' ? 'active' : ''}`}
          onClick={() => setActiveTab('timetable')}
        >
          📅 Timetable
        </button>
        <button 
          className={`tab ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          💰 Payments
        </button>
        <button 
          className={`tab ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => setActiveTab('notifications')}
        >
          🔔 Notifications
        </button>
      </div>

      <div className="portal-content">
        {/* Students Tab */}
        {activeTab === 'students' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2 className="section-title">👥 Student Management</h2>
              <button className="btn btn-primary" onClick={() => openModal('student')}>
                + Add Student
              </button>
            </div>
            
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Subjects</th>
                    <th>Total Payments</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map(student => (
                    <tr key={student._id}>
                      <td>
                        <div className="student-cell">
                          <div className="student-avatar-small">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <span>{student.name}</span>
                        </div>
                      </td>
                      <td>{student.subjects.length} subject(s)</td>
                      <td>
                        {student.payments.reduce((sum, p) => sum + p.amount, 0).toLocaleString()} FCFA
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button 
                            className="btn btn-small btn-secondary" 
                            onClick={() => openModal('student', student)}
                          >
                            Edit
                          </button>
                          <button 
                            className="btn btn-small btn-danger" 
                            onClick={() => handleDelete('student', student._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Subjects Tab */}
        {activeTab === 'subjects' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2 className="section-title">📚 Subject Management</h2>
              <button className="btn btn-primary" onClick={() => openModal('subject')}>
                + Add Subject
              </button>
            </div>
            
            <div className="subjects-grid">
              {subjects.map(subject => (
                <div key={subject._id} className="subject-admin-card">
                  <h3 className="subject-name">{subject.name}</h3>
                  <div className="subject-tags">
                    <span className="badge badge-info">
                      {students.filter(s => s.subjects.some(sub => sub.subjectId === subject._id)).length} students
                    </span>
                    {subject.hasPractical && (
                      <span className="badge badge-warning">Has Practical</span>
                    )}
                  </div>
                  <div className="action-buttons mt-2">
                    <button 
                      className="btn btn-small btn-secondary" 
                      onClick={() => openModal('subject', subject)}
                    >
                      Edit
                    </button>
                    <button 
                      className="btn btn-small btn-danger" 
                      onClick={() => handleDelete('subject', subject._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Timetable Tab */}
        {activeTab === 'timetable' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2 className="section-title">📅 Timetable Management</h2>
              <button className="btn btn-primary" onClick={() => openModal('timetable')}>
                + Add Class
              </button>
            </div>
            
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Subject</th>
                    <th>Time</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {timetable.map(entry => (
                    <tr key={entry._id}>
                      <td>{dayNames[entry.dayOfWeek]}</td>
                      <td>{entry.subjectName}</td>
                      <td>{formatTime(entry.startTime)} - {formatTime(entry.endTime)}</td>
                      <td>
                        <div className="action-buttons">
                          <button 
                            className="btn btn-small btn-secondary" 
                            onClick={() => openModal('timetable', entry)}
                          >
                            Edit
                          </button>
                          <button 
                            className="btn btn-small btn-danger" 
                            onClick={() => handleDelete('timetable', entry._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Payments Tab */}
        {activeTab === 'payments' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2 className="section-title">💰 Payment Management</h2>
              <button className="btn btn-primary" onClick={() => openModal('payment')}>
                + Add Payment
              </button>
            </div>
            
            {students.map(student => (
              student.payments.length > 0 && (
                <div key={student._id} className="payment-group">
                  <h3 className="payment-group-title">{student.name}</h3>
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Subject</th>
                          <th>Type</th>
                          <th>Amount</th>
                          <th>Date</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {student.payments.map(payment => (
                          <tr key={payment._id}>
                            <td>{payment.subjectName}</td>
                            <td>
                              <span className={`badge ${payment.type === 'Theory' ? 'badge-info' : 'badge-warning'}`}>
                                {payment.type}
                              </span>
                            </td>
                            <td>{payment.amount.toLocaleString()} FCFA</td>
                            <td>{new Date(payment.date).toLocaleDateString()}</td>
                            <td>
                              <button 
                                className="btn btn-small btn-danger" 
                                onClick={() => handleDeletePayment(student._id, payment._id)}
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            ))}
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2 className="section-title">🔔 Send Notifications</h2>
              <button className="btn btn-primary" onClick={() => openModal('notification')}>
                + Send Notification
              </button>
            </div>
            
            {students.map(student => (
              student.notifications.length > 0 && (
                <div key={student._id} className="notification-group">
                  <h3 className="notification-group-title">{student.name}</h3>
                  <div className="notifications-list">
                    {student.notifications.map(notification => (
                      <div key={notification._id} className="notification-item">
                        <p className="notification-text">{notification.message}</p>
                        <div className="notification-footer">
                          <span className="notification-date">
                            {new Date(notification.date).toLocaleDateString()}
                          </span>
                          <button 
                            className="btn btn-small btn-danger" 
                            onClick={() => handleDeleteNotification(student._id, notification._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {modalType === 'student' && (editItem ? 'Edit Student' : 'Add Student')}
                {modalType === 'subject' && (editItem ? 'Edit Subject' : 'Add Subject')}
                {modalType === 'timetable' && (editItem ? 'Edit Class' : 'Add Class')}
                {modalType === 'payment' && 'Add Payment'}
                {modalType === 'notification' && 'Send Notification'}
                {modalType === 'password' && 'Change Password'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Student Form */}
                {modalType === 'student' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Student Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.name || ''}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Subjects</label>
                      <div className="checkbox-group">
                        {subjects.map(subject => (
                          <label key={subject._id} className="checkbox-label">
                            <input
                              type="checkbox"
                              checked={formData.subjects?.some(s => s.subjectId === subject._id) || false}
                              onChange={() => toggleSubjectForStudent(subject._id, subject.name)}
                            />
                            <span>{subject.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Subject Form */}
                {modalType === 'subject' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Subject Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.name || ''}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={formData.hasPractical || false}
                          onChange={(e) => setFormData({ ...formData, hasPractical: e.target.checked })}
                        />
                        <span>Has Practical Component</span>
                      </label>
                    </div>
                  </>
                )}

                {/* Timetable Form */}
                {modalType === 'timetable' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Subject</label>
                      <select
                        className="form-select"
                        value={formData.subjectId || ''}
                        onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                        required
                      >
                        <option value="">Select Subject</option>
                        {subjects.map(subject => (
                          <option key={subject._id} value={subject._id}>
                            {subject.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Day of Week</label>
                      <select
                        className="form-select"
                        value={formData.dayOfWeek || 1}
                        onChange={(e) => setFormData({ ...formData, dayOfWeek: parseInt(e.target.value) })}
                        required
                      >
                        {dayNames.map((day, index) => (
                          <option key={index} value={index}>{day}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Start Time</label>
                        <input
                          type="time"
                          className="form-input"
                          value={formData.startTime || ''}
                          onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">End Time</label>
                        <input
                          type="time"
                          className="form-input"
                          value={formData.endTime || ''}
                          onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                          required
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Payment Form */}
                {modalType === 'payment' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Student</label>
                      <select
                        className="form-select"
                        value={formData.studentId || ''}
                        onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                        required
                      >
                        <option value="">Select Student</option>
                        {students.map(student => (
                          <option key={student._id} value={student._id}>
                            {student.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Subject</label>
                      <select
                        className="form-select"
                        value={formData.subjectId || ''}
                        onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                        required
                      >
                        <option value="">Select Subject</option>
                        {subjects.map(subject => (
                          <option key={subject._id} value={subject._id}>
                            {subject.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Payment Type</label>
                      <select
                        className="form-select"
                        value={formData.type || 'Theory'}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        required
                      >
                        <option value="Theory">Theory</option>
                        <option value="Practical">Practical</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Amount (FCFA)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.amount || ''}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Payment Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={formData.date || ''}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        required
                      />
                    </div>
                  </>
                )}

                {/* Notification Form */}
                {modalType === 'notification' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Student</label>
                      <select
                        className="form-select"
                        value={formData.studentId || ''}
                        onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                        required
                      >
                        <option value="">Select Student</option>
                        {students.map(student => (
                          <option key={student._id} value={student._id}>
                            {student.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Message</label>
                      <textarea
                        className="form-textarea"
                        value={formData.message || ''}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Enter notification message..."
                        required
                      />
                    </div>
                  </>
                )}

                {/* Password Form */}
                {modalType === 'password' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Password Type</label>
                      <select
                        className="form-select"
                        value={formData.type || 'admin'}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      >
                        <option value="admin">Admin Password</option>
                        <option value="teacher">Teacher Password</option>
                        <option value="analytics">Analytics Password</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">New Password</label>
                      <input
                        type="password"
                        className="form-input"
                        value={formData.newPassword || ''}
                        onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Confirm Password</label>
                      <input
                        type="password"
                        className="form-input"
                        value={formData.confirmPassword || ''}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Admin Password (for verification)</label>
                      <input
                        type="password"
                        className="form-input"
                        value={formData.adminPassword || ''}
                        onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })}
                        placeholder="Enter current admin password"
                        required
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPortal;
