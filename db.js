const mysql = require('mysql2');

const databaseConfigs = {
    host: 'localhost',
    port: '3307',
    user: 'root',
    password: null,
    database: 'app_student_db'
}

// create the pool
const pool = mysql.createPool(databaseConfigs);
// now get a Promise wrapped instance of that pool
const db = pool.promise();

module.exports = {db, databaseConfigs};
