import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import crypto from "node:crypto";
import bcrypt from "bcrypt";

@Injectable()
export class SecurityService {
    private ENC_KEY: string;
    private IV_LENGTH: number;
    constructor(private readonly configService: ConfigService) {
        this.ENC_KEY = this.configService.getOrThrow<string>("ENC_KEY");
        this.IV_LENGTH = parseInt(this.configService.getOrThrow<string>("IV_LENGTH"), 10);
    }
    async encrypt(plainText: string): Promise<string> {
        const iv = crypto.randomBytes(this.IV_LENGTH)
        const cipher = crypto.createCipheriv("aes-256-cbc", this.ENC_KEY, iv)
        let cipherText = cipher.update(plainText, "utf-8", "hex").toString()
        cipherText += cipher.final("hex")
        return `${iv.toString("hex")}::${cipherText}`
    }
    async decrypt(cipherText: string): Promise<string> {
        const [iv, encryptedText] = cipherText.split("::") as [string | Buffer, string]
        const binaryIv = Buffer.from(iv as string, "hex")
        const decipher = crypto.createDecipheriv("aes-256-cbc", this.ENC_KEY, binaryIv)
        let plainText = decipher.update(encryptedText, "hex", "utf8")
        return plainText += decipher.final("utf-8")
    }
    async hash(plainText: string, rounds: number = 12, minor: "a" | "b" = "b"): Promise<string> {
        if (typeof plainText == "number") plainText = String(plainText);
        const salt = (await bcrypt.genSalt(rounds, minor)).toString()
        return await bcrypt.hash(plainText, salt)
    }
    async compareHash(plainText: string, hashValue: string): Promise<boolean> {
        return await bcrypt.compare(plainText, hashValue)
    }
}