"use client";
import React, { useEffect, useState } from 'react'
import { Button } from './ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { IoLocationOutline } from 'react-icons/io5';
import { Separator } from './ui/separator';
import { FaRegCalendar, FaRegClock } from 'react-icons/fa';
import { CiCircleMinus, CiCirclePlus } from "react-icons/ci";
import axios from 'axios';
import { useSession } from 'next-auth/react';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from '@/lib/utils';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface Props {
    eventId?: string;
}

interface Event {
    _id: string;
    title: string;
    address: string;
    date: string;
    description: string;
    availableSeats: number;
    bookedSeats: number;
    organizer: {
        username: string;
    };
}

const BottomBar: React.FC<Props> = ({ eventId }) => {
    const { data: session, status } = useSession();
    const [event, setEvent] = useState<Event | null>(null);
    const [ticketsToBuy, setTicketsToBuy] = useState(0);
    const [isReserving, setIsReserving] = useState(false);
    const router = useRouter();

    useEffect(() => {
        if (eventId) {
            const fetchEvent = async () => {
                try {
                    const response = await axios.get(`/api/events/${eventId}`);
                    setEvent(response.data);
                } catch (err) {
                    console.log(err);
                }
            };

            fetchEvent();
        }
    }, [eventId]);

    const handleReservation = async () => {
        if (!session?.user?.id || !eventId) {
            toast.error("You need to be signed in to reserve seats.");
            return;
        }

        if (ticketsToBuy === 0 || isReserving) return;

        try {
            setIsReserving(true);
            const response = await axios.post('/api/checkout', {
                quantity: ticketsToBuy,
                userId: session.user.id,
                eventId,
            });

            toast.success(response.data?.message || "Seat reserved successfully!");
            setTicketsToBuy(0);
            router.push('/success');
        } catch (error: unknown) {
            const message = axios.isAxiosError(error)
                ? error.response?.data?.error
                : "Failed to reserve seats.";
            toast.error(message || "Failed to reserve seats.");
            console.error('Reservation error:', error);
        } finally {
            setIsReserving(false);
        }
    };

    const maxTickets = event ? event.availableSeats - event.bookedSeats : 0;
    const finalMaxLimit = maxTickets;

    return (
        <div className='flex fixed z-50 bottom-0 px-12 justify-between items-center w-screen h-[80px] bg-white shadow-inner shadow-neutral-400'>
            <div className="flex flex-col">
                <p className="font-bold text-xl">Reserve your seats</p>
                <p className="text-sm text-gray-600">
                    {event ? `${event.availableSeats - event.bookedSeats} seats available` : "Loading event..."}
                </p>
            </div>
            <Dialog>

                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger>
                            <DialogTrigger asChild>
                                <Button className='scale-110' disabled={status !== "authenticated"}>Reserve Seat</Button>
                            </DialogTrigger>

                        </TooltipTrigger>

                        <TooltipContent className={cn(status === "authenticated" ? "hidden" : "flex")}>
                            <p>You need to be signed in to reserve a seat!</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <DialogContent className="sm:max-w-[550px]">
                    <DialogHeader>
                        <DialogTitle className='font-bold text-2xl'>{event?.title}</DialogTitle>
                        <DialogDescription className='flex flex-col gap-2'>
                            <div className='flex flex-row gap-2 items-center'>
                                <IoLocationOutline className="text-primary" />
                                {event?.address}
                            </div>
                            <div className='flex flex-row gap-2 items-center'>
                                <FaRegCalendar className="text-primary" />
                                {event && new Date(event?.date).toLocaleDateString('en-US', {
                                    weekday: 'long',
                                    month: 'short',
                                    day: 'numeric',
                                })}
                            </div>
                            <div className='flex flex-row gap-2 items-center'>
                                <FaRegClock className="text-primary" />
                                {event && new Date(event?.date).toLocaleTimeString('en-US', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                    hour12: true,
                                })}
                            </div>
                        </DialogDescription>
                    </DialogHeader>
                    <Separator orientation='horizontal' className='w-full bg-gray-600' />
                    <div className='w-full h-full flex justify-between py-4 shadow-xl p-2'>
                        <div className='flex flex-col justify-center gap-1'>
                            <p className='text-sm font-semibold'>{event?.title}</p>
                            <p className='text-primary font-bold'>Select how many seats to reserve</p>
                        </div>
                        <div className='flex flex-row gap-2 items-center'>
                            <Button
                                variant="ghost"
                                onClick={() => setTicketsToBuy((prev) => Math.max(0, prev - 1))}
                                className={ticketsToBuy === 0 ? "text-gray-600" : ""}
                                disabled={ticketsToBuy === 0}
                            >
                                <CiCircleMinus size={30} />
                            </Button>
                            <p className='text-xl'>{ticketsToBuy}</p>
                            <Button
                                variant="ghost"
                                onClick={() => setTicketsToBuy((prev) => Math.min(prev + 1, finalMaxLimit))}
                                className={ticketsToBuy >= finalMaxLimit ? "text-gray-600" : ""}
                                disabled={ticketsToBuy >= finalMaxLimit}
                            >
                                <CiCirclePlus size={30} />
                            </Button>
                        </div>
                    </div>

                    <DialogFooter className='w-full'>
                        <div className='w-full flex items-center justify-between'>
                            <div>
                                <p className='font-bold text-xl'>{ticketsToBuy || 0} seat{ticketsToBuy === 1 ? '' : 's'}</p>
                                <p className='text-xs text-gray-600'>Seats remain free to reserve</p>
                            </div>

                            <Button
                                type="button"
                                onClick={handleReservation}
                                disabled={ticketsToBuy === 0 || isReserving}
                                className='h-full'
                            >
                                {isReserving ? "Reserving..." : "Reserve Seat"}
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default BottomBar;