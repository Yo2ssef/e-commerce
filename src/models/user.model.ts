import { MongooseModule, Prop, Schema, SchemaFactory, Virtual } from "@nestjs/mongoose";
import { HydratedDocument, Query } from "mongoose";
import { BadRequestException } from "@nestjs/common";
import { IUser } from "../common/interface/index.js";
import { GenderUserEnum, LanguageEnum, ProviderUserEnum, RoleUserEnum } from "../common/enum/index.js";
import { SecurityModule } from "../common/modules/security/security.module.js";
import { SecurityService } from "../common/modules/security/security.service.js";

@Schema({
    timestamps: true,
    id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    optimisticConcurrency: true,
    collection: "Users"
})
export class User implements IUser {
    @Prop({
        type: String,
        required: true,
        minLength: [2, "First name must be at least 2 characters long."],
        maxLength: [20, "First name must be at most 20 characters long."]
    })
    firstName: string;

    @Prop({
        type: String,
        required: true,
        minLength: [2, "Last name must be at least 2 characters long."],
        maxLength: [20, "Last name must be at most 20 characters long."]
    })
    lastName: string;

    @Virtual({
        set: function (this: User, value) {
            const [firstName, lastName] = value?.split(" ") || []
            this.firstName = firstName;
            this.lastName = lastName;
        },
        get: function (this: User): string {
            return `${this.firstName} ${this.lastName}`
        }
    })
    userFullName: string;

    @Prop({
        type: String,
        required: true,
        unique: [true, "Email already exists"],
    })
    email: string;

    @Prop({
        type: String,
        required: function (this: User) { return this.provider === ProviderUserEnum.SYSTEM }
    })
    password: string;

    @Prop({
        type: String,
        enum: GenderUserEnum,
        default: GenderUserEnum.MALE
    })
    gender: GenderUserEnum;

    @Prop({ type: String })
    image: string;

    @Prop({ type: String })
    phone: string;

    @Prop({ type: Date })
    dateOfBirth: Date;

    @Prop({
        type: String,
        enum: RoleUserEnum,
        default: RoleUserEnum.USER
    })
    role: RoleUserEnum;

    @Prop({
        type: String,
        enum: LanguageEnum,
        default: LanguageEnum.EN
    })
    lang: LanguageEnum;

    @Prop({
        type: String,
        enum: ProviderUserEnum,
        default: ProviderUserEnum.SYSTEM
    })
    provider: ProviderUserEnum;

    @Prop({ type: Date })
    changeCredentialsTime: Date;

    @Prop({ type: Date })
    confirmEmail: Date;

    @Prop({ type: Date })
    deletedAt: Date;
}
const userSchema = SchemaFactory.createForClass(User)

export type UserDocument = HydratedDocument<User>

export const UserModel = MongooseModule.forFeatureAsync([{
    name: User.name,
    imports: [SecurityModule],
    inject: [SecurityService],
    useFactory: (securityService: SecurityService) => {
        const schema = userSchema;

        userSchema.pre("save",
            async function (this: UserDocument) {

                if (this.isModified("password")) {
                    this.password = await securityService.hash(this.password)
                }

                if (this?.phone && this.isModified("phone")) {
                    this.phone = await securityService.encrypt(this.phone)
                }
            }
        )

        userSchema.pre(["find", "findOne", "findOneAndUpdate", "updateOne", "updateMany", "countDocuments"],
            function (this: Query<unknown, UserDocument>) {
                const { paranoid, ...filter } = this.getFilter();

                if (paranoid === false) {
                    this.setQuery(filter);
                    return;
                }

                this.setQuery({
                    $and: [
                        filter,
                        { deletedAt: { $exists: false } }
                    ]
                });

            }
        )

        userSchema.pre(["findOneAndUpdate", "updateOne", "updateMany"],
            async function (this: Query<unknown, UserDocument>) {
                const update = this.getUpdate()

                if (!update || Array.isArray(update)) return

                const updated = { ...update } as Record<string, any>

                const targets = [
                    updated,
                    updated.$set,
                    updated.$setOnInsert
                ]

                for (const target of targets) {
                    if (!target || typeof target !== "object") continue
                    if (typeof target.phone === "string") {
                        target.phone = await securityService.encrypt(target.phone)
                    }

                    if (typeof target.password === "string") {
                        target.password = await securityService.hash(target.password)
                    }
                }
                this.setUpdate(updated)
            }
        )

        userSchema.pre("validate",
            function () {
                if (this.provider === ProviderUserEnum.GOOGLE) {
                    throw new BadRequestException("Password should not be provided for Google provider.")
                }
            }
        )

        userSchema.post(["findOne", "find"],
            async function (doc) {
                if (doc?.phone) {
                    doc.phone = await securityService.decrypt(doc.phone)
                }
            }
        )

        return schema;
    }
}])