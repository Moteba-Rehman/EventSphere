import { connect, ConnectOptions } from 'mongoose';

export async function dbConnect() {
    try {
        const mongoUri = process.env.MONGO_URI || '';
        
        if (!mongoUri) {
            throw new Error('MONGO_URI environment variable is not set');
        }

        // Base connection options for security
        const connectionOptions: ConnectOptions = {
            // Additional security options
            retryWrites: true,
            w: 'majority',
        };

        // If using mongodb+srv:// (MongoDB Atlas), TLS is automatically enabled
        // For mongodb:// connections, ensure TLS is enforced via connection string or options
        if (mongoUri.startsWith('mongodb+srv://')) {
            // MongoDB Atlas automatically uses TLS - no additional options needed
            await connect(mongoUri, connectionOptions);
        } else if (mongoUri.startsWith('mongodb://')) {
            // For standard MongoDB connections, enforce TLS
            if (!mongoUri.includes('tls=true') && !mongoUri.includes('ssl=true')) {
                // Append TLS parameters to connection string if not present
                const separator = mongoUri.includes('?') ? '&' : '?';
                const tlsParams = `${separator}tls=true&tlsAllowInvalidCertificates=false`;
                await connect(mongoUri + tlsParams, {
                    ...connectionOptions,
                    // Additional TLS options for non-Atlas connections
                    tls: true,
                    tlsAllowInvalidCertificates: false,
                });
            } else {
                // Connection string already has TLS parameters
                await connect(mongoUri, connectionOptions);
            }
        } else {
            // Fallback for any other connection string format
            await connect(mongoUri, connectionOptions);
        }
    } catch (error) {
        console.error('[INFO] Database connection error: ' + error);
        throw error;
    }
}