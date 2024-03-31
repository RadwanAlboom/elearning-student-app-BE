const mysql = require('mysql2');

const databaseConfigs = {
    host: 'sql8.freesqldatabase.com',
    port: '3306',
    user: 'sql8695381',
    password: 'cnRE99aXJc',
    database: 'sql8695381'
}

// create pool
const pool = mysql.createPool(databaseConfigs);
// now get a Promise wrapped instance of that pool
const db = pool.promise();

module.exports = {db, databaseConfigs};
