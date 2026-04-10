import React, { useState } from 'react';
import './AnalyticsPortal.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function AnalyticsPortal({ students, subjects, expenses, onLogout }) {
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const handleAddExpense = async (e) => {
    e.preventDefault();
    
    try {
      await fetch(`${API_URL}/api/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...expenseForm,
          amount: parseFloat(expenseForm.amount)
        })
      });
      
      setShowExpenseModal(false);
      setExpenseForm({
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0]
      });
      window.location.reload();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    
    try {
      await fetch(`${API_URL}/api/expenses/${id}`, {
        method: 'DELETE'
      });
      window.location.reload();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  // Calculate income by subject
  const getIncomeBySubject = () => {
    const incomeMap = new Map();

    students.forEach(student => {
      student.payments.forEach(payment => {
        const key = payment.subjectId;
        if (!incomeMap.has(key)) {
          incomeMap.set(key, {
            subjectName: payment.subjectName,
            theory: 0,
            practical: 0,
            total: 0,
            payments: []
          });
        }

        const subjectIncome = incomeMap.get(key);
        if (payment.type === 'Theory') {
          subjectIncome.theory += payment.amount;
        } else {
          subjectIncome.practical += payment.amount;
        }
        subjectIncome.total += payment.amount;
        subjectIncome.payments.push({
          ...payment,
          studentName: student.name
        });
        incomeMap.set(key, subjectIncome);
      });
    });

    return Array.from(incomeMap.values());
  };

  // Calculate total income
  const getTotalIncome = () => {
    return students.reduce((total, student) => {
      return total + student.payments.reduce((sum, payment) => sum + payment.amount, 0);
    }, 0);
  };

  // Calculate total expenses
  const getTotalExpenses = () => {
    return expenses.reduce((sum, expense) => sum + expense.amount, 0);
  };

  // Calculate profit
  const getProfit = () => {
    return getTotalIncome() - getTotalExpenses();
  };

  // Filter data by month
  const filterByMonth = (items, dateField = 'date') => {
    return items.filter(item => {
      const date = new Date(item[dateField]);
      return date.getMonth() === selectedMonth && date.getFullYear() === selectedYear;
    });
  };

  // Get monthly income
  const getMonthlyIncome = () => {
    let monthlyTotal = 0;
    students.forEach(student => {
      const monthlyPayments = filterByMonth(student.payments);
      monthlyTotal += monthlyPayments.reduce((sum, p) => sum + p.amount, 0);
    });
    return monthlyTotal;
  };

  // Get monthly expenses
  const getMonthlyExpenses = () => {
    const monthlyExpensesList = filterByMonth(expenses);
    return monthlyExpensesList.reduce((sum, e) => sum + e.amount, 0);
  };

  // Get monthly profit
  const getMonthlyProfit = () => {
    return getMonthlyIncome() - getMonthlyExpenses();
  };

  const incomeBySubject = getIncomeBySubject();
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="analytics-portal">
      <div className="portal-header">
        <div className="header-content">
          <div className="user-info">
            <div className="user-icon">📊</div>
            <div>
              <h1 className="welcome-text">Analytics Dashboard</h1>
              <p className="role-text">Financial Overview</p>
            </div>
          </div>
          <button className="btn btn-secondary" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="portal-content">
        {/* Period Selector */}
        <div className="period-selector">
          <div className="period-controls">
            <label className="period-label">
              <span>Month:</span>
              <select
                className="period-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              >
                {months.map((month, index) => (
                  <option key={index} value={index}>{month}</option>
                ))}
              </select>
            </label>
            <label className="period-label">
              <span>Year:</span>
              <select
                className="period-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              >
                {years.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="stats-grid">
          <div className="stat-card income">
            <div className="stat-icon">💰</div>
            <div className="stat-details">
              <div className="stat-label">Total Income</div>
              <div className="stat-value">{getTotalIncome().toLocaleString()} FCFA</div>
              <div className="stat-sublabel">
                Monthly: {getMonthlyIncome().toLocaleString()} FCFA
              </div>
            </div>
          </div>

          <div className="stat-card expense">
            <div className="stat-icon">💸</div>
            <div className="stat-details">
              <div className="stat-label">Total Expenses</div>
              <div className="stat-value">{getTotalExpenses().toLocaleString()} FCFA</div>
              <div className="stat-sublabel">
                Monthly: {getMonthlyExpenses().toLocaleString()} FCFA
              </div>
            </div>
          </div>

          <div className={`stat-card profit ${getProfit() >= 0 ? 'positive' : 'negative'}`}>
            <div className="stat-icon">{getProfit() >= 0 ? '📈' : '📉'}</div>
            <div className="stat-details">
              <div className="stat-label">Net Profit</div>
              <div className="stat-value">{getProfit().toLocaleString()} FCFA</div>
              <div className="stat-sublabel">
                Monthly: {getMonthlyProfit().toLocaleString()} FCFA
              </div>
            </div>
          </div>
        </div>

        {/* Income by Subject */}
        <div className="section">
          <h3 className="section-title">💵 Income by Subject</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Theory</th>
                  <th>Practical</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {incomeBySubject.map((subject, index) => (
                  <tr key={index}>
                    <td>
                      <strong>{subject.subjectName}</strong>
                    </td>
                    <td>{subject.theory.toLocaleString()} FCFA</td>
                    <td>{subject.practical.toLocaleString()} FCFA</td>
                    <td>
                      <strong>{subject.total.toLocaleString()} FCFA</strong>
                    </td>
                  </tr>
                ))}
                <tr className="total-row">
                  <td><strong>TOTAL</strong></td>
                  <td>
                    <strong>
                      {incomeBySubject.reduce((sum, s) => sum + s.theory, 0).toLocaleString()} FCFA
                    </strong>
                  </td>
                  <td>
                    <strong>
                      {incomeBySubject.reduce((sum, s) => sum + s.practical, 0).toLocaleString()} FCFA
                    </strong>
                  </td>
                  <td>
                    <strong>
                      {getTotalIncome().toLocaleString()} FCFA
                    </strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Expenses Section */}
        <div className="section">
          <div className="section-header">
            <h3 className="section-title">💸 Expenses</h3>
            <button 
              className="btn btn-primary" 
              onClick={() => setShowExpenseModal(true)}
            >
              + Add Expense
            </button>
          </div>
          
          {expenses.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map(expense => (
                    <tr key={expense._id}>
                      <td>{new Date(expense.date).toLocaleDateString()}</td>
                      <td>{expense.description}</td>
                      <td>{expense.amount.toLocaleString()} FCFA</td>
                      <td>
                        <button 
                          className="btn btn-small btn-danger" 
                          onClick={() => handleDeleteExpense(expense._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr className="total-row">
                    <td colSpan="2"><strong>TOTAL EXPENSES</strong></td>
                    <td colSpan="2">
                      <strong>{getTotalExpenses().toLocaleString()} FCFA</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No expenses recorded yet</p>
            </div>
          )}
        </div>

        {/* Recent Payments */}
        <div className="section">
          <h3 className="section-title">📋 Recent Payments</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Student</th>
                  <th>Subject</th>
                  <th>Type</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {students
                  .flatMap(student => 
                    student.payments.map(payment => ({
                      ...payment,
                      studentName: student.name
                    }))
                  )
                  .sort((a, b) => new Date(b.date) - new Date(a.date))
                  .slice(0, 20)
                  .map((payment, index) => (
                    <tr key={index}>
                      <td>{new Date(payment.date).toLocaleDateString()}</td>
                      <td>{payment.studentName}</td>
                      <td>{payment.subjectName}</td>
                      <td>
                        <span className={`badge ${payment.type === 'Theory' ? 'badge-info' : 'badge-warning'}`}>
                          {payment.type}
                        </span>
                      </td>
                      <td>{payment.amount.toLocaleString()} FCFA</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Expense Modal */}
      {showExpenseModal && (
        <div className="modal-overlay" onClick={() => setShowExpenseModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Expense</h3>
              <button className="modal-close" onClick={() => setShowExpenseModal(false)}>×</button>
            </div>
            <form onSubmit={handleAddExpense}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input
                    type="text"
                    className="form-input"
                    value={expenseForm.description}
                    onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                    placeholder="Enter expense description"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Amount (FCFA)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    placeholder="Enter amount"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={expenseForm.date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowExpenseModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AnalyticsPortal;
