/**
 * USERNAME ENUMERATION ATTACK SCRIPT
 * 
 * This script tests if the application allows username/email enumeration attacks.
 * Enumeration attacks allow attackers to determine which usernames/emails exist in the system.
 * 
 * WARNING: This script is for authorized security testing only!
 * 
 * Attack Scenario:
 * - Tests registration endpoint to see if it reveals existing usernames/emails
 * - Tests login endpoint to see if error messages differ for existing vs non-existing users
 * - Measures timing differences that might reveal user existence
 * - Tests if generic error messages are properly implemented
 */

const axios = require('axios');
const https = require('https');

// Configuration
const BASE_URL = process.env.BASE_URL || 'https://localhost:3000';
const TEST_USERS = process.env.TEST_USERS ? process.env.TEST_USERS.split(',') : [
    'Jennings.Waters22@gmail.com',
    'libaharoon123@gmail.com',
    'test@example.com',
    'nonexistent@example.com',
    'administrator@example.com',
];
const DELAY_MS = process.env.DELAY_MS ? parseInt(process.env.DELAY_MS) : 500; // Delay between requests

// Create axios instance that ignores SSL certificate errors (for localhost testing)
const axiosInstance = axios.create({
    httpsAgent: new https.Agent({
        rejectUnauthorized: false // Only for localhost testing!
    }),
    timeout: 10000,
});

/**
 * Test registration endpoint for username enumeration
 */
async function testRegistrationEnumeration(email, username) {
    try {
        const startTime = Date.now();
        
        const response = await axiosInstance.post(
            `${BASE_URL}/api/auth/register`,
            {
                email: email,
                username: username || email.split('@')[0],
                password: 'TestPassword123!@#', // Valid password format
            },
            {
                validateStatus: (status) => status < 500,
            }
        );

        const responseTime = Date.now() - startTime;

        return {
            email: email,
            username: username || email.split('@')[0],
            status: response.status,
            responseTime: responseTime,
            message: response.data?.message || '',
            success: response.data?.success,
            exists: response.status === 409, // 409 Conflict typically means user exists
        };
    } catch (error) {
        return {
            email: email,
            username: username || email.split('@')[0],
            error: error.message,
            status: error.response?.status || 0,
            responseTime: Date.now(),
        };
    }
}

/**
 * Test login endpoint for username enumeration
 */
async function testLoginEnumeration(email, password = 'WrongPassword123!') {
    try {
        const startTime = Date.now();
        
        // NextAuth v4 credentials endpoint - uses form-urlencoded
        const params = new URLSearchParams();
        params.append('email', email);
        params.append('password', password);
        params.append('redirect', 'false');
        params.append('callbackUrl', BASE_URL);
        params.append('json', 'true');
        params.append('csrfToken', ''); // CSRF token (empty for testing, may need to fetch from page)

        const response = await axiosInstance.post(
            `${BASE_URL}/api/auth/callback/credentials`,
            params.toString(),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                validateStatus: (status) => status < 500,
                maxRedirects: 0, // Don't follow redirects
            }
        );

        const responseTime = Date.now() - startTime;

        // Analyze response for enumeration clues
        const errorMessage = response.data?.error || response.data?.message || '';
        
        return {
            email: email,
            status: response.status,
            responseTime: responseTime,
            errorMessage: errorMessage,
            success: response.status === 200,
            // Potential enumeration indicators
            possibleUserExists: responseTime > 100, // Slower if user exists (password hash check)
            genericError: errorMessage.toLowerCase().includes('invalid') || 
                         errorMessage.toLowerCase().includes('credentials') ||
                         errorMessage.toLowerCase().includes('incorrect'),
        };
    } catch (error) {
        return {
            email: email,
            error: error.message,
            status: error.response?.status || 0,
            responseTime: Date.now(),
        };
    }
}

/**
 * Sleep function
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Analyze timing differences
 */
function analyzeTimingDifferences(results) {
    const responseTimes = results.map(r => r.responseTime).filter(t => t > 0);
    if (responseTimes.length < 2) return null;

    const avgTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
    const minTime = Math.min(...responseTimes);
    const maxTime = Math.max(...responseTimes);
    const variance = responseTimes.reduce((sum, t) => sum + Math.pow(t - avgTime, 2), 0) / responseTimes.length;
    const stdDev = Math.sqrt(variance);

    return {
        average: avgTime,
        min: minTime,
        max: maxTime,
        variance: variance,
        stdDev: stdDev,
        significantDifference: (maxTime - minTime) > 50, // >50ms difference is suspicious
    };
}

