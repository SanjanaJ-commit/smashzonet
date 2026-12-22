require('dotenv').config();

const mysql = require('mysql2');

// Read database name from .env
const dbName = process.env.DB_NAME;

// Check that the required environment variables are present
if (
    !process.env.DB_HOST ||
    !process.env.DB_USER ||
    !process.env.DB_PASSWORD ||
    !dbName
) {
    throw new Error(
        'Missing database settings. Check DB_HOST, DB_USER, DB_PASSWORD and DB_NAME in your .env file.'
    );
}

// Create a connection without selecting a database first.
// This allows the code to create the database if it does not exist.
const con = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

// This promise completes only after the database and players table are ready.
const ready = new Promise((resolve, reject) => {
    con.connect(function (err) {
        if (err) {
            console.error('MySQL Connection Failed:', err.message);
            return reject(err);
        }

        console.log('Connected to MySQL!');

        // Create the database if it does not already exist.
        const createDatabaseSQL =
            `CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(dbName)}`;

        con.query(createDatabaseSQL, function (err) {
            if (err) {
                console.error('Database creation failed:', err.message);
                return reject(err);
            }

            console.log('Database Created/Already Exists!');

            // Select the database for this connection.
            con.query(`USE ${mysql.escapeId(dbName)}`, function (err) {
                if (err) {
                    console.error('Database selection failed:', err.message);
                    return reject(err);
                }

                console.log('Database Selected Successfully!');

                // Create the players table if it does not already exist.
                const createTableSQL = `
                    CREATE TABLE IF NOT EXISTS players (
                        playerid INT AUTO_INCREMENT PRIMARY KEY,
                        playername VARCHAR(50) NOT NULL,
                        age INT NOT NULL,
                        city VARCHAR(50) NOT NULL,
                        emailid VARCHAR(100) NOT NULL,
                        institution VARCHAR(100) NOT NULL,
                        phoneno VARCHAR(15) NOT NULL,
                        gender VARCHAR(10) NOT NULL
                    )
                `;

                con.query(createTableSQL, function (err) {
                    if (err) {
                        console.error('Players table creation failed:', err.message);
                        return reject(err);
                    }

                    console.log('Players Table Created/Already Exists!');
                    resolve();
                });
            });
        });
    });
});

// Export the connection and initialization promise.
// In server.js, wait for ready before starting the Express server.
module.exports = { con, ready };
