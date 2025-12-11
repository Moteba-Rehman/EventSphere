# Authentication Attack Scenarios Documentation

## Overview

This folder contains security testing scripts designed to test the authentication mechanisms of the Event Booking System. These scripts simulate common attack scenarios to help identify potential security vulnerabilities.

**⚠️ WARNING: These scripts are intended for authorized security testing only. Unauthorized use against systems you don't own or have explicit permission to test is illegal.**

---

## Scripts

### 1. Brute Force Attack (`brute-force-attack.js`)

#### Attack Description
A brute force attack attempts to gain unauthorized access by systematically trying multiple password combinations until the correct one is found.

#### How It Works
- The script attempts to authenticate with a target email/username using a list of common passwords
- It monitors for rate limiting mechanisms
- Tests if rate limiting can be bypassed using User-Agent rotation
- Records response times and error messages

#### Attack Vector
1. **Target**: A known or suspected username/email address
2. **Method**: Repeated login attempts with different passwords
3. **Goal**: Discover the correct password through trial and error

#### What It Tests
- ✅ Effectiveness of rate limiting (5 attempts per 15 minutes expected)
- ✅ Account lockout mechanisms (if implemented)
- ✅ Response time consistency (timing attacks)
- ✅ Error message consistency
- ✅ IP-based rate limit bypass resistance

#### Expected Behavior (Secure System)
- Rate limiting should trigger after 5 failed attempts
- HTTP 429 status code with Retry-After header
- Generic error messages that don't reveal account status
- Consistent response times regardless of password correctness

#### Vulnerabilities It May Reveal
- ❌ Insufficient rate limiting
- ❌ Rate limiting can be bypassed
- ❌ No account lockout after multiple failures
- ❌ Timing differences reveal password correctness
- ❌ Error messages reveal account existence

#### Usage
```bash
# Basic usage
node brute-force-attack.js

# With custom configuration
BASE_URL=https://localhost:3000 \
TARGET_EMAIL=test@example.com \
MAX_ATTEMPTS=20 \
DELAY_MS=2000 \
node brute-force-attack.js
```

#### Environment Variables
- `BASE_URL`: Target application URL (default: `https://localhost:3000`)
- `TARGET_EMAIL`: Email/username to attack (default: `test@example.com`)
- `MAX_ATTEMPTS`: Maximum number of attempts (default: `10`)
- `DELAY_MS`: Delay between requests in milliseconds (default: `1000`)

---

### 2. Username Enumeration Attack (`username-enumeration-attack.js`)

#### Attack Description
Username enumeration attacks attempt to determine which usernames or email addresses exist in the system. This information is valuable for attackers as it allows them to focus their efforts on valid accounts.

#### How It Works
- Tests the registration endpoint to see if it reveals existing users
- Tests the login endpoint for differences in error messages or response times
- Analyzes timing differences that might indicate user existence
- Compares error messages for consistency

#### Attack Vector
1. **Target**: Multiple potential usernames/emails
2. **Method**: 
   - Registration attempts with suspected emails
   - Login attempts with wrong passwords
   - Timing analysis
3. **Goal**: Identify which usernames/emails exist in the system

#### What It Tests
- ✅ Registration endpoint enumeration prevention
- ✅ Login endpoint enumeration prevention
- ✅ Error message consistency (generic vs specific)
- ✅ Response time normalization (timing attacks)
- ✅ HTTP status code usage (409 Conflict for existing users)

#### Expected Behavior (Secure System)
- Registration endpoint returns generic message regardless of user existence
- Login endpoint returns generic "Invalid credentials" message
- Response times are normalized and consistent
- No HTTP 409 status codes that reveal user existence

#### Vulnerabilities It May Reveal
- ❌ Registration endpoint returns different messages for existing users
- ❌ HTTP 409 Conflict status reveals user existence
- ❌ Login error messages differ for existing vs non-existing users
- ❌ Timing differences reveal user existence (password hash computation)
- ❌ Email validation errors reveal account existence

