# src/generate_keys.py
import os
from ecdsa import SigningKey, SECP256k1

def generate_keys():
    base = os.path.dirname(__file__)
    keys_folder = os.path.join(base, "..", "keys")
    os.makedirs(keys_folder, exist_ok=True)

    private_key = SigningKey.generate(curve=SECP256k1)
    public_key = private_key.get_verifying_key()

    with open(os.path.join(keys_folder, "private.pem"), "wb") as f:
        f.write(private_key.to_pem())

    with open(os.path.join(keys_folder, "public.pem"), "wb") as f:
        f.write(public_key.to_pem())

    print("Keys generated successfully!")

if __name__ == "__main__":
    generate_keys()