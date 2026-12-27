import { Injectable } from "@nestjs/common";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { DatabaseRepository } from "./base.repository.js";
import { User } from "../../models/user.model.js";

@Injectable()
export class UserRepository extends DatabaseRepository<User> {
    constructor(@InjectModel(User.name) model: Model<User>) { super(model) }
}