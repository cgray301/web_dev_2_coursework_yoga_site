// controllers/viewsController.js
import { CourseModel } from "../models/courseModel.js";
import { SessionModel } from "../models/sessionModel.js";
import {
  bookCourseForUser,
  bookSessionForUser,
} from "../services/bookingService.js";
import { BookingModel } from "../models/bookingModel.js";
import { enrichCourse } from "../utils/enrichCourse.js";//helper to display formatted courses
import { UserModel } from "../models/userModel.js";
import bcrypt from "bcrypt";//for password hashing prior to being added to db


const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const fmtDateOnly = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

/*export const homePage = async (req, res, next) => {
  try {
    const courses = await CourseModel.list();
    const cards = await Promise.all(
      courses.map(async (c) => {
        const sessions = await SessionModel.listByCourse(c._id);
        const nextSession = sessions[0];
        return {
          id: c._id,
          title: c.title,
          level: c.level,
          type: c.type,
          allowDropIn: c.allowDropIn,
          startDate: c.startDate ? fmtDateOnly(c.startDate) : "",
          endDate: c.endDate ? fmtDateOnly(c.endDate) : "",
          nextSession: nextSession ? fmtDate(nextSession.startDateTime) : "TBA",
          sessionsCount: sessions.length,
          description: c.description,
        };
      })
    );
    res.render("home", { title: "Yoga Courses", courses: cards });
  } catch (err) {
    next(err);
  }
};*/

//-------Homepage------//

//New homePage function using helper to avoid duplicate logic accross home/admin pages
export async function homePage(req, res) {
  let courses = await CourseModel.list();

  // Apply shared helper to each course
  courses = await Promise.all(courses.map(enrichCourse));

  res.render("home", { courses });
}

//-------course detail page-------//

//All course and session details by course ID
export const courseDetailPage = async (req, res, next) => {
  try {
    const courseId = req.params.id;
    const course = await CourseModel.findById(courseId);

    //error if no course is found
    if (!course)
      return res
        .status(404)
        .render("error", { title: "Not found", message: "Course not found" });
    
    //using the listByCourse function to show all sessions by course ID
    const sessions = await SessionModel.listByCourse(courseId);
    const rows = sessions.map((s) => ({
      id: s._id,
      start: fmtDate(s.startDateTime),
      end: fmtDate(s.endDateTime),
      capacity: s.capacity,
      price: s.price,//price added to show cost per session. 
      booked: s.bookedCount ?? 0,
      remaining: Math.max(0, (s.capacity ?? 0) - (s.bookedCount ?? 0)),
    }));

    //renders the course.mustache template to show course/session details. "Enrol" and "Book a Single session" buttons are on this template.
    res.render("course", {
      title: course.title,
      course: {
        id: course._id,
        title: course.title,
        level: course.level,
        type: course.type,
        allowDropIn: course.allowDropIn,
        startDate: course.startDate ? fmtDateOnly(course.startDate) : "",
        endDate: course.endDate ? fmtDateOnly(course.endDate) : "",
        priceCourse: course.priceCourse,//price of course added
        description: course.description,//description of course added
      },
      sessions: rows,
    });
  } catch (err) {
    next(err);
  }
};

//-------course booking-------//

//new controller for the book_course.mustache template, the user fills this in prior to booking.
export const courseBookingPage = async (req, res, next) => {
  try {
    const courseId = req.params.id;

    const course = await CourseModel.findById(courseId);
    //404 if no course found
    if (!course) {
      return res
        .status(404)
        .render("error", { title: "Not found", message: "Course not found" });
    }

    //lists course by ID
    const sessions = await SessionModel.listByCourse(courseId);

    //shows all sessions and availability
    const sessionRows = sessions.map((s) => ({
      start: fmtDate(s.startDateTime),
      remaining: Math.max(
        0,
        (s.capacity ?? 0) - (s.bookedCount ?? 0)
      ),
    }));
    
    //renders the booking form
    res.render("course_book", {
      title: `Book ${course.title}`,
      course: {
        id: course._id,
        title: course.title,
        level: course.level,
        type: course.type,
        allowDropIn: course.allowDropIn,
        startDate: course.startDate ? fmtDateOnly(course.startDate) : "",
        endDate: course.endDate ? fmtDateOnly(course.endDate) : "",
        priceCourse: course.priceCourse,
        description: course.description,
      },
      sessions: sessionRows,
      sessionsCount: sessionRows.length,
    });
  } catch (err) {
    next(err);
  }
};

//-------booking course post-------//

