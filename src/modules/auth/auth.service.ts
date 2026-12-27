import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { OAuth2Client, TokenPayload } from "google-auth-library";
import { ConfigService } from "@nestjs/config";
import { UserRepository } from "../../common/repository/index.js";
import { SecurityService } from "../../common/modules/index.js";
import { IUser } from "../../common/interface/index.js";
import { UserDocument } from "../../models/index.js";
import { EmailTemplateType, LanguageEnum, LogoutEnum, ProviderUserEnum } from "../../common/enum/index.js";
import { EmailService, CacheService, TokenService } from "../../common/service/index.js";
import { JwtPayloadType } from "../../common/types/index.js";
import { LoginResponse } from "../../common/entities/index.js";
import { ConfirmEmailOtpDto, LoginDto, LogoutDto, ResendEmailOtpDto, ResetPasswordDto, SignupDto, SignupOrLoginWithGoogleDto } from "./dto/index.js";
import { SignupOrLoginWithGoogleResponse } from "./entities/auth.entity.js";

@Injectable()
export class AuthService {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly tokenService: TokenService,
        private readonly securityService: SecurityService,
        private readonly emailService: EmailService,
        private readonly cacheService: CacheService,
        private readonly authClient: OAuth2Client,
        private readonly configService: ConfigService,
    ) { }
    private getLoginAttemptCountKey(email: string): string {
        return `User::${email}::Block::Count`
    }
    private async handleFailedLoginAttempt({
        email,
        trials = 5,
        blockLTrialsTtl = 300
    }: { email: string, trials?: number, blockLTrialsTtl?: number }, lang?: LanguageEnum): Promise<void> {

        const attempts = await this.cacheService.incrBy({ key: this.getLoginAttemptCountKey(email) })
        if (attempts === 1) {
            await this.cacheService.expire({
                key: this.getLoginAttemptCountKey(email),
                ttl: blockLTrialsTtl
            })
        }
        if (attempts === trials) {
            await this.cacheService.expire({
                key: this.getLoginAttemptCountKey(email),
                ttl: blockLTrialsTtl
            })
        }
        throw new UnauthorizedException(
            lang === LanguageEnum.EN ?
                "Unable to sign in. Please check your credentials or account status."
                : "غير قادر على تسجيل الدخول. يرجى التحقق من بيانات الاعتماد أو حالة الحساب."
        )
    }

    private async verifyGoogleIdToken(body: SignupOrLoginWithGoogleDto, lang?: LanguageEnum): Promise<TokenPayload> {
        const { idToken } = body;
        let ticket
        try {
            ticket = await this.authClient.verifyIdToken({
                idToken,
                audience: this.configService.getOrThrow<string>("WEB_CLIENT_ID")
            })
        } catch {
            throw new UnauthorizedException(
                lang === LanguageEnum.EN ?
                    "Invalid or expired Google ID token." :
                    "رمز Google ID غير صالح أو منتهي."
            )
        }

        const payload = ticket.getPayload()
        if (!payload?.email || !payload.email_verified) {
            throw new UnauthorizedException(
                lang === LanguageEnum.EN ?
                    "Google account email is not verified." :
                    "بريد Google الإلكتروني غير مؤكد."
            )
        }

        return payload
    }

    async signupOrLoginWithGoogle(
        body: SignupOrLoginWithGoogleDto,
        issuer: string,
        lang?: LanguageEnum
    ): Promise<SignupOrLoginWithGoogleResponse> {
        const { idToken } = body;
        const { name, email, picture } = await this.verifyGoogleIdToken({ idToken }, lang)

        const existingAccount = await this.userRepository.findOne({
            filter: { email: email! }
        })

        if (existingAccount) {
            if (existingAccount.provider !== ProviderUserEnum.GOOGLE) {
                throw new ConflictException(
                    lang === LanguageEnum.EN ?
                        "This email is already registered with a different provider. Please use the appropriate login method." :
                        "هذا البريد الإلكتروني مسجل بالفعل بمزود مختلف. يرجى استخدام طريقة تسجيل الدخول المناسبة."
                )
            }

            return {
                statusCode: 200,
                message: lang === LanguageEnum.EN ? "Successfully logged in." : "تم تسجيل الدخول بنجاح.",
                data: await this.tokenService.generateLoginCredentials({ user: existingAccount, issuer })
            }
        }

        const user = await this.userRepository.createOne({
            data: {
                email,
                userFullName: name,
                provider: ProviderUserEnum.GOOGLE,
                confirmEmail: new Date(),
                image: picture
            }
        })

        return {
            statusCode: 201,
            message: lang === LanguageEnum.EN ? "Successfully signed up and logged in." : "تم التسجيل والدخول بنجاح.",
            data: await this.tokenService.generateLoginCredentials({ user, issuer })
        }
    }

    async signup(body: SignupDto, lang?: LanguageEnum): Promise<IUser> {
        const { email, password, userFullName, dateOfBirth, gender, phone } = body;

        const existingAccount = await this.userRepository.findOne({
            filter: { email, paranoid: false }
        })

        if (existingAccount) {
            throw new ConflictException(
                lang === LanguageEnum.EN ?
                    "Email already exists." :
                    "البريد الإلكتروني مسجل بالفعل."
            );
        }

        const account = await this.userRepository.createOne({
            data: { email, password, userFullName, dateOfBirth, gender, phone }
        })

        // await this.emailService.sendEmailOtp({ email, subject: EmailTemplateType.CONFIRM_EMAIL });
        return account.toJSON()
    }

    async login(body: LoginDto, issuer: string, lang?: LanguageEnum): Promise<LoginResponse | void> {
        const { email, password } = body;

        const account = await this.userRepository.findOne({
            filter: {
                email,
                provider: ProviderUserEnum.SYSTEM,
                confirmEmail: { $exists: true }
            },
        })
        if (!account || !account.password) {
            return await this.handleFailedLoginAttempt({ email }, lang);
        }

        const isPasswordValid = await this.securityService.compareHash(password, account.password)
        if (!isPasswordValid) {
            return await this.handleFailedLoginAttempt({ email }, lang);
        }

        // const tokens = await this.notificationService.getFCMsByUser({ userId: user._id });
        // await Promise.all([
        //     this.cacheService.del({ key: this.getLoginAttemptCountKey({ email }) }),
        //     this.notificationService.sendNotifications({
        //         tokens,
        //         notification: {
        //             title: "New Login Detected",
        //             body: "A new login to your account was detected. If this wasn't you, please change your password immediately.",
        //         }
        //     }),
        //     this.notificationRepository.createOne({
        //         data: {
        //             recipientId: user._id,
        //             typeNotification: NotificationTypeEnum.SYSTEM_LOGIN,
        //             contentNotification: "A new login to your account was detected. If this wasn't you, please change your password immediately."
        //         }
        //     }),
        //     ...(FCM ? [this.notificationService.addFCM({ userId: user._id, FCM })] : [])
        // ])
        return await this.tokenService.generateLoginCredentials({ user: account, issuer });
    }

    async confirmEmail(body: ConfirmEmailOtpDto, lang?: LanguageEnum): Promise<void> {
        const { email, otp } = body;

        const account = await this.userRepository.findOne({
            filter: {
                email,
                provider: ProviderUserEnum.SYSTEM,
                confirmEmail: { $exists: false }
            }
        })
        if (!account) {
            throw new NotFoundException(
                lang === LanguageEnum.AR ?
                    "الحساب غير موجود أو مؤكد بالفعل." :
                    "Account not found or already confirmed."
            );
        }

        const hashedOtp = await this.cacheService.get({
            key: this.emailService.getEmailOtpKey({
                email,
                subject: EmailTemplateType.CONFIRM_EMAIL
            })
        })
        if (!hashedOtp || !await this.securityService.compareHash(otp, hashedOtp)) {
            throw new ConflictException(
                lang === LanguageEnum.AR ?
                    "رمز تأكيد البريد الإلكتروني غير صالح أو منتهي الصلاحية." :
                    "Invalid or expired confirm email code."
            )
        }

        account.confirmEmail = new Date()
        await account.save()

        await this.cacheService.del({
            key: await this.cacheService.keys({
                prefix: this.emailService.getEmailOtpKey({
                    email,
                    subject: EmailTemplateType.CONFIRM_EMAIL
                })
            })
        });
        return;
    }

    async resendConfirmEmail(body: ResendEmailOtpDto, lang?: LanguageEnum): Promise<void> {
        const { email } = body;

        const account = await this.userRepository.findOne({
            filter: {
                email,
                provider: ProviderUserEnum.SYSTEM,
                confirmEmail: { $exists: false }
            }
        })

        if (!account) {
            throw new ConflictException(
                lang === LanguageEnum.EN ?
                    "Account not found or already confirmed." :
                    "الحساب غير موجود أو مؤكد بالفعل."
            );
        }

        await this.emailService.sendEmailOtp({ email, subject: EmailTemplateType.CONFIRM_EMAIL });
        return;
    }

    async requestPasswordResetCode(body: ResendEmailOtpDto, lang?: LanguageEnum): Promise<void> {
        const { email } = body;

        const account = await this.userRepository.findOne({
            filter: {
                email,
                provider: ProviderUserEnum.SYSTEM,
                confirmEmail: { $exists: true }
            }
        })
        if (!account) {
            throw new ConflictException(
                lang === LanguageEnum.EN ?
                    "Account not found or not confirmed." :
                    "الحساب غير موجود أو غير مؤكد."
            );
        }
        await this.emailService.sendEmailOtp({ email, subject: EmailTemplateType.FORGOT_PASSWORD, expiresIn: 180 })
    }

    async verifyPasswordResetCode(body: ConfirmEmailOtpDto, lang?: LanguageEnum): Promise<UserDocument> {
        const { email, otp } = body;

        const account = await this.userRepository.findOne({
            filter: {
                email,
                provider: ProviderUserEnum.SYSTEM,
                confirmEmail: { $exists: true }
            }
        })
        if (!account) {
            throw new NotFoundException(
                lang === LanguageEnum.EN ?
                    "Account not found or not confirmed." :
                    "الحساب غير موجود أو غير مؤكد."
            );
        }

        const hashedOtp = await this.cacheService.get({
            key: this.emailService.getEmailOtpKey({
                email,
                subject: EmailTemplateType.FORGOT_PASSWORD
            })
        })
        if (!hashedOtp || !await this.securityService.compareHash(otp, hashedOtp)) {
            throw new ConflictException(
                lang === LanguageEnum.EN ?
                    "Invalid or expired forgot password code." :
                    "رمز إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية."
            )
        }
        return account;
    }

    async resetPassword(body: ResetPasswordDto, lang?: LanguageEnum): Promise<void> {
        const { email, otp, password } = body;

        const account = await this.verifyPasswordResetCode({ email, otp }, lang)
        const result = await this.userRepository.findOneAndUpdate({
            filter: {
                _id: account._id,
                provider: ProviderUserEnum.SYSTEM,
                confirmEmail: { $exists: true }
            },
            update: { password, changeCredentialsTime: new Date() }
        })
        if (!result) {
            throw new NotFoundException(
                lang === LanguageEnum.EN ?
                    "Failed to update password." :
                    "فشل في تحديث كلمة المرور."
            );
        }
        // const result = await Promise.all([
        // this.cacheService.keys({ prefix: this.tokenService.userBaseRevokeTokenKey({ userId: account._id }) }),
        // this.cacheService.keys({ prefix: this.emailService.getEmailOtpKey({ email, subject: EmailTemplateType.FORGOT_PASSWORD }) }),
        // this.notificationService.removeFCMUser({ userId: account._id })
        // ])
        // await this.cacheService.del({
        // key: [...result[0], ...result[1]]
        // })
        return;
    }

    async rotateToken(user: UserDocument, payload: JwtPayloadType, issuer: string, lang?: LanguageEnum): Promise<LoginResponse> {
        const accessTokenExpiresIn = this.configService.getOrThrow<string>("ACCESS_TOKEN_EXPIRES_IN")
        const accessTokenExpiresAt = (payload.iat + parseInt(accessTokenExpiresIn)) * 1000
        const currentTime = Date.now() + (5 * 60000)
        if (currentTime < accessTokenExpiresAt) {
            throw new ConflictException(
                lang === LanguageEnum.EN ?
                    "Sorry we cannot create new login credentials while current access token still within valid time range" :
                    "عذرًا، لا يمكننا إنشاء بيانات اعتماد تسجيل دخول جديدة بينما لا تزال رمز الوصول الحالي ضمن النطاق الزمني الصحيح."
            )
        }

        await this.tokenService.revokeToken(payload)

        // await Promise.all([
        //     this.tokenService.createRevokeToken({ payload }),
        //     ...(FCM ? [this.notificationService.removeFCM({
        //         userId: user._id,
        //         FCM
        //     })] : [])
        // ])
        return await this.tokenService.generateLoginCredentials({ user, issuer })
    }

    async logout(user: UserDocument, payload: JwtPayloadType, body: LogoutDto, lang?: LanguageEnum): Promise<{ message: string }> {
        const { action } = body;
        let message;
        switch (action) {
            case LogoutEnum.ALL:
                user.changeCredentialsTime = new Date()
                await user.save()
                const userSessionKeys = await this.cacheService.keys({
                    prefix: this.tokenService.userRevokedTokenPrefix(user._id)
                }) ?? []
                if (userSessionKeys.length) {
                    await Promise.all([
                        this.cacheService.del({ key: userSessionKeys }),
                        // this.notificationService.removeFCMUser({ userId: user._id })
                    ])
                }
                message = lang === LanguageEnum.EN ?
                    "Logged out from all sessions successfully." :
                    "تم تسجيل الخروج من جميع الجلسات بنجاح."
                break;
            case LogoutEnum.ONE:
                await Promise.all([
                    await this.tokenService.revokeToken(payload),
                    // ...(FCM ? [await this.notificationService.removeFCM({
                    //     userId: user._id,
                    //     FCM
                    // })] : [])
                ])
                message = lang === LanguageEnum.EN ?
                    "Logged out from current session successfully." :
                    "تم تسجيل الخروج من الجلسة الحالية بنجاح."
                break;
            default:
                throw new BadRequestException(
                    lang === LanguageEnum.EN ?
                        "Invalid logout action." :
                        "إجراء تسجيل الخروج غير صالح."
                )
        }
        return { message }
    }
}