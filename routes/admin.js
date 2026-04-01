/* routes/admin.js - Created to facilitate all admin tasks. This is only accessable by an instructor and handles
editing/deleting/adding courses, sessions and users. 
*/

//All required models/helpers
import { Router } from "express";
import { CourseModel } from "../models/courseModel.js";
import { SessionModel } from "../models/sessionModel.js";
import { enrichCourse } from "../utils/enrichCourse.js";
import { formatSession } from "../utils/formatSession.js";
import { UserModel } from "../models/userModel.js";
import { BookingModel } from "../models/bookingModel.js";
import bcrypt from "bcrypt";//Imported to handle hashing passwords when instructors add a user - mirror registration logic


const router = Router();

//The main admin dashboard
router.get("/", async (req, res) => {
  let courses = await CourseModel.list();
  courses = await Promise.all(courses.map(enrichCourse)); // shared helper to display courses
  res.render("admin", { courses });
});

//-----------ADD COURSES-----------//

//Course route to form
router.get("/courses/new", (req, res) => {
  res.render("addCourseForm", {
    isNew: true
  });
});

//Handles course creation
router.post("/courses/new", async (req, res) => {
  const allowDropIn = req.body.allowDropIn === "true";

  //creates a new course record in courses.db
  await CourseModel.create({
    title: req.body.title,
    level: req.body.level,
    type: req.body.type,
    allowDropIn,
    startDate: req.body.startDate,
    endDate: req.body.endDate,
    priceCourse: req.body.priceCourse,//cost of course added
    instructorId: req.body.instructorEmail,//changed to email instead of ID - easier to read 
    sessionIds: [],
    description: req.body.description,//description of course added
  });

  //redirects back to dashboard
  res.redirect("/admin");
});

//----------EDIT COURSES----------//


// Edit course route to form
router.get("/courses/:id/edit", async (req, res) => {
  const course = await CourseModel.findById(req.params.id);
 //404 if no course found 
  if (!course) return res.status(404).send("Not found");

  course.isWeekly = course.type === "WEEKLY_BLOCK";
  course.isWorkshop = course.type === "WEEKEND_WORKSHOP";
  
  //renders the editCourseForm.mustache template containing the form
  res.render("editCourseForm", { course });
});

//Handles editing of courses based on course ID
router.post("/courses/:id/edit", async (req, res) => {
  const allowDropIn = req.body.allowDropIn === "true";

  //updates the course record in the courses.db based on the selected course ID no.
  await CourseModel.update(req.params.id, {
    title: req.body.title,
    level: req.body.level,
    type: req.body.type,
    allowDropIn,
    startDate: req.body.startDate,
    endDate: req.body.endDate,
    priceCourse: req.body.priceCourse,
    instructorId: req.body.instructorEmail,
    description: req.body.description,
  });

  //redirects back to dashboard
  res.redirect("/admin");
});


//----------DELETE COURSE-------//

//deletes course based on course ID
router.post("/courses/:id/delete", async (req, res) => {

  //removes sessions from course first to prevent orphaned data
  await SessionModel.removeByCourse(req.params.id);
  await CourseModel.remove(req.params.id);

  //redirects back to dashboard
  res.redirect("/admin");
});


//--------------------SESSIONS--------------------//

//-----Manage Sessions Dashboard-----//

//loads all sessions by course ID
router.get("/courses/:id/sessions", async (req, res) => {
  const course = await CourseModel.findById(req.params.id);
//if none, 404 error
  if (!course) return res.status(404).send("Course not found");

//formatting data
  const sessionsRaw = await SessionModel.listByCourse(course._id);
  const sessions = sessionsRaw.map(formatSession);

//renders managaeSessions.mustache template
  res.render("manageSessions", {
    course,
    sessions,
    hasSessions: sessions.length > 0
  });
});

//-----ADD SESSION TO SELECTED COURSE-----//

//----Add Session Form----//
router.get("/courses/:id/sessions/new", async (req, res) => {
  const course = await CourseModel.findById(req.params.id);

  //404 none, return 404 error.
  if (!course) return res.status(404).send("Course not found");

  res.render("addSessionForm", { course });
});


//----Post Session Form Data---//
router.post("/courses/:id/sessions/new", async (req, res) => {
  const courseId = req.params.id;

  //formatting date/times
  const toIso = (dt) => new Date(dt).toISOString();

  await SessionModel.create({
    courseId,
    startDateTime: toIso(req.body.startDateTime),
    endDateTime: toIso(req.body.endDateTime),
    price: Number(req.body.price),//created to input price of single session
    location: String(req.body.location),//created to input location of session 
    capacity: Number(req.body.capacity),
    description: String(req.body.description),//created to input description of session
    bookedCount: 0
  });

  res.redirect(`/admin/courses/${courseId}/sessions`)
});

//----Edit Session Form----//

//gets session by course ID > session ID > load into edit form
router.get("/courses/:courseId/sessions/:sessionId/edit", async (req, res) => {
  const { courseId, sessionId } = req.params;

  //404's if no courses or sessions found
  const course = await CourseModel.findById(courseId);
  if (!course) return res.status(404).send("Course not found");

  const session = await SessionModel.findById(sessionId);
  if (!session) return res.status(404).send("Session not found");

  //converting datestimes for DB update
  const toLocalInputValue = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  
  //renders the editSessionForm.mustache file to display the selected record
  res.render("editSessionForm", {
    course,
    session: {
      ...session,
      startLocal: toLocalInputValue(session.startDateTime),
      endLocal: toLocalInputValue(session.endDateTime),
    },
  });
});

