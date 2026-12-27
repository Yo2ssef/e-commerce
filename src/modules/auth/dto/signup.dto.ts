import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsPhoneNumber, IsString, Length, ValidateIf } from "class-validator";
import { LoginDto } from "./login.dto.js";
import { IsMatch } from "../../../common/decorator/match.decorator.js";
import { GenderUserEnum } from "../../../common/enum/user.enum.js";

export class SignupDto extends LoginDto {
    @IsNotEmpty()
    @IsString()
    @Length(5, 50)
    userFullName: string;

    @ValidateIf((value) => { return value.password })
    @IsMatch("password", {
        message: "confirmPassword not match with password."
    })
    confirmPassword: string;

    @IsOptional()
    @IsPhoneNumber("EG", {
        message: "Phone number must be a valid Egyptian phone number (e.g., +20XXXXXXXXXX)."
    })
    phone?: string;

    @IsOptional()
    @IsDateString({}, {
        message: "Date must be in ISO 8601 format (e.g., YYYY-MM-DD)."
    })
    dateOfBirth?: string;

    @IsEnum(GenderUserEnum)
    gender?: GenderUserEnum = GenderUserEnum.MALE;
}