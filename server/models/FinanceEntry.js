import mongoose from "mongoose";

const validCategories = [
  // Sponsor tiers
  "sponsorship_title",
  "sponsorship_gold",
  "sponsorship_silver",
  "sponsorship_inkind",
  // Expense categories
  "venue",
  "food_refreshment",
  "printing_marketing",
  "prizes_swag",
  "technical_equipment",
  "travel_logistics",
  "other",
];

const financeEntrySchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: [true, "Event ID is required"],
      index: true,
    },
    type: {
      type: String,
      enum: ["sponsor", "expense"],
      required: [true, "Type must be sponsor or expense"],
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: 150,
    },
    category: {
      type: String,
      enum: validCategories,
      required: [true, "Category is required"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0, "Amount cannot be negative"],
    },
    status: {
      type: String,
      enum: ["planned", "received", "paid", "cancelled"],
      default: "planned",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("FinanceEntry", financeEntrySchema);

