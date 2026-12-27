import { JwtService, JwtSignOptions, JwtVerifyOptions } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Secret, SignOptions } from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { RoleUserEnum, TokenTypeEnum } from "../enum/index.js";
import { ITokenSecrets } from "../interface/index.js";
import { UserRepository } from "../repository/user.repository.js";
import { IdType, JwtPayloadType } from "../types/index.js";
import { CacheService } from "./cache.service.js";
import { toObjectId } from "../utils/index.js";
import { UserDocument } from "../../models/user.model.js";
import { DecodedResponse, LoginResponse } from "../entities/index.js";

@Injectable()
export class TokenService {
    private readonly USER_ACCESS_TOKEN_SECRET: string;
    private readonly USER_REFRESH_TOKEN_SECRET: string;
    private readonly ADMIN_ACCESS_TOKEN_SECRET: string;
    private readonly ADMIN_REFRESH_TOKEN_SECRET: string;
    private readonly ACCESS_TOKEN_EXPIRES_IN: number;
    private readonly REFRESH_TOKEN_EXPIRES_IN: number;
    constructor(
        private readonly jwtService: JwtService,
        private readonly userRepository: UserRepository,
        private readonly cacheService: CacheService,
        private readonly configService: ConfigService,
    ) {
        this.USER_ACCESS_TOKEN_SECRET = this.configService.getOrThrow<string>("USER_ACCESS_TOKEN_SECRET")
        this.USER_REFRESH_TOKEN_SECRET = this.configService.getOrThrow<string>("USER_REFRESH_TOKEN_SECRET")
        this.ADMIN_ACCESS_TOKEN_SECRET = this.configService.getOrThrow<string>("ADMIN_ACCESS_TOKEN_SECRET")
        this.ADMIN_REFRESH_TOKEN_SECRET = this.configService.getOrThrow<string>("ADMIN_REFRESH_TOKEN_SECRET")
        this.ACCESS_TOKEN_EXPIRES_IN = parseInt(this.configService.getOrThrow<string>("ACCESS_TOKEN_EXPIRES_IN"), 10)
        this.REFRESH_TOKEN_EXPIRES_IN = parseInt(this.configService.getOrThrow<string>("REFRESH_TOKEN_EXPIRES_IN"), 10)
    }

    // Returns the Redis key prefix for a user's revoked tokens.
    userRevokedTokenPrefix(userId: IdType): string {
        return `User::${userId.toString()}::RevokeToken`
    }

    // Returns the Redis key for a specific revoked token.
    userRevokedTokenKey(userId: IdType, jti: string): string {
        return `${this.userRevokedTokenPrefix(userId)}::${jti}`
    }

    // Creates a JWT using the given payload, secret, and options.
    private async generateToken({
        payload,
        secret = this.USER_ACCESS_TOKEN_SECRET,
        options
    }: {
        payload: string | object | Buffer,
        secret: Secret,
        options?: JwtSignOptions,
    }): Promise<string> {
        return await this.jwtService.signAsync(payload as JwtPayloadType, { ...options, secret })
    }

    // Verifies a JWT using the given token, secret, and options.
    private async verifyToken({
        token,
        secret = this.USER_ACCESS_TOKEN_SECRET,
        options
    }: {
        token: string,
        secret: Secret,
        options?: JwtVerifyOptions
    }): Promise<JwtPayloadType> {
        return await this.jwtService.verifyAsync<JwtPayloadType>(token, { ...options, secret })
    }

    // Returns access and refresh token secrets based on the user's role.
    private getTokenSecrets(role: RoleUserEnum = RoleUserEnum.USER): ITokenSecrets {
        let signatures;

        switch (role) {
            case RoleUserEnum.ADMIN:
                signatures = {
                    accessTokenSecret: this.ADMIN_ACCESS_TOKEN_SECRET,
                    refreshTokenSecret: this.ADMIN_REFRESH_TOKEN_SECRET
                }
                break;
            case RoleUserEnum.USER:
                signatures = {
                    accessTokenSecret: this.USER_ACCESS_TOKEN_SECRET,
                    refreshTokenSecret: this.USER_REFRESH_TOKEN_SECRET
                }
                break;
            default:
                throw new UnauthorizedException("Invalid token role.")
        }
        return signatures
    }

