import { GenderUserEnum, LanguageEnum, ProviderUserEnum, RoleUserEnum } from "../enum/index.js";
export interface IUser {
    userFullName?: string;
    firstName: string;
    lastName?: string;
    email: string;
    password: string | undefined;
    gender?: GenderUserEnum;
    role?: RoleUserEnum;
    provider?: ProviderUserEnum;
    phone?: string;
    dateOfBirth?: Date;
    image?: string;
    lang?: LanguageEnum;
    confirmEmail?: Date;
    changeCredentialsTime?: Date;
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?:Date;
}