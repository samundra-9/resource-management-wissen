import React, { useState } from 'react';
import BookingDashboard from './components/BookingDashboard';

function App() {
  // A simple mock for user authentication. In a real app, this would be an actual login system.
  const [currentUser, setCurrentUser] = useState(null);

  const mockUsers = [
    { id: 1, name: 'Alice (Batch 1)', batch: 1 },
    { id: 2, name: 'Bob (Batch 2)', batch: 2 },
    { id: 3, name: 'Charlie (Batch 1)', batch: 1 },
    { id: 4, name: 'Dave (Batch 2)', batch: 2 },
  ];

  if (!currentUser) {
    return (
      <div className="container" style={{ maxWidth: '500px', marginTop: '10vh' }}>
        <div className="card">
          <h2 className="card-title">Login to Seat Booking</h2>
          <p style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>
            Select a mock user to continue
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {mockUsers.map(u => (
              <button
                key={u.id}
                onClick={() => setCurrentUser({ id: u.id, name: u.name.split(' ')[0], batch: u.batch })}
                style={{ padding: '1rem', fontSize: '1.1rem' }}
              >
                Log in as {u.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <header className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Hybrid Workplace Seat Booking</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontWeight: '500' }}>
            Welcome, {currentUser.name} (Batch {currentUser.batch})
          </span>
          <button
            className="btn-danger"
            onClick={() => setCurrentUser(null)}
            style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}
          >
            Logout
          </button>
        </div>
      </header>

      <BookingDashboard user={currentUser} />
    </div>
  );
}

export default App;
