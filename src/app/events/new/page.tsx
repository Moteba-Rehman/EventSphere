"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DatePickerDemo } from "@/components/ui/date-picker";
import Navbar from "@/components/navbar";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast"; // Add toast for notifications
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { motion } from "framer-motion"; // Add animations
import Image from "next/image";

export default function CreateEventPage() {
    const router = useRouter();

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [seats, setSeats] = useState(10);
    const [time, setTime] = useState("");
    const [category, setCategory] = useState("");
    const [venue, setVenue] = useState("");
    const [date, setDate] = useState("");

    // Add loading state
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form validation state
    const [errors, setErrors] = useState({
        title: "",
        description: "",
        seats: "",
        venue: "",
        date: "",
        time: "",
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        // Basic form validation
        let hasErrors = false;
        const newErrors = { ...errors };

        if (title.length < 3) {
            newErrors.title = "Title must be at least 3 characters long";
            hasErrors = true;
        }

        if (description.length < 10) {
            newErrors.description = "Description must be at least 10 characters long";
            hasErrors = true;
        }

        if (!venue || venue.trim().length < 3) {
            newErrors.venue = "Venue must be at least 3 characters long";
            hasErrors = true;
        }

        if (hasErrors) {
            setErrors(newErrors);
            setIsSubmitting(false);
            return;
        }

        const formData = new FormData();
        formData.append("title", title);
        formData.append("description", description);
        formData.append("price", "0");
        formData.append("seats", seats.toString());
        formData.append("date", date);
        formData.append("category", category);
        formData.append("time", time);
        formData.append("venue", venue);

        try {
            const response = await fetch("/api/events/create", {
                method: "POST",
                body: formData,
            });
            const data = await response.json();

            if (response.status === 201) {
                toast.success("Event created successfully!");
                router.push("/events");
            } else {
                toast.error(data.error || "Failed to create event");
            }
        } catch (error) {
            toast.error("An error occurred while creating the event");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen relative">
            <div className="fixed inset-0 z-0">
                <Image
                    src="/images/create-event-bg.png"
                    alt="Background"
                    fill
                    className="object-cover"
                    priority
                />
            </div>
            <Navbar className="relative w-full z-50" />
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-4xl mx-auto p-8 my-8 relative z-10"
            >
                <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-xl p-8">
                    <h2 className="text-3xl mb-8 text-gray-800 text-center" style={{ fontFamily: '"Cochocib Script Latin Pro", cursive' }}>
                        Create Your Event
                    </h2>
                    <form onSubmit={handleSubmit} className="space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Left Column */}
                            <div className="space-y-6">
                                <div>
                                    <label className="text-sm font-medium text-gray-700">
                                        Event Title *
                                    </label>
                                    <Input
                                        type="text"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        className="mt-1 transition-all duration-200 focus:ring-2 focus:ring-primary"
                                        placeholder="Enter event title"
                                        maxLength={50}
                                        required
                                    />
                                    {errors.title && (
                                        <p className="text-red-500 text-sm mt-1">{errors.title}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-700">
                                        Category *
                                    </label>
                                    <Select onValueChange={(val) => setCategory(val)}>
                                        <SelectTrigger className="mt-1">
                                            <SelectValue placeholder="Select category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="music">🎵 Music</SelectItem>
                                            <SelectItem value="sports">⚽ Sports</SelectItem>
                                            <SelectItem value="tech">💻 Tech</SelectItem>
                                            <SelectItem value="arts">🎨 Arts</SelectItem>
                                            <SelectItem value="other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-700">
                                        Description *
                                    </label>
                                    <textarea
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        className="mt-1 w-full rounded-md border border-gray-300 p-3 focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200"
                                        rows={4}
                                        placeholder="Describe your event..."
                                        maxLength={250}
                                        required
                                    />
                                    <p className="text-sm text-gray-500 mt-1">
                                        {description.length}/250 characters
                                    </p>
                                </div>
                            </div>

                            {/* Right Column */}
                            <div className="space-y-6">
                                <div>
                                    <label className="text-sm font-medium text-gray-700">
                                        Available Seats *
                                    </label>
                                    <Input
                                        type="number"
                                        value={seats}
                                        onChange={(e) => setSeats(Number(e.target.value))}
                                        onBlur={(e) => {
                                            if (Number(e.target.value) < 10) {
                                                e.target.value = "10";
                                                setSeats(10);
                                            }
                                        }}
                                        className="mt-1"
                                        min="10"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-700">
                                        Date & Time *
                                    </label>
                                    <div className="grid grid-cols-2 gap-4 mt-1">
                                        <DatePickerDemo
                                            onChange={(val) => {
                                                val && setDate(val.toString());
                                            }}
                                        />
                                        <Input
                                            type="time"
                                            value={time}
                                            onChange={(e) => setTime(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                            </div>
                        </div>

                        <div className="mt-8">
                            <label className="text-sm font-medium text-gray-700">
                                Venue *
                            </label>
                            <Input
                                type="text"
                                value={venue}
                                onChange={(e) => setVenue(e.target.value)}
                                className="mt-1 transition-all duration-200 focus:ring-2 focus:ring-primary"
                                placeholder="Enter venue address"
                                required
                            />
                            {errors.venue && (
                                <p className="text-red-500 text-sm mt-1">{errors.venue}</p>
                            )}
                        </div>

                        <div className="flex justify-end mt-8">
                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-8 py-3 rounded-lg transition-all duration-200 transform hover:scale-105"
                            >
                                {isSubmitting ? (
                                    <span className="flex items-center">
                                        <svg
                                            className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                                            xmlns="http://www.w3.org/2000/svg"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                        >
                                            <circle
                                                className="opacity-25"
                                                cx="12"
                                                cy="12"
                                                r="10"
                                                stroke="currentColor"
                                                strokeWidth="4"
                                            ></circle>
                                            <path
                                                className="opacity-75"
                                                fill="currentColor"
                                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                            ></path>
                                        </svg>
                                        Creating Event...
                                    </span>
                                ) : (
                                    "Create Event"
                                )}
                            </Button>
                        </div>
                    </form>
                </div>
            </motion.div>
        </div>
    );
}