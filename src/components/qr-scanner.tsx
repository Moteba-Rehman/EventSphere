'use client';

import { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { CheckCircle2, XCircle, Loader2, AlertCircle } from 'lucide-react';

interface VerificationResult {
    success: boolean;
    message: string;
    ticket?: {
        ticketId: string;
        userName: string;
        eventName: string;
        issuedAt: string;
        expiresAt: string;
        verifiedAt: string;
    };
    booking?: {
        id: string;
        numberOfSeats: number;
        bookingDate: string;
    };
    error?: string;
    reason?: string;
}

export function QRScanner() {
    const [qrContent, setQrContent] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [result, setResult] = useState<VerificationResult | null>(null);

    const handleVerify = async () => {
        if (!qrContent.trim()) {
            toast.error('Please enter QR code content');
            return;
        }

        setIsVerifying(true);
        setResult(null);

        try {
            const response = await axios.post<VerificationResult>('/api/tickets/verify', {
                qrContent: qrContent.trim()
            });

            setResult({
                success: true,
                message: response.data.message || 'Ticket verified successfully',
                ticket: response.data.ticket,
                booking: response.data.booking
            });

            toast.success(response.data.message || 'Ticket verified successfully');
            
            // Clear input after successful verification
            setQrContent('');
        } catch (error: any) {
            const errorMessage = error.response?.data?.error || 'Verification failed';
            const reason = error.response?.data?.reason;
            
            setResult({
                success: false,
                message: errorMessage,
                error: errorMessage,
                reason: reason
            });

            toast.error(errorMessage);
        } finally {
            setIsVerifying(false);
        }
    };

    const handleClear = () => {
        setQrContent('');
        setResult(null);
    };

    return (
        <div className="container mx-auto p-6 max-w-2xl">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <AlertCircle className="h-5 w-5" />
                        Ticket Verification Scanner
                    </CardTitle>
                    <CardDescription>
                        Paste the QR code content to verify a ticket. Only organizers and admins can verify tickets.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="qr-content">QR Code Content</Label>
                        <Textarea
                            id="qr-content"
                            value={qrContent}
                            onChange={(e) => setQrContent(e.target.value)}
                            placeholder="Paste QR code content here (base64 encoded string)..."
                            className="min-h-[120px] font-mono text-sm"
                            disabled={isVerifying}
                        />
                    </div>

                    <div className="flex gap-2">
                        <Button
                            onClick={handleVerify}
                            disabled={isVerifying || !qrContent.trim()}
                            className="flex-1"
                        >
                            {isVerifying ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Verifying...
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="mr-2 h-4 w-4" />
                                    Verify Ticket
                                </>
                            )}
                        </Button>
                        <Button
                            onClick={handleClear}
                            variant="outline"
                            disabled={isVerifying}
                        >
                            Clear
                        </Button>
                    </div>

                    {result && (
                        <div className={`mt-4 p-4 rounded-lg border ${
                            result.success 
                                ? 'bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800' 
                                : 'bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800'
                        }`}>
                            <div className="flex items-start gap-3">
                                {result.success ? (
                                    <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
                                ) : (
                                    <XCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                                )}
                                <div className="flex-1 space-y-2">
                                    <p className={`font-semibold ${
                                        result.success 
                                            ? 'text-green-900 dark:text-green-100' 
                                            : 'text-red-900 dark:text-red-100'
                                    }`}>
                                        {result.message}
                                    </p>
                                    
                                    {result.reason && (
                                        <p className="text-sm text-red-700 dark:text-red-300">
                                            {result.reason}
                                        </p>
                                    )}

                                    {result.success && result.ticket && (
                                        <div className="mt-3 space-y-1 text-sm">
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <span className="font-medium">Ticket ID:</span>
                                                    <p className="text-xs font-mono break-all">{result.ticket.ticketId}</p>
                                                </div>
                                                <div>
                                                    <span className="font-medium">User:</span>
                                                    <p>{result.ticket.userName}</p>
                                                </div>
                                                <div>
                                                    <span className="font-medium">Event:</span>
                                                    <p>{result.ticket.eventName}</p>
                                                </div>
                                                <div>
                                                    <span className="font-medium">Verified At:</span>
                                                    <p>{new Date(result.ticket.verifiedAt).toLocaleString()}</p>
                                                </div>
                                            </div>
                                            {result.booking && (
                                                <div className="mt-2 pt-2 border-t">
                                                    <span className="font-medium">Booking Details:</span>
                                                    <p className="text-xs">
                                                        Seats: {result.booking.numberOfSeats} | 
                                                        Booked: {new Date(result.booking.bookingDate).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

