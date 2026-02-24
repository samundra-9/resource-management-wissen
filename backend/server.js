const express = require('express');
const cors = require('cors');
require('dotenv').config();

const routes = require('./routes');
// Initialize cron jobs
require('./cron/jobs');

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json()); // JSON parsing

// Healthcheck
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'Seat Booking API is running.' });
});

// API Routes
app.use('/api', routes);

// Global Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
