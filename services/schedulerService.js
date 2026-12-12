const cron = require('node-cron');
const User = require('../models/User'); // keep other imports if needed, but let's check
const { sendMeetingReminder } = require('./emailService');

const initScheduler = () => {
    // Scheduled 10-minute reminders are currently disabled in favor of immediate notifications upon scheduling.
    /*
    cron.schedule('* * * * *', async () => {
        ...
    });
    */
    console.log('[Scheduler] Meeting reminder service is currently ACTIVE for future development, but redundant cron jobs are disabled.');
};

module.exports = { initScheduler };
