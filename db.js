const mysql = require('mysql2');

// create pool
const pool = mysql.createPool(databaseConfigs);
// now get a Promise wrapped instance of that pool
const db = pool.promise();

module.exports = {db, databaseConfigs};
