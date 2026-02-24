const db = require('../config/db');

/**
 * Attempts to allocate a seat for a user on a given date.
 * Uses a transaction to prevent race conditions.
 * @param {number} userId 
 * @param {string} date 
 * @param {boolean} isDesignated 
 * @returns {Promise<{success: boolean, bookingId?: number, seatId?: number, error?: string}>}
 */
const allocateSeat = async (userId, date, isDesignated) => {
    const client = await db.getClient();

    try {
        await client.query('BEGIN');

        let seatId = null;

        if (isDesignated) {
            // Designated users: try reserved first
            const reservedRes = await client.query(`
                SELECT id FROM seats 
                WHERE type = 'reserved' 
                AND id NOT IN (
                    SELECT seat_id FROM bookings WHERE date = $1 AND status = 'booked'
                )
                LIMIT 1 FOR UPDATE SKIP LOCKED
            `, [date]);

            if (reservedRes.rows.length > 0) {
                seatId = reservedRes.rows[0].id;
            }
        }

        // If no seat found yet (either not designated, or reserved was full)
        if (!seatId) {
            const flexibleRes = await client.query(`
                SELECT id FROM seats 
                WHERE type = 'flexible' 
                AND id NOT IN (
                    SELECT seat_id FROM bookings WHERE date = $1 AND status = 'booked'
                )
                LIMIT 1 FOR UPDATE SKIP LOCKED
            `, [date]);

            if (flexibleRes.rows.length > 0) {
                seatId = flexibleRes.rows[0].id;
            }
        }

        if (!seatId) {
            await client.query('ROLLBACK');
            return { success: false, error: 'No seats available for this date.' };
        }

        // Create the booking record
        const insertRes = await client.query(`
            INSERT INTO bookings (user_id, seat_id, date, status)
            VALUES ($1, $2, $3, 'booked')
            RETURNING id
        `, [userId, seatId, date]);

        const bookingId = insertRes.rows[0].id;

        // Audit log
        await client.query(`
            INSERT INTO audit_logs (user_id, action, details)
            VALUES ($1, 'BOOKING_CREATED', $2)
        `, [userId, { bookingId, seatId, date }]);

        await client.query('COMMIT');

        return { success: true, bookingId, seatId };

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error in allocateSeat:', error);
        // Handle unique constraint violations
        if (error.code === '23505') {
            return { success: false, error: 'User already booked or seat conflict occurred.' };
        }
        return { success: false, error: 'Internal database error during seat allocation.' };
    } finally {
        client.release();
    }
};

module.exports = {
    allocateSeat
};
