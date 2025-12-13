import { connect, ConnectOptions } from 'mongoose';

export async function dbConnect() {
    try {
        const mongoUri = process.env.MONGO_URI || '';
        
        if (!mongoUri) {
            throw new Error('MONGO_URI environment variable is not set');
        }

        // Check if this is a local MongoDB connection
        const isLocalConnection = mongoUri.includes('localhost') || 
                                  mongoUri.includes('127.0.0.1') || 
                                  mongoUri.includes('mongodb://localhost') ||
                                  mongoUri.includes('mongodb://127.0.0.1');

        // Base connection options
        const connectionOptions: ConnectOptions = {
            retryWrites: true,
            w: 'majority',
            serverSelectionTimeoutMS: 5000, // 5 second timeout
            socketTimeoutMS: 45000, // 45 second socket timeout
        };

        // If using mongodb+srv:// (MongoDB Atlas), TLS is automatically enabled
        if (mongoUri.startsWith('mongodb+srv://')) {
            // MongoDB Atlas automatically uses TLS - no additional options needed
            await connect(mongoUri, connectionOptions);
        } else if (mongoUri.startsWith('mongodb://')) {
            // For local MongoDB connections, don't enforce TLS
            if (isLocalConnection) {
                // Local connections typically don't use TLS
                await connect(mongoUri, connectionOptions);
            } else {
                // For remote mongodb:// connections, enforce TLS if not already specified
                if (!mongoUri.includes('tls=true') && !mongoUri.includes('ssl=true')) {
                    // Append TLS parameters to connection string if not present
                    const separator = mongoUri.includes('?') ? '&' : '?';
                    const tlsParams = `${separator}tls=true&tlsAllowInvalidCertificates=false`;
                    await connect(mongoUri + tlsParams, {
                        ...connectionOptions,
                        tls: true,
                        tlsAllowInvalidCertificates: false,
                    });
                } else {
                    // Connection string already has TLS parameters
                    await connect(mongoUri, connectionOptions);
                }
            }
        } else {
            // Fallback for any other connection string format
            await connect(mongoUri, connectionOptions);
        }
    } catch (error: any) {
        const errorMessage = error?.message || String(error);
        console.error('[INFO] Database connection error:', errorMessage);
        
        // Provide helpful error messages
        if (errorMessage.includes('ECONNRESET') || errorMessage.includes('ECONNREFUSED')) {
            console.error('[INFO] MongoDB connection failed. Please ensure:');
            console.error('   1. MongoDB is running (for local: mongod or MongoDB service)');
            console.error('   2. MONGO_URI is correct in your .env.local file');
            console.error('   3. MongoDB is accessible at the specified host/port');
        }
        
        throw error;
    }
}