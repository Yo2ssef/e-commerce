import { IsNotEmpty, IsStrongPassword } from "class-validator";
import { ConfirmEmailOtpDto } from "./confirm-email.dto.js";

export class ResetPasswordDto extends ConfirmEmailOtpDto {
    @IsNotEmpty()
    @IsStrongPassword({ minUppercase: 1, minSymbols: 1 })
    password: string
}