import { Router } from "express";
import * as authController from "../controller/auth.js";

const authRouter = Router();

authRouter.post("/register", authController.register);

authRouter.post("/login", authController.login) 
authRouter.get("/get_me", authController.getMe);

authRouter.get("/refresh_token", authController.refreshToken)

authRouter.get("/logout",authController.logout)

authRouter.get("/logoutAll", authController.logoutAll)

authRouter.get("/verify_email", authController.verifyEmail)


export default authRouter; 