export const postBookCourse = async (req, res, next) => {
  console.log("HIT viewsController.postBookCourse", req.params.id, req.user?.email);

  //takes the course ID, adds user to the course via bookCourseForUser using the user's ID, redirects to confirmation page.
  try {
    const courseId = req.params.id;
    const booking = await bookCourseForUser(req.user._id, courseId);
    res.redirect(`/bookings/${booking._id}?status=${booking.status}`);
  } 
    //or displays error message if failed.
    catch (err) {
    res
      .status(400)
      .render("error", { title: "Booking failed", message: err.message });
  }
};

//-------session booking-------//


//new controller for session_book.mustache template
export const sessionBookingPage = async (req, res, next) => {
  try {
    const sessionId = req.params.id;

    //404 if no session found by session ID
    const session = await SessionModel.findById(sessionId);
    if (!session) {
      return res
        .status(404)
        .render("error", { title: "Not found", message: "Session not found" });
    }

    //404 if no course found by course ID
    const course = await CourseModel.findById(session.courseId);
    if (!course) {
      return res
        .status(404)
        .render("error", { title: "Not found", message: "Course not found" });
    }

    //renders the session_book.mustache file to book by session ID
    return res.render("session_book", {
      title: "Book session",
      course: {
        id: course._id,
        title: course.title,
        level: course.level,
        type: course.type,
        allowDropIn: course.allowDropIn,
      },
      session: {
        id: session._id,
        description: session.description || "",
        startDate: fmtDate(session.startDateTime),
        endDate: fmtDate(session.endDateTime),
        price: session.price ?? course.priceCourse ?? "",
        location: session.location ?? course.location ?? "",
      },
    });
  } catch (err) {
    next(err);
  }
};

//-------session book post-------//

export const postBookSession = async (req, res, next) => {
   console.log("HIT viewsController.postBookSession", req.params.id, req.user?.email);
  try {
    //gets the selected session ID, calls the bookSessionForUser method taking the user's ID, adds them to the session and redirects to confirmation.
    const sessionId = req.params.id;
    const booking = await bookSessionForUser(req.user._id, sessionId);
    res.redirect(`/bookings/${booking._id}?status=${booking.status}`);
  } 
    //returns error if dropins are not permitted
    catch (err) {
    const message =
      err.code === "DROPIN_NOT_ALLOWED"
        ? "Drop-ins are not allowed for this course."
        : err.message;
    res.status(400).render("error", { title: "Booking failed", message });
  }
};

//-------booking confirmation page-------//

/*This displays the outcome of a student booking a course. It either provides an error if not successful or renders the 
booking_confirmation.mustache template with bookign detail if successful.
*/
export const bookingConfirmationPage = async (req, res, next) => {
  try {
    const bookingId = req.params.bookingId;
    const booking = await BookingModel.findById(bookingId);
    if (!booking)
      return res
        .status(404)
        .render("error", { title: "Not found", message: "Booking not found" });

    res.render("booking_confirmation", {
      title: "Booking confirmation",
      booking: {
        id: booking._id,
        type: booking.type,
        status: req.query.status || booking.status,
        createdAt: booking.createdAt ? fmtDate(booking.createdAt) : "",
      },
    });
  } catch (err) {
    next(err);
  }
};

//-------Registration-------//

//renders the registraion page (name, email, password) rendering the register.mustache template.
export const show_register_page = (req, res) => {
  res.render("register", { title: "User Registration" });
};

//Posts the data from the form, name, email, password and creates an account.
export const post_register_user = async (req, res) => {
  console.log("POST /register hit");
  console.log("req.body =", req.body);

  try {
    const { name, email, password } = req.body || {};

    //Provides an error if any data is missing from submission
    if (!email || !password) {
      console.log("Missing email or password");
      return res.status(400).render("register", {
        error: "Email and password required",
      });
    }

    //returns error if user has already registered
    const existing = await UserModel.findByEmail(email);
    console.log("existing user =", existing ? "YES" : "NO");

    if (existing) {
      return res.status(400).render("register", {
        error: "User already exists",
      });
    }

    //coverts real test to hash format prior to db insertion
    const passwordHash = await bcrypt.hash(password, 10);
    console.log("hash created");

    const created = await UserModel.create({
      name,
      email,
      role: "student",//set to student by default so a new user cannot make themselves an instructor and edit/delete courses etc.
      passwordHash,
    });

    console.log("user created:", created);
    return res.redirect("/login");
  } catch (err) {
    console.error("POST /register failed:", err);
    return res.status(500).render("register", {
      error: "Registration failed (see server console).",
    });
  }
  
};

//-------Login-------//

//renders login.mustache form (email, password)
export const show_login = (req, res) => {
  res.render("login",{ title: "User Sign In" });
};
