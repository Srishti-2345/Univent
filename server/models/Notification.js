import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["registration_confirmation", "event_update", "event_reminder"], required: true },
    dedupeKey: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    registrationId: { type: mongoose.Schema.Types.ObjectId, ref: "Registration", default: null },
    status: { type: String, enum: ["pending", "processing", "sent", "failed", "skipped"], default: "pending", index: true },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now, index: true },
    leaseExpiresAt: { type: Date, default: null, index: true },
    sentAt: { type: Date, default: null },
    providerMessageId: { type: String, default: null },
    lastError: { type: String, default: null, maxlength: 500 },
  },
  { timestamps: true }
);

notificationSchema.index({ status: 1, nextAttemptAt: 1, createdAt: 1 });

export default mongoose.model("Notification", notificationSchema);
