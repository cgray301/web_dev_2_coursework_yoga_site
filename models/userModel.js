
// models/userModel.js
import { usersDb } from './_db.js';

export const UserModel = {
  async create(user) {
    return usersDb.insert(user);
  },
  async findByEmail(email) {
    return usersDb.findOne({ email });
  },
  async findById(id) {
    return usersDb.findOne({ _id: id });
  },
  //Added to list all users to admin
  async list(filter = {}) {
      return usersDb.find(filter);
    },
  //Added to handle updates to existing users
  async update(id, patch) {
      await usersDb.update({ _id: id }, { $set: patch });
      return this.findById(id);
    },
  //added to remove a user
    async remove(id) {
      return usersDb.remove({ _id: id }, {});
    }

};

