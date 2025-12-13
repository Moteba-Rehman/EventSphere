"use client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import axios from "axios";
import { useSession } from "next-auth/react";
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2, User, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { toast } from "react-hot-toast";

export default function RegisterPage() {
    const { data: session } = useSession();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [errors, setErrors] = useState({
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    useEffect(() => {
        if (session) {
            router.replace('/');
        }
    }, [session, router]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
        // Clear error when user starts typing
        setErrors(prev => ({
            ...prev,
            [e.target.name]: ""
        }));
    };

    const validateForm = () => {
        let isValid = true;
        const newErrors = { ...errors };

        if (formData.username.length < 3) {
            newErrors.username = "Username must be at least 3 characters";
            isValid = false;
        }

        if (!formData.email.includes("@")) {
            newErrors.email = "Please enter a valid email";
            isValid = false;
        }

        if (formData.password.length < 8) {
            newErrors.password = "Password must be at least 8 characters";
            isValid = false;
        }

        if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = "Passwords do not match";
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!validateForm()) return;

        setIsLoading(true);

        try {
            await axios.post("/api/auth/register", {
                username: formData.username,
                email: formData.email,
                password: formData.password,
            });

            toast.success("Account created successfully!");
            router.push("/login");
        } catch (error) {
            toast.error("An error occurred");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative min-h-screen w-full flex items-center justify-center py-12 px-6 overflow-hidden"
        >
            <div
                className="absolute inset-0 bg-center bg-cover blur-sm scale-105"
                style={{ backgroundImage: "url('/images/create_account_background.jpg')" }}
            />
            <div className="absolute inset-0 bg-[#FFE1AF]/70" />

            <div className="relative z-10 w-full max-w-xl">
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="w-full bg-white/80 backdrop-blur-md border border-[#E2B59A]/60 shadow-lg rounded-2xl p-10"
                >
                    <div className="mb-8">
                        <h1 className="text-4xl font-bold text-[#B77466] mb-2">Create an account</h1>
                        <p className="text-[#957C62]">Wanna make plans? Get booking!</p>
                    </div>

                    <form onSubmit={onSubmit} className="space-y-6">
                        <div className="space-y-4">
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#B77466]" size={20} />
                                <Input
                                    type="text"
                                    name="username"
                                    placeholder="Username"
                                    value={formData.username}
                                    onChange={handleChange}
                                    className={`pl-10 bg-white/70 border-[#E2B59A]/60 text-[#4c3b31] placeholder:text-[#B77466]/60 ${errors.username ? 'border-red-500' : ''
                                        } focus-visible:ring-2 focus-visible:ring-[#B77466]/30 focus-visible:border-[#B77466]`}
                                    required
                                />
                                {errors.username && (
                                    <motion.p
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-red-500 text-sm mt-1"
                                    >
                                        {errors.username}
                                    </motion.p>
                                )}
                            </div>

                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#B77466]" size={20} />
                                <Input
                                    type="email"
                                    name="email"
                                    placeholder="Email address"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className={`pl-10 bg-white/70 border-[#E2B59A]/60 text-[#4c3b31] placeholder:text-[#B77466]/60 ${errors.email ? 'border-red-500' : ''
                                        } focus-visible:ring-2 focus-visible:ring-[#B77466]/30 focus-visible:border-[#B77466]`}
                                    required
                                />
                                {errors.email && (
                                    <motion.p
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-red-500 text-sm mt-1"
                                    >
                                        {errors.email}
                                    </motion.p>
                                )}
                            </div>

                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#B77466]" size={20} />
                                <Input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className={`pl-10 pr-10 bg-white/70 border-[#E2B59A]/60 text-[#4c3b31] placeholder:text-[#B77466]/60 ${errors.password ? 'border-red-500' : ''
                                        } focus-visible:ring-2 focus-visible:ring-[#B77466]/30 focus-visible:border-[#B77466]`}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#B77466] hover:text-[#a1665b]"
                                >
                                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                                {errors.password && (
                                    <motion.p
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-red-500 text-sm mt-1"
                                    >
                                        {errors.password}
                                    </motion.p>
                                )}
                            </div>

                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#B77466]" size={20} />
                                <Input
                                    type={showConfirmPassword ? "text" : "password"}
                                    name="confirmPassword"
                                    placeholder="Confirm password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    className={`pl-10 pr-10 bg-white/70 border-[#E2B59A]/60 text-[#4c3b31] placeholder:text-[#B77466]/60 ${errors.confirmPassword ? 'border-red-500' : ''
                                        } focus-visible:ring-2 focus-visible:ring-[#B77466]/30 focus-visible:border-[#B77466]`}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#B77466] hover:text-[#a1665b]"
                                >
                                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                                {errors.confirmPassword && (
                                    <motion.p
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-red-500 text-sm mt-1"
                                    >
                                        {errors.confirmPassword}
                                    </motion.p>
                                )}
                            </div>
                        </div>

                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-[#B77466] hover:bg-[#a1665b] text-[#FFE1AF] py-3 rounded-lg transition-all duration-200 border border-[#B77466]/60 shadow-md shadow-[#B77466]/20"
                        >
                            {isLoading ? (
                                <span className="flex items-center justify-center">
                                    <Loader2 className="animate-spin mr-2" size={20} />
                                    Creating account...
                                </span>
                            ) : (
                                "Create account"
                            )}
                        </Button>

                        <p className="text-center text-[#957C62]">
                            Already have an account?{" "}
                            <Link
                                href="/login"
                                className="text-[#B77466] hover:text-[#a1665b] transition-colors duration-200 font-semibold"
                            >
                                Sign in
                            </Link>
                        </p>
                    </form>
                </motion.div>
            </div>
        </motion.div>
    );
}