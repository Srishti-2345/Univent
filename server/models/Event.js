import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    location: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    // Optional for compatibility with event documents created before clubs were introduced.
        // Stores metadata for the event poster.
    // The actual image file is stored in object storage.
    coverAsset: {
      objectKey: { type: String, trim: true },
      contentType: { type: String, trim: true },
      size: { type: Number, min: 1 },
      originalName: { type: String, trim: true },
    },
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", default: null, index: true },
    status: {
      type: String,
      enum: ["upcoming", "ongoing", "completed", "cancelled"],
      default: "upcoming",
    },
    visibility: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    registrationCount: { type: Number, default: 0, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

eventSchema.index({ date: 1, status: 1 });

export default mongoose.model("Event", eventSchema);
