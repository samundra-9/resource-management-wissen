import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import api from '../api';

import CalendarView from './CalendarView';
import AvailabilityCard from './AvailabilityCard';
import MyBookingsCard from './MyBookingsCard';

const BookingDashboard = ({ user }) => {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [availability, setAvailability] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch availability for selected date
  const fetchAvailability = useCallback(async () => {
    try {
      const { data } = await api.get(`/availability?date=${selectedDate}`);
      setAvailability(data);
    } catch (error) {
      console.error('Failed to fetch availability:', error);
    }
  }, [selectedDate]);

  // Fetch user's bookings
  const fetchMyBookings = useCallback(async () => {
    try {
      const { data } = await api.get(`/my-bookings?user_id=${user.id}`);
      setBookings(data);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
    }
  }, [user.id]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  useEffect(() => {
    fetchMyBookings();
  }, [fetchMyBookings]);

  const handleRefresh = () => {
    fetchAvailability();
    fetchMyBookings();
  };

  const handleBookSuccess = (data) => {
    // Notify user or just refresh
    alert('Seat booked successfully! (Seat ID: ' + data.seat_id + ')');
    handleRefresh();
  };

  return (
    <div className="grid">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <CalendarView
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
        />
        <AvailabilityCard
          availability={availability}
          selectedDate={selectedDate}
          user={user}
          onBookSuccess={handleBookSuccess}
        />
      </div>

      <div>
        <MyBookingsCard
          bookings={bookings}
          onRefresh={handleRefresh}
        />
      </div>
    </div>
  );
};

export default BookingDashboard;
