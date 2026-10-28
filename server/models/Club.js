import mongoose from "mongoose";

const clubSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, trim: true, default: "" },
    category: { type: String, trim: true, default: "" },
    facultyCoordinator: { type: String, trim: true, default: "" },
    contactEmail: { type: String, trim: true, lowercase: true, default: "" },
    adminEmail: { type: String, trim: true, lowercase: true, default: "admin" },
    eventIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Event" }],
    status: {
      type: String,
      enum: ["pending", "active", "suspended"],
      default: "pending",
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("Club", clubSchema);
