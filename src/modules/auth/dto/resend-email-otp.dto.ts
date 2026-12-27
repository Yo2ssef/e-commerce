import { IsEmail, IsNotEmpty } from "class-validator";

export class ResendEmailOtpDto {
    @IsNotEmpty()
    @IsEmail()
    email: string;
}