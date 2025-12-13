"use client";
import Navbar from "@/components/navbar";
import axios from "axios";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Calendar, MapPin, Users, Ticket, ExternalLink, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface Booking {
    bookingId: string;
    numberOfSeats: number;
    bookingDate: string;
    ticketId?: string;
    qrCodePath?: string;
    status: string;
}

interface Reservation {
    _id: string;
    title: string;
    address: string;
    city: string;
    date: string;
    imageUrl: string;
    category: string;
    bookings: Booking[];
    totalSeats: number;
}

export default function ReservedEventsPage() {
    const { data: session } = useSession();
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchReservations = async () => {
            try {
                setIsLoading(true);
                const response = await axios.get(`/api/user/reservations`);
                if (response && response.data.success) {
                    setReservations(response.data.reservations || []);
                } else {
                    setReservations([]);
                }
            } catch (error) {
                setError("Failed to load reservations. Please try again later.");
                console.error(error);
            } finally {
                setIsLoading(false);
            }
        };

        if (session?.user?.id) {
            fetchReservations();
        }
    }, [session?.user?.id]);

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const item = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 }
    };

    return (
        <div className="min-h-screen bg-[#f3e2d6]">
            <Navbar className="relative w-full z-50" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-4xl font-bold text-gray-900">My Reserved Events</h1>
                    <Link href="/explore">
                        <Button variant="outline">
                            Browse Events
                        </Button>
                    </Link>
                </div>

                {isLoading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : error ? (
                    <div className="text-center py-12">
                        <p className="text-red-500">{error}</p>
                    </div>
                ) : reservations.length > 0 ? (
                    <motion.div
                        variants={container}
                        initial="hidden"
                        animate="show"
                        className="grid grid-cols-1 gap-6"
                    >
                        {reservations.map((reservation) => {
                            const primaryQrBooking = reservation.bookings.find((booking) => booking.qrCodePath);
                            return (
                            <motion.div
                                key={reservation._id}
                                variants={item}
                                className="bg-[#f3e2d6] rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden"
                            >
                                <div className="flex flex-col md:flex-row">
                                    <div className="md:w-1/3 bg-gray-900/5 flex items-center justify-center p-6">
                                        {primaryQrBooking?.qrCodePath ? (
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="bg-white p-4 rounded-xl shadow-inner">
                                                    <Image
                                                        src={`/api/tickets/image/${primaryQrBooking.qrCodePath}`}
                                                        alt={`${reservation.title} QR code`}
                                                        width={256}
                                                        height={256}
                                                        className="w-56 h-56 object-contain"
                                                    />
                                                </div>
                                                <p className="text-sm text-gray-600 text-center">
                                                    Scan to verify ticket #{primaryQrBooking.ticketId?.slice(0, 8) ?? ""}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="text-center text-gray-500">
                                                <p className="font-medium mb-1">QR code not ready</p>
                                                <p className="text-sm">We’ll display it here once the ticket is signed.</p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 p-6">
                                        <div className="flex flex-wrap gap-2 mb-3">
                                            <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                                                {reservation.category}
                                            </span>
                                        </div>

                                        <h2 className="text-2xl font-bold text-gray-900 mb-4" style={{ fontFamily: 'Times New Roman, serif' }}>{reservation.title}</h2>

                                        <div className="flex flex-wrap gap-4 text-gray-600 mb-4">
                                            <div className="flex items-center gap-2">
                                                <Calendar className="w-4 h-4 text-primary" />
                                                <span>{new Date(reservation.date).toLocaleDateString('en-US', {
                                                    weekday: 'long',
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <MapPin className="w-4 h-4 text-primary" />
                                                <span>{reservation.city}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Users className="w-4 h-4 text-primary" />
                                                <span>{reservation.totalSeats} seat{reservation.totalSeats !== 1 ? 's' : ''} reserved</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 mb-4">
                                            <Link href={`/event/${reservation._id}`}>
                                                <Button variant="outline" className="gap-2">
                                                    <Star className="w-4 h-4" />
                                                    Review Event
                                                </Button>
                                            </Link>
                                        </div>

                                        <div className="border-t pt-4 mt-4">
                                            <h3 className="font-semibold text-gray-900 mb-3">Your Tickets</h3>
                                            <div className="space-y-2">
                                                {reservation.bookings.map((booking) => (
                                                    <div
                                                        key={booking.bookingId}
                                                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <Ticket className="w-5 h-5 text-primary" />
                                                            <div>
                                                                <p className="font-medium text-gray-900">
                                                                    {booking.numberOfSeats} seat{booking.numberOfSeats !== 1 ? 's' : ''}
                                                                </p>
                                                                <p className="text-sm text-gray-500">
                                                                    Reserved on {new Date(booking.bookingDate).toLocaleDateString()}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        {booking.ticketId ? (
                                                            <Link href={`/tickets/${booking.ticketId}`}>
                                                                <Button variant="outline" size="sm" className="gap-2">
                                                                    View Ticket
                                                                    <ExternalLink className="w-4 h-4" />
                                                                </Button>
                                                            </Link>
                                                        ) : (
                                                            <span className="text-sm text-gray-400">Ticket generating...</span>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        );})}
                    </motion.div>
                ) : (
                    <div className="text-center py-12 bg-[#f3e2d6] rounded-lg shadow">
                        <h3 className="text-xl font-medium text-gray-900 mb-2">No reservations yet</h3>
                        <p className="text-gray-500 mb-6">Browse events and reserve seats to see them here.</p>
                        <Link href="/explore">
                            <Button>
                                Browse Events
                            </Button>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}


