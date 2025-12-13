/**
 * Security utility functions for input validation, sanitization, and file handling
 */

/**
 * Validates and sanitizes a filename to prevent path traversal attacks
 * @param filename - The filename to sanitize
 * @returns Sanitized filename safe for use in file paths, or null if invalid
 */
export function sanitizeFilename(filename: string): string | null {
    if (!filename || typeof filename !== 'string') {
        return null;
    }

    // Remove any path components (directory separators)
    const basename = filename.split(/[/\\]/).pop() || '';
    
    // Remove any null bytes
    const withoutNulls = basename.replace(/\0/g, '');
    
    // Remove path traversal sequences
    if (withoutNulls.includes('..') || withoutNulls.includes('./') || withoutNulls.includes('.\\')) {
        return null;
    }

    // Only allow alphanumeric, dots, hyphens, underscores, and spaces
    // Limit length to prevent issues
    const sanitized = withoutNulls.replace(/[^a-zA-Z0-9._\-\s]/g, '').trim();
    
    if (sanitized.length === 0 || sanitized.length > 255) {
        return null;
    }

    return sanitized;
}

/**
 * Validates file size
 * @param size - File size in bytes
 * @param maxSizeMB - Maximum size in megabytes (default: 10MB)
 * @returns true if valid, false otherwise
 */
export function validateFileSize(size: number, maxSizeMB: number = 10): boolean {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return size > 0 && size <= maxSizeBytes;
}

/**
 * Validates MIME type against allowed types
 * @param mimeType - The MIME type to validate
 * @param allowedTypes - Array of allowed MIME types (default: image types)
 * @returns true if valid, false otherwise
 */
export function validateMimeType(
    mimeType: string | null | undefined,
    allowedTypes: string[] = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
): boolean {
    if (!mimeType) {
        return false;
    }
    return allowedTypes.includes(mimeType.toLowerCase());
}

/**
 * Validates file magic numbers (file signatures) to ensure file type matches extension
 * @param buffer - File buffer (first few bytes)
 * @param expectedMimeType - Expected MIME type
 * @returns true if magic number matches expected type
 */
export function validateFileSignature(buffer: Buffer, expectedMimeType: string): boolean {
    if (buffer.length < 4) {
        return false;
    }

    const mime = expectedMimeType.toLowerCase();
    const header = buffer.slice(0, 12);

    // JPEG: FF D8 FF
    if (mime.startsWith('image/jpeg') || mime.startsWith('image/jpg')) {
        return header[0] === 0xFF && header[1] === 0xD8 && header[2] === 0xFF;
    }

    // PNG: 89 50 4E 47
    if (mime.startsWith('image/png')) {
        return header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4E && header[3] === 0x47;
    }

    // GIF: 47 49 46 38
    if (mime.startsWith('image/gif')) {
        return header[0] === 0x47 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x38;
    }

    // WebP: Check for RIFF...WEBP
    if (mime.startsWith('image/webp')) {
        return (
            header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46 &&
            header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50
        );
    }

    return false;
}

/**
 * Validates password strength
 * @param password - Password to validate
 * @returns Object with isValid flag and error message if invalid
 */
export function validatePasswordStrength(password: string): { isValid: boolean; message?: string } {
    if (!password || typeof password !== 'string') {
        return { isValid: false, message: 'Password is required' };
    }

    if (password.length < 12) {
        return { isValid: false, message: 'Password must be at least 12 characters long' };
    }

    if (password.length > 128) {
        return { isValid: false, message: 'Password must be less than 128 characters' };
    }

    // Check for at least one uppercase letter
    if (!/[A-Z]/.test(password)) {
        return { isValid: false, message: 'Password must contain at least one uppercase letter' };
    }

    // Check for at least one lowercase letter
    if (!/[a-z]/.test(password)) {
        return { isValid: false, message: 'Password must contain at least one lowercase letter' };
    }

    // Check for at least one number
    if (!/[0-9]/.test(password)) {
        return { isValid: false, message: 'Password must contain at least one number' };
    }

    // Check for at least one special character
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        return { isValid: false, message: 'Password must contain at least one special character' };
    }

    return { isValid: true };
}

/**
 * Validates input length
 * @param input - Input string to validate
 * @param minLength - Minimum length (optional)
 * @param maxLength - Maximum length
 * @returns true if valid, false otherwise
 */
export function validateInputLength(
    input: string | null | undefined,
    maxLength: number,
    minLength: number = 0
): boolean {
    if (input === null || input === undefined) {
        return minLength === 0;
    }
    if (typeof input !== 'string') {
        return false;
    }
    const length = input.trim().length;
    return length >= minLength && length <= maxLength;
}

/**
 * Sanitizes user input to prevent XSS attacks
 * Escapes HTML special characters
 * @param input - Input string to sanitize
 * @returns Sanitized string
 */
export function sanitizeInput(input: string | null | undefined): string {
    if (!input || typeof input !== 'string') {
        return '';
    }

    return input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
}

/**
 * Validates username format and length
 * @param username - Username to validate
 * @returns Object with isValid flag and error message if invalid
 */
export function validateUsername(username: string): { isValid: boolean; message?: string } {
    if (!username || typeof username !== 'string') {
        return { isValid: false, message: 'Username is required' };
    }

    const trimmed = username.trim();

    if (trimmed.length < 3) {
        return { isValid: false, message: 'Username must be at least 3 characters long' };
    }

    if (trimmed.length > 50) {
        return { isValid: false, message: 'Username must be less than 50 characters' };
    }

    // Only allow alphanumeric, underscores, and hyphens
    if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
        return { isValid: false, message: 'Username can only contain letters, numbers, underscores, and hyphens' };
    }

    return { isValid: true };
}

/**
 * Validates email format
 * @param email - Email to validate
 * @returns true if valid, false otherwise
 */
export function validateEmail(email: string): boolean {
    if (!email || typeof email !== 'string') {
        return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim()) && email.length <= 254; // RFC 5321 limit
}
















