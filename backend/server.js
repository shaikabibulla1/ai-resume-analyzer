const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const path = require("path");

const connectDB = require("./config/db");
const User = require("./user");
const Analysis = require("./analysis");

const app = express();

app.use(cors());
app.use(express.json());

// Connect MongoDB
connectDB();

// Upload Folder
const upload = multer({
  dest: "uploads/"
});

// ==========================
// AUTH MIDDLEWARE
// ==========================

const auth = (req, res, next) => {
  const token = req.headers.authorization;

  if (!token) {
    return res.status(401).json({
      message: "No token provided"
    });
  }

  try {
    const decoded = jwt.verify(token, "secretkey");
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      message: "Invalid token"
    });
  }
};

// ==========================
// REGISTER
// ==========================

app.post("/register", async (req, res) => {
  try {
    const { email, password } = req.body;

    const existing = await User.findOne({ email });

    if (existing) {
      return res.json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      email,
      password: hashedPassword
    });

    await user.save();

    res.json({
      message: "User registered successfully"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Register failed"
    });
  }
});

// ==========================
// LOGIN
// ==========================

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.json({
        message: "User not found"
      });
    }

    const match = await bcrypt.compare(
      password,
      user.password
    );

    if (!match) {
      return res.json({
        message: "Wrong password"
      });
    }

    const token = jwt.sign(
      {
        id: user._id
      },
      "secretkey",
      {
        expiresIn: "7d"
      }
    );

    res.json({
      token
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Login failed"
    });
  }
});

// ==========================
// ANALYZE RESUME
// ==========================

app.post(
  "/analyze",
  auth,
  upload.single("resume"),
  async (req, res) => {
    try {
      const fullPath = path.resolve(req.file.path);

      const response = await axios.post(
        "http://127.0.0.1:5001/analyze",
        {
          filePath: fullPath,
          jobDesc: req.body.jobDesc
        }
      );

      const result = response.data;

      await Analysis.create({
        userId: req.user.id,
        score: result.score,
        matchedSkills: result.matchedSkills,
        missingSkills: result.missingSkills
      });

      res.json(result);

    } catch (err) {
      console.error(err);
      res.status(500).json({
        message: "Analysis failed"
      });
    }
  }
);

// ==========================
// HISTORY
// ==========================

app.get("/history", auth, async (req, res) => {
  try {
    const history = await Analysis.find({
      userId: req.user.id
    }).sort({
      date: -1
    });

    res.json(history);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "History fetch failed"
    });
  }
});

// ==========================
// COMPARE RESUMES
// ==========================

app.post(
  "/compare",
  auth,
  upload.fields([
    { name: "resume1" },
    { name: "resume2" }
  ]),
  async (req, res) => {
    try {

      const file1 = path.resolve(
        req.files.resume1[0].path
      );

      const file2 = path.resolve(
        req.files.resume2[0].path
      );

      const jobDesc = req.body.jobDesc;

      const response1 = await axios.post(
        "http://127.0.0.1:5001/analyze",
        {
          filePath: file1,
          jobDesc
        }
      );

      const response2 = await axios.post(
        "http://127.0.0.1:5001/analyze",
        {
          filePath: file2,
          jobDesc
        }
      );

      const result1 = response1.data;
      const result2 = response2.data;

      let better = "Equal";

      if (
        result1.score >
        result2.score
      ) {
        better = "Resume 1";
      }

      if (
        result2.score >
        result1.score
      ) {
        better = "Resume 2";
      }

      res.json({
        resume1: result1,
        resume2: result2,
        better
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({
        message: "Comparison failed"
      });
    }
  }
);

// ==========================
// ROOT ROUTE
// ==========================

app.get("/", (req, res) => {
  res.send("AI Resume Analyzer Backend Running 🚀");
});

// ==========================
// SERVER
// ==========================

const PORT = 5000;

app.listen(PORT, () => {
  console.log(
    `Backend running on http://localhost:${PORT}`
  );
});

// Centralized error handler
const errorHandler = require("./errorHandler");
app.use(errorHandler);

// Handle uncaught exceptions and unhandled rejections
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});
