import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/User.js";
import Club from "./models/Club.js";
import Event from "./models/Event.js";

dotenv.config();

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    // 1. SEED SUPER ADMIN 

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
      if (process.env.SUPER_ADMIN_PASSWORD) {
        superAdmin.password = await bcrypt.hash(superAdminPass, 10);
        superAdmin.role = "super_admin";
        superAdmin.isActive = true;
        await superAdmin.save();
      }
      console.log("1. Super admin already exists:", superAdmin.email);
    }


    // 2. SEED DEFAULT ACTIVE CLUB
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


    // 3. SEED CLUB ADMIN (Linked to Active Club)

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
    } else if (
      !clubAdmin.clubId?.equals(activeClub._id)
      || clubAdmin.role !== "club_admin"
      || !clubAdmin.isActive
      || Boolean(process.env.CLUB_ADMIN_PASS)
    ) {
      clubAdmin.clubId = activeClub._id;
      clubAdmin.role = "club_admin";
      clubAdmin.isActive = true;
      if (process.env.CLUB_ADMIN_PASS) {
        clubAdmin.password = await bcrypt.hash(process.env.CLUB_ADMIN_PASS, 10);
      }
      await clubAdmin.save();
      console.log("3. Club admin account synchronized for:", activeClub.name);
    } else {
      console.log("3. Club admin already exists:", clubAdmin.email);
    }


    // 4. SEED DEMO STUDENT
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


    // 5. SEED THE DEMO CLUBS AND EVENTS USED BY THE CLIENT
    const clubSeeds = [
      { name: "Design Society", slug: "design-society", category: "Arts & culture", description: "A creative community for curious minds." },
      { name: "Tech Collective", slug: "tech-collective", category: "Technology", description: "Building ideas into things that matter." },
      { name: "Campus Music Lab", slug: "campus-music-lab", category: "Music", description: "Good sound, good people, no experience needed." },
      { name: "Outdoor Club", slug: "outdoor-club", category: "Wellness", description: "A little fresh air goes a long way." },
    ];

    const clubs = {};
    for (const seed of clubSeeds) {
      clubs[seed.slug] = await Club.findOneAndUpdate(
        { slug: seed.slug },
        { $set: { ...seed, status: "active", createdBy: superAdmin._id } },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
      );
    }

    const eventSeeds = [
      ["The After Hours Market", "An evening of local makers, student-run pop-ups, live music, and the kind of food you think about all week.", "2026-11-06T18:00:00.000Z", "The Quad", 240, "design-society"],
      ["Build Something Weekend", "48 hours, a team of makers, and a blank canvas. Bring an idea or just bring yourself.", "2026-11-12T09:00:00.000Z", "Innovation Hall", 120, "tech-collective"],
      ["A Softer Kind of Sunday", "An unplugged afternoon with student artists, warm light, and nowhere else you need to be.", "2026-11-15T16:30:00.000Z", "The Greenhouse", 90, "campus-music-lab"],
      ["Outside, Together", "A beginner-friendly trail walk with a picnic at the lookout. Transport and snacks are on us.", "2026-11-21T08:30:00.000Z", "North Trailhead", 36, "outdoor-club"],
      ["Make Room: Creative Lab", "A low-pressure workshop for trying a new medium, meeting a collaborator, and getting your hands messy.", "2026-11-25T14:00:00.000Z", "Studio 04", 60, "design-society"],
      ["Open Mic, Open Mind", "Poetry, half-finished songs, and stories worth sharing. Sign-ups are first come, first served.", "2026-12-02T19:00:00.000Z", "Café Common", 75, "campus-music-lab"],
    ];

    for (const [title, description, date, location, capacity, clubSlug] of eventSeeds) {
      await Event.findOneAndUpdate(
        { title },
        {
          $set: {
            title,
            description,
            date: new Date(date),
            location,
            capacity,
            clubId: clubs[clubSlug]._id,
            status: "upcoming",
            visibility: "published",
            createdBy: superAdmin._id,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
      );
    }
    console.log("5. Demo clubs and six published events are ready.");

    console.log("Seeding completed successfully.");
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedDatabase();