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
 * Decode QR content: base64(payload + '.' + signature)
 * Returns: (payload_dict, signature_hex)
 */
export function decodeQr(qrContent: string): { payload: TicketPayload; signatureHex: string } {
    try {
        // Decode base64
        const decoded = Buffer.from(qrContent, 'base64').toString('utf-8');
        
        // Split by '.' to separate payload and signature
        const parts = decoded.split('.', 2);
        if (parts.length !== 2) {
            throw new Error('Invalid QR format: missing separator');
        }
        
        const [payloadStr, signatureHex] = parts;
        
        // Parse payload JSON
        const payload = JSON.parse(payloadStr) as TicketPayload;
        
        return { payload, signatureHex };
    } catch (error: any) {
        if (error instanceof SyntaxError) {
            throw new Error(`Invalid JSON in payload: ${error.message}`);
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

