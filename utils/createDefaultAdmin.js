const User = require("../models/User");

async function createDefaultAdmin() {
    try {
        const adminExists = await User.findOne({ role: "admin" });
        if (adminExists) return;

        if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
            console.log("No ADMIN_EMAIL/ADMIN_PASSWORD set — skipping default admin creation.");
            return;
        }

        await User.create({
            name: "Admin",
            email: process.env.ADMIN_EMAIL,
            password: process.env.ADMIN_PASSWORD,
            role: "admin",
            isVerified: true
        });

        console.log(`Default admin created: ${process.env.ADMIN_EMAIL}`);
    } catch (error) {
        console.error("Failed to create default admin:", error.message);
    }
}

module.exports = createDefaultAdmin;
