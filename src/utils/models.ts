import { Schema, model, models } from "mongoose";

const userSchema = new Schema({
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    balance: { type: Number, required: true, default: 0 },
    role: { type: String, enum: ["user", "organizer", "admin"], default: "user" },
    public_email: { type: Boolean, required: true, default: false },
    public_profile: { type: Boolean, required: true, default: true },
    profilePicture: { type: String },
    refreshTokens: [{ type: String }],
    // Security fields for brute force protection
    failedLoginAttempts: { type: Number, default: 0 },
    accountLockedUntil: { type: Date },
    lastFailedLoginAttempt: { type: Date },
    createdAt: { type: Date, default: Date.now },
});

const eventSchema = new Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true }, // e.g., Music, Sports, Tech
    address: { type: String, required: true },
    city: { type: String, required: true },
    date: { type: Date, required: true },
    availableSeats: { type: Number, required: true },
    bookedSeats: { type: Number, default: 0 },
    price: { type: Number, default: 0 }, // Kept for backward compatibility - system now uses free reservations
    organizer: { type: Schema.Types.ObjectId, ref: "User" },
    imageUrl: { type: String, required: true },
    reviews: [{ type: Schema.Types.ObjectId, ref: "Review" }],
    createdAt: { type: Date, default: Date.now },
});

const bookingSchema = new Schema({
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    bookingDate: { type: Date, default: Date.now },
    numberOfSeats: { type: Number, required: true },
    status: { type: String, enum: ["reserved", "confirmed", "cancelled", "used"], default: "reserved" },
    // Ticket verification fields (Person C)
    ticketId: { type: String, unique: true, sparse: true }, // UUID from ticket payload
    qrSignature: { type: String }, // Store signature for anti-replay
    qrCodePath: { type: String }, // Path to QR code image file
    verifiedAt: { type: Date }, // When ticket was verified/used
    verificationAttempts: [{
        timestamp: { type: Date, default: Date.now },
        success: { type: Boolean },
        ipAddress: { type: String }
    }]
});

const calendarSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    googleCalendarId: { type: String },
    appleCalendarId: { type: String },
    eventsSynced: [{ type: Schema.Types.ObjectId, ref: "Event" }],
});

const reviewSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    reviewText: { type: String },
    rating: { type: Number, min: 1, max: 5, required: true },
    createdAt: { type: Date, default: Date.now },
});

const notificationSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ["booking", "payment", "reminder"], required: true },
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
});

const activityLogSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true },
    details: { type: String },
    createdAt: { type: Date, default: Date.now },
});

const UserModel = models.User || model("User", userSchema);
const EventModel = models.Event || model("Event", eventSchema);
const BookingModel = models.Booking || model("Booking", bookingSchema);
const CalendarModel = models.Calendar || model("Calendar", calendarSchema);
const ReviewModel = models.Review || model("Review", reviewSchema);
const NotificationModel = models.Notification || model("Notification", notificationSchema);
const ActivityLogModel = models.ActivityLog || model("ActivityLog", activityLogSchema);

export {
    UserModel,
    EventModel,
    BookingModel,
    CalendarModel,
    ReviewModel,
    NotificationModel,
    ActivityLogModel,
};