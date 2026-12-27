import { Module } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { OAuth2Client } from "google-auth-library";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { EmailService, TokenService } from "../../common/service/index.js";
import { SharedModule } from "../../common/modules/index.js";

@Module({
    imports: [SharedModule],
    exports: [],
    controllers: [AuthController],
    providers: [
        AuthService,
        EmailService,
        TokenService,
        JwtService,
        OAuth2Client
    ],
})
export class AuthModule { }