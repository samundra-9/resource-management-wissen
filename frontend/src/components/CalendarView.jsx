import React from 'react';
import { format, addDays } from 'date-fns';

const CalendarView = ({ selectedDate, setSelectedDate }) => {
    // Generate next 14 days
    const today = new Date();
    const dates = Array.from({ length: 14 }).map((_, i) => addDays(today, i));

    // Determine if a date is weekend
    const isWeekend = (date) => {
        const day = date.getDay();
        return day === 0 || day === 6;
    };

    const handleSelect = (e) => {
        setSelectedDate(e.target.value);
    };

    return (
        <div className="card" style={{ marginBottom: '2rem' }}>
            <h3 className="card-title">Select Date</h3>
            <select
                value={selectedDate}
                onChange={handleSelect}
                style={{ padding: '0.75rem', fontSize: '1rem', cursor: 'pointer' }}
            >
                {dates.map(date => {
                    const dateString = format(date, 'yyyy-MM-dd');
                    const displayStr = format(date, 'EEE, MMM do, yyyy');
                    const disabled = isWeekend(date);

                    return (
                        <option key={dateString} value={dateString} disabled={disabled}>
                            {displayStr} {disabled ? '(Weekend)' : ''}
                        </option>
                    );
                })}
            </select>
        </div>
    );
};

export default CalendarView;
