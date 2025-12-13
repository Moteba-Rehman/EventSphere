import crypto from 'crypto';
import fs from 'fs';
import EC from 'elliptic';

const ec = new EC.ec('secp256k1');

interface TicketPayload {
    ticket_id: string;
    user_name: string;
    event_name: string;
    issued_at: string;
    expires_at: string;
}

interface VerificationResult {
    valid: boolean;
    reason: string | null;
    payload: TicketPayload | null;
    signature: string | null;
}

/**
 * Decode QR content: Supports both formats for backward compatibility:
 * 1. Old format: base64(payload + '.' + signature) - pure base64 string
 *    - When old QR codes are scanned, they return the base64 string directly
 *    - Example: "eyJ0aWNrZXRfaWQiOiIuLi4ifS4uLnNpZ25hdHVyZQ=="
 * 
 * 2. New format: Human-readable text + "VERIFY:" + base64(payload + '.' + signature)
 *    - New QR codes show readable info when scanned, followed by verification data
 *    - Example: "EVENT TICKET\n...\nVERIFY:eyJ0aWNrZXRfaWQiOiIuLi4ifS4uLnNpZ25hdHVyZQ=="
 * 
 * This ensures all existing tickets remain valid while new tickets have human-readable info.
 * Returns: (payload_dict, signature_hex)
 */
export function decodeQr(qrContent: string): { payload: TicketPayload; signatureHex: string } {
    try {
        if (!qrContent || typeof qrContent !== 'string') {
            throw new Error('QR content must be a non-empty string');
        }

        let base64Content: string;
        const trimmedContent = qrContent.trim();
        
        // Check if this is the new human-readable format
        // Look for "VERIFY:" marker (case-insensitive to handle variations)
        const verifyMatch = trimmedContent.match(/VERIFY:\s*([A-Za-z0-9+/=]+)/i);
        
        if (verifyMatch && verifyMatch[1]) {
            // New format: Extract base64 content after "VERIFY:"
            base64Content = verifyMatch[1].trim();
        } else {
            // Old format: Check if entire content looks like base64
            // Base64 characters: A-Z, a-z, 0-9, +, /, = (with optional whitespace)
            const base64Pattern = /^[A-Za-z0-9+/=\s]+$/;
            if (base64Pattern.test(trimmedContent)) {
                // Remove any whitespace and use as base64
                base64Content = trimmedContent.replace(/\s/g, '');
            } else {
                // Try to find base64-like content at the end (in case of mixed format)
                const base64AtEnd = trimmedContent.match(/([A-Za-z0-9+/=]{20,})$/);
                if (base64AtEnd && base64AtEnd[1]) {
                    base64Content = base64AtEnd[1];
                } else {
                    throw new Error('Unable to identify QR code format. Expected base64 content or VERIFY: marker.');
                }
            }
        }
        
        // Validate base64 content is not empty
        if (!base64Content || base64Content.length < 10) {
            throw new Error('Base64 content too short or empty');
        }
        
        // Decode base64 - handle potential padding issues
        let decoded: string;
        try {
            // Add padding if needed (base64 strings should be multiple of 4)
            const paddingNeeded = (4 - (base64Content.length % 4)) % 4;
            const paddedContent = base64Content + '='.repeat(paddingNeeded);
            decoded = Buffer.from(paddedContent, 'base64').toString('utf-8');
        } catch (decodeError: any) {
            throw new Error(`Base64 decoding failed: ${decodeError.message}. Content may be corrupted.`);
        }
        
        // Split by '.' to separate payload and signature
        const parts = decoded.split('.', 2);
        if (parts.length !== 2) {
            throw new Error(`Invalid QR format: missing separator. Expected format: payload.signature, got ${parts.length} parts`);
        }
        
        const [payloadStr, signatureHex] = parts;
        
        // Validate signature hex format
        if (!/^[0-9a-fA-F]+$/.test(signatureHex.trim())) {
            throw new Error('Invalid signature format: expected hexadecimal string');
        }
        
        // Parse payload JSON
        let payload: TicketPayload;
        try {
            payload = JSON.parse(payloadStr.trim()) as TicketPayload;
        } catch (parseError: any) {
            throw new Error(`Invalid JSON in payload: ${parseError.message}`);
        }
        
        // Validate required payload fields
        if (!payload.ticket_id || !payload.user_name || !payload.event_name) {
            throw new Error('Payload missing required fields: ticket_id, user_name, or event_name');
        }
        
        return { payload, signatureHex: signatureHex.trim() };
    } catch (error: any) {
        // Re-throw with more context
        if (error.message && error.message.includes('QR decoding failed')) {
            throw error;
        }
        throw new Error(`QR decoding failed: ${error.message}`);
    }
}

/**
 * Verify signature against payload using public key
 * Returns: (is_valid: bool, error_message: string | null)
 */
