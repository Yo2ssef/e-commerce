import { LoginResponse } from "../../../common/entities/index.js";
export interface SignupOrLoginWithGoogleResponse {
    statusCode: number;
    message: string;
    data: LoginResponse;
}