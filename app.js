
// SmashZone Tournament - Express application
const crypto = require('crypto');
const express = require('express');
const bodyParser = require('body-parser');
const mymodule = require('./mymodule.js');
const { con, ready } = require('./db');

const app = express();

// Read form data submitted by the registration form
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());

// Stop text typed into the form from being run as HTML or script
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function(c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

// The players list holds emails and phone numbers, so it needs a password
function requireAdmin(req, res, next) {
    var expected = process.env.ADMIN_PASSWORD;
    if (!expected) {
        return res.status(503).send('Players list is disabled. Set the ADMIN_PASSWORD variable.');
    }
    var header = req.headers.authorization || '';
    var decoded = Buffer.from(header.split(' ')[1] || '', 'base64').toString();
    var given = decoded.slice(decoded.indexOf(':') + 1);
    var hash = function(v) { return crypto.createHash('sha256').update(v).digest(); };
    if (header.startsWith('Basic ') && crypto.timingSafeEqual(hash(given), hash(expected))) {
        return next();
    }
    res.set('WWW-Authenticate', 'Basic realm="SmashZone Admin", charset="UTF-8"');
    res.status(401).send('Password required.');
}

// Shown when the database cannot be reached or rejects a query
function serverError(res, err) {
    console.error('Database query failed:', err.message);
    res.status(500).send(page(`<div class="container"><div class="card">
        <h2>Something went wrong</h2>
        <p>Please try again in a moment.</p>
        <div class="links"><a href="/send">BACK</a></div>
    </div></div>`));
}

// Railway uses this to check that the website is up
app.get('/health', function(req, res) {
    res.send('ok');
});

// Open the registration page when the root URL is visited
app.get('/', function(req, res) {
    res.redirect('/send');
});

// Common website design
function page(content) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>SmashZone Badminton Tournament</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">

        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
                font-family: Arial, sans-serif;
            }

            body {
                background: #f2f5f9;
                color: #172638;
            }

            nav {
                background: #101e32;
                color: white;
                padding: 22px 8%;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }

            nav h2 {
                color: #e7f044;
                letter-spacing: 2px;
            }

            nav a {
                color: white;
                text-decoration: none;
                margin-left: 25px;
                font-size: 14px;
                font-weight: bold;
            }

            nav a:hover {
                color: #e7f044;
            }

            .hero {
                min-height: 350px;
                background:
                linear-gradient(rgba(8,22,39,0.75),
                rgba(8,22,39,0.75)),
                url('https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1600')
                center/cover;

                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                text-align: center;
                color: white;
                padding: 40px 20px;
            }

            .hero h1 {
                font-size: 45px;
                color: #e7f044;
                margin-bottom: 15px;
            }

            .hero p {
                font-size: 18px;
            }

            .container {
                max-width: 850px;
                margin: 45px auto;
                padding: 0 20px;
            }

            .card {
                background: white;
                padding: 35px;
                border-radius: 12px;
                box-shadow: 0 5px 25px rgba(0,0,0,0.08);
            }

            .card h2 {
                color: #142a43;
                margin-bottom: 12px;
            }

            .subtitle {
                color: #777;
                margin-bottom: 25px;
            }

            .form-group {
                margin-bottom: 20px;
            }

            label {
                display: block;
                margin-bottom: 8px;
                font-weight: bold;
            }

            input, select {
                width: 100%;
                padding: 13px;
                border: 1px solid #ddd;
                border-radius: 6px;
                font-size: 15px;
                background: white;
            }

            input:focus, select:focus {
                outline: none;
                border-color: #a8b52d;
            }

            button {
                width: 100%;
                padding: 15px;
                background: #172c45;
                color: #e7f044;
                border: none;
                border-radius: 6px;
                font-size: 16px;
                font-weight: bold;
                cursor: pointer;
            }

            button:hover {
                background: #263f5c;
            }

            .success {
                text-align: center;
                color: #25834c;
                margin-bottom: 25px;
            }

            .detail-row {
                display: flex;
                justify-content: space-between;
                gap: 15px;
                padding: 15px 0;
                border-bottom: 1px solid #eee;
            }

            .table-wrap {
                overflow-x: auto;
            }

            table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 20px;
                background: white;
            }

            th {
                background: #142a43;
                color: #e7f044;
                padding: 14px;
            }

            td {
                padding: 13px;
                text-align: center;
                border-bottom: 1px solid #eee;
            }

            tr:hover td {
                background: #f4f6e8;
            }

            .links {
                margin-top: 25px;
                text-align: center;
            }

            .links a {
                color: #263f5c;
                text-decoration: none;
                font-weight: bold;
                margin: 10px;
            }

            footer {
                background: #101e32;
                color: white;
                text-align: center;
                padding: 25px;
                margin-top: 60px;
            }

            footer h3 {
                color: #e7f044;
                margin-bottom: 10px;
            }

            @media(max-width:600px) {
                nav {
                    flex-direction: column;
                    gap: 15px;
                }

                nav a {
                    margin: 8px;
                }

                .hero h1 {
                    font-size: 30px;
                }

                .card {
                    padding: 22px;
                }
            }
        </style>
    </head>

    <body>

        <nav>
            <h2>SMASHZONE</h2>

            <div>
                <a href="/send">HOME</a>
                <a href="/send#register">REGISTER</a>
                <a href="/players">PLAYERS</a>
            </div>
        </nav>

        ${content}

        <footer>
            <h3>SMASHZONE BADMINTON</h3>
            <p>Play Hard. Smash Strong. Win Big.</p>
            <p>© 2026 SmashZone. All Rights Reserved.</p>
        </footer>

    </body>
    </html>
    `;
}

// GET - Registration form
app.get('/send', function(req, res) {

    var content = `
        <section class="hero">
            <h1>WELCOME TO SMASHZONE</h1>
            <p>Unleash Your Game. Own The Court.</p>
        </section>

        <div class="container" id="register">
            <div class="card">

                <h2>Player Registration</h2>

                <p class="subtitle">
                    Register for the SmashZone Badminton Tournament.
                    Maximum age limit: 25 years.
                </p>

                <form method="POST" action="/thank">

                    <div class="form-group">
                        <label>Player Name</label>
                        <input type="text" name="playername"
                        placeholder="Enter player name" required>
                    </div>

                    <div class="form-group">
                        <label>Age</label>
                        <input type="number" name="age"
                        min="1" max="25"
                        placeholder="Enter your age" required>
                    </div>

                    <div class="form-group">
                        <label>City</label>
                        <input type="text" name="city"
                        placeholder="Enter your city" required>
                    </div>

                    <div class="form-group">
                        <label>Email ID</label>
                        <input type="email" name="emailid"
                        placeholder="Enter your email" required>
                    </div>

                    <div class="form-group">
                        <label>Institution</label>
                        <input type="text" name="institution"
                        placeholder="Enter your institution name" required>
                    </div>

                    <div class="form-group">
                        <label>Phone Number</label>
                        <input type="tel" name="phoneno"
                        pattern="[0-9]{10}" maxlength="10"
                        placeholder="Enter 10-digit phone number" required>
                    </div>

                    <div class="form-group">
                        <label>Gender</label>
                        <select name="gender" required>
                            <option value="" disabled selected>
                                Select Gender
                            </option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <button type="submit">REGISTER NOW</button>

                </form>
            </div>
        </div>
    `;

    res.send(page(content));
});

// Text fields must be plain strings that fit the database columns
function tooLongOk(d) {
    var limits = { playername: 50, city: 50, emailid: 100, institution: 100, gender: 10 };
    return Object.keys(limits).every(function(key) {
        return typeof d[key] === 'string' && d[key].length <= limits[key];
    });
}

// POST - Insert player details
app.post('/thank', function(req, res) {

    var details = mymodule.playerDetails(
        req.body.playername,
        req.body.age,
        req.body.city,
        req.body.emailid,
        req.body.institution,
        req.body.phoneno,
        req.body.gender
    );

    var age = Number(details.age);

    if (!details.playername || !details.age ||
        !details.city || !details.emailid ||
        !details.institution || !details.phoneno ||
        !details.gender || !Number.isInteger(age) ||
        age < 1 || age > 25 ||
        !/^[0-9]{10}$/.test(details.phoneno) ||
        !tooLongOk(details)) {

        return res.status(400).send(
            page(`<div class="container">
                <div class="card">
                    <h2>Invalid Registration!</h2>
                    <p>Please enter all details correctly.
                    Age must be between 1 and 25 years,
                    and phone number must contain 10 digits.</p>
                    <div class="links"><a href="/send">TRY AGAIN</a></div>
                </div>
            </div>`)
        );
    }

    var sql = "INSERT INTO players " +
        "(playername, age, city, emailid, institution, phoneno, gender) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?)";

    con.query(sql,
        [
            details.playername,
            age,
            details.city,
            details.emailid,
            details.institution,
            details.phoneno,
            details.gender
        ],
        function(err, result) {

            if (err) return serverError(res, err);

            var content = `
                <div class="container">
                    <div class="card">

                        <h2 class="success">
                            Registration Successful!
                        </h2>

                        <p class="subtitle" style="text-align:center">
                            Welcome to SmashZone Badminton Tournament.
                        </p>

                        <h2>Player Details</h2>

                        <div class="detail-row">
                            <span>Player Name</span>
                            <strong>${escapeHtml(details.playername)}</strong>
                        </div>

                        <div class="detail-row">
                            <span>Age</span>
                            <strong>${age}</strong>
                        </div>

                        <div class="detail-row">
                            <span>City</span>
                            <strong>${escapeHtml(details.city)}</strong>
                        </div>

                        <div class="detail-row">
                            <span>Email ID</span>
                            <strong>${escapeHtml(details.emailid)}</strong>
                        </div>

                        <div class="detail-row">
                            <span>Institution</span>
                            <strong>${escapeHtml(details.institution)}</strong>
                        </div>

                        <div class="detail-row">
                            <span>Phone Number</span>
                            <strong>${escapeHtml(details.phoneno)}</strong>
                        </div>

                        <div class="detail-row">
                            <span>Gender</span>
                            <strong>${escapeHtml(details.gender)}</strong>
                        </div>

                        <div class="links">
                            <a href="/send">NEW REGISTRATION</a>
                            <a href="/players">VIEW PLAYERS</a>
                        </div>

                    </div>
                </div>
            `;

            res.send(page(content));
        }
    );
});

// GET - Display all players
app.get('/players', requireAdmin, function(req, res) {

    con.query("SELECT * FROM players", function(err, result) {

        if (err) return serverError(res, err);

        var output = `
            <div class="container">
                <div class="card">

                    <h2>Registered Players</h2>

                    <p class="subtitle">
                        SmashZone Badminton Tournament Records.
                    </p>

                    <div class="table-wrap">
                    <table>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Age</th>
                            <th>City</th>
                            <th>Email</th>
                            <th>Institution</th>
                            <th>Phone</th>
                            <th>Gender</th>
                        </tr>
        `;

        result.forEach(function(row) {
            output += `
                <tr>
                    <td>${row.playerid}</td>
                    <td>${escapeHtml(row.playername)}</td>
                    <td>${row.age}</td>
                    <td>${escapeHtml(row.city)}</td>
                    <td>${escapeHtml(row.emailid)}</td>
                    <td>${escapeHtml(row.institution)}</td>
                    <td>${escapeHtml(row.phoneno)}</td>
                    <td>${escapeHtml(row.gender)}</td>
                </tr>
            `;
        });

        output += `
                    </table>
                    </div>

                    <div class="links">
                        <a href="/send">REGISTER NEW PLAYER</a>
                    </div>

                </div>
            </div>
        `;

        res.send(page(output));
    });
});

// Railway chooses the port; 9000 is used on your own computer
const PORT = process.env.PORT || 9000;

// Start the website only after the database and players table are ready
ready.then(function() {
    app.listen(PORT, '0.0.0.0', function() {
        console.log('SmashZone Website running on port ' + PORT);
    });
}).catch(function(err) {
    console.error('Database initialization failed:', err.message || err.code);
    process.exit(1);
});
