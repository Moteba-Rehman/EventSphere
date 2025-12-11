# Security Strategy: Brute Force and Enumeration Attack Protection

## Executive Summary

This document outlines the comprehensive security strategy implemented to protect the Event Booking System against brute force attacks and username enumeration attacks. These security measures are designed to prevent unauthorized access attempts while maintaining usability for legitimate users.

---

## 1. Brute Force Attack Protection

### 1.1 Overview
Brute force attacks attempt to gain unauthorized access by systematically trying multiple password combinations until the correct one is found.

### 1.2 Implemented Security Measures

#### A. Account Lockout Mechanism
- **Location**: `src/utils/authSecurity.ts`, `src/utils/models.ts`
- **Implementation**:
  - Maximum of **5 failed login attempts** per account
  - Account locked for **15 minutes** after threshold is reached
  - Lockout status stored in database (`accountLockedUntil` field)
  - Automatic unlock after lockout period expires

```typescript
// Configuration
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_DURATION_MS = 15 * 60 * 1000 // 15 minutes
```

#### B. Enhanced Rate Limiting
- **Location**: `src/app/api/auth/[...nextauth]/route.tsx`, `src/utils/rateLimit.ts`
- **Implementation**:
  - **5 authentication attempts per 15 minutes** per IP/user-agent combination
  - Rate limiting applied at the NextAuth route level
  - HTTP 429 status code with `Retry-After` header when limit exceeded
  - Rate limit headers for client awareness:
    - `X-RateLimit-Limit`
    - `X-RateLimit-Remaining`
    - `X-RateLimit-Reset`

#### C. Response Time Normalization
- **Location**: `src/utils/authSecurity.ts`
- **Implementation**:
  - All authentication responses take consistent time (100-150ms)
  - Prevents timing-based attacks that reveal:
    - Whether a user exists
    - Whether password verification succeeded
  - Uses `normalizeResponseTime()` wrapper function

```typescript
MIN_RESPONSE_TIME_MS = 100
MAX_RESPONSE_TIME_MS = 150
```

#### D. Password Security
- **Location**: `src/utils/security.ts`, `src/app/api/auth/register/route.tsx`
- **Implementation**:
  - Minimum 12 characters required
  - Complexity requirements (uppercase, lowercase, numbers, special characters)
  - Argon2id hashing algorithm (resistant to brute force)
  - Password strength validation before storage

### 1.3 Attack Flow Protection

```
Attack Attempt Flow:
1. Attacker submits login credentials
   ↓
2. Rate Limiter Check (IP-based, 5/15min)
   ├─> Exceeded? → HTTP 429, Retry-After header
   └─> Within limit? → Continue
   ↓
3. Account Lockout Check
   ├─> Locked? → Return null (normalized timing)
   └─> Not locked? → Continue
   ↓
4. User Lookup + Password Verification (normalized timing)
   ├─> Success? → Reset attempts, create session
   └─> Failure? → Increment attempts, lock if threshold reached
   ↓
5. Normalized Response Time Applied
```

### 1.4 Security Metrics

| Metric | Value | Purpose |
|--------|-------|---------|
| Max Failed Attempts | 5 | Balance security and usability |
| Lockout Duration | 15 minutes | Prevent rapid retry attacks |
| Rate Limit (IP) | 5 per 15 min | Prevent distributed attacks |
| Response Time | 100-150ms | Prevent timing attacks |

---

## 2. Username Enumeration Attack Protection

### 2.1 Overview
Username enumeration attacks attempt to determine which usernames/email addresses exist in the system, enabling targeted attacks on valid accounts.

### 2.2 Implemented Security Measures

#### A. Generic Error Messages
- **Location**: `src/utils/auth.ts`, `src/app/api/auth/register/route.tsx`
- **Implementation**:
  - Login endpoint: Always returns `null` with identical error messages
  - Registration endpoint: Generic message regardless of user existence
  - No differentiation between "user doesn't exist" and "wrong password"
  - No differentiation between "user exists" and "validation failed"

**Example Response (Both Scenarios)**:
```json
{
  "success": false,
  "message": "Unable to create account. Please check your information and try again."
}
```

#### B. Response Time Normalization
- **Location**: `src/utils/authSecurity.ts`
- **Implementation**:
  - Login attempts take same time whether user exists or not
  - Dummy password verification for non-existent users
  - Timing differences < 20ms (undetectable to attackers)
  - Registration attempts normalized even when user exists

#### C. HTTP Status Code Consistency
- **Location**: `src/app/api/auth/register/route.tsx`
- **Implementation**:
  - Changed from HTTP 409 (Conflict) to HTTP 400 (Bad Request)
  - Same status code for existing users and validation errors
  - Prevents status-code-based enumeration