    // Returns the token secret based on the token type and user's role.
    private getTokenSecret({
        tokenType = TokenTypeEnum.ACCESS,
        role = RoleUserEnum.USER
    }: {
        tokenType: TokenTypeEnum,
        role: RoleUserEnum
    }): string {
        const { accessTokenSecret, refreshTokenSecret } = this.getTokenSecrets(role)
        if (tokenType === TokenTypeEnum.ACCESS) {
            return accessTokenSecret;
        }
        if (tokenType === TokenTypeEnum.REFRESH) {
            return refreshTokenSecret;
        }
        throw new BadRequestException("Invalid token type.")
    }

    // Generates access and refresh tokens for a user and returns both tokens.
    async generateLoginCredentials({
        user,
        issuer,
        options
    }: {
        user: UserDocument,
        issuer: string,
        options?: SignOptions
    }): Promise<LoginResponse> {

        const { accessTokenSecret, refreshTokenSecret } = this.getTokenSecrets(user.role)

        const jwtid = randomUUID()

        const accessToken = await this.generateToken({
            payload: { sub: user._id.toString() },
            secret: accessTokenSecret,
            options: {
                ...options,
                audience: [user.role],
                jwtid,
                issuer,
                expiresIn: this.ACCESS_TOKEN_EXPIRES_IN
            }
        })

        const refreshToken = await this.generateToken({
            payload: { sub: user._id.toString() },
            secret: refreshTokenSecret,
            options: {
                ...options,
                audience: [user.role],
                issuer,
                jwtid,
                expiresIn: this.REFRESH_TOKEN_EXPIRES_IN
            }
        })
        return { accessToken, refreshToken }
    }

    // Verifies a token, checks its revocation status, and returns the associated user and payload.
    async verifyTokenAndGetUser({
        token,
        tokenType = TokenTypeEnum.ACCESS
    }: {
        token: string,
        tokenType?: TokenTypeEnum
    }): Promise<DecodedResponse> {

        const decoded = this.jwtService.decode<JwtPayloadType>(token)

        if (!decoded || !decoded?.aud || !Array.isArray(decoded.aud) || !decoded.aud.length) {
            throw new UnauthorizedException("Invalid token.")
        }

        const audience = decoded.aud[0]

        if (typeof audience !== "string") {
            throw new UnauthorizedException("Invalid token.")
        }

        const payload = await this.verifyToken({
            token,
            secret: this.getTokenSecret({ tokenType, role: audience as unknown as RoleUserEnum })
        })

        if (
            typeof payload.sub !== "string" ||
            typeof payload.jti !== "string" ||
            typeof payload.iat !== "number" ||
            typeof payload.exp !== "number" ||
            typeof payload.iss !== "string"
        ) {
            throw new UnauthorizedException("Invalid token.")
        }

        const isRevoked = await this.cacheService.exist({
            key: this.userRevokedTokenKey(
                payload.sub, payload.jti
            )
        })

        if (isRevoked) {
            throw new UnauthorizedException("Token has been revoked, please login again.")
        }

        const user = await this.userRepository.findOne({
            filter: {
                _id: toObjectId(payload.sub),
                confirmEmail: { $exists: true }
            }
        })

        if (!user) {
            throw new UnauthorizedException("User not found.");
        }

        if (user.role !== audience) {
            throw new UnauthorizedException("Invalid token.");
        }

        if (user.changeCredentialsTime && user.changeCredentialsTime.getTime() > payload.iat * 1000) {
            throw new UnauthorizedException("Token has been revoked, please login again.")
        }

        return { user, payload }
    }

    // Revokes a token by storing its JTI in Redis until the token expires.
    async revokeToken(payload: JwtPayloadType) {
        if (!payload.sub || !payload.jti || typeof payload.exp !== "number") {
            throw new UnauthorizedException("Invalid token payload.")
        }

        const now = Math.floor(Date.now() / 1000)
        const ttl = payload.exp - now

        if (ttl <= 0) {
            throw new UnauthorizedException("Token has expired.")
        }

        const userId = payload.sub
        const jti = payload.jti

        const consumed = await this.cacheService.consumeToken({
            key: this.userRevokedTokenKey(userId, jti),
            value: jti,
            ttl
        })

        if (!consumed) {
            throw new UnauthorizedException("Token has already been revoked.")
        }

        return { message: "Token revoked successfully." }
    }
}