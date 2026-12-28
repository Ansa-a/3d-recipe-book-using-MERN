import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

const reply = (res, user) => res.json({
    token: jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" }),
    user: { name: user.name },
});

export const signupUser = async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (!name || !email || !password || password.length < 6) {
        return res.status(400).json({ message: "Name, email and password (min 6) are required" });
    }
    try {
        const user = await User.create({
            name,
            email: String(email).toLowerCase(),
            password: await bcrypt.hash(password, 10),
        });
        return reply(res, user);
    } catch (error) {
        return res.status(400).json({ message: error.code === 11000 ? "User already exists" : "Signup failed" });
    }
};

export const loginUser = async (req, res) => {
    const { email, password } = req.body ?? {};
    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user || !(await bcrypt.compare(String(password), user.password))) {
        return res.status(401).json({ message: "Wrong email or password" });
    }
    return reply(res, user);
};
