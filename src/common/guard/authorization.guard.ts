import { Injectable, CanActivate, ExecutionContext, ContextType, UnauthorizedException, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { IAuth } from "../interface/index.js";
import { RoleUserEnum } from "../enum/index.js";
import { roleUserName } from "../decorator/index.js";

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector
  ) { }
  private getUserRole(context: ExecutionContext): RoleUserEnum {
    let role: RoleUserEnum
    const contextType = context.getType<ContextType>()
    switch (contextType) {
      case "http":
        role = context.switchToHttp().getRequest<IAuth>().user.role
        break;
      // case "ws":
      // role = context.switchToWs().getClient<Socket>().credentials.user.role;
      // break;
      // case "graphql":
      //   role = GqlExecutionContext.create(context).getContext<Request>().req.credentials.user.role;
      //break;
      default: throw new UnauthorizedException(`Unsupported context type: ${contextType}`);
    }
    if (!role) {
      throw new UnauthorizedException("User role is missing.");
    }
    return role;
  }
  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const role = this.getUserRole(context);

      const requiredRole = this.reflector.getAllAndOverride<RoleUserEnum>(
        roleUserName,
        [context.getHandler(), context.getClass()]
      )

      if (requiredRole === undefined || requiredRole !== role) {
        throw new ForbiddenException("You are not authorized to access this resource.")
      }

      return true;
    } catch (error: any) {
      throw new ForbiddenException("Authorization failed", error.message)
    }
  }
}


