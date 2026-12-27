import { Body, Controller, HttpCode, HttpStatus, Patch, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import type { UserDocument } from "../../models/index.js";
import { AuthService } from "./auth.service.js";
import { ConfirmEmailOtpDto, LoginDto, LogoutDto, ResendEmailOtpDto, ResetPasswordDto, SignupDto, SignupOrLoginWithGoogleDto } from "./dto/index.js";
import { issuerLink, successResponse } from "../../common/utils/index.js";
import { Auth, Lang, Payload, User } from "../../common/decorator/index.js";
import type { JwtPayloadType } from "../../common/types/index.js";
import { LanguageEnum, TokenTypeEnum } from "../../common/enum/index.js";
import { LoginResponse } from "../../common/entities/index.js";
import type { IResponse, IUser } from "../../common/interface/index.js";

@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
    ) { }

    @Post('signup-login-with-gmail')
    async signupOrLoginWithGoogle(
        @Body() body: SignupOrLoginWithGoogleDto,
        @Req() req: Request,
        @Res() res: Response,
        @Lang() lang: LanguageEnum
    ): Promise<IResponse<LoginResponse>> {
        const { data, message, statusCode } = await this.authService.signupOrLoginWithGoogle(
            body,
            issuerLink(req),
            lang
        )
        res.status(statusCode)
        return successResponse<LoginResponse>({ message, data, statusCode })
    }

    @Post('signup')
    async signup(@Body() body: SignupDto, @Lang() lang: LanguageEnum): Promise<IResponse<IUser>> {
        const data = await this.authService.signup(body, lang)
        return successResponse<IUser>({
            message: lang === LanguageEnum.EN ?
                "User created successfully." :
                "تم إنشاء المستخدم بنجاح.",
            data
        })
    }

    @HttpCode(HttpStatus.OK)
    @Post('login')
    async login(
        @Body() body: LoginDto,
        @Req() req: Request,
        @Lang() lang: LanguageEnum
    ): Promise<IResponse<LoginResponse>> {
        const data = await this.authService.login(body, issuerLink(req), lang)
        return successResponse<LoginResponse>({
            message: lang === LanguageEnum.EN ?
                "Login successful." :
                "تم تسجيل الدخول بنجاح.",
            data
        })
    }

    @HttpCode(HttpStatus.OK)
    @Patch('confirm-email')
    async confirmEmail(@Body() body: ConfirmEmailOtpDto, @Lang() lang: LanguageEnum): Promise<IResponse> {
        await this.authService.confirmEmail(body, lang)
        return successResponse({
            message: lang === LanguageEnum.EN ?
                "Email confirmed successfully." :
                "تم تأكيد البريد الإلكتروني بنجاح."
        })
    }

    @HttpCode(HttpStatus.OK)
    @Post('resend-confirm-email')
    async resendConfirmEmail(@Body() body: ResendEmailOtpDto, @Lang() lang: LanguageEnum): Promise<IResponse> {
        await this.authService.resendConfirmEmail(body, lang)
        return successResponse({
            message: lang === LanguageEnum.EN ?
                "Email confirmation code resent successfully." :
                "تم إعادة إرسال رمز تأكيد البريد الإلكتروني بنجاح."
        })
    }

    @HttpCode(HttpStatus.OK)
    @Post('request-reset-password')
    async requestPasswordResetCode(@Body() body: ResendEmailOtpDto, @Lang() lang: LanguageEnum): Promise<IResponse> {
        await this.authService.requestPasswordResetCode(body, lang)
        return successResponse({
            message: lang === LanguageEnum.EN ?
                "Password reset code sent successfully." :
                "تم إرسال رمز إعادة تعيين كلمة المرور بنجاح."
        })
    }

    @HttpCode(HttpStatus.OK)
    @Post('verify-reset-password')
    async verifyPasswordResetCode(@Body() body: ConfirmEmailOtpDto, @Lang() lang: LanguageEnum): Promise<IResponse> {
        await this.authService.verifyPasswordResetCode(body, lang)
        return successResponse({
            message: lang === LanguageEnum.EN ?
                "Password reset code verified successfully." :
                "تم التحقق من رمز إعادة تعيين كلمة المرور بنجاح."
        })
    }

    @HttpCode(HttpStatus.OK)
    @Patch('reset-password')
    async resetPassword(@Body() body: ResetPasswordDto, @Lang() lang: LanguageEnum): Promise<IResponse> {
        await this.authService.resetPassword(body, lang)
        return successResponse({
            message: lang === LanguageEnum.EN ?
                "Password reset successfully." :
                "تم إعادة تعيين كلمة المرور بنجاح."
        })
    }

    @Auth({ tokenType: TokenTypeEnum.REFRESH })
    @HttpCode(HttpStatus.OK)
    @Post('rotate-token')
    async rotateToken(
        @User() user: UserDocument,
        @Payload() payload: JwtPayloadType,
        @Req() req: Request,
        @Lang() lang: LanguageEnum
    ): Promise<IResponse<LoginResponse>> {
        const data = await this.authService.rotateToken(user, payload, issuerLink(req), lang)
        return successResponse<LoginResponse>({
            data,
            message: lang === LanguageEnum.EN ?
                "Token rotated successfully." :
                "تم تدوير الرمز بنجاح."
        })
    }

    @Auth()
    @HttpCode(HttpStatus.OK)
    @Post('logout')
    async logout(
        @User() user: UserDocument,
        @Payload() payload: JwtPayloadType,
        @Body() body: LogoutDto,
        @Lang() lang: LanguageEnum
    ): Promise<IResponse> {
        const { message } = await this.authService.logout(user, payload, body, lang)
        return successResponse({ message })
    }
}