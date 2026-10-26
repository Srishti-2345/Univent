import Club from "../models/Club.js";
import Event from "../models/Event.js";

const getDashboardStats = async (req, res) => {
  try {
    const [totalClubs, totalEvents, upcomingEvents] = await Promise.all([
      Club.countDocuments(),
      Event.countDocuments(),
      Event.countDocuments({
        date: { $gte: new Date() },
        status: { $nin: ["cancelled", "completed"] },
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: { totalClubs, totalEvents, upcomingEvents },
    });
  } catch (error) {
    console.error("Dashboard statistics lookup failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { getDashboardStats };
