const cron = require('node-cron');
const db = require('../config/db');
const { toDateString } = require('../utils/dateHelpers');

// 1. Daily job at 10 AM: Mark all un-checked bookings for TODAY as no-show
// Cron expression: "0 10 * * *" (At 10:00 every day)
cron.schedule('0 10 * * *', async () => {
    console.log('Running 10 AM Cron Job: Marking no-shows...');
    const now = new Date();
    const today = toDateString(now);

    try {
        const client = await db.getClient();
        try {
            await client.query('BEGIN');

            const { rows } = await client.query(`
                UPDATE bookings 
                SET status = 'no-show' 
                WHERE date = $1 
                AND status = 'booked' 
                AND checked_in = false
                RETURNING id, user_id, seat_id, date
            `, [today]);
            console.log(`Marked ${rows.length} bookings as no-show.`);

            // Audit log for each no-show
            for (const row of rows) {
                await client.query(`
                    INSERT INTO audit_logs(user_id, action, details)
                    VALUES($1, 'NO_SHOW', $2)
                    `, [row.user_id, { bookingId: row.id, seatId: row.seat_id, date: row.date }]);
            }

            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Error in 10 AM no-show cron job:', error);
    }
});

// 2. Daily job at midnight: Clean old data (example: delete bookings and logs older than 90 days)
// Cron expression: "0 0 * * *" (At 00:00 every day)
cron.schedule('0 0 * * *', async () => {
    console.log('Running Midnight Cron Job: Cleaning old data...');
    try {
        // As an example, we might not want to delete but rather archive.
        // For this requirement ("Clean old data"), we'll delete audit_logs older than 90 days.
        const result = await db.query(`
            DELETE FROM audit_logs 
            WHERE timestamp < NOW() - INTERVAL '90 days'
        `);
        console.log(`Cleaned ${result.rowCount || 0} old audit logs.`);
    } catch (error) {
        console.error('Error in midnight cleanup cron job:', error);
    }
});

module.exports = {
    // exported just in case manual triggering is needed
};
