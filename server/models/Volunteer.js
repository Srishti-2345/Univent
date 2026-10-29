import mongoose from "mongoose";

const volunteerSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: [true, "Event ID is required"],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    roleTitle: {
      type: String,
      required: [true, "Role or task title is required"],
      trim: true,
      maxlength: 100,
    },
    taskDescription: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["assigned", "confirmed", "completed", "cancelled"],
      default: "assigned",
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

// One volunteer record per user per event — prevents duplicate assignments
volunteerSchema.index({ eventId: 1, userId: 1 }, { unique: true });

export default mongoose.model("Volunteer", volunteerSchema);

