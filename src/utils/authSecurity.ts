import { UserModel } from "./models";

/**
 * Security configuration for brute force protection
 */
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const MIN_RESPONSE_TIME_MS = 100;
const MAX_RESPONSE_TIME_MS = 150;

/**
 * Normalize response time to prevent timing attacks
 * All authentication responses should take similar time regardless of outcome
 */
export async function normalizeResponseTime<T>(
    operation: () => Promise<T>
): Promise<T> {
    try {
        const startTime = Date.now();
        const result = await operation();
        const elapsedTime = Date.now() - startTime;
        
        // Ensure minimum response time to prevent timing attacks
        const minTime = MIN_RESPONSE_TIME_MS;
        const maxTime = MAX_RESPONSE_TIME_MS;
        const targetTime = minTime + Math.random() * (maxTime - minTime);
        
        if (elapsedTime < targetTime) {
            const delay = Math.min(targetTime - elapsedTime, 100); // Cap delay at 100ms to avoid long waits
            await new Promise(resolve => setTimeout(resolve, delay));
        }
        
        return result;
    } catch (error) {
        // If normalization fails, just return the result
        console.error("Error in response time normalization:", error);
        return operation();
    }
}

/**
 * Check if an account is currently locked
 */
export async function isAccountLocked(userId: string): Promise<boolean> {
    try {
        const user = await UserModel.findById(userId);
        if (!user) return false;
        
        // Check if account is locked and lockout hasn't expired
        const lockedUntil = (user as any).accountLockedUntil;
        if (lockedUntil && new Date(lockedUntil) > new Date()) {
            return true;
        }
        
        // Auto-unlock if lockout has expired
        if (lockedUntil && new Date(lockedUntil) <= new Date()) {
            await UserModel.findByIdAndUpdate(userId, {
                $unset: { accountLockedUntil: "" },
                failedLoginAttempts: 0,
            });
            return false;
        }
        
        return false;
    } catch (error) {
        // If there's an error, don't block login - fail open for availability
        console.error("Error checking account lockout:", error);
        return false;
    }
}

/**
 * Record a failed login attempt and lock account if threshold is reached
 * Returns lockout status and remaining attempts
 */
export async function recordFailedLoginAttempt(
    email: string
): Promise<{ isLocked: boolean; remainingAttempts: number; lockoutUntil?: Date }> {
    try {
        const user = await UserModel.findOne({
            $or: [{ email }, { username: email }],
        });
        
        if (!user) {
            // Don't reveal if user exists - return generic response
            return { isLocked: false, remainingAttempts: 0 };
        }
        
        const now = new Date();
        const currentAttempts = (user as any).failedLoginAttempts || 0;
        const newAttemptCount = currentAttempts + 1;
        
        // Check if we should lock the account
        if (newAttemptCount >= MAX_FAILED_ATTEMPTS) {
            const lockoutUntil = new Date(now.getTime() + LOCKOUT_DURATION_MS);
            await UserModel.findByIdAndUpdate(user._id, {
                failedLoginAttempts: newAttemptCount,
                accountLockedUntil: lockoutUntil,
                lastFailedLoginAttempt: now,
            });
            
            return {
                isLocked: true,
                remainingAttempts: 0,
                lockoutUntil,
            };
        }
        
        // Increment failed attempts
        await UserModel.findByIdAndUpdate(user._id, {
            failedLoginAttempts: newAttemptCount,
            lastFailedLoginAttempt: now,
        });
        
        return {
            isLocked: false,
            remainingAttempts: MAX_FAILED_ATTEMPTS - newAttemptCount,
        };
    } catch (error) {
        // If there's an error, don't block login - fail open for availability
        console.error("Error recording failed login attempt:", error);
        return { isLocked: false, remainingAttempts: 0 };
    }
}

/**
 * Reset failed login attempts after successful login
 */
export async function resetFailedLoginAttempts(userId: string): Promise<void> {
    try {
        await UserModel.findByIdAndUpdate(userId, {
            $unset: { accountLockedUntil: "", lastFailedLoginAttempt: "" },
            failedLoginAttempts: 0,
        });
    } catch (error) {
        // If there's an error, log it but don't block successful login
        console.error("Error resetting failed login attempts:", error);
    }
}

/**
 * Get remaining login attempts for a user
 */
export async function getRemainingAttempts(email: string): Promise<number> {
    const user = await UserModel.findOne({
        $or: [{ email }, { username: email }],
    });
    
    if (!user) return 0;
    
    if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
        return 0;
    }
    
    return Math.max(0, MAX_FAILED_ATTEMPTS - (user.failedLoginAttempts || 0));
}

