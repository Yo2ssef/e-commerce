import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { UserService } from "./user.service.js";
import { Lang, User } from "../../common/decorator/index.js";
import type { UserDocument } from "../../models/index.js";
import { Auth } from "../../common/decorator/index.js";
import type { FileType } from "../../common/types/index.js";
import { fileUpload, successResponse } from "../../common/utils/index.js";
import { UploadInterceptor } from "../../common/interceptor/index.js";
import { FILE_VALIDATION } from "../../common/constants/index.js";
import type { IResponse, IUser } from "../../common/interface/index.js";
import { ChangePasswordDto, UpdateProfileDto } from "./dto/indx.js";
import { ProfileImageResponse } from "./entities/user.entity.js";
import { LanguageEnum } from "../../common/enum/index.js";
import { OtpDto } from "../../common/dto/index.js";

@Controller('user')
export class UserController {
    constructor(
        private readonly userService: UserService,
    ) { }

    @Auth()
    @Get()
    profile(@User() user: UserDocument): IResponse<IUser> {
        return successResponse<IUser>({ data: this.userService.profile(user) })
    }


    @Auth()
    @UseInterceptors(
        FileInterceptor("avatar", fileUpload()),
        UploadInterceptor({ validation: FILE_VALIDATION.IMAGE, isRequired: true })
    )
    @Patch('profile-image')
    async profileImage(
        @User() user: UserDocument,
        @UploadedFile() file: FileType,
        @Lang() lang?: LanguageEnum
    ): Promise<IResponse<ProfileImageResponse>> {
        const data = await this.userService.profileImage(user, file, lang)
        return successResponse<ProfileImageResponse>({
            message: lang === LanguageEnum.EN ?
                "Profile image updated successfully."
                : "تم تحديث صورة الملف الشخصي بنجاح.",
            data
        })
    }

    @Auth()
    @Patch()
    async updateProfile(
        @User() user: UserDocument,
        @Body() body: UpdateProfileDto,
        @Lang() lang?: LanguageEnum
    ): Promise<IResponse<IUser>> {
        const data = await this.userService.updateProfile(user, body)
        return successResponse<IUser>({
            message: lang === LanguageEnum.EN ?
                "Profile updated successfully." :
                "تم تحديث الملف الشخصي بنجاح.",
            data
        })
    }

    @Auth()
    @HttpCode(HttpStatus.OK)
    @Post('change-password')
    async changePassword(
        @User() user: UserDocument,
        @Body() body: ChangePasswordDto,
        @Lang() lang?: LanguageEnum
    ): Promise<IResponse> {
        await this.userService.changePassword(user, body, lang)
        return successResponse({
            message: lang === LanguageEnum.EN ?
                "Password changed successfully." :
                "تم تغيير كلمة المرور بنجاح."
        })
    }

    @Auth()
    @Post('delete-account')
    async deleteAccount(
        @User() user: UserDocument,
        @Lang() lang?: LanguageEnum
    ): Promise<IResponse> {
        await this.userService.deleteAccount(user, lang)
        return successResponse({
            message: lang === LanguageEnum.EN ?
                "Account deletion email sent successfully." :
                "تم إرسال بريد إلكتروني لحذف الحساب بنجاح."
        })
    }

    @Auth()
    @Delete('delete-account/confirm')
    async deleteAccountConfirm(
        @User() user: UserDocument,
        @Body() body: OtpDto,
        @Lang() lang?: LanguageEnum
    ): Promise<IResponse> {
        await this.userService.deleteAccountConfirm(user, body, lang)
        return successResponse({
            message: lang === LanguageEnum.EN ?
                "Account deleted successfully." :
                "تم حذف الحساب بنجاح."
        })
    }
}
