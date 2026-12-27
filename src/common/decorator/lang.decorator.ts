import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { IAuth } from "../interface/index.js";
import { LanguageEnum } from "../enum/index.js";
export const Lang = createParamDecorator(
    (data: unknown, ctx: ExecutionContext): LanguageEnum => {
        return ctx.switchToHttp().getRequest<IAuth>().headers["accept-language"] as LanguageEnum
    },
)