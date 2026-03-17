import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
    name: String,
    email: String,
    age: Number,
});

// Експортуємо модель як default, щоб її було зручно імпортувати в контролери
const User = mongoose.model('User', UserSchema);

export default User;