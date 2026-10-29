import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/User.js";
import Club from "./models/Club.js";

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