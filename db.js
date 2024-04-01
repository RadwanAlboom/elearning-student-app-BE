const mysql = require('mysql2');

const databaseConfigs = {
    host: 'student-app-db.c5c8q0syk3al.eu-central-1.rds.amazonaws.com',
    port: '3306',
    user: 'admin',
    password: 'Aboalrood123',
    database: 'app_student_db'
}

// create pool
const pool = mysql.createPool(databaseConfigs);
// now get a Promise wrapped instance of that pool
const db = pool.promise();

module.exports = {db, databaseConfigs};
