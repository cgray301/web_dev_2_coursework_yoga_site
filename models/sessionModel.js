
// models/sessionModel.js
import { sessionsDb } from './_db.js';

export const SessionModel = {
  async create(session) {
    return sessionsDb.insert(session);
  },
  async listByCourse(courseId) {
    return sessionsDb.find({ courseId }).sort({ startDateTime: 1 });
  },
  async findById(id) {
    return sessionsDb.findOne({ _id: id });
  },

  //added to update a session
  async update(id, patch) {
    await sessionsDb.update({ _id: id }, { $set: patch });
    return this.findById(id);
  },
  
  //added to remove a session
  async remove(id) {
    return sessionsDb.remove({ _id: id }, {});
  },

  //added to remove by courseID
  async removeByCourse(courseId) {
    return sessionsDb.remove({ courseId }, { multi: true });
  },

  async incrementBookedCount(id, delta = 1) {
    const s = await this.findById(id);
    if (!s) throw new Error('Session not found');
    const next = (s.bookedCount ?? 0) + delta;
    if (next < 0) throw new Error('Booked count cannot be negative');
    await sessionsDb.update({ _id: id }, { $set: { bookedCount: next } });
    return this.findById(id);
  }
};
