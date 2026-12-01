const Assessment = require("../models/Assessment");

const submitAssessment = async (req, res) => {
  try {
    const data = req.body;

    const assessment = await Assessment.create({
      user: req.user._id,

      // Reading comprehension
      score: data.comprehensionScore ?? 0,
      accuracy: data.comprehensionScore ?? 0,
      correctAnswers: data.correctAnswers ?? 0,
      totalQuestions: data.totalQuestions ?? 0,

      // Eye tracking
      trackingQuality: data.trackingQuality ?? 0,
      blinks: data.blinks ?? 0,
      blinkRatePerMinute: data.blinkRatePerMinute ?? 0,
      averageBlinkDuration: data.averageBlinkDuration ?? 0,

      // Other results
      duration: data.duration ?? 0,
      gaze: data.gaze || {},
      answers: data.answers || [],
      assessmentType: "Eye Movement Assessment",
      completedAt: data.completedAt || new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Assessment saved successfully",
      data: assessment,
    });
  } catch (error) {
    console.error("Assessment saving error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = { submitAssessment };