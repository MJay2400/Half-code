import React, { useState, useEffect } from 'react';
import './TeacherPortal.css';

function TeacherPortal({ subjects, students, timetable, onLogout }) {
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [nextClass, setNextClass] = useState(null);
  const [ongoingClass, setOngoingClass] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (selectedSubject) {
      updateClassStatus();
    }
  }, [currentTime, selectedSubject, timetable]);

  const updateClassStatus = () => {
    if (!selectedSubject || !timetable) return;

    const now = new Date();
    const currentDay = now.getDay();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const subjectClasses = timetable.filter(
      entry => entry.subjectId === selectedSubject._id
    );

    // Find ongoing class
    const ongoing = subjectClasses.find(entry => {
      if (entry.dayOfWeek !== currentDay) return false;
      const [startHour, startMin] = entry.startTime.split(':').map(Number);
      const [endHour, endMin] = entry.endTime.split(':').map(Number);
      const startMinutes = startHour * 60 + startMin;
      const endMinutes = endHour * 60 + endMin;
      return currentMinutes >= startMinutes && currentMinutes < endMinutes;
    });

    setOngoingClass(ongoing || null);

    // Find next class
    let upcoming = null;
    let minTimeDiff = Infinity;

    for (let i = 0; i < 7; i++) {
      const checkDay = (currentDay + i) % 7;
      const dayClasses = subjectClasses.filter(entry => entry.dayOfWeek === checkDay);

      for (const entry of dayClasses) {
        const [startHour, startMin] = entry.startTime.split(':').map(Number);
        const startMinutes = startHour * 60 + startMin;

        let timeDiff;
        if (i === 0) {
          timeDiff = startMinutes - currentMinutes;
          if (timeDiff <= 0) continue;
        } else {
          timeDiff = (i * 24 * 60) + startMinutes - currentMinutes;
        }

        if (timeDiff > 0 && timeDiff < minTimeDiff) {
          minTimeDiff = timeDiff;
          upcoming = {
            ...entry,
            minutesUntil: timeDiff
          };
        }
      }
    }

    setNextClass(upcoming);
  };

  const getSubjectStudents = () => {
    if (!selectedSubject) return [];
    
    return students.filter(student =>
      student.subjects.some(s => s.subjectId === selectedSubject._id)
    );
  };

  const getStudentPayments = (student, subjectId) => {
    const payments = student.payments.filter(p => p.subjectId === subjectId);
    
    const theoryPayments = payments.filter(p => p.type === 'Theory');
    const practicalPayments = payments.filter(p => p.type === 'Practical');
    
    const totalTheory = theoryPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalPractical = practicalPayments.reduce((sum, p) => sum + p.amount, 0);
    
    return {
      theory: totalTheory,
      practical: totalPractical,
      total: totalTheory + totalPractical,
      payments
    };
  };

  const getTimeUntil = (minutes) => {
    const days = Math.floor(minutes / (24 * 60));
    const hours = Math.floor((minutes % (24 * 60)) / 60);
    const mins = Math.floor(minutes % 60);
    const secs = Math.floor((minutes % 1) * 60);

    return { days, hours, mins, secs };
  };

  const getTimeRemaining = (endTime) => {
    const [endHour, endMin] = endTime.split(':').map(Number);
    const now = new Date();
    const endMinutes = endHour * 60 + endMin;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const diff = endMinutes - currentMinutes;

    const hours = Math.floor(diff / 60);
    const mins = diff % 60;

    return { hours, mins };
  };

  const formatTime = (time) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  if (!selectedSubject) {
    return (
      <div className="teacher-portal">
        <div className="portal-header">
          <div className="header-content">
            <div className="user-info">
              <div className="user-icon">👨‍🏫</div>
              <div>
                <h1 className="welcome-text">Teacher Portal</h1>
                <p className="role-text">Select a Subject</p>
              </div>
            </div>
            <button className="btn btn-secondary" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>

        <div className="portal-content">
          <h2 className="section-title">📚 Select Subject to View</h2>
          <div className="subjects-grid">
            {subjects.map(subject => (
              <div
                key={subject._id}
                className="subject-select-card"
                onClick={() => setSelectedSubject(subject)}
              >
                <div className="subject-icon">📖</div>
                <h3 className="subject-name">{subject.name}</h3>
                <div className="subject-meta">
                  {students.filter(s => s.subjects.some(sub => sub.subjectId === subject._id)).length} students
                </div>
                <div className="select-arrow">→</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const subjectStudents = getSubjectStudents();

  return (
    <div className="teacher-portal">
      <div className="portal-header">
        <div className="header-content">
          <div className="user-info">
            <div className="user-icon">👨‍🏫</div>
            <div>
              <h1 className="welcome-text">{selectedSubject.name}</h1>
              <p className="role-text">Teacher Dashboard</p>
            </div>
          </div>
          <div className="header-actions">
            <button 
              className="btn btn-outline" 
              onClick={() => setSelectedSubject(null)}
            >
              Change Subject
            </button>
            <button className="btn btn-secondary" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="portal-content">
        {/* Ongoing Class */}
        {ongoingClass && (
          <div className="ongoing-class-section">
            <div className="ongoing-badge">
              <span className="pulse-dot"></span>
              CLASS IN PROGRESS
            </div>
            <h2 className="ongoing-title">Teaching {selectedSubject.name}</h2>
            <div className="ongoing-time">
              {formatTime(ongoingClass.startTime)} - {formatTime(ongoingClass.endTime)}
            </div>
            <div className="countdown-timer">
              <h3>⏱️ Time Remaining</h3>
              <div className="countdown-display">
                {(() => {
                  const remaining = getTimeRemaining(ongoingClass.endTime);
                  return (
                    <>
                      {remaining.hours > 0 && (
                        <div className="countdown-unit">
                          <div className="countdown-value">{remaining.hours}</div>
                          <div className="countdown-label">Hours</div>
                        </div>
                      )}
                      <div className="countdown-unit">
                        <div className="countdown-value">{remaining.mins}</div>
                        <div className="countdown-label">Minutes</div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* Next Class Countdown */}
        {!ongoingClass && nextClass && (
          <div className="countdown-timer">
            <h3>⏰ Next Class</h3>
            <p className="next-class-info">
              {dayNames[nextClass.dayOfWeek]} at {formatTime(nextClass.startTime)} - {formatTime(nextClass.endTime)}
            </p>
            <div className="countdown-display">
              {(() => {
                const time = getTimeUntil(nextClass.minutesUntil);
                return (
                  <>
                    {time.days > 0 && (
                      <div className="countdown-unit">
                        <div className="countdown-value">{time.days}</div>
                        <div className="countdown-label">Days</div>
                      </div>
                    )}
                    {time.hours > 0 && (
                      <div className="countdown-unit">
                        <div className="countdown-value">{time.hours}</div>
                        <div className="countdown-label">Hours</div>
                      </div>
                    )}
                    <div className="countdown-unit">
                      <div className="countdown-value">{time.mins}</div>
                      <div className="countdown-label">Minutes</div>
                    </div>
                    <div className="countdown-unit">
                      <div className="countdown-value">{time.secs}</div>
                      <div className="countdown-label">Seconds</div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Student List */}
        <div className="section">
          <h3 className="section-title">
            👥 Students ({subjectStudents.length})
          </h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Theory Payment</th>
                  {selectedSubject.hasPractical && <th>Practical Payment</th>}
                  <th>Total Payment</th>
                </tr>
              </thead>
              <tbody>
                {subjectStudents.map(student => {
                  const payments = getStudentPayments(student, selectedSubject._id);
                  return (
                    <tr key={student._id}>
                      <td>
                        <div className="student-cell">
                          <div className="student-avatar-small">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <span>{student.name}</span>
                        </div>
                      </td>
                      <td>
                        <span className="payment-amount">
                          {payments.theory.toLocaleString()} FCFA
                        </span>
                      </td>
                      {selectedSubject.hasPractical && (
                        <td>
                          <span className="payment-amount">
                            {payments.practical.toLocaleString()} FCFA
                          </span>
                        </td>
                      )}
                      <td>
                        <span className="payment-total">
                          {payments.total.toLocaleString()} FCFA
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TeacherPortal;
