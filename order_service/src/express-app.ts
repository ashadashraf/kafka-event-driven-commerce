import express, { NextFunction, Request, Response } from "express";
import cors from 'cors';
import orderRoutes from './routes/order.routes';
import cartRoutes from './routes/cart.routes';
import { httpLogger, HandleErrorWithLogger } from "./utils";
import { InitializeBroker } from "./service/broker.service";

export const ExpressApp = async () => {
    const app = express();
    app.use(cors({
        origin: "http://localhost:5173",
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"],
    }));
    app.use(express.json());
    app.use(httpLogger);

    await InitializeBroker();

    app.use(cartRoutes);
    app.use(orderRoutes);

    app.use("/", (req: Request, res: Response, _: NextFunction): any => {
        return res.status(200).json({ message: "I am healthy!" });
    });

    app.use(HandleErrorWithLogger);

    return app;
};
