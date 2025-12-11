# src/generate_qr.py
import qrcode

def generate_qr(qr_content, file_path):
    """
    Generate QR code from content string.
    Content should already be in the correct format (base64 encoded).
    """
    qr = qrcode.make(qr_content)
    qr.save(file_path)