import mongoose from "mongoose";

const eventFeedbackSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    comment: { type: String, trim: true, maxlength: 1000, default: "" },
  },
  { timestamps: true }
);

eventFeedbackSchema.index({ eventId: 1, userId: 1 }, { unique: true });
eventFeedbackSchema.index({ eventId: 1, createdAt: -1 });

export default mongoose.model("EventFeedback", eventFeedbackSchema);