//----Update to Sessions DB----//

///gets session by course ID > session ID > update
router.post("/courses/:courseId/sessions/:sessionId/edit", async (req, res) => {
  const { courseId, sessionId } = req.params;

  const toIso = (dt) => new Date(dt).toISOString();

  //all fields to be added to sessions.db in update
  await SessionModel.update(sessionId, {
    startDateTime: toIso(req.body.startDateTime),
    price: Number(req.body.price),
    location: String(req.body.location),
    endDateTime: toIso(req.body.endDateTime),
    description: String(req.body.description),
    capacity: Number(req.body.capacity),
  });

  //redirects to sessions within selected course
  res.redirect(`/admin/courses/${courseId}/sessions`);
});

//----Delete a session from a course----//

//deletes session by course ID > session ID
router.post("/courses/:courseId/sessions/:sessionId/delete", async (req, res) => {
  const { courseId, sessionId } = req.params;
  
  //calls the remove function set in the SessionModel.
  await SessionModel.remove(sessionId);

  //redirects to sessions within selected course
  res.redirect(`/admin/courses/${courseId}/sessions`);
});


//------------------USER ADMIN---------------------//

//Router to display users admin dashboard
router.get("/users", async (req, res) => {
  const users = await UserModel.list();
  res.render("manageUsers", { users });
});


//Route to add user form
router.get("/users/new", (req, res) => {

  //addUserForm.mustache for for input is rendered
  res.render("addUserForm", {
    isNew: true
  });
});

//Handles user creation via admin
router.post("/users/new", async (req, res) => {
  const passwordHash = await bcrypt.hash(req.body.password, 10);//added to enable passwords to be stored as "hashed" and not real text - mirrors register logic

  await UserModel.create({
    name: req.body.name,
    email: req.body.email,
    role: req.body.role,
    passwordHash: passwordHash //added so that users added by staff can log in with an assigned password - mirrors register logic
  });

  //redirects to users list in admin section
  res.redirect(`/admin/users`);
});

//Route to Edit User Form
router.get("/users/:id/edit", async (req, res) => {
  const user = await UserModel.findById(req.params.id);

  //renders the editUserForm.mustache file - enables instructors to edit user details
  res.render("editUserForm", { user });
});

//Post Handles Updated User Details
router.post("/users/:id/edit", async (req, res) => {
  await UserModel.update(req.params.id, {
    name: req.body.name,
    email: req.body.email,
    role: req.body.role
  });
//redirects to users list wihtin admin section
  res.redirect("/admin/users");
});

//Handles Deleting a User and any associated bookings.
/*router.post("/users/:id/delete", async (req, res) => {
  await BookingModel.removeByUser(req.params.id);
  await UserModel.remove(req.params.id);

  res.redirect(`/admin/users`)
});
      the above was removed as when a user was deleted, despite all their bookings being deleted as well
      the "Booked Count" still remembered their original booking. The new method ensures that if a user
      is deleted, the booked count is decrements accordingly. 
*/

// Handles Deleting a User and any associated bookings whilst decreasing the "Booked Count" for each session and class.
router.post("/users/:id/delete", async (req, res) => {
  const userId = req.params.id;

  //Get all bookings for the user
  const bookings = await BookingModel.listByUser(userId);

  //Count how many CONFIRMED seats they hold per sessionId
  const sessionDecrements = new Map();

  for (const b of bookings) {
    if (b.status !== "CONFIRMED") continue;

    for (const sid of b.sessionIds) {
      sessionDecrements.set(sid, (sessionDecrements.get(sid) || 0) + 1);
    }
  }

  //Apply decrements to bookedCount
  for (const [sid, count] of sessionDecrements.entries()) {
    await SessionModel.incrementBookedCount(sid, -count);
  }

  //Deletes the bookings first, then finally the user to avoid orphaned records
  await BookingModel.removeByUser(userId);
  await UserModel.remove(userId);

  //Redirects to user list in admin section. 
  res.redirect("/admin/users");
});

//----------Session Lists----------//

//Lists all students in a session 
router.get("/sessions/:id/class-list", async (req, res) => {
  const sessionId = req.params.id;

  //404 error if no session found
  const session = await SessionModel.findById(sessionId);
  if (!session) return res.status(404).send("Session not found");

  //finds all sessions by course ID
  const course = await CourseModel.findById(session.courseId);

  //calls the listBySession function for sessions
  const bookings = await BookingModel.listBySession(sessionId);

  //calls the findById function for all students attached to class
  const attendees = await Promise.all(
    bookings.map(b => UserModel.findById(b.userId))
  );

  //renders the list
  res.render("sessionClassList", {
    course,
    session: {
      start: session.startDateTime,
      end: session.endDateTime,
      capacity: session.capacity,
      booked: session.bookedCount ?? 0,
    },
    attendees,
  });
});


export default router;