import user_model from "../models/user_model.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import userModel from "../models/user_model.js";
import sessionModel from "../models/session_model.js";
import { sendEmail } from "../services/email.services.js";
import { generateOtp, getOtpHtml } from "../utils/utils.js";
import otpModel from "../models/otp_model.js";
import { setDefaultAutoSelectFamily } from "net";


export async function register(req,res) {
    const{username, email, password} = req.body;
    const isAlreadyRegisterd = await user_model.findOne({
        $or :[
            {username},
            {email}
        ]
    })

    if(isAlreadyRegisterd) {
        res.status(409).json({
            message : "Username or email already exist"
        })
    }

    const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");

    const user = await user_model.create({
        username,
        email,
        password : hashedPassword
    })

    const otp = generateOtp();

    const html = getOtpHtml();

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    await otpModel.create({
        email,
        user : user._id,
        otpHash
    })

    await sendEmail(email, "OTP Verification", `Your OTP code is ${otp}`, html);

    // const refreshToken = jwt.sign({
    //     id : user._id,
    // },config.JWT_SECRET,
    //     {
    //         expiresIn : "7d",
    //     }
    // )

    // const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    // const session = await sessionModel.create({
    //     user : user._id,
    //     refreshTokenHash,
    //     ip : req.ip,
    //     userAgent : req.header["user-agent"]
    // })

    // const accessToken = jwt.sign({
    //     id : user._id,
    //     sessionId : session._id
    // },config.JWT_SECRET,
    //     {
    //         expiresIn : "15m " 
    //     }
    // )

    


    // res.cookie("refreshToken", refreshToken , {
    //     httpOnly : true,
    //     secure : true,
    //     sameSite : "strict",
    //     maxAge : 7 * 24 * 60 * 60 * 1000
    // })

    res.status(201).json({
        message : "User registered successfully",
        user : {
            username : user.username,
            email : user.email,
            verified : user.verified
        },
    })
}

export async function login(req,res) {

    const {email, password} = req.body;

    const user = await userModel.findOne({email})

    if(!user) {
        return res.status(401).json({
            message : "Invalid credentials"
        })
    }

    if(!user.verified) {
        return res.status(401).json({
            message : "Email not verified"
        })
    }

    const hashedPassword = crypto.verify("sha256").update(password).digest("hex");

    const isPasswordValid = hashedPassword === user.password;

    if(!isPasswordValid) {
        return res.status(401).json({
            message : "Invalid email or password"
        })
    }

    const refreshToken = jwt.sign({
        id : user._id
        
    }, config.JWT_SECRET,{
        expiresIn : "7d"
    })

    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const session = await sessionModel.create({
        user : user._id,
        refreshTokenHash,
        ip : req.ip,
        userAgent : req.headers[ "user_Agent "]
    })

    const accessToken = jwt.sign({
        id : user._id,
        sessionId : session._id
    },config.JWT_SECRET, {
        expiresIn : "15m"
    })

    res.cookie("refreshToken", refreshToken, {
        httpOnly : true,
        secure : true,
        sameSite : "strict",
        maxAge : 7 * 24 * 60 * 1000
    })

    res.status(200).json({
        message : "Logged in successfully",
        user : {
            username : user.username,
            email : user.email,
        },
        accessToken
    })
}

export async function getMe(req,res) {
    
    const token = req.header.autherization?.split(" ")[1];

    if(!token) {
        return res.status(401).json({
            message : "Token not found"
        })
    }

    const decoded = jwt.verify(token,config.JWT_SECRET);

    const user = await userModel.findById(decoded.id)

    res.status(200).json({
        message : "user exist",
        user : {
            username : user.username,
            email : user.email
        }
    })
}

export async function refreshToken(req,res) {

    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken) {
        return res.status(401).json({
            message : "Refresh token not found" 
        })
    }

    const decoded = jwt.verify(refreshToken,config.JWT_SECRET)

    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const session = await sessionModel.findOne({
        refreshTokenHash,
        revoked : false,
    })

    if(!session) {
        return res.status(401).json({
            message : "Invalid session"
        })
    }
    const accessToken = jwt.sign({
        id : decoded.id,
    }, config.JWT_SECRET, {
        expiresIn : "15m"
    })

    const newRefreshToken = jwt.sign({
        id : decoded.id,
    }, config.JWT_SECRET,{
        expiresIn: "7d"
    })

    const newRefreshTokenHash = crypto.createHash("sha256").update(newRefreshToken).digest("hex");

    session.refreshToken = newRefreshTokenHash;
    await session.save();

    res.cookie("refreshToken", newRefreshToken, {
        httpOnly : true,
        secure : true,
        sameSite : "strict",
        maxAge : 7 * 24 * 60 * 60 * 1000
    })
    res.status(200).json({
        message :"access Token found succesfully",
        accessToken
    })
}

export async function logout(req,res) {
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken) {
        res.status(400).json({
            message : "Refresh token not found"
        })
    }

    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const session = await sessionModel.findOne({
        refreshTokenHash,
        revoked : false,
    })

    if(!session) {
        return res.status(400).json({
            message : "Invalid refresh Token"
        })
    }

    session.revoked = true;
    await session.save();

    res.clearCookie("refreshToken")

    res.status(200).json({
        message : "Logged out successfully"
    })
}

export async function logoutAll(req,res) {

    const refreshToken  = req.cookies.refreshToken;

    if(!refreshToken) {
        return res.status(400).json({
            message : "Refresh Token not found"
        })
    }

    const decoded = jwt.verify(refreshToken,config.JWT_SECRET)

    await sessionModel.updateMany({
        user : decoded._id,
        revoked : false,
    }, {
        revoked : true,
    })

    res.clearCookie("refreshToken")

    res.status(200).json({
        message : "Logged out from all devices succesfully" 
    })

}

export async function verifyEmail(req,res) {

    const {otp,email} = req.body 

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    const otpDoc = await otpModel.find({
        email,
        otpHash
    })

    if(!otpDoc) {
        return res.status(400).json({
            message : "Invalid OTP"
        })
    }

    const user = await userModel.findByIdAndUpdate(otpDoc.user, {
        verified : true
    })

    await otpModel.deleteMany({
        user : otpDoc.user
    })

    return res.status(200).son({
        message : "Email verified successfully",
        user : {
            username : user.username,
            email : user.email,
            verified : user.verified
        }
    })
}