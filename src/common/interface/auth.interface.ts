import type { Request } from "express";
import { UserDocument } from "../../models/index.js";
import { JwtPayloadType } from "../types/index.js";
export interface IAuth extends Request {
    user: UserDocument;
    payload: JwtPayloadType
}
// export interface IAuthSocketData extends IAuth {
//     isFirstConnection?: number;
// }

// export interface IAuthSocket extends Socket {
//     data: IAuthSocketData;
// }