import { BadRequestException, ConflictException, HttpException, HttpStatus, Injectable, InternalServerErrorException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EmailTemplateType } from "../enum/index.js";
import nodemailer, { Mail, SMTPSentMessageInfo, SMTPTransportOptions } from "nodemailer";
import { IEmail, ISendEMail } from "../interface/index.js";
import { CacheService } from "./cache.service.js";
import { createNumberOtp } from "../utils/index.js";
import { SecurityService } from "../modules/security/security.service.js";
import { emailEvent } from "../event/index.js";

@Injectable()
export class EmailService {
    private readonly APP_NAME: string;
    private readonly APP_EMAIL: string;
    private readonly APP_PASSWORD: string;
    private readonly transporter: Mail<SMTPSentMessageInfo, SMTPTransportOptions>;
    constructor(
        private readonly configService: ConfigService,
        private readonly cacheService: CacheService,
        private readonly securityService: SecurityService,
    ) {
        this.APP_NAME = this.configService.getOrThrow("APP_NAME");
        this.APP_EMAIL = this.configService.getOrThrow("APP_EMAIL");
        this.APP_PASSWORD = this.configService.getOrThrow("APP_PASSWORD");
        this.transporter = nodemailer.createTransport({
            service: "gmail",
            auth: { user: this.APP_EMAIL, pass: this.APP_PASSWORD },
        });
    }
    getEmailOtpKey({ email, subject }: { email: string, subject: EmailTemplateType }): string {
        return `User::${email}::${subject}::Otp`
    }
    getEmailOtpRequestCountKey({ email, subject }: { email: string, subject: EmailTemplateType }): string {
        return `${this.getEmailOtpKey({ email, subject })}::Trials`
    }
    getLoginAttemptCountKey({ email }: { email: string }): string {
        return `User::${email}::Block::Count`
    }
    private readonly templates = {
        [EmailTemplateType.CONFIRM_EMAIL]: (data: { subject: EmailTemplateType, code: number }) => {
            return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Confirm your email</title>
</head>

<body style="margin:0;padding:0;background:#F5F3F3;color:#292124;font-family:Arial,Helvetica,sans-serif;">

    <table width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background:#F5F3F3;padding:45px 16px;">

        <tr>
            <td align="center">

                <!-- Main Card -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0"
                    style="max-width:570px;background:#FFFFFF;border-radius:14px;overflow:hidden;">

                    <!-- Header -->
                    <tr>
                        <td style="background:#842638;padding:28px 36px;">

                            <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td style="font-size:21px;font-weight:bold;letter-spacing:1px;color:#FFFFFF;">
                                        ${this.APP_NAME}
                                    </td>

                                    <td align="right"
                                        style="font-size:10px;letter-spacing:2px;font-weight:bold;color:#F2DDE1;">
                                        ONLINE STORE
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                    <!-- Accent Line -->
                    <tr>
                        <td style="height:4px;background:#C58B64;font-size:1px;line-height:4px;">
                            &nbsp;
                        </td>
                    </tr>

                    <!-- Main Content -->
                    <tr>
                        <td style="padding:42px 36px 20px;">

                            <div style="font-size:11px;letter-spacing:2px;font-weight:bold;color:#962F45;margin-bottom:17px;">
                                WELCOME TO OUR STORE
                            </div>

                            <div style="font-size:29px;line-height:38px;font-weight:bold;color:#292124;margin-bottom:17px;">
                                Verify your email address.
                            </div>

                            <div style="font-size:15px;line-height:26px;color:#71666A;">
                                Thank you for creating an account with us. We're excited to have you here.
                                Please use the verification code below to confirm your email address
                                and start enjoying your shopping experience.
                            </div>

                        </td>
                    </tr>

                    <!-- Verification Code -->
                    <tr>
                        <td style="padding:24px 36px 30px;">

                            <table width="100%" cellpadding="0" cellspacing="0" border="0"
                                style="background:#FAF5F6;border:1px solid #EAD9DD;border-radius:12px;">

                                <tr>
                                    <td align="center" style="padding:30px 20px;">

                                        <div style="font-size:10px;letter-spacing:2.5px;font-weight:bold;color:#886A71;margin-bottom:17px;">
                                            YOUR VERIFICATION CODE
                                        </div>

                                        <div style="font-size:34px;line-height:44px;letter-spacing:9px;font-weight:bold;color:#842638;padding-left:9px;white-space:nowrap;">
                                            ${data.code}
                                        </div>

                                        <div style="margin-top:19px;width:42px;height:3px;background:#842638;font-size:1px;line-height:3px;">
                                            &nbsp;
                                        </div>

                                    </td>
                                </tr>

                            </table>

                        </td>
                    </tr>

                    <!-- Expiration -->
                    <tr>
                        <td style="padding:0 36px 38px;">

                            <div style="font-size:13px;line-height:24px;color:#71666A;">
                                This verification code will expire in
                                <span style="color:#842638;font-weight:bold;">2 minutes</span>.
                                Please make sure to use it before it expires.
                            </div>

                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding:25px 36px;background:#FAF8F8;border-top:1px solid #EEE7E8;">

                            <div style="font-size:12px;line-height:21px;color:#817579;">
                                If you did not create an account with us, you can safely ignore this email.
                            </div>

                        </td>
                    </tr>

                </table>

                <!-- Copyright -->
                <div style="max-width:570px;padding-top:22px;text-align:center;font-size:10px;letter-spacing:1.5px;color:#998D91;">
                    &copy; 2026 ${this.APP_NAME}. ALL RIGHTS RESERVED.
                </div>

            </td>
        </tr>

    </table>

</body>
</html>
        `
        },
        [EmailTemplateType.FORGOT_PASSWORD]: (data: { subject: EmailTemplateType, code: number }) => {
            return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset your password</title>
</head>

<body style="margin:0;padding:0;background:#F5F3F3;color:#292124;font-family:Arial,Helvetica,sans-serif;">

    <table width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background:#F5F3F3;padding:45px 16px;">

        <tr>
            <td align="center">

                <!-- Main Card -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0"
                    style="max-width:570px;background:#FFFFFF;border-radius:14px;overflow:hidden;">

                    <!-- Header -->
                    <tr>
                        <td style="background:#842638;padding:28px 36px;">

                            <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td style="font-size:21px;font-weight:bold;letter-spacing:1px;color:#FFFFFF;">
                                        ${this.APP_NAME}
                                    </td>

                                    <td align="right"
                                        style="font-size:10px;letter-spacing:2px;font-weight:bold;color:#F2DDE1;">
                                        ACCOUNT SECURITY
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                    <!-- Accent Line -->
                    <tr>
                        <td style="height:4px;background:#C58B64;font-size:1px;line-height:4px;">
                            &nbsp;
                        </td>
                    </tr>

                    <!-- Main Content -->
                    <tr>
                        <td style="padding:42px 36px 20px;">

                            <div style="font-size:11px;letter-spacing:2px;font-weight:bold;color:#962F45;margin-bottom:17px;">
                                PASSWORD RECOVERY
                            </div>

                            <div style="font-size:29px;line-height:38px;font-weight:bold;color:#292124;margin-bottom:17px;">
                                Reset your password.
                            </div>

                            <div style="font-size:15px;line-height:26px;color:#71666A;">
                                We received a request to reset the password associated with your account.
                                Use the verification code below to continue and create a new password.
                            </div>

                        </td>
                    </tr>

                    <!-- Verification Code -->
                    <tr>
                        <td style="padding:24px 36px 30px;">

                            <table width="100%" cellpadding="0" cellspacing="0" border="0"
                                style="background:#FAF5F6;border:1px solid #EAD9DD;border-radius:12px;">

                                <tr>
                                    <td align="center" style="padding:30px 20px;">

                                        <div style="font-size:10px;letter-spacing:2.5px;font-weight:bold;color:#886A71;margin-bottom:17px;">
                                            YOUR VERIFICATION CODE
                                        </div>

                                        <div style="font-size:34px;line-height:44px;letter-spacing:9px;font-weight:bold;color:#842638;padding-left:9px;white-space:nowrap;">
                                            ${data.code}
                                        </div>

                                        <div style="margin-top:19px;width:42px;height:3px;background:#842638;font-size:1px;line-height:3px;">
                                            &nbsp;
                                        </div>

                                    </td>
                                </tr>

                            </table>

                        </td>
                    </tr>

                    <!-- Expiration -->
                    <tr>
                        <td style="padding:0 36px 38px;">

                            <div style="font-size:13px;line-height:24px;color:#71666A;">
                                This verification code will expire in
                                <span style="color:#842638;font-weight:bold;">3 minutes</span>.
                                If you did not request a password reset, you can safely ignore this email.
                            </div>

                        </td>
                    </tr>

                    <!-- Security Notice -->
                    <tr>
                        <td style="padding:25px 36px;background:#FAF8F8;border-top:1px solid #EEE7E8;">

                            <div style="font-size:12px;line-height:21px;color:#817579;">
                                <strong style="color:#842638;">Security notice:</strong>
                                Never share your verification code with anyone.
                                Our team will never ask you for this code.
                            </div>

                        </td>
                    </tr>

                </table>

                <!-- Copyright -->
                <div style="max-width:570px;padding-top:22px;text-align:center;font-size:10px;letter-spacing:1.5px;color:#998D91;">
                    &copy; 2026 ${this.APP_NAME}. ALL RIGHTS RESERVED.
                </div>

            </td>
        </tr>

    </table>

</body>
</html>
        `
        },
        [EmailTemplateType.DELETE_ACCOUNT]: (data: { subject: EmailTemplateType, code: number }) => {
            return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Confirm account deletion</title>
</head>

<body style="margin:0;padding:0;background:#F5F3F3;color:#292124;font-family:Arial,Helvetica,sans-serif;">

    <table width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background:#F5F3F3;padding:45px 16px;">

        <tr>
            <td align="center">

                <!-- Main Card -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0"
                    style="max-width:570px;background:#FFFFFF;border-radius:14px;overflow:hidden;">

                    <!-- Header -->
                    <tr>
                        <td style="background:#842638;padding:28px 36px;">

                            <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td style="font-size:21px;font-weight:bold;letter-spacing:1px;color:#FFFFFF;">
                                        ${this.APP_NAME}
                                    </td>

                                    <td align="right"
                                        style="font-size:10px;letter-spacing:2px;font-weight:bold;color:#F2DDE1;">
                                        ACCOUNT SECURITY
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                    <!-- Accent Line -->
                    <tr>
                        <td style="height:4px;background:#C58B64;font-size:1px;line-height:4px;">
                            &nbsp;
                        </td>
                    </tr>

                    <!-- Main Content -->
                    <tr>
                        <td style="padding:42px 36px 20px;">

                            <div style="font-size:11px;letter-spacing:2px;font-weight:bold;color:#962F45;margin-bottom:17px;">
                                ACCOUNT DELETION
                            </div>

                            <div style="font-size:29px;line-height:38px;font-weight:bold;color:#292124;margin-bottom:17px;">
                                Confirm account deletion.
                            </div>

                            <div style="font-size:15px;line-height:26px;color:#71666A;">
                                We received a request to permanently delete your account.
                                Please use the verification code below to confirm this action.
                                Once confirmed, your account and associated data may no longer be recoverable.
                            </div>

                        </td>
                    </tr>

                    <!-- Verification Code -->
                    <tr>
                        <td style="padding:24px 36px 30px;">

                            <table width="100%" cellpadding="0" cellspacing="0" border="0"
                                style="background:#FAF5F6;border:1px solid #EAD9DD;border-radius:12px;">

                                <tr>
                                    <td align="center" style="padding:30px 20px;">

                                        <div style="font-size:10px;letter-spacing:2.5px;font-weight:bold;color:#886A71;margin-bottom:17px;">
                                            YOUR VERIFICATION CODE
                                        </div>

                                        <div style="font-size:34px;line-height:44px;letter-spacing:9px;font-weight:bold;color:#842638;padding-left:9px;white-space:nowrap;">
                                            ${data.code}
                                        </div>

                                        <div style="margin-top:19px;width:42px;height:3px;background:#842638;font-size:1px;line-height:3px;">
                                            &nbsp;
                                        </div>

                                    </td>
                                </tr>

                            </table>

                        </td>
                    </tr>

                    <!-- Expiration -->
                    <tr>
                        <td style="padding:0 36px 38px;">

                            <div style="font-size:13px;line-height:24px;color:#71666A;">
                                This verification code will expire in
                                <span style="color:#842638;font-weight:bold;">3 minutes</span>.
                                If you did not request account deletion, ignore this email and secure your account immediately.
                            </div>

                        </td>
                    </tr>

                    <!-- Security Notice -->
                    <tr>
                        <td style="padding:25px 36px;background:#FAF8F8;border-top:1px solid #EEE7E8;">

                            <div style="font-size:12px;line-height:21px;color:#817579;">
                                <strong style="color:#842638;">Important security notice:</strong>
                                Account deletion is a permanent action.
                                Never share your verification code with anyone.
                                Our team will never ask you for this code.
                            </div>

                        </td>
                    </tr>

                </table>

                <!-- Copyright -->
                <div style="max-width:570px;padding-top:22px;text-align:center;font-size:10px;letter-spacing:1.5px;color:#998D91;">
                    &copy; 2026 ${this.APP_NAME}. ALL RIGHTS RESERVED.
                </div>

            </td>
        </tr>

    </table>

</body>
</html>
    `
        }
    }
    private verifyEmailTemplate(data: { subject: EmailTemplateType, code: number }) {
        const template = this.templates[data.subject]
        if (!template) {
            throw new InternalServerErrorException(`Unsupported email subject: ${data.subject}`)
        }
        return template(data)
    }
    private async sendEmail({
        to,
        cc,
        bcc,
        subject,
        text,
        html,
        attachments = []
    }: IEmail): Promise<SMTPSentMessageInfo> {
        try {
            if (!to?.length && !cc?.length && !bcc?.length) {
                throw new BadRequestException("Missing recipient email address.");
            }
            if (!text?.length && !html?.length && !attachments?.length) {
                throw new BadRequestException("Missing email content.");
            }
            const info = await this.transporter.sendMail({
                from: `"${this.APP_NAME}" <${this.APP_EMAIL}>`,
                to,
                cc,
                bcc,
                subject,
                text,
                html,
                attachments,
            });
            console.log("Message sent:", info.messageId);
            console.log("Preview URL:", nodemailer.getTestMessageUrl(info));
            return info;
        } catch (error) {
            console.log("Error while sending mail:", error);
            throw error;
        }
    }
    async sendEmailOtp({
        email,
        subject,
        expiresIn = 120,
        maxTrials = 3,
        otpRequestBlockDurationSeconds = (600 + expiresIn),
        requestCountWindowSeconds = 600
    }: ISendEMail): Promise<void> {

        const existingOtpTtl = await this.cacheService.ttl({
            key: this.getEmailOtpKey({
                email, subject
            })
        })

        if (existingOtpTtl > 0) {
            throw new ConflictException(`You can request a new code after ${existingOtpTtl} seconds.`)
        }

        const otpRequestCount = await this.cacheService.get({
            key: this.getEmailOtpRequestCountKey({
                email, subject
            })
        }) ?? 0

        if (otpRequestCount >= maxTrials) {
            const blockTtl = await this.cacheService.ttl({
                key: this.getEmailOtpRequestCountKey({
                    email, subject
                })
            })

            throw new HttpException(
                `You have exceeded the maximum number of attempts. Please try again after ${blockTtl} seconds.`,
                HttpStatus.TOO_MANY_REQUESTS
            );
        }

        const otp = createNumberOtp()
        await this.cacheService.set({
            key: this.getEmailOtpKey({
                email, subject
            }),
            value: await this.securityService.hash(String(otp)),
            ttl: expiresIn
        })

        const updatedOtpRequestCount = await this.cacheService.incrBy({
            key: this.getEmailOtpRequestCountKey({
                email, subject
            })
        })

        if (updatedOtpRequestCount === 1) {
            await this.cacheService.expire({
                key: this.getEmailOtpRequestCountKey({
                    email, subject
                }),
                ttl: requestCountWindowSeconds
            })
        }

        if (updatedOtpRequestCount == maxTrials) {
            await this.cacheService.expire({
                key: this.getEmailOtpRequestCountKey({
                    email, subject
                }),
                ttl: otpRequestBlockDurationSeconds
            })
        }

        emailEvent.emit("sendEmail", () => {
            this.sendEmail({
                to: [email],
                subject,
                html: this.verifyEmailTemplate({
                    subject,
                    code: otp,
                }),
            })
        })
    }
}