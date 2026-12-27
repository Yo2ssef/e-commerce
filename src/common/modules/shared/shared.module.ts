import { Module } from "@nestjs/common";
import { createClient } from "redis";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { S3Client } from "@aws-sdk/client-s3";
import { UserModel } from "../../../models/user.model.js";
import { UserRepository } from "../../repository/user.repository.js";
import { CacheService } from "../../service/cache.service.js";
import { SecurityService } from "../security/security.service.js";
import { TokenService } from "../../service/token.service.js";
import { CloudService } from "../../service/cloud.service.js";
import { EmailService } from "../../service/email.service.js";

@Module({
    imports: [UserModel],
    exports: [
        "REDIS_CLIENT",
        UserRepository,
        EmailService,
        CacheService,
        TokenService,
        SecurityService,
        JwtService,
        CloudService,
    ],
    providers: [
        {
            provide: "REDIS_CLIENT",
            inject: [ConfigService],
            async useFactory(configService: ConfigService) {
                const client = createClient({ url: configService.get<string>("REDIS_URI") as string })
                client.on("error", (error) => console.log(`Fail to connect on Cache database.... Error::${error}`))
                await client.connect()
                console.log(`Cache database connected successfully....`);
                return client
            },
        },
        UserRepository,
        EmailService,
        CacheService,
        SecurityService,
        TokenService,
        JwtService,
        CloudService,
        S3Client,
    ],
})
export class SharedModule { }