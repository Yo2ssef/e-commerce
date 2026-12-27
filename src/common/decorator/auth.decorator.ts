import { applyDecorators, UseGuards } from '@nestjs/common';
import { AuthorizationGuard, AuthenticationGuard } from '../guard/index.js';
import { Token, Role } from './index.js';
import { RoleUserEnum, TokenTypeEnum } from '../enum/index.js';

export const Auth = ({
    role = RoleUserEnum.USER,
    tokenType = TokenTypeEnum.ACCESS
}: { role?: RoleUserEnum; tokenType?: TokenTypeEnum; } = {}) => {
    return applyDecorators(
        Token(tokenType),
        Role(role),
        UseGuards(AuthenticationGuard, AuthorizationGuard)
    );
}