export function verifySignature(
    payload: TicketPayload,
    signatureHex: string,
    publicKeyPath: string
): { isValid: boolean; error: string | null } {
    try {
        // Check if public key file exists
        if (!fs.existsSync(publicKeyPath)) {
            return { isValid: false, error: `Public key not found at ${publicKeyPath}` };
        }
        
        // Read public key
        const publicKeyPem = fs.readFileSync(publicKeyPath, 'utf-8');
        
        // Validate signature hex format
        if (!/^[0-9a-fA-F]+$/.test(signatureHex)) {
            return { isValid: false, error: 'Invalid signature format (not hex)' };
        }
        
        // Python ecdsa library signature is 64 bytes (128 hex chars): r (32 bytes) + s (32 bytes)
        if (signatureHex.length !== 128) {
            return { isValid: false, error: `Invalid signature length: expected 128 hex chars, got ${signatureHex.length}` };
        }
        
        // Parse public key from PEM format
        let key;
        try {
            // Try to parse as PEM first
            key = ec.keyFromPublic(publicKeyPem, 'pem');
        } catch (error) {
            // If PEM parsing fails, try DER format
            try {
                const publicKeyMatch = publicKeyPem.match(/-----BEGIN PUBLIC KEY-----\n([\s\S]+?)\n-----END PUBLIC KEY-----/);
                if (publicKeyMatch) {
                    const publicKeyDer = Buffer.from(publicKeyMatch[1].replace(/\s/g, ''), 'base64');
                    key = ec.keyFromPublic(publicKeyDer, 'der');
                } else {
                    return { isValid: false, error: 'Invalid public key format' };
                }
            } catch (e) {
                return { isValid: false, error: `Failed to parse public key: ${error}` };
            }
        }
        
        // Prepare payload string (same format as Python: sorted keys)
        const payloadStr = JSON.stringify(payload, Object.keys(payload).sort());
        
        // Create hash of the payload (Python ecdsa uses SHA-256 by default)
        const hash = crypto.createHash('sha256').update(payloadStr, 'utf8').digest();
        
        // Convert signature hex to r and s values
        // Signature format: r (32 bytes) + s (32 bytes) = 64 bytes total
        const r = signatureHex.substring(0, 64);
        const s = signatureHex.substring(64, 128);
        
        // Create signature object for elliptic (can use hex strings)
        const signature = {
            r: r,
            s: s
        };
        
        // Verify signature (hash is Buffer, signature is object with r and s as hex strings)
        const isValid = key.verify(hash, signature);
        
        if (!isValid) {
            return { isValid: false, error: 'Invalid signature - ticket may be tampered with' };
        }
        
        return { isValid: true, error: null };
    } catch (error: any) {
        return { isValid: false, error: `Verification error: ${error.message}` };
    }
}

/**
 * Check if ticket has expired
 * Returns: (is_valid: bool, error_message: string | null)
 */
export function checkTicketExpiry(payload: TicketPayload): { isValid: boolean; error: string | null } {
    try {
        const expiresAtStr = payload.expires_at;
        if (!expiresAtStr) {
            return { isValid: false, error: 'Ticket missing expiry date' };
        }
        
        // Parse ISO date string
        const expiresAt = new Date(expiresAtStr.replace('Z', '+00:00'));
        const currentTime = new Date();
        
        if (isNaN(expiresAt.getTime())) {
            return { isValid: false, error: 'Invalid expiry date format' };
        }
        
        if (currentTime > expiresAt) {
            return { isValid: false, error: `Ticket expired on ${expiresAt.toISOString()}` };
        }
        
        return { isValid: true, error: null };
    } catch (error: any) {
        return { isValid: false, error: `Expiry check failed: ${error.message}` };
    }
}

/**
 * Complete ticket verification process
 * Returns: VerificationResult
 */
export function verifyTicket(qrContent: string, publicKeyPath: string): VerificationResult {
    try {
        // Step 1: Decode QR
        const { payload, signatureHex } = decodeQr(qrContent);
        
        // Step 2: Verify signature
        const { isValid: sigValid, error: sigError } = verifySignature(payload, signatureHex, publicKeyPath);
        if (!sigValid) {
            return {
                valid: false,
                reason: sigError || 'Signature verification failed',
                payload: null,
                signature: null
            };
        }
        
        // Step 3: Check expiry
        const { isValid: expiryValid, error: expiryError } = checkTicketExpiry(payload);
        if (!expiryValid) {
            return {
                valid: false,
                reason: expiryError || 'Ticket expired',
                payload: payload,
                signature: signatureHex
            };
        }
        
        // All checks passed
        return {
            valid: true,
            reason: null,
            payload: payload,
            signature: signatureHex
        };
    } catch (error: any) {
        return {
            valid: false,
            reason: error.message || 'Unexpected error during verification',
            payload: null,
            signature: null
        };
    }
}

