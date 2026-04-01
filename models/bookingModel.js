
// models/bookingModel.js
import { bookingsDb } from './_db.js';

export const BookingModel = {
  async create(booking) {
    return bookingsDb.insert({ ...booking, createdAt: new Date().toISOString() });
  },
  async findById(id) {
    return bookingsDb.findOne({ _id: id });
  },
  async listByUser(userId) {
    return bookingsDb.find({ userId }).sort({ createdAt: -1 });
  },
  async cancel(id) {
    await bookingsDb.update({ _id: id }, { $set: { status: 'CANCELLED' } });
    return this.findById(id);
  },
  //Newly created to list confirmed bokings for sessions
  async listBySession(sessionId) {
  return bookingsDb.find({ sessionIds: sessionId, status: "CONFIRMED"
  });
  },
  //newly created to enable deletion of a user from a booking. Also updates the CANCELLED count. 
  async removeByUser(userId) {
  return bookingsDb.remove({ userId }, { multi: true });
}
};
