import { Request } from "express";
export const issuerLink = (req: Request): string => {
    return `${req.protocol}://${req.host}`
}