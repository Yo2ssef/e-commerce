import { IsNotEmpty, IsString } from "class-validator";

export class SignupOrLoginWithGoogleDto {
    @IsNotEmpty()
    @IsString()
    idToken: string;
}