const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';
let token = '';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function registerAndLogin() {
    try {
        // Register
        const email = `test${Date.now()}@example.com`;
        await axios.post(`${BASE_URL}/auth/register`, {
            email,
            password: 'password123',
            role: 'user',
            plan: 'free'
        });
        console.log('Registered user:', email);

        // Login
        const res = await axios.post(`${BASE_URL}/auth/login`, {
            email,
            password: 'password123'
        });
        token = res.data.token;
        console.log('Logged in, token received.');
    } catch (err) {
        console.error('Auth Error:', err.response ? err.response.data : err.message);
    }
}

async function testEndpoint(name, url, limit, count) {
    console.log(`\nTesting ${name} (Limit: ${limit})...`);
    let success = 0;
    let blocked = 0;

    for (let i = 0; i < count; i++) {
        try {
            await axios.get(url, {
                headers: { Authorization: `Bearer ${token}` }
            });
            success++;
            process.stdout.write('.');
        } catch (err) {
            if (err.response && err.response.status === 429) {
                blocked++;
                process.stdout.write('x');
            } else {
                console.error('Error:', err.message);
            }
        }
    }
    console.log(`\n${name} Results: Success: ${success}, Blocked: ${blocked}`);
}

async function run() {
    await registerAndLogin();
    if (!token) return;

    // Test Endpoint Limit (/reports - 20 req/min)
    // We send 25 requests, expect 20 success, 5 blocked
    await testEndpoint('Reports Endpoint', (`${BASE_URL}/reports`), 20, 25);

    // Test User Limit (Free - 100 req/min)
    // We send 110 requests to dashboard
    await testEndpoint('User Dashboard', (`${BASE_URL}/dashboard`), 100, 110);
}

run();