/**
 * Main enumeration attack function
 */
async function runEnumerationAttack() {
    console.log('='.repeat(70));
    console.log('USERNAME ENUMERATION ATTACK TEST');
    console.log('='.repeat(70));
    console.log(`Base URL: ${BASE_URL}`);
    console.log(`Test Users: ${TEST_USERS.length}`);
    console.log('='.repeat(70));
    console.log('');

    const results = {
        registrationTests: [],
        loginTests: [],
        vulnerabilities: [],
    };

    // Test 1: Registration Endpoint Enumeration
    console.log('TEST 1: Registration Endpoint Enumeration');
    console.log('-'.repeat(70));
    
    for (const email of TEST_USERS) {
        console.log(`Testing: ${email}`);
        const result = await testRegistrationEnumeration(email);
        results.registrationTests.push(result);

        if (result.exists) {
            console.log(`  ⚠️  User EXISTS (409 Conflict)`);
            console.log(`  Message: ${result.message}`);
            results.vulnerabilities.push({
                type: 'Registration Enumeration',
                email: email,
                severity: 'HIGH',
                description: 'Registration endpoint reveals existing users via 409 status',
            });
        } else if (result.status === 201) {
            console.log(`  ✅ User does NOT exist (201 Created)`);
        } else {
            console.log(`  Status: ${result.status}`);
            console.log(`  Message: ${result.message}`);
        }
        console.log(`  Response Time: ${result.responseTime}ms`);
        console.log('');

        await sleep(DELAY_MS);
    }

    // Test 2: Login Endpoint Enumeration
    console.log('');
    console.log('TEST 2: Login Endpoint Enumeration');
    console.log('-'.repeat(70));
    
    for (const email of TEST_USERS) {
        console.log(`Testing: ${email}`);
        const result = await testLoginEnumeration(email);
        results.loginTests.push(result);

        console.log(`  Status: ${result.status}`);
        console.log(`  Response Time: ${result.responseTime}ms`);
        console.log(`  Error Message: "${result.errorMessage}"`);
        
        if (!result.genericError && result.errorMessage) {
            console.log(`  ⚠️  Non-generic error message may allow enumeration`);
            results.vulnerabilities.push({
                type: 'Login Enumeration (Error Message)',
                email: email,
                severity: 'MEDIUM',
                description: 'Error message may reveal user existence',
            });
        }

        if (result.possibleUserExists && result.responseTime > 150) {
            console.log(`  ⚠️  Slow response (${result.responseTime}ms) may indicate user exists`);
            results.vulnerabilities.push({
                type: 'Login Enumeration (Timing)',
                email: email,
                severity: 'LOW',
                description: `Timing difference (${result.responseTime}ms) may indicate user existence`,
            });
        }
        console.log('');

        await sleep(DELAY_MS);
    }

    // Timing Analysis
    console.log('');
    console.log('TIMING ANALYSIS');
    console.log('-'.repeat(70));
    
    const loginTiming = analyzeTimingDifferences(results.loginTests);
    if (loginTiming) {
        console.log(`Average Response Time: ${loginTiming.average.toFixed(2)}ms`);
        console.log(`Min: ${loginTiming.min}ms, Max: ${loginTiming.max}ms`);
        console.log(`Standard Deviation: ${loginTiming.stdDev.toFixed(2)}ms`);
        
        if (loginTiming.significantDifference) {
            console.log(`  ⚠️  SIGNIFICANT TIMING DIFFERENCES DETECTED!`);
            console.log(`  → This may allow user enumeration via timing attacks`);
            results.vulnerabilities.push({
                type: 'Timing Attack',
                severity: 'MEDIUM',
                description: `Response time variance of ${(loginTiming.max - loginTiming.min).toFixed(2)}ms may allow enumeration`,
            });
        } else {
            console.log(`  ✅ Timing differences are minimal`);
        }
    }

    // Determine attack result
    const attackSucceeded = results.vulnerabilities.length > 0; // If vulnerabilities found
    const attackFailed = results.vulnerabilities.length === 0; // If no vulnerabilities found

    // Summary
    console.log('');
    console.log('='.repeat(70));
    console.log('ATTACK SUMMARY');
    console.log('='.repeat(70));
    console.log(`Total Tests: ${results.registrationTests.length + results.loginTests.length}`);
    console.log(`Vulnerabilities Found: ${results.vulnerabilities.length}`);
    console.log('='.repeat(70));

    // ATTACK VERDICT - Clear statement
    console.log('');
    console.log('='.repeat(70));
    console.log('ATTACK VERDICT');
    console.log('='.repeat(70));
    if (attackSucceeded) {
        console.log('🔴 ATTACK SUCCEEDED');
        console.log('');
        console.log('The username enumeration attack successfully identified vulnerabilities.');
        console.log('The application allows attackers to determine which usernames/emails exist.');
        console.log('');
        console.log('This means:');
        console.log('  ❌ Enumeration protection is NOT working correctly');
        console.log('  ❌ Security vulnerabilities were found');
        console.log('  ❌ Attackers can identify valid user accounts');
    } else {
        console.log('🟢 ATTACK FAILED');
        console.log('');
        console.log('The username enumeration attack was unsuccessful.');
        console.log('The application properly prevents username/email enumeration.');
        console.log('');
        console.log('This means:');
        console.log('  ✅ Generic error messages are working');
        console.log('  ✅ Response times are normalized');
        console.log('  ✅ Enumeration protection is effective');
        console.log('  ✅ Security measures are functioning correctly');
    }
    console.log('='.repeat(70));

    if (results.vulnerabilities.length > 0) {
        console.log('');
        console.log('VULNERABILITIES DETECTED:');
        results.vulnerabilities.forEach((vuln, index) => {
            console.log(`${index + 1}. [${vuln.severity}] ${vuln.type}`);
            if (vuln.email) {
                console.log(`   Email: ${vuln.email}`);
            }
            console.log(`   Description: ${vuln.description}`);
            console.log('');
        });
    } else {
        console.log('');
        console.log('✅ No enumeration vulnerabilities detected!');
        console.log('  → Application properly prevents username/email enumeration');
    }

    // Security Assessment
    console.log('');
    console.log('SECURITY ASSESSMENT:');
    
    const highSeverity = results.vulnerabilities.filter(v => v.severity === 'HIGH').length;
    const mediumSeverity = results.vulnerabilities.filter(v => v.severity === 'MEDIUM').length;
    const lowSeverity = results.vulnerabilities.filter(v => v.severity === 'LOW').length;

    if (highSeverity > 0) {
        console.log('  ⚠️  CRITICAL: High-severity enumeration vulnerabilities found!');
        console.log('  → Registration endpoint should not reveal existing users');
        console.log('  → Return generic messages regardless of user existence');
    }
    
    if (mediumSeverity > 0) {
        console.log('  ⚠️  WARNING: Medium-severity vulnerabilities found');
        console.log('  → Ensure all error messages are generic');
        console.log('  → Normalize response times to prevent timing attacks');
    }
    
    if (lowSeverity > 0) {
        console.log('  ⚠️  INFO: Low-severity timing differences detected');
        console.log('  → Consider normalizing response times');
    }
    
    if (results.vulnerabilities.length === 0) {
        console.log('  ✅ Application properly prevents username enumeration');
    }

    // Store verdict in results
    results.attackSucceeded = attackSucceeded;
    results.attackFailed = attackFailed;
    results.verdict = attackSucceeded ? 'SUCCEEDED' : 'FAILED';

    return results;
}

// Run the attack
if (require.main === module) {
    runEnumerationAttack()
        .then((results) => {
            console.log('');
            console.log('Attack completed. Results logged above.');
            console.log('');
            console.log(`Final Verdict: ATTACK ${results.verdict}`);
            process.exit(results.vulnerabilities.length > 0 ? 1 : 0);
        })
        .catch((error) => {
            console.error('Error running attack:', error);
            process.exit(1);
        });
}

module.exports = { runEnumerationAttack, testRegistrationEnumeration, testLoginEnumeration };

