// routes/views.js
import { Router } from "express";
import {
  homePage,
  courseDetailPage,
  courseBookingPage,
  postBookCourse,
  sessionBookingPage,
  show_register_page,
  post_register_user,
  show_login,
  postBookSession,
  bookingConfirmationPage
} from "../controllers/viewsController.js";

import { coursesListPage } from "../controllers/coursesListController.js";
import { login, logout, verify } from "../auth/auth.js";
//import { login, logout } from "../auth/auth.js";

const router = Router();

/*All routes for public pages. Admin duties are handled by the routes/admin.js file for a separation of concerns.
  the "verify" line is used to ensure only logged in users (students) can access the booking pages. If an unauthorised
  user tries to do so, an error is displayed*/

router.get("/", homePage);
router.get("/courses", coursesListPage);
router.get("/courses/:id", courseDetailPage);
router.get("/courses/:id/book", verify, courseBookingPage);//newly created to handle the booking form book_cours.mustache
router.post("/courses/:id/book", verify, postBookCourse);//Only accessable to logged in users
router.get("/sessions/:id/book", verify, sessionBookingPage)//newly created to handle the booking form book_session.mustache
router.post("/sessions/:id/book", verify, postBookSession);//Only accessable to logged in users
router.get("/bookings/:bookingId", bookingConfirmationPage);
router.get("/register", show_register_page);//newly created for the register.mustache form
router.post("/register", post_register_user);//posts the data from the register form
router.get("/login", show_login);//newly created for login screen
router.post("/login", login, (req, res) => res.redirect("/"));//posts the login data and redirects home.
router.get("/logout", logout);//newly created for logging out. 

export default router;
