const cron = require('node-cron');
const { db } = require("../db");

// Schedule the cron job to run at midnight every day to delete all requests with created_date exceeds one week (i.e., older than 7 days)
cron.schedule('0 0 * * *', async () => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const formattedDate = oneWeekAgo.toISOString().slice(0, 19).replace('T', ' ');
    const sqlQuery = 'DELETE FROM userrequests WHERE created_date < ?';
    await db.query(sqlQuery, [formattedDate]);
});

// Schedule the cron job to run at midnight every day to delete all requests with created_date exceeds one week (i.e., older than 7 days)
cron.schedule('0 1 * * *', async () => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const formattedDate = oneWeekAgo.toISOString().slice(0, 19).replace('T', ' ');
    const sqlQuery = 'DELETE FROM usernotifications WHERE date < ?';
    await db.query(sqlQuery, [formattedDate]);
});
