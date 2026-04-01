// auth/auth.js
//import "../loadEnv.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { UserModel } from "../models/userModel.js";

/*The login middleware - 
  this retrieves the username and password from the request, looks up the username in the users.db,
  verifies the credentials, creates a JWT, sets a cookie with JTT and secure options and calls next(),
  completing the login process.  */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {}; 

    if (!email || !password) {
      return res.status(400).render("login", { error: "Email and password required" });
    }

    const user = await UserModel.findByEmail(email);
    if (!user) {
      return res.status(403).render("login", { error: "Invalid credentials" });
    }

    const hashedPassword = user.passwordHash;
    if (!hashedPassword) {
      return res.status(403).render("login", { error: "Account missing password" });
    }

    const isValid = await bcrypt.compare(password, hashedPassword);
    if (!isValid) {
      return res.status(403).render("login", { error: "Invalid credentials" });
    }

    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) {
      console.error("ACCESS_TOKEN_SECRET is not set");
      return res.status(500).send("Server misconfiguration");
    }

    const payload = { _id: user._id, name: user.name, email: user.email, role: user.role };

    const accessToken = jwt.sign(payload, secret, { expiresIn: "1hr" }); //Increased to 1hr instead of 5 mins default in Lab 9
    res.cookie("jwt", accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 1000,
    });

    return next ? next() : res.redirect("/");
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).send("Internal Server Error");
  }
};

//403/401 errors assigned. Renders an error screen
export const verify = (req, res, next) => {
  const accessToken = req.cookies?.jwt;
  if (!accessToken) return res.status(403).render("403");

  try {
    const payload = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);
    req.user = payload;
    return next();
  } catch (e) {
    return res.status(401).render("403");
  }
};

//Authentication for Instructors
export const requireInstructor = (req, res, next) => {
  if (!req.user) {
    return res.status(403).send("Not authenticated");
  }

  if (req.user.role !== "instructor") {
    return res.status(403).render("403");
  }

  next();
};


//Logout
export const logout = (req, res) => {
  return res.clearCookie("jwt").redirect("/");
};


