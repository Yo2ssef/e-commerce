import { Module } from "@nestjs/common";
import { UserService } from "./user.service.js";
import { UserController } from "./user.controller.js";
import { SharedModule } from "../../common/modules/index.js";

@Module({
    imports: [SharedModule],
    controllers: [UserController],
    providers: [UserService],
})
export class UserModule { }