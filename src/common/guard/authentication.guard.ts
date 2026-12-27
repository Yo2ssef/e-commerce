import { Injectable, CanActivate, ExecutionContext, ContextType, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { TokenService } from "../service/token.service.js";
import { TokenTypeEnum } from "../enum/index.js";
import { tokenTypeName } from "../decorator/index.js";
import { IAuth } from "../interface/index.js";

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly reflector: Reflector
  ) { }
  private getRequestToken(context: ExecutionContext) {
    let authorization: string
    const contextType = context.getType<ContextType>()
    switch (contextType) {
      case "http":
        const req = context.switchToHttp().getRequest<IAuth>()
        authorization = req.headers["authorization"] as string;
        break;
      // case "ws":
      // const req = context.switchToWs().getClient<Socket>();
      // authorization = req.handshake.headers.["authorization"] ?? req.handshake.auth?.token
      // console.log({authorization});
      // break;
      // case "graphql":
      // const { req } = GqlExecutionContext.create(context).getContext<Request>();
      // authorization = req?.headers["authorization"];
      //   console.log({ authorization });
      // break;
      default: throw new UnauthorizedException(`Unsupported context type: ${contextType}`);
    }
    if (!authorization) {
      throw new UnauthorizedException("Authorization header is missing.");
    }
    return authorization;
  }
  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const authorization = this.getRequestToken(context);

      const tokenType = this.reflector.getAllAndOverride<TokenTypeEnum>(
        tokenTypeName,
        [context.getHandler(), context.getClass()]
      )

      const [key, token] = authorization?.split(' ') ?? [];

      if (key !== 'Bearer' || !token || authorization.split(' ').length !== 2) {
        throw new UnauthorizedException("Authorization header is missing or invalid. Expected format: 'Bearer <token>'.");
      }

      const { user, payload } = await this.tokenService.verifyTokenAndGetUser({ token, tokenType });

      const req = context.switchToHttp().getRequest<IAuth>()

      req.user = user
      req.payload = payload

      return true;
    } catch (error: any) {
      throw new UnauthorizedException("Authentication failed", error.message);
    }
  }
}