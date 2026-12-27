import { IsEnum, IsOptional, IsString } from "class-validator";
import { LogoutEnum } from "../../../common/enum/index.js";
export class LogoutDto {
    @IsEnum(LogoutEnum)
    action: LogoutEnum = LogoutEnum.ONE;

    @IsOptional()
    @IsString()
    FCM: string;
}