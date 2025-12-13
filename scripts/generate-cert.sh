#!/bin/bash

# Script to generate self-signed SSL certificates for localhost development

CERT_DIR="certs"
mkdir -p $CERT_DIR

# Generate private key
openssl genrsa -out $CERT_DIR/localhost-key.pem 2048

# Generate certificate signing request
openssl req -new -key $CERT_DIR/localhost-key.pem -out $CERT_DIR/localhost.csr -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"

# Generate self-signed certificate valid for 365 days
openssl x509 -req -in $CERT_DIR/localhost.csr -signkey $CERT_DIR/localhost-key.pem -out $CERT_DIR/localhost.pem -days 365

# Clean up CSR file
rm $CERT_DIR/localhost.csr

echo "SSL certificates generated successfully in $CERT_DIR/"
echo "You can now run 'npm run dev' to start the HTTPS server"

