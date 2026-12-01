const User = require("../models/User");

// GET /api/users/me
const getCurrentUser = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "User is not authenticated" });
    }

    const user = await User.findById(userId).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error("Error fetching user:", error);

    return res.status(500).json({
      message: "Unable to fetch user profile",
    });
  }
};

// PATCH /api/users/me
const updateCurrentUser = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "User is not authenticated" });
    }

    const { name, accessibility } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "Name cannot be empty" });
      }

      updates.name = name.trim();
    }

    if (accessibility !== undefined) {
      if (
        typeof accessibility !== "object" ||
        accessibility === null ||
        Array.isArray(accessibility)
      ) {
        return res.status(400).json({
          message: "Accessibility preferences must be an object",
        });
      }

      updates.accessibility = accessibility;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid profile fields were provided",
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    console.error("Error updating user:", error);

    return res.status(500).json({
      message: "Unable to update user profile",
    });
  }
};

module.exports = {
  getCurrentUser,
  updateCurrentUser,
};