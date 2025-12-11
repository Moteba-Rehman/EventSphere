/**
 * Connection Test Script
 * 
 * Tests basic connectivity to the application and verifies
 * the authentication endpoints are accessible.
 * 
 * Run this first to ensure your configuration is correct.
 */

const axios = require('axios');
const https = require('https');

const BASE_URL = process.env.BASE_URL || 'https://localhost:3000';

const axiosInstance = axios.create({
    httpsAgent: new https.Agent({
        rejectUnauthorized: false
    }),
    timeout: 5000,
});

async function testConnection() {
    console.log('Testing connection to:', BASE_URL);
    console.log('');

    try {
        // Test 1: Basic connectivity
        console.log('1. Testing basic connectivity...');
        const healthCheck = await axiosInstance.get(`${BASE_URL}`, {
            validateStatus: () => true,
        });
        console.log(`   Status: ${healthCheck.status}`);
        console.log(`   ✅ Application is accessible`);
        console.log('');

        // Test 2: Check NextAuth endpoint
        console.log('2. Testing NextAuth endpoint...');
        const authCheck = await axiosInstance.get(`${BASE_URL}/api/auth/providers`, {
            validateStatus: () => true,
        });
        if (authCheck.status === 200) {
            console.log(`   ✅ NextAuth endpoint is accessible`);
            console.log(`   Providers:`, Object.keys(authCheck.data || {}));
        } else {
            console.log(`   ⚠️  Status: ${authCheck.status}`);
            console.log(`   Check if NextAuth is properly configured`);
        }
        console.log('');

        // Test 3: Check registration endpoint
        console.log('3. Testing registration endpoint...');
        const regCheck = await axiosInstance.post(
            `${BASE_URL}/api/auth/register`,
            {
                email: 'test@test.com',
                username: 'testuser',
                password: 'Test123!@#',
            },
            {
                validateStatus: () => true,
            }
        );
        console.log(`   Status: ${regCheck.status}`);
        if (regCheck.status === 429) {
            console.log(`   ✅ Registration endpoint exists (rate limited)`);
        } else if (regCheck.status === 400 || regCheck.status === 409) {
            console.log(`   ✅ Registration endpoint exists`);
        } else {
            console.log(`   ⚠️  Unexpected status, endpoint may need configuration`);
        }
        console.log('');

        console.log('='.repeat(70));
        console.log('Connection test completed!');
        console.log('');
        console.log('If all tests passed, you can now run the attack scripts:');
        console.log('  - npm run test:brute-force');
        console.log('  - npm run test:enumeration');
        console.log('');

    } catch (error) {
        console.error('❌ Connection test failed:', error.message);
        console.log('');
        console.log('Troubleshooting:');
        console.log('  1. Ensure your application is running');
        console.log(`  2. Verify BASE_URL is correct: ${BASE_URL}`);
        console.log('  3. Check SSL certificate configuration');
        console.log('  4. Ensure firewall/antivirus is not blocking connections');
        process.exit(1);
    }
}

if (require.main === module) {
    testConnection();
}

module.exports = { testConnection };