#### D. No Failed Attempt Recording for Non-Existent Users
- **Location**: `src/utils/authSecurity.ts`
- **Implementation**:
  - Failed attempts only recorded for existing accounts
  - Prevents enumeration through attempt tracking
  - Prevents lockout attacks on non-existent accounts

### 2.3 Enumeration Attack Vectors Mitigated

| Attack Vector | Protection Method | Status |
|--------------|-------------------|--------|
| Error Message Differences | Generic messages | ✅ Protected |
| HTTP Status Code Differences | Uniform 400 status | ✅ Protected |
| Response Time Differences | Normalized timing | ✅ Protected |
| Account Lockout Differences | No tracking for non-existent | ✅ Protected |
| Registration Endpoint | Generic messages + normalized timing | ✅ Protected |

---

## 3. Implementation Details

### 3.1 Database Schema Changes

**User Model** (`src/utils/models.ts`):
```typescript
{
  failedLoginAttempts: Number,      // Counter for failed attempts
  accountLockedUntil: Date,         // Lockout expiration
  lastFailedLoginAttempt: Date,     // Last failure timestamp
}
```

### 3.2 Key Functions

#### `isAccountLocked(userId: string)`
- Checks if account is currently locked
- Auto-unlocks expired lockouts
- Returns boolean status

#### `recordFailedLoginAttempt(email: string)`
- Increments failed attempt counter
- Locks account if threshold reached
- Returns lockout status and remaining attempts

#### `resetFailedLoginAttempts(userId: string)`
- Clears failed attempts on successful login
- Removes lockout status

#### `normalizeResponseTime<T>(work: () => Promise<T>)`
- Wraps async operations to normalize timing
- Ensures consistent response times
- Prevents timing-based attacks

### 3.3 Rate Limiting Strategy

**Multi-Layer Protection**:
1. **IP-Based Rate Limiting**: Prevents single-source attacks
2. **Account-Based Lockout**: Prevents targeted account attacks
3. **Combined Approach**: Provides defense in depth

**Configuration**:
```typescript
auth: {
  windowMs: 15 * 60 * 1000,  // 15 minutes
  maxRequests: 5,             // 5 attempts
}
```

---

## 4. Security Best Practices

### 4.1 Authentication Flow Security

1. **Input Validation**: All credentials validated before processing
2. **Normalized Timing**: Consistent response times regardless of outcome
3. **Generic Errors**: No information leakage through error messages
4. **Account Lockout**: Automatic protection after threshold
5. **Rate Limiting**: IP-based throttling at API level

### 4.2 Monitoring and Logging

**Recommended Logging** (Server-Side Only):
- Failed login attempts (with IP address)
- Account lockouts (timestamp and duration)
- Rate limit violations
- Unusual patterns (multiple accounts from same IP)

**Note**: Logging should NOT expose:
- Whether a user exists
- Specific validation failures
- Password-related information

### 4.3 Future Enhancements

**Short-Term Improvements**:
- [ ] CAPTCHA after 3 failed attempts
- [ ] Email notification on account lockout
- [ ] Admin dashboard for monitoring lockouts
- [ ] Distributed rate limiting (Redis) for multi-server deployments

**Long-Term Improvements**:
- [ ] Multi-Factor Authentication (MFA)
- [ ] Device fingerprinting for advanced rate limiting
- [ ] Behavioral analysis for suspicious login patterns
- [ ] Integration with threat intelligence feeds

---

## 5. Testing Strategy

### 5.1 Security Test Scripts

The `security-tests/` folder contains automated test scripts:

1. **`brute-force-attack.js`**: Tests brute force resistance
   - Attempts multiple password combinations
   - Verifies rate limiting triggers
   - Checks account lockout mechanism
   - Measures response time consistency

2. **`username-enumeration-attack.js`**: Tests enumeration resistance
   - Tests registration endpoint
   - Tests login endpoint
   - Analyzes timing differences
   - Verifies error message consistency

3. **`test-connection.js`**: Connectivity and endpoint verification

### 5.2 Manual Testing Checklist

- [ ] Verify rate limiting triggers after 5 attempts
- [ ] Verify account locks after 5 failed logins
- [ ] Verify account unlocks after 15 minutes
- [ ] Verify same error message for existing/non-existing users
- [ ] Verify response times are consistent (±20ms)
- [ ] Verify no HTTP status code differences
- [ ] Verify registration endpoint doesn't reveal existing users

### 5.3 Expected Test Results

**Brute Force Test**:
- ✅ Rate limit triggered after 5 attempts
- ✅ Account locked after 5 failed logins
- ✅ HTTP 429 with Retry-After header
- ✅ Consistent response times

**Enumeration Test**:
- ✅ Generic error messages
- ✅ No timing differences > 50ms
- ✅ Same HTTP status codes
- ✅ No user existence revelation

---

## 6. Configuration Recommendations

### 6.1 Environment Variables

