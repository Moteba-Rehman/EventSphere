// Webhook disabled - system now uses free seat reservations instead of paid tickets
// This endpoint is no longer needed since Stripe payment processing has been removed

import { NextResponse } from 'next/server';

export async function POST() {
    console.log('Webhook endpoint called but payment processing is disabled');
    return NextResponse.json({ 
        message: 'Webhook disabled - system now uses free reservations' 
    }, { status: 200 });
}
