import { IsEmail, IsNotEmpty } from "class-validator";
import { OtpDto } from "../../../common/dto/index.js";

export class ConfirmEmailOtpDto extends OtpDto {
    @IsNotEmpty()
    @IsEmail()
    email: string;
}