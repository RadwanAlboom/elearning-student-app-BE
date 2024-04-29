const mysql = require('mysql2');

const databaseConfigs = {
    host: 'mysql-app-student-db-radwanalboom-bcf8.j.aivencloud.com',
    port: '13730',
    user: 'avnadmin',
    password: 'AVNS_0aUHcx397tA4H9D2hhV',
    database: 'defaultdb'
}

// create pool
const pool = mysql.createPool(databaseConfigs);
// now get a Promise wrapped instance of that pool
const db = pool.promise();

module.exports = {db, databaseConfigs};
