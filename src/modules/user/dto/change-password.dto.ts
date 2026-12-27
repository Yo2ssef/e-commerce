import { IsNotEmpty, IsStrongPassword } from "class-validator";
import { IsNotMatch } from "../../../common/decorator/index.js";

export class ChangePasswordDto {
    @IsNotEmpty()
    @IsStrongPassword({ minUppercase: 1, minSymbols: 1 })
    oldPassword: string;

    @IsNotEmpty()
    @IsStrongPassword({ minUppercase: 1, minSymbols: 1 })
    @IsNotMatch("oldPassword", {
        message: "new password must not be match with old password."
    })
    newPassword: string;
}