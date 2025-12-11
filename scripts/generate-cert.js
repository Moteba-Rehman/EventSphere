// Node.js script to generate self-signed SSL certificates for localhost development
// This works cross-platform using the 'selfsigned' npm package

const selfsigned = require('selfsigned');
const fs = require('fs');
const path = require('path');

const certDir = path.join(__dirname, '..', 'certs');

// Create certs directory if it doesn't exist
if (!fs.existsSync(certDir)) {
    fs.mkdirSync(certDir, { recursive: true });
}

// Generate certificate attributes
const attrs = [{ name: 'commonName', value: 'localhost' }];
const pems = selfsigned.generate(attrs, {
    keySize: 2048,
    days: 365,
    algorithm: 'sha256',
});

// Write certificate files
fs.writeFileSync(path.join(certDir, 'localhost.pem'), pems.cert);
fs.writeFileSync(path.join(certDir, 'localhost-key.pem'), pems.private);

console.log('✅ SSL certificates generated successfully in certs/');
console.log('You can now run "npm run dev" to start the HTTPS server');
console.log('');
console.log('⚠️  Note: Your browser will show a security warning for self-signed certificates.');
console.log('   This is normal for local development. Click "Advanced" and "Proceed to localhost"');

