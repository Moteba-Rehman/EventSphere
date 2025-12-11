# Security Testing Scripts

This folder contains authentication security testing scripts for the Event Booking System.

## ⚠️ IMPORTANT WARNING

**These scripts are for AUTHORIZED SECURITY TESTING ONLY.**
- Only use against systems you own or have explicit permission to test
- Unauthorized testing may be illegal
- Use in development/staging environments when possible

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Your Application
Ensure your Event Booking System is running on `https://localhost:3000`

### 3. Test Connection (Recommended First Step)
```bash
npm run test:connection
# or
node test-connection.js
```

This will verify:
- Application is accessible
- NextAuth endpoints are configured
- Registration endpoint is reachable

### 4. Run Tests

**Test Brute Force Protection:**
```bash
npm run test:brute-force
# or
node brute-force-attack.js
```

**Test Username Enumeration:**
```bash
npm run test:enumeration
# or
node username-enumeration-attack.js
```

**Run All Tests:**
```bash
npm run test:all
```

## Custom Configuration

### Brute Force Attack
```bash
BASE_URL=https://localhost:3000 \
TARGET_EMAIL=user@example.com \
MAX_ATTEMPTS=15 \
DELAY_MS=2000 \
node brute-force-attack.js
```

### Username Enumeration Attack
```bash
BASE_URL=https://localhost:3000 \
TEST_USERS=admin@example.com,user@example.com,test@example.com \
DELAY_MS=1000 \
node username-enumeration-attack.js
```

## Scripts Overview

### `brute-force-attack.js`
Tests the application's resistance to brute force password attacks by:
- Attempting multiple password combinations
- Testing rate limiting effectiveness
- Checking for timing vulnerabilities
- Attempting rate limit bypass

### `username-enumeration-attack.js`
Tests if the application allows username/email enumeration by:
- Testing registration endpoint responses
- Testing login endpoint error messages
- Analyzing response time differences
- Identifying information leakage

## Documentation

- **[ATTACK_SCENARIOS.md](./ATTACK_SCENARIOS.md)**: Detailed information about attack scenarios and methodologies
- **[SECURITY_STRATEGY.md](./SECURITY_STRATEGY.md)**: Comprehensive security strategy and implemented protections

## Expected Results

### Secure System Should:
- ✅ Rate limit after 5 failed login attempts
- ✅ Return generic error messages
- ✅ Have normalized response times
- ✅ Not reveal user existence through registration

### Exit Codes
- `0`: No vulnerabilities found
- `1`: Vulnerabilities detected

## Requirements

- Node.js (v14 or higher)
- Application running on `https://localhost:3000`
- SSL certificates configured (self-signed is OK for localhost)

## Troubleshooting

**SSL Certificate Errors:**
The scripts automatically ignore SSL certificate errors for localhost testing. If you see certificate errors, ensure your application's SSL certificates are properly configured.

**Connection Errors:**
- Run `npm run test:connection` first to diagnose issues
- Verify the application is running
- Check that BASE_URL matches your application URL
- Ensure the port is correct (default: 3000)

**NextAuth Endpoint Issues:**
- NextAuth v4 may require CSRF tokens for some endpoints
- If you see 403 or CSRF errors, you may need to:
  1. Fetch CSRF token from `/api/auth/csrf` first
  2. Include it in the request
  3. Adjust endpoint path based on your NextAuth configuration
- Check NextAuth documentation for your specific version

**Rate Limiting:**
If tests are being rate limited too quickly, you can:
- Increase `DELAY_MS` between requests
- Wait for rate limit windows to reset
- Test in development mode with relaxed rate limits

## Security Best Practices

1. Always run these tests in controlled environments
2. Review and understand what each script does before running
3. Monitor application logs during testing
4. Document findings for remediation
5. Never commit real user credentials to version control

