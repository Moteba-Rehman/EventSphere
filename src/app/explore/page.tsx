"use client";

import { Suspense } from 'react';
import Navbar from "@/components/navbar";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { FaSearch } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Events from "@/components/events";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import debounce from 'debounce';

const SearchBar = ({ onSearch }: { onSearch: (event: string) => void }) => {
    const [eventName, setEventName] = useState('');

    const debouncedSearch = debounce((evt: string) => {
        onSearch(evt);
    }, 500);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-row items-center gap-2 w-full max-w-xl"
        >
            <div className="relative flex-1">
                <FaSearch className="absolute top-1/2 left-3 transform -translate-y-1/2 text-gray-500" />
                <Input
                    className="w-full pl-10 rounded-lg border-gray-300"
                    placeholder="Search Event"
                    value={eventName}
                    onChange={(e) => {
                        setEventName(e.target.value);
                        debouncedSearch(e.target.value);
                    }}
                />
            </div>
            <Button
                className="px-6"
                onClick={() => onSearch(eventName)}
            >
                Search
            </Button>
        </motion.div>
    );
};

const LoadingSkeleton = () => (
    <div className="w-full max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 p-4">
        {[...Array(6)].map((_, i) => (
            <div key={i} className="space-y-4">
                <Skeleton className="h-[200px] w-full rounded-lg" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
            </div>
        ))}
    </div>
);


export default function EventsPage() {
    const router = useRouter();

    const handleSearch = (event: string) => {
        const query: Record<string, string> = {};
        if (event) query.event = event;

        const queryString = new URLSearchParams(query).toString();
        router.push(`/explore${queryString ? `?${queryString}` : ''}`);
    };

    return (
        <Suspense fallback={<LoadingSkeleton />}>
            <div className="min-h-screen bg-background">
                <Navbar className="fixed top-0 w-full z-50" />

                <div className="relative h-[400px] md:h-[500px]">
                    <Image
                        src="/images/explorebg.png"
                        fill
                        priority
                        alt="Explore Events"
                        className="object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50" />

                    <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                        <motion.h1
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-white text-3xl md:text-5xl font-bold text-center mb-8"
                        >
                            Discover events for all the things you love!
                        </motion.h1>
                        <SearchBar onSearch={handleSearch} />
                    </div>
                </div>

                <div className="max-w-7xl mx-auto px-4 py-8">
                    <Suspense fallback={<LoadingSkeleton />}>
                        <Events />
                    </Suspense>
                </div>
            </div>
        </Suspense>
    );
}