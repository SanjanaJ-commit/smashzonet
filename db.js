require('dotenv').config({ quiet: true });

const mysql = require('mysql2');

// Railway supplies the MYSQL* variables; DB_* are used on your own computer.
const env = process.env;
const settings = {
    host: env.MYSQLHOST || env.DB_HOST,
    port: Number(env.MYSQLPORT || env.DB_PORT || 3306),
    user: env.MYSQLUSER || env.DB_USER,
    password: env.MYSQLPASSWORD || env.DB_PASSWORD,
    database: env.MYSQLDATABASE || env.DB_NAME,
    allowPublicKeyRetrieval: true
};

const missing = ['host', 'user', 'password', 'database'].filter(k => !settings[k]);
if (missing.length) {
    throw new Error(
        'Missing database settings: ' + missing.join(', ') +
        '. On Railway set the MYSQL* variables; locally set DB_* in .env.'
    );
}

// A pool reconnects by itself if the database drops an idle connection.
const con = mysql.createPool({ ...settings, connectionLimit: 5 });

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

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// The database must already exist (Railway creates it for you).
// Retries because the database may still be starting.
async function prepare() {
    for (let attempt = 1; ; attempt++) {
        try {
            await con.promise().query(createTableSQL);
            console.log('Connected to MySQL. Players table is ready.');
            return;
        } catch (err) {
            if (attempt === 10) throw err;
            console.error(`Database not ready (attempt ${attempt}): ${err.message || err.code}`);
            await wait(3000);
        }
    }
}

module.exports = { con, ready: prepare() };
