'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Navbar from '@/components/navbar';
import { QRScanner } from '@/components/qr-scanner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';

export default function VerifyPage() {
    const { data: session, status } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (status === 'loading') return;

        if (!session) {
            router.push('/login');
            return;
        }

        // Check if user is organizer or admin
        if (session.user.role !== 'organizer' && session.user.role !== 'admin') {
            router.push('/');
            return;
        }
    }, [session, status, router]);

    if (status === 'loading') {
        return (
            <>
                <Navbar />
                <div className="min-h-screen bg-background pt-16 flex items-center justify-center">
                    <div className="text-center">
                        <p className="text-muted-foreground">Loading...</p>
                    </div>
                </div>
            </>
        );
    }

    if (!session || (session.user.role !== 'organizer' && session.user.role !== 'admin')) {
        return null;
    }

    return (
        <>
            <Navbar />
            <div className="min-h-screen bg-background pt-16 pb-8">
                <div className="container mx-auto px-4">
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold tracking-tight mb-2">Ticket Verification</h1>
                        <p className="text-muted-foreground">
                            Verify tickets at event entry. Only organizers and admins can access this page.
                        </p>
                    </div>

                    <QRScanner />

                    <Card className="mt-6">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <AlertCircle className="h-5 w-5" />
                                How to Use
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                                <li>Scan or paste the QR code content from the ticket</li>
                                <li>Click "Verify Ticket" to check authenticity</li>
                                <li>The system will verify the signature and check for duplicate use</li>
                                <li>If valid, the ticket will be marked as "used" in the database</li>
                                <li>If the ticket was already used, you'll receive an error message</li>
                            </ol>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

