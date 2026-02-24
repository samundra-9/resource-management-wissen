const db = require('../config/db');
const { isWeekend, toDateString, getTomorrowString } = require('../utils/dateHelpers');

/**
 * Validates a booking request based on the system rules.
 * @param {number} userId - The ID of the user booking
 * @param {string} bookingDate - The date to book (YYYY-MM-DD)
 * @returns {Promise<{valid: boolean, error?: string, user?: object, designated: boolean}>}
 */
const validateBooking = async (userId, bookingDate) => {
    const now = new Date();
    const currentDateStr = toDateString(now);
    const currentHour = now.getHours();

    // 1. Booking is not allowed on weekends
    if (isWeekend(bookingDate)) {
        return { valid: false, error: 'Booking on weekends is not allowed.' };
    }

    // 1.b Booking is not allowed on holidays
    const { rows: holidayRows } = await db.query('SELECT date FROM holidays WHERE date = $1', [bookingDate]);
    if (holidayRows.length > 0) {
        return { valid: false, error: 'Booking on holidays is not allowed.' };
    }

    // Past date check
    if (bookingDate < currentDateStr) {
        return { valid: false, error: 'Cannot book a seat in the past.' };
    }

    // Fetch user details
    const { rows: userRows } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
    if (userRows.length === 0) {
        return { valid: false, error: 'User not found.' };
    }
    const user = userRows[0];

    // Determine if the booking date is a designated day for the user
    // The policy states a 2-week rotation. For simplicity, we can use the week number.
    // Let's assume:
    // Week modulo 2 == 0 -> Batch 1 is designated
    // Week modulo 2 == 1 -> Batch 2 is designated
    // Or we can just use a simple mock function, but let's implement the week modulo approach.
    const getWeekNumber = (d) => {
        const date = new Date(d);
        date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
        const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
        return Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
    };

    const weekNumber = getWeekNumber(bookingDate);
    const designatedBatch = (weekNumber % 2 === 0) ? 1 : 2;
    const isDesignated = user.batch === designatedBatch;

    // 2. A user can book only one seat per day.
    const { rows: existingBookingRows } = await db.query(
        'SELECT id FROM bookings WHERE user_id = $1 AND date = $2 AND status = \'booked\'',
        [userId, bookingDate]
    );
    if (existingBookingRows.length > 0) {
        return { valid: false, error: 'User already has a booking for this day.' };
    }

    // 5. Check-in cutoff time is 10 AM.
    // If booking for today, it must be before 10 AM.
    if (bookingDate === currentDateStr && currentHour >= 10) {
        return { valid: false, error: 'Same-day booking is not allowed after 10 AM.' };
    }

    // Non-designated user rules
    if (!isDesignated) {
        // Can book only after 3 PM of previous day
        // If booking for tomorrow, it must be after 3 PM today
        if (bookingDate === getTomorrowString()) {
            if (currentHour < 15) {
                return { valid: false, error: "Non-designated users can only book tomorrow's seat after 3 PM today." };
            }
        } else if (bookingDate > getTomorrowString()) {
            // they can't book further in advance than tomorrow after 3pm.
            return { valid: false, error: 'Non-designated users cannot book seats more than 1 day in advance.' };
        }
    }

    return { valid: true, user, designated: isDesignated };
};

module.exports = {
    validateBooking
};
