import { EmailTemplateType } from "../enum/index.js";
export interface IRecipients {
    to?: string[];
    cc?: string[];
    bcc?: string[]
}
export interface IEmail extends IRecipients {
    subject?: EmailTemplateType;
    text?: string;
    html?: string;
    attachments?: any[]
}
export interface ISendEMail {
    email: string;
    subject: EmailTemplateType;
    expiresIn?: number;
    maxTrials?: number;
    otpRequestBlockDurationSeconds?: number;
    requestCountWindowSeconds?: number;
}