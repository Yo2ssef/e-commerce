import { createParamDecorator, ExecutionContext, UnauthorizedException } from "@nestjs/common";
import { IAuth } from "../interface/index.js";
export const User = createParamDecorator(
    (data: unknown, ctx: ExecutionContext) => {
        const user = ctx.switchToHttp().getRequest<IAuth>().user;
        if (!user) {
            throw new UnauthorizedException("User must be logged in to access this resource.");
        }
        return user;
    },
);
export const Payload = createParamDecorator(
    (data: unknown, ctx: ExecutionContext) => {
        const payload = ctx.switchToHttp().getRequest<IAuth>().payload;
        if (!payload) {
            throw new UnauthorizedException("User must be logged in to access this resource.");
        }
        return payload;
    },
);