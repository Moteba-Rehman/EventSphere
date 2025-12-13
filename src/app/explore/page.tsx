"use client";

import { Suspense } from 'react';
import Navbar from "@/components/navbar";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { FaSearch } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import Events from "@/components/events";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import debounce from 'debounce';

const SearchBar = ({ onSearch, initialValue }: { onSearch: (event: string) => void; initialValue?: string }) => {
    const [eventName, setEventName] = useState(initialValue || '');

    // Update state when initialValue changes (e.g., from URL params)
    useEffect(() => {
        if (initialValue !== undefined) {
            setEventName(initialValue);
        }
    }, [initialValue]);

    // Create a stable debounced search function
    const debouncedSearch = useMemo(
        () => debounce((evt: string) => {
            onSearch(evt);
        }, 500),
        [onSearch]
    );

    // Cleanup debounce on unmount
    useEffect(() => {
        return () => {
            debouncedSearch.clear?.();
        };
    }, [debouncedSearch]);

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            onSearch(eventName);
        }
    };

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
                    onKeyPress={handleKeyPress}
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


function ExploreContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const handleSearch = (event: string) => {
        const query: Record<string, string> = {};
        
        // Use 'name' parameter to match the API expectation
        if (event && event.trim()) {
            query.name = event.trim();
        }

        // Preserve other query parameters if they exist
        const category = searchParams.get('category');
        const location = searchParams.get('location');
        const dateFrom = searchParams.get('dateFrom');
        const dateTo = searchParams.get('dateTo');
        
        if (category) query.category = category;
        if (location) query.location = location;
        if (dateFrom) query.dateFrom = dateFrom;
        if (dateTo) query.dateTo = dateTo;

        const queryString = new URLSearchParams(query).toString();
        router.push(`/explore${queryString ? `?${queryString}` : ''}`);
    };

    // Get initial search value from URL
    const initialSearchValue = searchParams.get('name') || '';

    return (
        <div className="min-h-screen relative">
            {/* Background Image */}
            <div className="fixed inset-0 z-0">
                <Image
                    src="/images/LOVE.jpg"
                    fill
                    priority
                    alt="Background"
                    className="object-cover"
                />
                <div className="absolute inset-0 bg-black/40" />
            </div>

            <div className="relative z-10">
                <Navbar className="fixed top-0 w-full z-50" />

                <div className="relative h-[350px] md:h-[450px] pt-16">
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                        <motion.h1
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-white text-3xl md:text-5xl font-bold text-center mb-6 drop-shadow-lg"
                        >
                            Discover events for all the things you love!
                        </motion.h1>
                        <SearchBar onSearch={handleSearch} initialValue={initialSearchValue} />
                    </div>
                </div>

                <div className="max-w-7xl mx-auto px-4 pt-4 pb-8">
                    <Suspense fallback={<LoadingSkeleton />}>
                        <Events />
                    </Suspense>
                </div>
            </div>
        </div>
    );
}

export default function EventsPage() {
    return (
        <Suspense fallback={<LoadingSkeleton />}>
            <ExploreContent />
        </Suspense>
    );
}