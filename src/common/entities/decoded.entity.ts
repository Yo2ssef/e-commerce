import { UserDocument } from "../../models/index.js";
import { JwtPayloadType } from "../types/index.js";

export interface DecodedResponse {
    user: UserDocument;
    payload: JwtPayloadType;
}