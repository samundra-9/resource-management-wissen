import React, { useState } from 'react';
import { format } from 'date-fns';
import api from '../api';

const MyBookingsCard = ({ bookings, onRefresh }) => {
    const [loadingStates, setLoadingStates] = useState({});
    const [error, setError] = useState('');

    const handleRelease = async (bookingId) => {
        setLoadingStates(prev => ({ ...prev, [bookingId]: 'releasing' }));
        setError('');
        try {
            await api.post('/release', { booking_id: bookingId });
            onRefresh();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to release seat');
        } finally {
            setLoadingStates(prev => ({ ...prev, [bookingId]: null }));
        }
    };

    const handleCheckIn = async (bookingId) => {
        setLoadingStates(prev => ({ ...prev, [bookingId]: 'checkingIn' }));
        setError('');
        try {
            await api.post('/check-in', { booking_id: bookingId });
            onRefresh();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to check-in');
        } finally {
            setLoadingStates(prev => ({ ...prev, [bookingId]: null }));
        }
    };

    return (
        <div className="card">
            <h3 className="card-title">My Bookings</h3>

            {error && <div className="alert alert-error">{error}</div>}

            {bookings.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>You have no bookings yet.</p>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {bookings.map(booking => {
                        const isToday = format(new Date(), 'yyyy-MM-dd') === booking.date.split('T')[0];
                        const canCheckIn = isToday && booking.status === 'booked' && !booking.checked_in;
                        const canRelease = booking.status === 'booked';

                        return (
                            <div
                                key={booking.id}
                                style={{
                                    padding: '1rem',
                                    border: '1px solid var(--border)',
                                    borderRadius: 'var(--radius)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    background: booking.status === 'no-show' ? '#FEE2E2' : 'var(--surface)'
                                }}
                            >
                                <div>
                                    <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>
                                        {format(new Date(booking.date), 'EEE, MMM do, yyyy')}
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.875rem' }}>
                                        <span className={`badge badge-${booking.seat_type}`}>
                                            {booking.seat_type} Seat
                                        </span>
                                        <span style={{
                                            color: booking.status === 'booked' ? 'var(--secondary)' : 'var(--text-muted)',
                                            textTransform: 'capitalize'
                                        }}>
                                            Status: {booking.status}
                                        </span>
                                    </div>
                                    {booking.checked_in && (
                                        <div style={{ fontSize: '0.75rem', color: 'var(--secondary)', marginTop: '0.25rem', fontWeight: 'bold' }}>
                                            ✓ Checked In
                                        </div>
                                    )}
                                </div>

                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    {canCheckIn && (
                                        <button
                                            onClick={() => handleCheckIn(booking.id)}
                                            disabled={loadingStates[booking.id] === 'checkingIn'}
                                            style={{ background: 'var(--secondary)' }}
                                        >
                                            {loadingStates[booking.id] === 'checkingIn' ? '...' : 'Check In'}
                                        </button>
                                    )}
                                    {canRelease && (
                                        <button
                                            className="btn-danger"
                                            onClick={() => handleRelease(booking.id)}
                                            disabled={loadingStates[booking.id] === 'releasing'}
                                        >
                                            {loadingStates[booking.id] === 'releasing' ? '...' : 'Release'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default MyBookingsCard;
