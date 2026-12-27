import { Module } from "@nestjs/common";
import { SecurityService } from "./security.service.js";
@Module({
    exports: [SecurityService],
    providers: [SecurityService],
})
export class SecurityModule { }