import React, { useState } from 'react';
import api from '../api';

const AvailabilityCard = ({ availability, selectedDate, user, onBookSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleBook = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await api.post('/book', {
                user_id: user.id,
                date: selectedDate
            });
            onBookSuccess(res.data);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to book seat');
        } finally {
            setLoading(false);
        }
    };

    if (!availability) {
        return (
            <div className="card">
                <h3 className="card-title">Seat Availability</h3>
                <p>Loading availability...</p>
            </div>
        );
    }

    return (
        <div className="card">
            <h3 className="card-title">Seat Availability - {selectedDate}</h3>

            {error && <div className="alert alert-error">{error}</div>}

            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ flex: 1, padding: '1rem', background: 'var(--background)', borderRadius: 'var(--radius)', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                        {availability.reserved || 0}
                    </div>
                    <div style={{ color: 'var(--text-muted)' }}>Reserved Seats</div>
                    <div style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                        Total: {availability.total_reserved || 40}
                    </div>
                </div>

                <div style={{ flex: 1, padding: '1rem', background: 'var(--background)', borderRadius: 'var(--radius)', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--secondary)' }}>
                        {availability.flexible || 0}
                    </div>
                    <div style={{ color: 'var(--text-muted)' }}>Flexible Seats</div>
                    <div style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                        Total: {availability.total_flexible || 10}
                    </div>
                </div>
            </div>

            <button
                onClick={handleBook}
                disabled={loading}
                style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
            >
                {loading ? 'Booking...' : 'Book a Seat'}
            </button>

            <p style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                System will automatically assign the best available seat based on your batch.
            </p>
        </div>
    );
};

export default AvailabilityCard;
