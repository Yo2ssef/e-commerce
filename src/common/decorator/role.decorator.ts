import { SetMetadata } from "@nestjs/common"
import { RoleUserEnum } from "../enum/index.js"
export const roleUserName = "roleUser"
export const Role = (role: RoleUserEnum = RoleUserEnum.USER) => {    
    return SetMetadata(roleUserName, role)
}