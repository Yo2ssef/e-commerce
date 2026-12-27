import { IsDateString, IsEnum, IsOptional, IsPhoneNumber, IsString, Length } from "class-validator";
import { GenderUserEnum, LanguageEnum } from "../../../common/enum/index.js";

export class UpdateProfileDto {
    @IsOptional()
    @IsString()
    @Length(5, 50)
    userFullName?: string;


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

    @IsOptional()
    @IsEnum(GenderUserEnum)
    gender?: GenderUserEnum;

    @IsOptional()
    @IsEnum(LanguageEnum)
    lang?: LanguageEnum;
}
