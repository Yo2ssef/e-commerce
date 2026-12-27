import { BadRequestException, ConflictException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { UserDocument } from '../../models/index.js';
import { IUser } from '../../common/interface/index.js';
import { FileType } from '../../common/types/index.js';
import { UserRepository } from '../../common/repository/index.js';
import { CacheService, CloudService, EmailService, TokenService } from '../../common/service/index.js';
import { ProfileImageResponse } from './entities/user.entity.js';
import { SecurityService } from '../../common/modules/index.js';
import { ChangePasswordDto, UpdateProfileDto } from './dto/indx.js';
import { OtpDto } from '../../common/dto/index.js';
import { ProviderUserEnum, EmailTemplateType, LanguageEnum } from '../../common/enum/index.js';

@Injectable()
export class UserService {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly cloudService: CloudService,
        private readonly securityService: SecurityService,
        private readonly emailService: EmailService,
        private readonly cacheService: CacheService,
        private readonly tokenService: TokenService,

    ) { }
    profile(user: UserDocument): IUser {
        return user.toJSON()
    }

    async profileImage(user: UserDocument, file: FileType, lang?: LanguageEnum): Promise<ProfileImageResponse> {

        const key = await this.cloudService.uploadAsset({
            file,
            path: `${user._id.toString()}/profile-image`
        })

        const oldImageKey = user.image;
        user.image = key

        try {
            await user.save();
        } catch (error) {
            await this.cloudService.deleteAsset({ Key: key });
            throw new InternalServerErrorException(
                lang === LanguageEnum.EN ?
                    "Failed to update profile image." :
                    "فشل في تحديث صورة الملف الشخصي."
            )
        }

        if (oldImageKey) {
            await this.cloudService.deleteAsset({ Key: oldImageKey })
        }

        return { key, data: user.toJSON() }
    }

    async changePassword(user: UserDocument, body: ChangePasswordDto, lang?: LanguageEnum): Promise<void> {
        const { oldPassword, newPassword } = body;

        if (user.provider === ProviderUserEnum.GOOGLE && !user.password) {
            throw new BadRequestException(
                lang === LanguageEnum.EN ?
                    "Password change is not available for google accounts." :
                    "تغيير كلمة المرور غير متاح لحسابات جوجل."
            )
        }

        if (!await this.securityService.compareHash(oldPassword, user?.password)) {
            throw new BadRequestException(
                lang === LanguageEnum.EN ?
                    "Invalid current password." :
                    "كلمة المرور الحالية غير صحيحة."
            )
        }

        user.password = newPassword;
        user.changeCredentialsTime = new Date();

        const result = await user.save();
        if (!result) {
            throw new NotFoundException(
                lang === LanguageEnum.EN ?
                    "Failed to update password." :
                    "فشل في تحديث كلمة المرور."
            )
        }
    }

    async updateProfile(user: UserDocument, body: UpdateProfileDto): Promise<IUser> {

        if (Object.values(body).every(value => value === undefined)) {
            throw new BadRequestException("At least one field must be provided.");
        }

        const { userFullName, dateOfBirth, gender, lang, phone } = body;

        const updatedProfile = await this.userRepository.findOneAndUpdate({
            filter: { _id: user._id },
            update: { userFullName, dateOfBirth, gender, lang, phone }
        }) as UserDocument;

        if (!updatedProfile) {
            throw new NotFoundException("Failed to update profile.");
        }

        return updatedProfile?.toJSON()
    }

    async deleteAccount(user: UserDocument, lang?: LanguageEnum): Promise<void> {
        if (user.deletedAt) {
            throw new BadRequestException(
                lang === LanguageEnum.EN ?
                    "Account is already marked for deletion." :
                    "الحساب محدد بالفعل لحذف."
            )
        }
        await this.emailService.sendEmailOtp({
            email: user.email,
            subject: EmailTemplateType.DELETE_ACCOUNT,
        })
        return;
    }

    async deleteAccountConfirm(user: UserDocument, body: OtpDto, lang?: LanguageEnum): Promise<void> {
        const { otp } = body;

        if (user.deletedAt) {
            throw new BadRequestException(
                lang === LanguageEnum.EN ?
                    "Account is already marked for deletion." :
                    "الحساب محدد بالفعل لحذف."
            )
        }

        const hashedOtp = await this.cacheService.get({
            key: this.emailService.getEmailOtpKey({
                email: user.email,
                subject: EmailTemplateType.DELETE_ACCOUNT
            })
        })

        if (!hashedOtp || !await this.securityService.compareHash(otp, hashedOtp)) {
            throw new ConflictException(
                lang === LanguageEnum.EN ?
                    "Invalid or expired confirm email code." :
                    "رمز تأكيد البريد الإلكتروني غير صحيح أو منتهي الصلاحية."
            )
        }

        user.deletedAt = new Date()
        await user.save()

        const userSessionKeys = await this.cacheService.keys({
            prefix: this.tokenService.userRevokedTokenPrefix(user._id)
        }) ?? []

        await Promise.all([
            ...(userSessionKeys?.length ? [this.cacheService.del({ key: userSessionKeys })] : []),

            this.cacheService.del({
                key: await this.cacheService.keys({
                    prefix: this.emailService.getEmailOtpKey({
                        email: user.email,
                        subject: EmailTemplateType.DELETE_ACCOUNT
                    })
                })
            })
        ])
        return;
    }
}
