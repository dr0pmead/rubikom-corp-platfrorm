/* eslint-disable @typescript-eslint/no-require-imports */
const https = require('https');

const data = JSON.stringify({
    Login: "dropmead",
    Email: "nk.osinsky@icloud.com",
    Phone: "77788764039",
    Password: "kjubxtcrbq",
    FirstName: "Никита",
    LastName: "Осинский",
    UserType: 0, // System
    TenantId: null
});

const options = {
    hostname: 'localhost',
    port: 443,
    path: '/api/auth/api/v1/auth/admin/users/create',
    method: 'POST',
    rejectUnauthorized: false, // For localhost self-signed
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
    }
};

const req = https.request(options, (res) => {
    console.log(`Status: ${res.statusCode}`);
    res.on('data', (d) => {
        process.stdout.write(d);
    });
});

req.on('error', (e) => {
    console.error(`Error: ${e.message}`);
});

req.write(data);
req.end();
