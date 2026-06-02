import express from 'express';
import morgan from 'morgan';
import authRouter from './routes/auth_routes.js';
import cookieParser from 'cookie-parser';

const app = express();

app.use(express.json()); // middlewares
app.use(morgan("dev"));     //  logger collect info about what request come in server
app.use(cookieParser());


app.use("/api/auth",authRouter);


export default app;