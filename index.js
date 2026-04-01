// // index.js
// import express from "express";
// import cookieParser from "cookie-parser";
// import dotenv from "dotenv";
// import mustacheExpress from "mustache-express";
// import path from "path";
// import { fileURLToPath } from "url";

// // import authRoutes from "./routes/auth.js"; // (optional - if you already had this)
// import courseRoutes from "./routes/courses.js"; // JSON API
// import sessionRoutes from "./routes/sessions.js"; // JSON API
// import bookingRoutes from "./routes/bookings.js"; // JSON API
// import viewRoutes from "./routes/views.js"; // <-- NEW: SSR pages
// import { attachDemoUser } from "./middlewares/demoUser.js";

// import { initDb } from "./models/_db.js";
// await initDb();

// dotenv.config();

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// const app = express();

// // View engine (Mustache)
// app.engine(
//   "mustache",
//   mustacheExpress(path.join(__dirname, "views", "partials"), ".mustache")
// );
// app.set("view engine", "mustache");
// app.set("views", path.join(__dirname, "views"));

// // Body parsing for forms (no body-parser package)
// app.use(express.urlencoded({ extended: false }));
// app.use(express.json());
// app.use(cookieParser());

// // Static assets
// app.use("/static", express.static(path.join(__dirname, "public")));

// // Attach a demo user to req/res.locals so pages can show a logged-in user
// app.use(attachDemoUser);

// // Health
// app.get("/health", (req, res) => res.json({ ok: true }));

// // JSON API routes
// // app.use('/auth', authRoutes);
// app.use("/courses", courseRoutes);
// app.use("/sessions", sessionRoutes);
// app.use("/bookings", bookingRoutes);
// app.use("/views", viewRoutes);

// // 404 & 500
// export const not_found = (req, res) =>
//   res.status(404).type("text/plain").send("404 Not found.");
// export const server_error = (err, req, res, next) => {
//   console.error(err);
//   res.status(500).type("text/plain").send("Internal Server Error.");
// };
// app.use(not_found);
// app.use(server_error);

// const PORT = process.env.PORT || 3000;
// app.listen(PORT, () => console.log(`Yoga booking running`, `port ${PORT}`));

// index.js
//import "../loadEnv.js";
import express from "express";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import mustacheExpress from "mustache-express";
import path from "path";
import { fileURLToPath } from "url";
import jwt from "jsonwebtoken"

// import authRoutes from './routes/auth.js';
import adminRouter from "./routes/admin.js" //New Admin Route. Added for the Admin Dashboard.
import courseRoutes from "./routes/courses.js";
import sessionRoutes from "./routes/sessions.js";
import bookingRoutes from "./routes/bookings.js";
import viewRoutes from "./routes/views.js";
//import { attachDemoUser } from "./middlewares/demoUser.js"; not in use now registration > log in added
import { initDb } from "./models/_db.js";
import { verify, requireInstructor } from "./auth/auth.js";//To authorise instructors for admin section.

//for .env file
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const app = express();

// View engine (Mustache)
app.engine(
  "mustache",
  mustacheExpress(path.join(__dirname, "views", "partials"), ".mustache")
);
app.set("view engine", "mustache");
app.set("views", path.join(__dirname, "views"));

// Body parsing
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(cookieParser());


//decodes the JWT on each request and stores the logged‑in user in res.locals.user.//
app.use((req, res, next) => {
  const token = req.cookies?.jwt;

  if (!token) {
    res.locals.user = null;
    return next();
  }

  try {
    res.locals.user = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch {
    res.locals.user = null;
  }

  next();
});


// Static
app.use("/static", express.static(path.join(__dirname, "public")));

// Demo user
//app.use(attachDemoUser); not in use anymore

// Health
app.get("/health", (req, res) => res.json({ ok: true }));

// SSR view routes
app.use("/", viewRoutes);//moved

// JSON API routes
// app.use('/auth', authRoutes);
//app.use("/admin", adminRouter);//Admin Route prior to authentication
app.use("/admin", verify, requireInstructor, adminRouter)
/*The full admin section is only accessable to instructors. There are two layers of protection,
  verify ensures that only logged in users can access the admin section. the requireInstructor
  function ensures that only instructors can access the admin section. Overall:
    Only logged in instructors can access the admin section. */
app.use("/courses", courseRoutes);
app.use("/sessions", sessionRoutes);
app.use("/bookings", bookingRoutes);

// Errors
export const not_found = (req, res) =>
  res.status(404).type("text/plain").send("404 Not found.");
export const server_error = (err, req, res, next) => {
  console.error(err);
  res.status(500).type("text/plain").send("Internal Server Error.");
};
app.use(not_found);
app.use(server_error);

// Only start the server outside tests
if (process.env.NODE_ENV !== "test") {
  await initDb();
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () =>
    console.log(`Yoga booking running on http://localhost:${PORT}`)
  );
}