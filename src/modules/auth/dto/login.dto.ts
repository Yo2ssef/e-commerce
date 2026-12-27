import { IsEmail, IsNotEmpty, IsOptional, IsString, IsStrongPassword } from "class-validator";

export class LoginDto {
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @IsNotEmpty()
    @IsStrongPassword({ minUppercase: 1, minSymbols: 1 })
    password: string

    @IsOptional()
    @IsString()
    FCM: string;
}