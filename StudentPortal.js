import React, { useState, useEffect } from 'react';
import './StudentPortal.css';

function StudentPortal({ student, timetable, subjects, onLogout }) {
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
    updateClassStatus();
  }, [currentTime, timetable, student]);

  const updateClassStatus = () => {
    if (!timetable || !student) return;

    const now = new Date();
    const currentDay = now.getDay();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    // Filter timetable for student's subjects
    const studentSubjectIds = student.subjects.map(s => s.subjectId);
    const relevantClasses = timetable.filter(entry =>
      studentSubjectIds.includes(entry.subjectId)
    );

    // Find ongoing class
    const ongoing = relevantClasses.find(entry => {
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
      const dayClasses = relevantClasses.filter(entry => entry.dayOfWeek === checkDay);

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
            daysUntil: i,
            minutesUntil: timeDiff
          };
        }
      }
    }

    setNextClass(upcoming);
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

  const getTotalPaymentForSubject = (subjectId) => {
    return student.payments
      .filter(p => p.subjectId === subjectId)
      .reduce((sum, p) => sum + p.amount, 0);
  };

  const formatTime = (time) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const getUpcomingClasses = () => {
    const studentSubjectIds = student.subjects.map(s => s.subjectId);
    return timetable
      .filter(entry => studentSubjectIds.includes(entry.subjectId))
      .sort((a, b) => {
        if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
        return a.startTime.localeCompare(b.startTime);
      });
  };

  return (
    <div className="student-portal">
      <div className="portal-header">
        <div className="header-content">
          <div className="user-info">
            <div className="user-avatar-large">
              {student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="welcome-text">Welcome, {student.name}</h1>
              <p className="role-text">Student Dashboard</p>
            </div>
          </div>
          <button className="btn btn-secondary" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="portal-content">
        {/* Notifications */}
        {student.notifications && student.notifications.length > 0 && (
          <div className="notifications-section">
            <h3 className="section-title">📢 Notifications</h3>
            <div className="notifications-grid">
              {student.notifications.map((notification) => (
                <div key={notification._id} className="notification-card">
                  <p className="notification-message">{notification.message}</p>
                  <span className="notification-date">
                    {new Date(notification.date).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ongoing Class */}
        {ongoingClass && (
          <div className="ongoing-class-section">
            <div className="ongoing-badge">
              <span className="pulse-dot"></span>
              LIVE NOW
            </div>
            <h2 className="ongoing-title">{ongoingClass.subjectName}</h2>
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
            <h3>⏰ Next Class: {nextClass.subjectName}</h3>
            <p className="next-class-info">
              {dayNames[nextClass.dayOfWeek]} at {formatTime(nextClass.startTime)}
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

        {/* Registered Subjects */}
        <div className="section">
          <h3 className="section-title">📚 My Subjects</h3>
          <div className="subjects-grid">
            {student.subjects.map((subject) => (
              <div key={subject.subjectId} className="subject-card">
                <h4 className="subject-name">{subject.subjectName}</h4>
                <div className="subject-stats">
                  <div className="stat-item">
                    <span className="stat-label">Total Paid:</span>
                    <span className="stat-value">
                      {getTotalPaymentForSubject(subject.subjectId).toLocaleString()} FCFA
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Classes */}
        <div className="section">
          <h3 className="section-title">📅 Class Schedule</h3>
          <div className="schedule-container">
            {getUpcomingClasses().map((classItem, index) => (
              <div key={index} className="schedule-item">
                <div className="schedule-day">{dayNames[classItem.dayOfWeek]}</div>
                <div className="schedule-details">
                  <div className="schedule-subject">{classItem.subjectName}</div>
                  <div className="schedule-time">
                    {formatTime(classItem.startTime)} - {formatTime(classItem.endTime)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudentPortal;
