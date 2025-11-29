// db.js
const { Pool } = require("pg");

const pool = new Pool({
    user: "postgres",
    host: "localhost",
    database: "nekportal_db",
    password: "shoaib12345",
    port: 5433,
});

module.exports = pool;


// const {Client} = require("pg");

// const client = new Client({
//     user: "postgres",
//     host: "localhost",
//     database: "nekportal_db",
//     password: "shoaib12345",
//     port: 5433,
// });     

// client.connect();

// client.query(`Select * from users`, (err, res) => {
//     if (err) {
//         console.error("Error executing query", err.stack);
//     } else {
//         console.log("Query result:", res.rows);
//     }
//     client.end();
// });




