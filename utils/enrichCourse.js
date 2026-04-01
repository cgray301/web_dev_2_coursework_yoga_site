//Helper that takes the course and session data that can be called by the home and admin pages. 

// utils/enrichCourse.js
import { SessionModel } from "../models/sessionModel.js";

export async function enrichCourse(course) {
  const now = new Date();

  // Fetch sessions for this course
  const sessions = await SessionModel.listByCourse(course._id);
  course.sessionsCount = sessions.length;

  // Find next upcoming session
  const upcoming = sessions
    .filter(s => new Date(s.startDateTime) >= now)
    .sort((a, b) => new Date(a.startDateTime) - new Date(b.startDateTime));

  course.nextSession = upcoming.length
    ? new Date(upcoming[0].startDateTime).toLocaleString("en-GB", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "None";

  // Pretty format course dates
  course.startDate = new Date(course.startDate).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  course.endDate = new Date(course.endDate).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return course; // You now have a fully enriched course object
}