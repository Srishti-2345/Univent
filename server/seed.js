import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import crypto from "node:crypto";
import User from "./models/User.js";
import Club from "./models/Club.js";
import Event from "./models/Event.js";
import Registration from "./models/Registration.js";
import Volunteer from "./models/Volunteer.js";
import FinanceEntry from "./models/FinanceEntry.js";

dotenv.config();

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.\n");

    // ═══════════════════════════════════════════════════════════════
    // 1. SEED SUPER ADMIN (existing — unchanged)
    // ═══════════════════════════════════════════════════════════════

    const superAdminEmail = (process.env.SUPER_ADMIN_EMAIL || "superadmin@univent.local")
      .toLowerCase()
      .trim();
    const superAdminPass = process.env.SUPER_ADMIN_PASSWORD || "Hugalala123";

    let superAdmin = await User.findOne({ email: superAdminEmail });
    if (!superAdmin) {
      const hashedPassword = await bcrypt.hash(superAdminPass, 10);
      superAdmin = await User.create({
        name: "Super Admin",
        email: superAdminEmail,
        password: hashedPassword,
        role: "super_admin",
      });
      console.log("1. Super admin created:", superAdmin.email);
    } else {
      console.log("1. Super admin already exists:", superAdmin.email);
    }


    // ═══════════════════════════════════════════════════════════════
    // 2. SEED DEFAULT ACTIVE CLUB (existing — unchanged)
    // ═══════════════════════════════════════════════════════════════

    const clubName = process.env.DEMO_CLUB_NAME || "OSC";
    const adminEmail = (process.env.DEMO_CLUB_ADMIN_EMAIL || "admin.osc@univent.local").toLowerCase().trim();

    let activeClub = await Club.findOne({ name: clubName });
    if (!activeClub) {
      activeClub = await Club.create({
        name: clubName,
        slug: "Learn-Foster-Express",
        description: "Official University Club for all Technical Events and Workshops",
        category: "Technical",
        facultyCoordinator: "Dr.Monit Kapoor",
        contactEmail: `contact.${clubName}@univent.local`.toLowerCase().trim(),
        adminEmail: adminEmail,
        status: "active",
        createdBy: superAdmin._id,
      });
      console.log("2. Default active club created:", activeClub.name, "| ID:", activeClub._id);
    } else {
      console.log("2. Default active club already exists:", activeClub.name, "| ID:", activeClub._id);
    }


    // ═══════════════════════════════════════════════════════════════
    // 3. SEED CLUB ADMIN (existing — unchanged)
    // ═══════════════════════════════════════════════════════════════

    const clubAdminEmail = activeClub.adminEmail;

    if (!clubAdminEmail) {
      throw new Error(`Club "${activeClub.name}" has no club admin email.`);
    }

    let clubAdmin = await User.findOne({ email: clubAdminEmail });
    if (!clubAdmin) {
      const clubAdminPass = process.env.CLUB_ADMIN_PASS || "OSCadmin123";
      const hashedClubPass = await bcrypt.hash(clubAdminPass, 10);

      clubAdmin = await User.create({
        name: `${activeClub.name} Admin`,
        email: clubAdminEmail,
        password: hashedClubPass,
        role: "club_admin",
        clubId: activeClub._id,
      });
      console.log("3. Club admin created:", clubAdmin.email, "-> Linked to clubId:", activeClub._id);
    } else {

      if (!clubAdmin.clubId || !clubAdmin.clubId.equals(activeClub._id)) {
        clubAdmin.clubId = activeClub._id;
        clubAdmin.role = "club_admin";
        await clubAdmin.save();
        console.log("3. Existing user updated to club_admin for:", activeClub.name);
      } else {
        console.log("3. Club admin already exists:", clubAdmin.email);
      }
    }


    // ═══════════════════════════════════════════════════════════════
    // 4. SEED DEMO STUDENT (existing — unchanged)
    // ═══════════════════════════════════════════════════════════════

    const studentEmail = (process.env.DEMO_STUDENT_EMAIL || "demostudent@univent.local")
      .toLowerCase()
      .trim();

    let demoStudent = await User.findOne({ email: studentEmail });
    if (!demoStudent) {
      const studentPass = process.env.DEMO_STUDENT_PASSWORD || "Student123";
      const hashedStudentPass = await bcrypt.hash(studentPass, 10);

      demoStudent = await User.create({
        name: "Demo Student",
        email: studentEmail,
        password: hashedStudentPass,
        role: "student",
        rollNumber: "2410990001",
      });
      console.log("4. Demo student created:", demoStudent.email);
    } else {
      console.log("4. Demo student already exists:", demoStudent.email);
    }


    // ═══════════════════════════════════════════════════════════════
    // 5. SEED DEMO EVENT (NEW — published, upcoming, linked to club)
    // ═══════════════════════════════════════════════════════════════
    // Why? Without an event, you can't demo registrations, check-in,
    // certificates, volunteers, or finances. This creates one
    // ready-to-use published event.

    const demoEventTitle = "Annual Hackathon 2026";

    let demoEvent = await Event.findOne({ title: demoEventTitle, clubId: activeClub._id });
    if (!demoEvent) {
      demoEvent = await Event.create({
        title: demoEventTitle,
        description: "A 24-hour collaborative software engineering competition. Build, pitch, and win prizes!",
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
        location: "Main Campus Auditorium & Lab Block 3",
        capacity: 100,
        status: "upcoming",
        visibility: "published",
        registrationCount: 0,
        clubId: activeClub._id,
        createdBy: clubAdmin._id,
      });

      // Also link it to the club's eventIds array
      await Club.findByIdAndUpdate(activeClub._id, {
        $addToSet: { eventIds: demoEvent._id },
      });

      console.log("5. Demo event created:", demoEvent.title, "| ID:", demoEvent._id);
    } else {
      console.log("5. Demo event already exists:", demoEvent.title, "| ID:", demoEvent._id);
    }


    // ═══════════════════════════════════════════════════════════════
    // 6. SEED REGISTRATION + CHECK-IN (NEW)
    // ═══════════════════════════════════════════════════════════════
    // Why? The certificate controller (F8) requires:
    //   - An active registration for the student
    //   - checkedInAt to be set (eligibility check)
    // Without this, certificate generation returns 403/404.

    let demoRegistration = await Registration.findOne({
      eventId: demoEvent._id,
      userId: demoStudent._id,
    });

    if (!demoRegistration) {
      const checkInToken = crypto.randomBytes(32).toString("base64url");

      demoRegistration = await Registration.create({
        eventId: demoEvent._id,
        userId: demoStudent._id,
        status: "active",
        checkInToken,
        checkedInAt: new Date(), // Already checked in — so certificate works
      });

      // Increment the event's registration count
      await Event.findByIdAndUpdate(demoEvent._id, { $inc: { registrationCount: 1 } });

      console.log("6. Demo registration + check-in created for:", demoStudent.email);
    } else {
      console.log("6. Demo registration already exists for:", demoStudent.email);
    }


    // ═══════════════════════════════════════════════════════════════
    // 7. SEED VOLUNTEER ASSIGNMENT (NEW — F7)
    // ═══════════════════════════════════════════════════════════════
    // Why? Proves F7 works with real data. Assigns the demo student
    // as a volunteer for the event with a specific duty.

    let demoVolunteer = await Volunteer.findOne({
      eventId: demoEvent._id,
      userId: demoStudent._id,
    });

    if (!demoVolunteer) {
      demoVolunteer = await Volunteer.create({
        eventId: demoEvent._id,
        userId: demoStudent._id,
        roleTitle: "Registration & Badge Desk",
        taskDescription: "Manage QR token check-in at the entrance and distribute event badges to attendees.",
        status: "confirmed",
        assignedBy: clubAdmin._id,
      });
      console.log("7. Demo volunteer assignment created:", demoVolunteer.roleTitle);
    } else {
      console.log("7. Demo volunteer already exists for:", demoStudent.email);
    }


    // ═══════════════════════════════════════════════════════════════
    // 8. SEED FINANCE ENTRIES (NEW — F9)
    // ═══════════════════════════════════════════════════════════════
    // Why? Proves F9 works with real data. Creates one sponsor and
    // one expense so the budget summary shows a positive net balance.

    const sponsorTitle = "TechCorp Title Sponsorship";
    let demoSponsor = await FinanceEntry.findOne({ eventId: demoEvent._id, title: sponsorTitle });
    if (!demoSponsor) {
      demoSponsor = await FinanceEntry.create({
        eventId: demoEvent._id,
        type: "sponsor",
        title: sponsorTitle,
        category: "sponsorship_title",
        amount: 50000,
        status: "received",
        notes: "Includes company banner placement and keynote speaker slot.",
        createdBy: clubAdmin._id,
      });
      console.log("8a. Demo sponsor created:", demoSponsor.title, "| ₹", demoSponsor.amount);
    } else {
      console.log("8a. Demo sponsor already exists:", sponsorTitle);
    }

    const expenseTitle = "Lunch & Evening Refreshments";
    let demoExpense = await FinanceEntry.findOne({ eventId: demoEvent._id, title: expenseTitle });
    if (!demoExpense) {
      demoExpense = await FinanceEntry.create({
        eventId: demoEvent._id,
        type: "expense",
        title: expenseTitle,
        category: "food_refreshment",
        amount: 22000,
        status: "paid",
        notes: "Catering for 100 participants — lunch + tea + evening snacks.",
        createdBy: clubAdmin._id,
      });
      console.log("8b. Demo expense created:", demoExpense.title, "| ₹", demoExpense.amount);
    } else {
      console.log("8b. Demo expense already exists:", expenseTitle);
    }


    // ═══════════════════════════════════════════════════════════════
    console.log("\n✅ Seeding completed successfully.");
    console.log("\n📋 Quick reference:");
    console.log(`   Super Admin  : ${superAdminEmail} / ${superAdminPass}`);
    console.log(`   Club Admin   : ${clubAdminEmail} / ${process.env.CLUB_ADMIN_PASS || "OSCadmin123"}`);
    console.log(`   Demo Student : ${studentEmail} / ${process.env.DEMO_STUDENT_PASSWORD || "Student123"}`);
    console.log(`   Demo Event ID: ${demoEvent._id}`);
    console.log(`   Budget       : ₹50,000 sponsors - ₹22,000 expenses = ₹28,000 net`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedDatabase();
