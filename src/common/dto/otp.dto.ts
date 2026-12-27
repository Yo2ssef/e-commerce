import { IsNotEmpty, IsString, Matches } from "class-validator";

export class OtpDto {
    @IsString()
    @Matches(/^\d{6}$/)
    @IsNotEmpty()
    otp: string;
}