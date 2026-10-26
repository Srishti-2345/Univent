require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("./models/User");

const seedSuperAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = process.env.SUPER_ADMIN_EMAIL.toLowerCase().trim();

    const existing = await User.findOne({ email });
    if (existing) {
      console.log("Super admin already exists. Nothing to do.");
      process.exit(0);
    }

    const hashedPassword = await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD, 10);

    await User.create({
      name: "Super Admin",
      email,
      password: hashedPassword,
      role: "super_admin",
    });

    console.log("Super admin created:", email);
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exit(1);
  }
};

seedSuperAdmin();