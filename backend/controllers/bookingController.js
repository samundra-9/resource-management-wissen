const db = require('../config/db');
const { validateBooking } = require('../services/policyEngine');
const { allocateSeat } = require('../services/seatAllocation');
const { toDateString } = require('../utils/dateHelpers');

/**
 * POST /book
 * Input: { user_id, date }
 */
const bookSeat = async (req, res) => {
    try {
        const { user_id, date } = req.body;
        if (!user_id || !date) {
            return res.status(400).json({ error: 'user_id and date are required' });
        }

        // 1. Validate policy
        const policyCheck = await validateBooking(user_id, date);
        if (!policyCheck.valid) {
            return res.status(400).json({ error: policyCheck.error });
        }

        // 2. Allocate seat transactionally
        const allocation = await allocateSeat(user_id, date, policyCheck.designated);

        if (!allocation.success) {
            return res.status(409).json({ error: allocation.error });
        }

        return res.status(201).json({
            message: 'Seat booked successfully',
            booking_id: allocation.bookingId,
            seat_id: allocation.seatId,
            date
        });

    } catch (error) {
        console.error('Error in bookSeat:', error);
        res.status(500).json({ error: 'Internal server error during booking' });
    }
};

/**
 * POST /release
 * Input: { booking_id }
 */
const releaseSeat = async (req, res) => {
    try {
        const { booking_id } = req.body;
        if (!booking_id) {
            return res.status(400).json({ error: 'booking_id is required' });
        }

        const client = await db.getClient();
        try {
            await client.query('BEGIN');

            const { rows } = await client.query(
                'UPDATE bookings SET status = $1 WHERE id = $2 RETURNING user_id, seat_id, date',
                ['released', booking_id]
            );

            if (rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Booking not found' });
            }

            const { user_id, seat_id, date } = rows[0];

            await client.query(`
                INSERT INTO audit_logs (user_id, action, details)
                VALUES ($1, 'BOOKING_RELEASED', $2)
            `, [user_id, { bookingId: booking_id, seatId: seat_id, date }]);

            await client.query('COMMIT');

            return res.status(200).json({ message: 'Seat released successfully' });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Error in releaseSeat:', error);
        res.status(500).json({ error: 'Internal server error during seat release' });
    }
};

/**
 * POST /check-in
 * Input: { booking_id }
 */
const checkIn = async (req, res) => {
    try {
        const { booking_id } = req.body;
        if (!booking_id) {
            return res.status(400).json({ error: 'booking_id is required' });
        }

        const now = new Date();
        const currentHour = now.getHours();

        // Let's assume you can check-in anytime before/on the day, but realistically
        // it should just mark checked_in = true if it's the current date and before/at 10 AM.
        // For simplicity, we just set the flag.

        const client = await db.getClient();
        try {
            await client.query('BEGIN');

            // Optionally, enforce 10 AM rule here too:
            // if (currentHour >= 10 && toDateString(now) === booking.date) return error

            const { rows } = await client.query(
                "UPDATE bookings SET checked_in = true WHERE id = $1 AND status = 'booked' RETURNING user_id, seat_id, date",
                [booking_id]
            );

            if (rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Active booking not found' });
            }

            const { user_id, seat_id, date } = rows[0];

            await client.query(`
                INSERT INTO audit_logs (user_id, action, details)
                VALUES ($1, 'CHECK_IN', $2)
            `, [user_id, { bookingId: booking_id, seatId: seat_id, date }]);

            await client.query('COMMIT');

            return res.status(200).json({ message: 'Checked in successfully' });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Error in checkIn:', error);
        res.status(500).json({ error: 'Internal server error during check-in' });
    }
};

/**
 * GET /availability?date=YYYY-MM-DD
 */
const getAvailability = async (req, res) => {
    try {
        const { date } = req.query;
        if (!date) {
            return res.status(400).json({ error: 'date query parameter is required' });
        }

        const { rows } = await db.query(`
            SELECT 
                type, 
                COUNT(*) as total_seats,
                COUNT(*) - (
                    SELECT COUNT(*) FROM bookings 
                    WHERE bookings.seat_id IN (SELECT id FROM seats s2 WHERE s2.type = seats.type)
                    AND date = $1 AND status = 'booked'
                ) as available_seats
            FROM seats
            GROUP BY type
        `, [date]);

        const availability = { date };
        rows.forEach(r => {
            availability[r.type] = parseInt(r.available_seats, 10);
            availability[`total_${r.type}`] = parseInt(r.total_seats, 10);
        });

        res.status(200).json(availability);
    } catch (error) {
        console.error('Error in getAvailability:', error);
        res.status(500).json({ error: 'Internal server error fetching availability' });
    }
};

/**
 * GET /my-bookings?user_id=1
 */
const getMyBookings = async (req, res) => {
    try {
        const { user_id } = req.query;
        if (!user_id) {
            return res.status(400).json({ error: 'user_id query parameter is required' });
        }

        const { rows } = await db.query(`
            SELECT b.id, b.date, b.status, b.checked_in, s.type as seat_type
            FROM bookings b
            JOIN seats s ON b.seat_id = s.id
            WHERE b.user_id = $1
            ORDER BY b.date DESC
                `, [user_id]);

        res.status(200).json(rows);
    } catch (error) {
        console.error('Error in getMyBookings:', error);
        res.status(500).json({ error: 'Internal server error fetching bookings' });
    }
};

module.exports = {
    bookSeat,
    releaseSeat,
    checkIn,
    getAvailability,
    getMyBookings
};
