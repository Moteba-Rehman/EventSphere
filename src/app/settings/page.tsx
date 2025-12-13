"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { User, Shield, Mail, Lock, Eye } from "lucide-react";
import Navbar from "@/components/navbar";
import { useSession } from "next-auth/react";
import axios from "axios";
import { toast } from "react-hot-toast";

interface UserSettings {
    public_email: boolean;
    public_profile: boolean;
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SettingsPage() {
    const { data: session, update } = useSession();
    const [isUpdatingUsername, setIsUpdatingUsername] = useState(false);
    const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
    const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
    const [userSettings, setUserSettings] = useState<UserSettings | null>(null);

    const usernameRef = useRef<HTMLInputElement>(null);
    const emailRef = useRef<HTMLInputElement>(null);
    const currentPasswordRef = useRef<HTMLInputElement>(null);
    const newPasswordRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (session?.user.id) {
            const fetchUserSettings = async () => {
                try {
                    const { data } = await axios.get(`/api/user/${session.user.id}`);
                    if (data.success) {
                        setUserSettings(data.user);
                    } else {
                        toast.error("Failed to load user settings.");
                    }
                } catch (error) {
                    toast.error("An error occurred while fetching user settings.");
                }
            };

            fetchUserSettings();
        }
    }, [session?.user.id]);

    const handleUsernameChange = async () => {
        const username = usernameRef.current?.value.trim();
        if (!username || username.length < 5) {
            toast.error("The username must be at least 5 characters long!");
            return;
        }

        try {
            setIsUpdatingUsername(true);
            const { data } = await axios.put(`/api/user/${session?.user.id}`, { username });
            if (data.success) {
                toast.success("Username updated successfully!");
                update(); // Optionally update session data
            } else {
                toast.error("Failed to update username.");
            }
        } catch {
            toast.error("An error occurred while updating username.");
        } finally {
            setIsUpdatingUsername(false);
        }
    };

    const handleEmailChange = async () => {
        const email = emailRef.current?.value.trim();
        if (!email || !emailRegex.test(email)) {
            toast.error("Please enter a valid email address!");
            return;
        }

        try {
            setIsUpdatingEmail(true);
            const { data } = await axios.put(`/api/user/${session?.user.id}`, { email });
            if (data.success) {
                toast.success("Email updated successfully!");
                update();
            } else {
                toast.error("Failed to update email.");
            }
        } catch {
            toast.error("An error occurred while updating email.");
        } finally {
            setIsUpdatingEmail(false);
        }
    };

    const handlePasswordChange = async () => {
        const currentPassword = currentPasswordRef.current?.value;
        const newPassword = newPasswordRef.current?.value;

        if (!newPassword || newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
            toast.error("Password must be at least 8 characters, with at least one uppercase letter and one number.");
            return;
        }

        try {
            setIsUpdatingPassword(true);
            const { data } = await axios.put(`/api/user/${session?.user.id}`, {
                currentPassword,
                newPassword,
            });

            if (data.success) {
                toast.success("Password updated successfully!");
            } else {
                console.log(data.message)
                toast.error(data.message || "Failed to update password.");
            }
        } catch {
            toast.error("An error occurred while updating password.");
        } finally {
            setIsUpdatingPassword(false);
        }
    };

    const handleSwitchChange = async (field: "public_email" | "public_profile", value: boolean) => {
        try {
            const { data } = await axios.put(`/api/user/${session?.user.id}`, { [field]: value });
            if (data.success) {
                toast.success(`${field.replace("_", " ")} updated successfully!`);
            } else {
                toast.error(`Failed to update ${field.replace("_", " ")}.`);
            }
        } catch {
            toast.error("An error occurred while updating privacy settings.");
        }
    };

    return (
        <>
            <Navbar />
            <div className="min-h-screen bg-background pt-20 pb-12">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-8"
                    >
                        <div className="text-center sm:text-left">
                            <h1 className="text-4xl font-bold tracking-tight mb-2">Settings</h1>
                            <p className="text-muted-foreground text-lg">
                                Manage your account settings and preferences.
                            </p>
                        </div>

                        <Tabs defaultValue="account" className="w-full">
                            <div className="flex justify-center sm:justify-start mb-6">
                                <TabsList className="inline-flex h-12 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground w-full sm:w-auto">
                                    {[
                                        { value: "account", label: "Account", icon: User },
                                        { value: "privacy", label: "Privacy", icon: Shield },
                                    ].map(({ value, label, icon: Icon }) => (
                                        <TabsTrigger
                                            key={value}
                                            value={value}
                                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-6 py-2 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
                                        >
                                            <Icon className="h-4 w-4" />
                                            {label}
                                        </TabsTrigger>
                                    ))}
                                </TabsList>
                            </div>

                            <TabsContent value="account" className="mt-6 space-y-6">
                                <div className="grid gap-6 md:grid-cols-2">
                                    <Card className="shadow-md">
                                        <CardHeader className="pb-4">
                                            <div className="flex items-center gap-2">
                                                <User className="h-5 w-5 text-primary" />
                                                <CardTitle className="text-xl">Username</CardTitle>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="username">Username</Label>
                                                <Input
                                                    id="username"
                                                    defaultValue={session?.user.username}
                                                    className="h-11"
                                                    ref={usernameRef}
                                                    disabled={isUpdatingUsername}
                                                />
                                            </div>
                                            <Button
                                                className="w-full"
                                                onClick={handleUsernameChange}
                                                disabled={isUpdatingUsername}
                                            >
                                                {isUpdatingUsername ? "Updating..." : "Update Username"}
                                            </Button>
                                        </CardContent>
                                    </Card>

                                    <Card className="shadow-md">
                                        <CardHeader className="pb-4">
                                            <div className="flex items-center gap-2">
                                                <Mail className="h-5 w-5 text-primary" />
                                                <CardTitle className="text-xl">Email</CardTitle>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="email">Email</Label>
                                                <Input 
                                                    id="email"
                                                    type="email"
                                                    defaultValue={session?.user.email} 
                                                    className="h-11" 
                                                    ref={emailRef} 
                                                    disabled={isUpdatingEmail} 
                                                />
                                            </div>
                                            <Button 
                                                className="w-full" 
                                                onClick={handleEmailChange} 
                                                disabled={isUpdatingEmail}
                                            >
                                                {isUpdatingEmail ? "Updating..." : "Update Email"}
                                            </Button>
                                        </CardContent>
                                    </Card>

                                    <Card className="md:col-span-2 shadow-md">
                                        <CardHeader className="pb-4">
                                            <div className="flex items-center gap-2">
                                                <Lock className="h-5 w-5 text-primary" />
                                                <CardTitle className="text-xl">Password</CardTitle>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <div className="space-y-2">
                                                    <Label htmlFor="current-password">Current Password</Label>
                                                    <Input 
                                                        id="current-password"
                                                        type="password" 
                                                        className="h-11" 
                                                        ref={currentPasswordRef} 
                                                        disabled={isUpdatingPassword} 
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="new-password">New Password</Label>
                                                    <Input 
                                                        id="new-password"
                                                        type="password" 
                                                        className="h-11" 
                                                        ref={newPasswordRef} 
                                                        disabled={isUpdatingPassword} 
                                                    />
                                                </div>
                                            </div>
                                            <Button 
                                                className="w-full" 
                                                onClick={handlePasswordChange} 
                                                disabled={isUpdatingPassword}
                                            >
                                                {isUpdatingPassword ? "Changing..." : "Change Password"}
                                            </Button>
                                        </CardContent>
                                    </Card>
                                </div>
                            </TabsContent>

                            <TabsContent value="privacy" className="mt-6 space-y-6">
                                <div className="grid gap-6">
                                    <Card className="shadow-md">
                                        <CardContent className="p-6">
                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                                <div className="space-y-1 flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <Eye className="h-5 w-5 text-primary" />
                                                        <h4 className="font-semibold text-lg">Profile Visibility</h4>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground ml-7">
                                                        Make your profile visible to everyone
                                                    </p>
                                                </div>
                                                <div className="ml-7 sm:ml-0">
                                                    <Switch 
                                                        defaultChecked={userSettings?.public_profile} 
                                                        onCheckedChange={(value) => handleSwitchChange("public_profile", value)} 
                                                    />
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    <Card className="shadow-md">
                                        <CardContent className="p-6">
                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                                <div className="space-y-1 flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <Mail className="h-5 w-5 text-primary" />
                                                        <h4 className="font-semibold text-lg">Public Email</h4>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground ml-7">
                                                        Show your email on your public profile
                                                    </p>
                                                </div>
                                                <div className="ml-7 sm:ml-0">
                                                    <Switch 
                                                        defaultChecked={userSettings?.public_email} 
                                                        onCheckedChange={(value) => handleSwitchChange("public_email", value)} 
                                                    />
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>
                            </TabsContent>
                        </Tabs>
                    </motion.div>
                </div>
            </div>
        </>
    )
}