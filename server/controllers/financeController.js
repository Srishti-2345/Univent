import mongoose from "mongoose";
import Event from "../models/Event.js";
import FinanceEntry from "../models/FinanceEntry.js";

//POST /api/finances/events/:eventId

const addFinanceEntry = async (req, res) => {
  const { eventId } = req.params;
  const { type, title, category, amount, status, notes } = req.body;

  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }
  if (!type || !["sponsor", "expense"].includes(type)) {
    return res.status(400).json({ success: false, message: "type must be 'sponsor' or 'expense'" });
  }
  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ success: false, message: "title is required" });
  }
  if (amount === undefined || typeof amount !== "number" || amount < 0) {
    return res.status(400).json({ success: false, message: "amount must be a non-negative number" });
  }

  try {
    // 1. Check event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // 2. Club-ownership guard
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    // 3. Create the entry
    const entry = await FinanceEntry.create({
      eventId,
      type,
      title: title.trim(),
      category: category || "other",
      amount,
      status: status || "planned",
      notes: notes?.trim() || "",
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: `${type === "sponsor" ? "Sponsor" : "Expense"} entry added`,
      data: entry,
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      // Extract the first validation error message for the user
      const firstError = Object.values(error.errors)[0]?.message || "Invalid data";
      return res.status(400).json({ success: false, message: firstError });
    }
    console.error("Finance entry creation failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

//GET /api/finances/events/:eventId

const getEventFinances = async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }

  try {
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // Club-ownership guard
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    const entries = await FinanceEntry.find({ eventId })
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    // Compute the budget summary — skip cancelled entries
    let totalSponsors = 0;
    let totalExpenses = 0;

    for (const entry of entries) {
      if (entry.status === "cancelled") continue;
      if (entry.type === "sponsor") totalSponsors += entry.amount;
      if (entry.type === "expense") totalExpenses += entry.amount;
    }

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          totalSponsors,
          totalExpenses,
          netBalance: totalSponsors - totalExpenses,
        },
        count: entries.length,
        entries,
      },
    });
  } catch (error) {
    console.error("Finance listing failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

//PATCH /api/finances/:entryId

const updateFinanceEntry = async (req, res) => {
  const { entryId } = req.params;
  if (!mongoose.isValidObjectId(entryId)) {
    return res.status(400).json({ success: false, message: "Invalid entry id" });
  }

  try {
    const entry = await FinanceEntry.findById(entryId);
    if (!entry) {
      return res.status(404).json({ success: false, message: "Finance entry not found" });
    }

    // Club ownership check via the event
    const event = await Event.findById(entry.eventId);
    if (req.user.role !== "super_admin" && String(event?.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    // Only allow updating safe fields
    const allowed = ["title", "category", "amount", "status", "notes", "type"];
    const updates = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        updates[field] = typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
      }
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: "Provide at least one field to update" });
    }

    const updated = await FinanceEntry.findByIdAndUpdate(entryId, { $set: updates }, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: "Finance entry updated",
      data: updated,
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      const firstError = Object.values(error.errors)[0]?.message || "Invalid data";
      return res.status(400).json({ success: false, message: firstError });
    }
    console.error("Finance entry update failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// DELETE /api/finances/:entryId

const deleteFinanceEntry = async (req, res) => {
  const { entryId } = req.params;
  if (!mongoose.isValidObjectId(entryId)) {
    return res.status(400).json({ success: false, message: "Invalid entry id" });
  }

  try {
    const entry = await FinanceEntry.findById(entryId);
    if (!entry) {
      return res.status(404).json({ success: false, message: "Finance entry not found" });
    }

    // Club ownership check
    const event = await Event.findById(entry.eventId);
    if (req.user.role !== "super_admin" && String(event?.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    await FinanceEntry.findByIdAndDelete(entryId);

    return res.status(200).json({
      success: true,
      message: "Finance entry deleted",
    });
  } catch (error) {
    console.error("Finance entry deletion failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { addFinanceEntry, getEventFinances, updateFinanceEntry, deleteFinanceEntry };

