import { ServiceUnavailableException } from "@nestjs/common";
import EventEmitter from "node:events";
export const emailEvent = new EventEmitter()
emailEvent.on("sendEmail", async (fn) => {
    try {
        await fn()
    } catch (error) {
        console.log("Error while sending mail:", error);
        throw new ServiceUnavailableException('Failed to send email. Please try again later.')
    }
})


// import EventEmitter from "node:events";
// import { IRecipients } from "../interface/email.interface.js";

// export const emailEvent = new EventEmitter()
// emailEvent.on("sendEmail", async ({
//     recipients,
//     subject,
//     data,
// }: {
//     recipients: IRecipients,
//     subject: EmailSubjectEnums,
//     data: { code: number },
// }) => {
//     try {
//         await sendEmail({
//             ...recipients,
//             subject,
//             html: verifyEmailTemplate({
//                 subject,
//                 code: data.code,
//             }),
//         })
//     } catch (error) {
//         console.log("Error while sending mail:", error);
//     }
// })