#### Usage
```bash
# Basic usage
node username-enumeration-attack.js

# With custom configuration
BASE_URL=https://localhost:3000 \
TEST_USERS=admin@example.com,user@example.com,test@example.com \
DELAY_MS=1000 \
node username-enumeration-attack.js
```

#### Environment Variables
- `BASE_URL`: Target application URL (default: `https://localhost:3000`)
- `TEST_USERS`: Comma-separated list of emails to test (default: predefined list)
- `DELAY_MS`: Delay between requests in milliseconds (default: `500`)

---

## Attack Impact

### Brute Force Attack Impact
- **Confidentiality**: ⚠️ HIGH - Unauthorized access to user accounts
- **Integrity**: ⚠️ HIGH - Attacker can modify account data
- **Availability**: ⚠️ MEDIUM - Account lockout could cause DoS
- **Real-world Risk**: Very common attack, especially against weak passwords

### Username Enumeration Impact
- **Confidentiality**: ⚠️ MEDIUM - Reveals user accounts, enables targeted attacks
- **Privacy**: ⚠️ HIGH - Violates user privacy by revealing account existence
- **Attack Amplification**: Enables more effective phishing and brute force attacks
- **Real-world Risk**: Often overlooked but enables other attacks

---

## Mitigation Strategies

### Against Brute Force Attacks
1. **Rate Limiting**: ✅ Implemented (5 attempts per 15 minutes)
   - Consider: Is this sufficient? Should it be stricter?
2. **Account Lockout**: ❓ Not clearly implemented
   - Recommend: Lock account after X failed attempts for Y duration
3. **CAPTCHA**: ❓ Not implemented
   - Recommend: Show CAPTCHA after 3 failed attempts
4. **Strong Password Requirements**: ✅ Implemented (12+ chars, complexity)
5. **Multi-Factor Authentication (MFA)**: ❓ Not implemented
   - Recommend: Enable MFA for enhanced security

### Against Username Enumeration
1. **Generic Error Messages**: ✅ Partially implemented
   - Registration endpoint uses generic messages
   - Verify login endpoint uses generic messages
2. **Normalized Response Times**: ❓ Unknown
   - Recommend: Normalize response times to prevent timing attacks
3. **Consistent HTTP Status Codes**: ⚠️ Review needed
   - Ensure 409 Conflict is not used in a way that reveals user existence
4. **Email Verification Timing**: ❓ Review needed
   - Ensure email validation doesn't reveal account existence

---

## Running the Tests

### Prerequisites
1. Ensure your application is running on `https://localhost:3000`
2. Install Node.js dependencies:
   ```bash
   cd security-tests
   npm install
   ```

### Quick Start
```bash
# Test brute force protection
node brute-force-attack.js

# Test username enumeration
node username-enumeration-attack.js
```

### Expected Output
Both scripts will:
- Display detailed test results
- Identify vulnerabilities found
- Provide security assessments
- Exit with code 1 if vulnerabilities are found, 0 if system is secure

---

## Testing Best Practices

1. **Authorized Testing Only**: Only test systems you own or have explicit permission to test
2. **Test Environment**: Prefer testing in development/staging environments
3. **Monitor Impact**: Watch application logs and metrics during testing
4. **Document Results**: Save output for security documentation
5. **Fix Before Production**: Address vulnerabilities before deploying to production

---

## OWASP References

These attacks relate to the OWASP Top 10:
- **A07:2021 – Identification and Authentication Failures**: Brute force and enumeration attacks
- **A01:2021 – Broken Access Control**: Related to authentication weaknesses

---

## Additional Notes

- Scripts use `rejectUnauthorized: false` for SSL certificates to work with localhost self-signed certificates
- This is safe for localhost testing but should NEVER be used in production code
- Response times may vary based on system load - consider running tests multiple times
- These scripts test basic attack scenarios - professional penetration testing may reveal additional issues

---

## Reporting Vulnerabilities

If vulnerabilities are found:
1. Document the vulnerability clearly
2. Test to confirm reproducibility
3. Assess the severity and impact
4. Report to the development team
5. Track remediation efforts

---

**Last Updated**: 2024
**Tested Against**: Event Booking System - NextAuth Authentication

