# src/generate_qr.py
import qrcode
import json

def generate_qr(data, file_path):
    qr = qrcode.make(json.dumps(data))
    qr.save(file_path)