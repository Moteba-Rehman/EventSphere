"use client";
import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import axios from "axios";
import Navbar from "@/components/navbar";
import { Loader2, Download, Copy, Check, Calendar, MapPin, Users, Ticket as TicketIcon } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { toast } from "react-hot-toast";
import html2canvas from "html2canvas";

interface TicketData {
    ticketId: string;
    qrCodePath: string;
    bookingId: string;
    event: {
        _id: string;
        title: string;
        address: string;
        city: string;
        date: string;
        imageUrl: string;
    };
    numberOfSeats: number;
    bookingDate: string;
    status: string;
    payload: {
        ticket_id: string;
        user_name: string;
        event_name: string;
        issued_at: string;
        expires_at: string;
    } | null;
}

export default function TicketPage() {
    const params = useParams();
    const router = useRouter();
    const { data: session } = useSession();
    const [ticket, setTicket] = useState<TicketData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);
    const ticketRef = useRef<HTMLDivElement>(null);

    const ticketId = params?.ticketId as string;

    useEffect(() => {
        const fetchTicket = async () => {
            if (!session?.user?.id) {
                setError("Please sign in to view your ticket");
                setIsLoading(false);
                return;
            }

            try {
                setIsLoading(true);
                const response = await axios.get(`/api/tickets/${ticketId}`);
                if (response.data.success) {
                    setTicket(response.data.ticket);
                } else {
                    setError(response.data.error || "Failed to load ticket");
                }
            } catch (error: any) {
                setError(error.response?.data?.error || "Failed to load ticket");
                console.error(error);
            } finally {
                setIsLoading(false);
            }
        };

        if (ticketId) {
            fetchTicket();
        }
    }, [ticketId, session]);

    const handleDownload = async () => {
        if (!ticket || !ticketRef.current) return;

        try {
            toast.loading("Generating ticket image...", { id: "download" });
            
            // Hide the action buttons temporarily for a cleaner ticket image
            const actionButtons = ticketRef.current.querySelector('.action-buttons');
            if (actionButtons) {
                (actionButtons as HTMLElement).style.display = 'none';
            }

            // Capture the ticket as canvas
            const canvas = await html2canvas(ticketRef.current, {
                backgroundColor: '#f3e2d6',
                scale: 2,
                logging: false,
                useCORS: true,
            });

            // Restore action buttons
            if (actionButtons) {
                (actionButtons as HTMLElement).style.display = '';
            }

            // Convert canvas to blob and download
            canvas.toBlob((blob) => {
                if (!blob) {
                    toast.error("Failed to generate ticket image", { id: "download" });
                    return;
                }

                const url = window.URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `ticket_${ticket.ticketId}.png`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
                toast.success("Ticket downloaded successfully!", { id: "download" });
            }, 'image/png');
        } catch (error) {
            console.error(error);
            toast.error("Failed to download ticket", { id: "download" });
        }
    };

    const handleCopyTicketId = () => {
        if (!ticket?.ticketId) return;

        navigator.clipboard.writeText(ticket.ticketId);
        setCopied(true);
        toast.success("Ticket ID copied to clipboard!");
        setTimeout(() => setCopied(false), 2000);
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#f3e2d6]">
                <Navbar />
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    if (error || !ticket) {
        return (
            <div className="min-h-screen bg-[#f3e2d6]">
                <Navbar />
                <div className="max-w-4xl mx-auto px-4 py-8">
                    <div className="bg-[#f3e2d6] rounded-lg shadow p-8 text-center">
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">Ticket Not Found</h2>
                        <p className="text-gray-600 mb-6">{error || "The ticket you're looking for doesn't exist."}</p>
                        <Button onClick={() => router.push("/reserved-events")}>
                            View My Reservations
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f3e2d6]">
            <Navbar />
            <div className="max-w-4xl mx-auto px-4 py-8">
                <div ref={ticketRef} className="bg-[#f3e2d6] rounded-xl shadow-lg overflow-hidden">
                    {/* Header */}
                    <div className="bg-[#E2B59A] p-6 text-white">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-3xl font-bold mb-2">Your Ticket</h1>
                                <p className="text-white/90">Event Admission Pass</p>
                            </div>
                            <TicketIcon className="w-16 h-16 opacity-80" />
                        </div>
                    </div>

                    <div className="p-6 md:p-8">
                        <div className="flex flex-col md:flex-row gap-8">
                            {/* Left Side - Event Details */}
                            <div className="flex-1">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4" style={{ fontFamily: 'Times New Roman, serif' }}>{ticket.event.title}</h2>
                                <div className="space-y-4 mb-6">
                                    <div className="flex items-center gap-3 text-gray-700">
                                        <Calendar className="w-5 h-5 text-primary" />
                                        <div>
                                            <p className="font-medium">Date & Time</p>
                                            <p className="text-sm">
                                                {new Date(ticket.event.date).toLocaleDateString('en-US', {
                                                    weekday: 'long',
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 text-gray-700">
                                        <MapPin className="w-5 h-5 text-primary" />
                                        <div>
                                            <p className="font-medium">Location</p>
                                            <p className="text-sm">{ticket.event.city}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 text-gray-700">
                                        <Users className="w-5 h-5 text-primary" />
                                        <div>
                                            <p className="font-medium">Seats</p>
                                            <p className="text-sm">{ticket.numberOfSeats} seat{ticket.numberOfSeats !== 1 ? 's' : ''}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 text-gray-700">
                                        <TicketIcon className="w-5 h-5 text-primary" />
                                        <div>
                                            <p className="font-medium">Ticket ID</p>
                                            <p className="text-sm font-mono">{ticket.ticketId.substring(0, 8)}...</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Ticket Info */}
                                {ticket.payload && (
                                    <div className="bg-white/50 rounded-lg p-4 mb-6">
                                        <h3 className="font-semibold text-gray-900 mb-2">Ticket Information</h3>
                                        <div className="space-y-1 text-sm text-gray-600">
                                            <p><span className="font-medium">Issued to:</span> {ticket.payload.user_name}</p>
                                            <p><span className="font-medium">Issued on:</span> {new Date(ticket.payload.issued_at).toLocaleString()}</p>
                                            <p><span className="font-medium">Valid until:</span> {new Date(ticket.payload.expires_at).toLocaleString()}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="action-buttons flex flex-wrap gap-3">
                                    <Button onClick={handleDownload} variant="outline" className="gap-2">
                                        <Download className="w-4 h-4" />
                                        Download Ticket
                                    </Button>
                                    <Button onClick={handleCopyTicketId} variant="outline" className="gap-2">
                                        {copied ? (
                                            <>
                                                <Check className="w-4 h-4" />
                                                Copied!
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="w-4 h-4" />
                                                Copy Ticket ID
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>

                            {/* Right Side - QR Code */}
                            <div className="md:w-80 flex flex-col items-center md:items-end justify-start">
                                {ticket.qrCodePath ? (
                                    <div className="bg-white p-4 rounded-lg shadow-md">
                                        <Image
                                            src={`/api/tickets/image/${ticket.qrCodePath}`}
                                            alt="QR Code"
                                            width={250}
                                            height={250}
                                            className="w-64 h-64"
                                        />
                                    </div>
                                ) : (
                                    <div className="w-64 h-64 bg-gray-200 rounded-lg flex items-center justify-center">
                                        <p className="text-gray-500">QR Code not available</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

