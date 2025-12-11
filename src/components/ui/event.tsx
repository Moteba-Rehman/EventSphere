import React from 'react';
import { FaRegClock, FaTicketAlt } from 'react-icons/fa';
import { IoLocationOutline } from 'react-icons/io5';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Badge } from './badge';
import { formatDate } from '@/lib/utils';

interface EventData {
    _id: string;
    date: string | Date;
    title: string;
    price: number;
    city: string;
    availableSeats: number;
    bookedSeats: number;
    imageUrl: string;
    category?: string;
}

interface Props {
    data: EventData;
}

const EventCard: React.FC<Props> = ({ data }) => {
    const remainingSeats = data.availableSeats - data.bookedSeats;
    const isLowAvailability = remainingSeats < 10;

    return (
        <Link href={`/event/${data._id}`}>
            <motion.div
                whileHover={{ y: -5 }}
                className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-all duration-300"
            >
                <div className="p-4 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-semibold line-clamp-2 flex-1">
                            {data.title}
                        </h3>
                        {data.category && (
                            <Badge
                                variant="secondary"
                                className="flex-shrink-0"
                            >
                                {data.category}
                            </Badge>
                        )}
                    </div>
                    {isLowAvailability && (
                        <Badge
                            variant="destructive"
                            className="w-fit"
                        >
                            {remainingSeats} seats left
                        </Badge>
                    )}

                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-gray-600">
                            <FaRegClock className="flex-shrink-0" />
                            <span className="text-sm">
                                {formatDate(new Date(data.date))}
                            </span>
                        </div>

                        <div className="flex items-center gap-2 text-gray-600">
                            <IoLocationOutline className="flex-shrink-0" />
                            <span className="text-sm">{data.city}</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <FaTicketAlt className="text-primary" />
                            <span className="font-bold">
                                {remainingSeats} seat{remainingSeats === 1 ? '' : 's'} available
                            </span>
                        </div>
                    </div>
                </div>
            </motion.div>
        </Link>
    );
};

export default EventCard;