```env
# Authentication Security
NEXTAUTH_SECRET=<strong-random-secret>
NEXTAUTH_URL=https://yourdomain.com

# Optional: Adjust security parameters
MAX_FAILED_LOGIN_ATTEMPTS=5
ACCOUNT_LOCKOUT_DURATION_MINUTES=15
RATE_LIMIT_WINDOW_MINUTES=15
RATE_LIMIT_MAX_ATTEMPTS=5
```

### 6.2 Production Deployment

1. **Use Redis for Rate Limiting**: Replace in-memory store
   ```typescript
   // Recommended: Use Redis for distributed rate limiting
   // See: src/utils/rateLimit.ts comments
   ```

2. **Enable HTTPS Only**: Already enforced via middleware
   ```typescript
   // See: src/middleware.ts
   ```

3. **Monitor Security Events**: Set up alerts for:
   - Multiple account lockouts
   - Rate limit violations
   - Unusual login patterns

4. **Regular Security Audits**: 
   - Run security test scripts regularly
   - Review failed login logs
   - Monitor account lockout patterns

---

## 7. Threat Model

### 7.1 Attack Scenarios Addressed

| Scenario | Protection | Status |
|----------|-----------|--------|
| Single IP brute force | Rate limiting + Account lockout | ✅ |
| Distributed brute force | Account lockout (per account) | ✅ |
| Targeted account attack | Account lockout + Rate limiting | ✅ |
| Username enumeration | Generic errors + Normalized timing | ✅ |
| Timing attacks | Response time normalization | ✅ |
| Status code enumeration | Uniform status codes | ✅ |

### 7.2 Remaining Attack Vectors

**Potential Vulnerabilities** (Require Additional Measures):
- **Distributed Attacks**: Multiple IPs attacking same account
  - **Mitigation**: Account lockout still effective
- **Slow Brute Force**: Attacks spread over long time
  - **Mitigation**: Account lockout + rate limiting
- **Credential Stuffing**: Using leaked credentials
  - **Mitigation**: Account lockout limits attempts
  - **Future**: MFA recommended

---

## 8. Compliance and Standards

### 8.1 OWASP Top 10 Compliance

- **A07:2021 – Identification and Authentication Failures**: ✅ Addressed
  - Brute force protection
  - Account lockout
  - Strong password requirements
  - Normalized response times

### 8.2 Industry Best Practices

- ✅ Defense in depth (multiple security layers)
- ✅ Fail securely (generic error messages)
- ✅ Least information disclosure
- ✅ Account lockout mechanisms
- ✅ Rate limiting
- ✅ Strong password hashing (Argon2id)

---

## 9. Incident Response

### 9.1 Detecting Attacks

**Indicators**:
- Multiple failed login attempts from same IP
- Account lockouts triggered
- Rate limit violations
- Unusual login patterns

### 9.2 Response Procedures

1. **Automated Response**:
   - Account lockout (already implemented)
   - Rate limiting (already implemented)
   - Logging security events

2. **Manual Response**:
   - Review security logs
   - Identify attack patterns
   - Block IP addresses if necessary
   - Notify affected users (if applicable)

### 9.3 Recovery Procedures

1. **Account Unlock**: Automatic after 15 minutes
2. **Manual Unlock**: Admin can reset lockout status
3. **Password Reset**: Recommended if account compromised

---

## 10. Documentation and Training

### 10.1 Developer Documentation

- Security implementation details
- Configuration options
- Testing procedures
- Troubleshooting guide

### 10.2 User Documentation

- Account security best practices
- What to do if account is locked
- Password requirements
- Reporting suspicious activity

---

## 11. Maintenance and Updates

### 11.1 Regular Reviews

- **Monthly**: Review security logs and lockout patterns
- **Quarterly**: Security audit and penetration testing
- **Annually**: Comprehensive security review

### 11.2 Updates and Patches

- Monitor security advisories for dependencies
- Update authentication libraries regularly
- Apply security patches promptly

---

## 12. Conclusion

The Event Booking System now implements comprehensive protection against brute force and enumeration attacks through:

1. ✅ **Account Lockout Mechanism**: 5 attempts, 15-minute lockout
2. ✅ **Rate Limiting**: IP-based, 5 attempts per 15 minutes
3. ✅ **Response Time Normalization**: Prevents timing attacks
4. ✅ **Generic Error Messages**: Prevents enumeration
5. ✅ **Strong Password Requirements**: Minimum 12 characters, complexity
6. ✅ **Secure Password Hashing**: Argon2id algorithm

These measures provide **defense in depth** while maintaining usability for legitimate users. Regular security testing and monitoring are essential to maintain effectiveness.

---

**Document Version**: 1.0  
**Last Updated**: 2024  
**Maintained By**: Security Team  
**Review Schedule**: Quarterly

