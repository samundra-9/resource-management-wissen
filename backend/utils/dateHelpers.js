// Helper functions for date and time calculations

/**
 * Checks if a given date string (YYYY-MM-DD) is a weekend.
 * @param {string} dateString 
 * @returns {boolean}
 */
const isWeekend = (dateString) => {
    const date = new Date(dateString);
    const day = date.getDay(); // 0 is Sunday, 6 is Saturday
    return day === 0 || day === 6;
};

/**
 * Normalizes a JS Date object to a YYYY-MM-DD string
 * @param {Date} dateObj 
 * @returns {string}
 */
const toDateString = (dateObj) => {
    return dateObj.toISOString().split('T')[0];
};

/**
 * Gets tomorrow's date as YYYY-MM-DD string
 * @returns {string}
 */
const getTomorrowString = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toDateString(tomorrow);
};

module.exports = {
    isWeekend,
    toDateString,
    getTomorrowString
};
