import User from "../models/User.model.js";
import bcrypt from "bcrypt";

export const seedInitialData = async () => {
  try {
    // 1. Ensure Admin User exists
    const adminEmail = "admin@instagram.com";
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (!existingAdmin) {
      const hashedAdminPassword = await bcrypt.hash("AdminPassword123!", 10);
      await User.create({
        username: "admin",
        fullName: "System Administrator",
        email: adminEmail,
        password: hashedAdminPassword,
        role: "admin",
        status: "active",
        isVerified: true,
        phoneNumber: "+919876543210",
        profilePicture: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
        subscription: {
          plan: "gold",
          status: "active",
        },
      });
      console.log("✅ Seeded Admin Account: admin@instagram.com / AdminPassword123!");
    } else {
      // Ensure admin has role admin
      if (existingAdmin.role !== "admin") {
        existingAdmin.role = "admin";
        await existingAdmin.save();
      }
    }

    // 2. Ensure Demo User exists
    const demoEmail = "user@instagram.com";
    const existingDemo = await User.findOne({ email: demoEmail });
    if (!existingDemo) {
      const hashedUserPassword = await bcrypt.hash("UserPassword123!", 10);
      await User.create({
        username: "testuser",
        fullName: "Test User",
        email: demoEmail,
        password: hashedUserPassword,
        role: "user",
        status: "active",
        isVerified: false,
        phoneNumber: "+919876543211",
        profilePicture: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
        subscription: {
          plan: "free",
          status: "active",
        },
      });
      console.log("✅ Seeded Demo User Account: user@instagram.com / UserPassword123!");
    }
  } catch (err) {
    console.error("Error seeding initial admin/user data:", err.message);
  }
};
